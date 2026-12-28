import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ignoredDirectories = new Set([".git", "node_modules"]);

const navigationItems = [
  { key: "home", href: "index.html", label: "Home" },
  {
    key: "learning-path",
    href: "index.html#journey",
    label: "Learning Path",
  },
  { key: "lessons", href: "index.html#lessons", label: "Lessons" },
  { key: "simulator", href: "simulator-guide.html", label: "Simulator" },
  { key: "projects", href: "projects.html", label: "Projects" },
  { key: "research", href: "research.html", label: "Research" },
  { key: "myths", href: "myths.html", label: "Myth vs Reality" },
  { key: "glossary", href: "glossary.html", label: "Glossary" },
  { key: "about", href: "index.html#about", label: "About" },
];

function walk(directory) {
  return readdirSync(directory).flatMap((name) => {
    if (ignoredDirectories.has(name)) return [];
    const file = path.join(directory, name);
    return statSync(file).isDirectory() ? walk(file) : [file];
  });
}

function activeKey(route) {
  if (route === "index.html") return "home";
  if (route === "phase3-coming-soon.html") return "learning-path";
  if (route === "quirk.html" || route === "simulator-guide.html") {
    return "simulator";
  }
  if (route === "projects.html") return "projects";
  if (route === "research.html") return "research";
  if (route === "myths.html") return "myths";
  if (route === "glossary.html") return "glossary";
  if (route.startsWith("lessons/") || route.startsWith("phase3/")) {
    return "lessons";
  }
  return null;
}

const primaryNavigationPattern =
  /(<nav\b(?=[^>]*\baria-label=["']Primary(?: navigation)?["'])[^>]*>)[\s\S]*?<\/nav>/i;

let changed = 0;
for (const file of walk(root).filter((candidate) =>
  candidate.endsWith(".html"),
)) {
  const route = path.relative(root, file).split(path.sep).join("/");
  const source = readFileSync(file, "utf8");
  const match = source.match(primaryNavigationPattern);
  if (!match) {
    throw new Error(`${route} does not contain a primary navigation landmark.`);
  }

  const prefix =
    route === "404.html" ? "/" : "../".repeat(route.split("/").length - 1);
  const current = activeKey(route);
  const expectedAnchors = navigationItems.map((item) => ({
    href: `${prefix}${item.href}`,
    label: item.label,
    current: item.key === current,
  }));
  const currentAnchors = [
    ...match[0].matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi),
  ].map((anchor) => ({
    href: anchor[1].match(/\bhref=["']([^"']+)["']/i)?.[1] || "",
    label: anchor[2]
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim(),
    current: /\baria-current=["']page["']/i.test(anchor[1]),
  }));
  const alreadySynchronized =
    currentAnchors.length === expectedAnchors.length &&
    currentAnchors.every(
      (anchor, index) =>
        anchor.href === expectedAnchors[index].href &&
        anchor.label === expectedAnchors[index].label &&
        anchor.current === expectedAnchors[index].current,
    );
  let updated = source;
  if (!alreadySynchronized) {
    const anchors = navigationItems
      .map((item) => {
        const currentAttribute =
          item.key === current ? ' aria-current="page"' : "";
        return `  <a href="${prefix}${item.href}"${currentAttribute}>${item.label}</a>`;
      })
      .join("\n");
    const replacement = `${match[1]}\n${anchors}\n</nav>`;
    updated = updated.replace(primaryNavigationPattern, replacement);
  }

  if (!/\bjs\/learning-progress\.js\b/.test(updated)) {
    const mainScriptPattern =
      /<script src="([^"\n]*js\/)main\.js"( defer)?><\/script>/;
    if (!mainScriptPattern.test(updated)) {
      throw new Error(`${route} does not load the shared main.js script.`);
    }
    updated = updated.replace(
      mainScriptPattern,
      '<script src="$1learning-progress.js"$2></script>\n    $&',
    );
  }

  if (updated !== source) {
    writeFileSync(file, updated);
    changed += 1;
  }
}

console.log(
  `Shared navigation and progress script synchronized across ${changed} changed page(s).`,
);
