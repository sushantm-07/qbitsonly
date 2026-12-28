import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ignoredDirectories = new Set([".git", "node_modules"]);
const errors = [];

function relative(file) {
  return path.relative(root, file).split(path.sep).join("/");
}

function walk(directory) {
  return readdirSync(directory).flatMap((name) => {
    const file = path.join(directory, name);
    if (ignoredDirectories.has(name)) return [];
    return statSync(file).isDirectory() ? walk(file) : [file];
  });
}

function report(file, message) {
  errors.push(`${relative(file)}: ${message}`);
}

const files = walk(root);
const htmlFiles = files.filter((file) => file.endsWith(".html"));
const javascriptFiles = files.filter((file) => /\.(?:js|mjs)$/.test(file));

for (const file of htmlFiles) {
  const source = readFileSync(file, "utf8");
  const route = relative(file);
  const isPublicPage = route !== "404.html";

  if (!/<html\b[^>]*\blang=["']en["']/i.test(source))
    report(file, 'missing lang="en"');
  if (!/<meta\b[^>]*\bname=["']viewport["']/i.test(source))
    report(file, "missing viewport metadata");
  if (!/<meta\b[^>]*\bname=["']description["']/i.test(source))
    report(file, "missing meta description");
  if (!/<title>[^<]+<\/title>/i.test(source))
    report(file, "missing non-empty title");
  if (!/<main\b/i.test(source)) report(file, "missing main landmark");

  if (isPublicPage) {
    const canonicalUrl =
      route === "index.html"
        ? "https://qbitsonly.com/"
        : `https://qbitsonly.com/${route}`;
    const canonicalMatches = [
      ...source.matchAll(
        /<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["']([^"']+)["'][^>]*>/gi,
      ),
    ];
    if (canonicalMatches.length !== 1) {
      report(
        file,
        `expected one canonical link, found ${canonicalMatches.length}`,
      );
    } else if (canonicalMatches[0][1] !== canonicalUrl) {
      report(
        file,
        `canonical URL should be ${canonicalUrl}, found ${canonicalMatches[0][1]}`,
      );
    }

    const requiredOpenGraph = new Map([
      ["og:title", null],
      ["og:description", null],
      ["og:url", canonicalUrl],
    ]);
    for (const [property, expectedContent] of requiredOpenGraph) {
      const pattern = new RegExp(
        `<meta\\b[^>]*\\bproperty=["']${property}["'][^>]*\\bcontent=["']([^"']+)["'][^>]*>`,
        "i",
      );
      const match = source.match(pattern);
      if (!match) {
        report(file, `missing ${property} metadata`);
      } else if (expectedContent && match[1] !== expectedContent) {
        report(
          file,
          `${property} should be ${expectedContent}, found ${match[1]}`,
        );
      }
    }
  }

  if (
    /<body\b[^>]*\bdata-analytics-id=["'][^"']+["']/i.test(source) &&
    !/\bdata-open-privacy-choices\b/i.test(source)
  ) {
    report(file, "analytics-enabled page is missing a privacy choices control");
  }

  const h1Count = (source.match(/<h1\b/gi) || []).length;
  if (h1Count !== 1) report(file, `expected one h1, found ${h1Count}`);

  const ids = [...source.matchAll(/\bid=["']([^"']+)["']/gi)].map(
    (match) => match[1],
  );
  const idSet = new Set(ids);
  for (const id of idSet) {
    if (ids.filter((candidate) => candidate === id).length > 1)
      report(file, `duplicate id "${id}"`);
  }

  if (/\son[a-z]+\s*=/i.test(source))
    report(file, "inline event handler found; use addEventListener");

  for (const match of source.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
    const reference = match[1].trim();
    if (
      !reference ||
      reference === "#" ||
      /^(?:https?:|mailto:|tel:|data:|blob:|javascript:)/i.test(reference)
    ) {
      if (/^javascript:/i.test(reference))
        report(file, "javascript: URL found");
      continue;
    }

    const [pathPart, rawFragment] = reference.split("#", 2);
    let target = file;
    if (pathPart) {
      const withoutQuery = pathPart.split("?", 1)[0];
      target = withoutQuery.startsWith("/")
        ? path.join(root, withoutQuery.slice(1))
        : path.resolve(path.dirname(file), withoutQuery);
      if (target.endsWith(path.sep)) target = path.join(target, "index.html");
    }

    if (!target.startsWith(root + path.sep) && target !== root) {
      report(file, `reference escapes the site root: ${reference}`);
      continue;
    }
    if (existsSync(target) && statSync(target).isDirectory()) {
      target = path.join(target, "index.html");
    }
    if (!existsSync(target)) {
      report(file, `broken local reference: ${reference}`);
      continue;
    }

    if (rawFragment && target.endsWith(".html")) {
      const fragment = decodeURIComponent(rawFragment);
      const targetSource =
        target === file ? source : readFileSync(target, "utf8");
      const targetIds = new Set(
        [...targetSource.matchAll(/\bid=["']([^"']+)["']/gi)].map(
          (idMatch) => idMatch[1],
        ),
      );
      if (!targetIds.has(fragment))
        report(file, `missing fragment target: ${reference}`);
    }
  }

  for (const match of source.matchAll(
    /<a\b[^>]*\btarget=["']_blank["'][^>]*>/gi,
  )) {
    if (!/\brel=["'][^"']*\bnoopener\b[^"']*["']/i.test(match[0])) {
      report(file, 'target="_blank" link missing rel="noopener"');
    }
    if (!/\brel=["'][^"']*\bnoreferrer\b[^"']*["']/i.test(match[0])) {
      report(file, 'target="_blank" link missing rel="noreferrer"');
    }
  }

  for (const match of source.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt=["'][^"']*["']/i.test(match[0]))
      report(file, "image missing alt text");
  }

  for (const match of source.matchAll(/<iframe\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/\btitle=["'][^"']+["']/i.test(tag))
      report(file, "iframe missing a title");
    if (!/\bloading=["'](?:lazy|eager)["']/i.test(tag))
      report(file, "iframe should declare a loading policy");
    if (
      /\bhidden(?:\s|>|=)/i.test(tag) &&
      /\bloading=["']lazy["']/i.test(tag)
    ) {
      report(file, "hidden lazy iframe can deadlock before its load event");
    }
    if (!/\breferrerpolicy=["'][^"']+["']/i.test(tag))
      report(file, "iframe missing referrerpolicy");
    if (/\bsrc=["']https?:/i.test(tag) && !/\bsandbox(?:\s|=|>)/i.test(tag)) {
      report(file, "cross-origin iframe missing sandbox restrictions");
    }
  }

  for (const match of source.matchAll(/<(input|select|textarea)\b[^>]*>/gi)) {
    const tag = match[0];
    if (/\btype=["']hidden["']/i.test(tag)) continue;
    const id = tag.match(/\bid=["']([^"']+)["']/i)?.[1];
    const hasAriaName = /\baria-(?:label|labelledby)=["'][^"']+["']/i.test(tag);
    const hasExplicitLabel = id
      ? new RegExp(
          `<label\\b[^>]*\\bfor=["']${id.replace(
            /[.*+?^${}()|[\\]\\]/g,
            "\\$&",
          )}["']`,
          "i",
        ).test(source)
      : false;
    const precedingLabelOpen = source.lastIndexOf("<label", match.index);
    const precedingLabelClose = source.lastIndexOf("</label", match.index);
    const hasWrappingLabel =
      precedingLabelOpen > precedingLabelClose &&
      // Formatters may wrap the closing angle bracket onto the next line.
      source.indexOf("</label", match.index) !== -1;
    if (!hasAriaName && !hasExplicitLabel && !hasWrappingLabel) {
      report(file, "form control missing an accessible label");
    }
  }

  for (const match of source.matchAll(
    /<button\b([^>]*)>([\s\S]*?)<\/button>/gi,
  )) {
    const attributes = match[1];
    const textContent = match[2].replace(/<[^>]+>/g, "").trim();
    if (!textContent && !/\baria-label=["'][^"']+["']/i.test(attributes)) {
      report(file, "button missing an accessible name");
    }
  }
}

const expectedPrimaryNavigation = [
  "index.html",
  "index.html#journey",
  "index.html#lessons",
  "simulator-guide.html",
  "projects.html",
  "research.html",
  "myths.html",
  "glossary.html",
  "index.html#about",
];

function normalizedNavigationHref(file, href) {
  const [pathPart, fragment] = href.split("#", 2);
  const cleanPath = pathPart.split("?", 1)[0];
  const target = cleanPath
    ? cleanPath.startsWith("/")
      ? path.resolve(root, cleanPath.slice(1))
      : path.resolve(path.dirname(file), cleanPath)
    : file;
  const route = relative(target);
  return fragment ? `${route}#${fragment}` : route;
}

function expectedActiveNavigation(route) {
  if (route === "index.html") return "index.html";
  if (route === "phase3-coming-soon.html") return "index.html#journey";
  if (route === "quirk.html" || route === "simulator-guide.html") {
    return "simulator-guide.html";
  }
  if (route === "projects.html") return "projects.html";
  if (route === "research.html") return "research.html";
  if (route === "myths.html") return "myths.html";
  if (route === "glossary.html") return "glossary.html";
  if (route.startsWith("lessons/") || route.startsWith("phase3/")) {
    return "index.html#lessons";
  }
  return null;
}

for (const file of htmlFiles) {
  const source = readFileSync(file, "utf8");
  if (!/\bjs\/learning-progress\.js\b/.test(source)) {
    report(file, "missing shared learning progress script");
  }
  const navigationMatches = [
    ...source.matchAll(
      /<nav\b(?=[^>]*\baria-label=["']Primary(?: navigation)?["'])[^>]*>([\s\S]*?)<\/nav>/gi,
    ),
  ];
  if (navigationMatches.length !== 1) {
    report(
      file,
      `expected one primary navigation landmark, found ${navigationMatches.length}`,
    );
    continue;
  }

  const anchors = [
    ...navigationMatches[0][1].matchAll(
      /<a\b([^>]*)\bhref=["']([^"']+)["']([^>]*)>/gi,
    ),
  ];
  const actualNavigation = anchors.map((match) =>
    normalizedNavigationHref(file, match[2]),
  );
  if (
    actualNavigation.length !== expectedPrimaryNavigation.length ||
    actualNavigation.some(
      (href, index) => href !== expectedPrimaryNavigation[index],
    )
  ) {
    report(
      file,
      `primary navigation should be ${expectedPrimaryNavigation.join(", ")}`,
    );
  }

  const currentLinks = anchors
    .filter((match) => /\baria-current=["']page["']/i.test(match[0]))
    .map((match) => normalizedNavigationHref(file, match[2]));
  const expectedCurrent = expectedActiveNavigation(relative(file));
  if (
    (expectedCurrent &&
      (currentLinks.length !== 1 || currentLinks[0] !== expectedCurrent)) ||
    (!expectedCurrent && currentLinks.length !== 0)
  ) {
    report(
      file,
      expectedCurrent
        ? `primary navigation should mark only ${expectedCurrent} as current`
        : "primary navigation should not mark an unrelated page as current",
    );
  }
}

for (const file of javascriptFiles) {
  const source = readFileSync(file, "utf8");
  if (relative(file).startsWith("js/")) {
    const forbidden = [
      [/\binnerHTML\b/, "innerHTML"],
      [/\bouterHTML\b/, "outerHTML"],
      [/\bdocument\.write\b/, "document.write"],
      [/\beval\s*\(/, "eval"],
      [/\bnew\s+Function\b/, "new Function"],
    ];
    for (const [pattern, label] of forbidden) {
      if (pattern.test(source))
        report(file, `forbidden client-side sink: ${label}`);
    }
  }

  const syntax = spawnSync(process.execPath, ["--check", file], {
    encoding: "utf8",
  });
  if (syntax.status !== 0)
    report(file, `JavaScript syntax error\n${syntax.stderr.trim()}`);
}

const notebook = path.join(root, "notebooks", "intro_to_qubits.ipynb");
try {
  JSON.parse(readFileSync(notebook, "utf8"));
} catch (error) {
  report(notebook, `invalid notebook JSON (${error.message})`);
}

const publicHtmlFiles = htmlFiles.filter(
  (file) => relative(file) !== "404.html",
);

// A page can have valid inbound files yet still be orphaned from the learning path.
// Follow local anchor links from the homepage and require every public HTML page to
// be reachable. The custom 404 page is intentionally excluded from this graph.
const publicHtmlSet = new Set(publicHtmlFiles);
const htmlLinkGraph = new Map();
for (const file of publicHtmlFiles) {
  const source = readFileSync(file, "utf8");
  const targets = new Set();
  for (const match of source.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)) {
    const reference = match[1].trim();
    if (
      !reference ||
      /^(?:https?:|mailto:|tel:|data:|blob:|javascript:)/i.test(reference)
    ) {
      continue;
    }
    const pathPart = reference.split("#", 1)[0].split("?", 1)[0];
    let target = pathPart
      ? pathPart.startsWith("/")
        ? path.join(root, pathPart.slice(1))
        : path.resolve(path.dirname(file), pathPart)
      : file;
    if (
      target.endsWith(path.sep) ||
      (existsSync(target) && statSync(target).isDirectory())
    ) {
      target = path.join(target, "index.html");
    }
    if (publicHtmlSet.has(target)) targets.add(target);
  }
  htmlLinkGraph.set(file, targets);
}

const reachablePages = new Set();
const pageQueue = [path.join(root, "index.html")];
while (pageQueue.length) {
  const file = pageQueue.shift();
  if (!file || reachablePages.has(file)) continue;
  reachablePages.add(file);
  for (const target of htmlLinkGraph.get(file) || []) {
    if (!reachablePages.has(target)) pageQueue.push(target);
  }
}
for (const file of publicHtmlFiles) {
  if (!reachablePages.has(file))
    report(file, "public page is not reachable from index.html");
}

const expectedUrls = new Set(
  publicHtmlFiles.map((file) => {
    const route = relative(file) === "index.html" ? "" : relative(file);
    return `https://qbitsonly.com/${route}`;
  }),
);
const sitemapXml = path.join(root, "sitemap.xml");
const sitemapText = path.join(root, "sitemap.txt");
const robots = path.join(root, "robots.txt");
const xmlSource = readFileSync(sitemapXml, "utf8");
const xmlUrls = [
  ...xmlSource.matchAll(/<loc>(https:\/\/qbitsonly\.com\/[^<]*)<\/loc>/g),
].map((match) => match[1]);
const textUrls = readFileSync(sitemapText, "utf8")
  .split(/\r?\n/)
  .filter(Boolean);

for (const [file, urls] of [
  [sitemapXml, xmlUrls],
  [sitemapText, textUrls],
]) {
  const unique = new Set(urls);
  if (unique.size !== urls.length) report(file, "contains a duplicate URL");
  for (const url of expectedUrls) {
    if (!unique.has(url)) report(file, `missing public page URL: ${url}`);
  }
  for (const url of unique) {
    if (!expectedUrls.has(url))
      report(file, `contains an unknown or non-canonical URL: ${url}`);
  }
}
if (
  !readFileSync(robots, "utf8").includes(
    "Sitemap: https://qbitsonly.com/sitemap.xml",
  )
) {
  report(robots, "does not point to the canonical XML sitemap");
}

const credentialPatterns = [
  /\b(?:AKIA|ASIA|ABIA|ACCA)[A-Z0-9]{16}\b/,
  /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/,
  /\bAIza[0-9A-Za-z_-]{35}\b/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];
for (const file of files.filter(
  (candidate) => !/\.(?:png|jpg|jpeg|gif|webp|ico)$/i.test(candidate),
)) {
  const source = readFileSync(file, "utf8");
  if (credentialPatterns.some((pattern) => pattern.test(source)))
    report(file, "possible hardcoded credential");
}

if (errors.length) {
  console.error(`Validation failed with ${errors.length} issue(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(
    `Validation passed: ${htmlFiles.length} HTML pages, ${javascriptFiles.length} JavaScript files, local links, fragments, metadata, and notebook JSON.`,
  );
}
