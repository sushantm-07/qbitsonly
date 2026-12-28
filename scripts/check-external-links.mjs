import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ignoredDirectories = new Set([".git", "node_modules"]);
const concurrency = 8;
const timeoutMilliseconds = 15000;
const restrictedStatuses = new Set([401, 403, 405, 406, 409, 425, 429, 451]);
const botRestrictedHosts = new Set(["www.linkedin.com", "www.nature.com"]);

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (ignoredDirectories.has(entry.name)) continue;
    const candidate = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(candidate)));
    else files.push(candidate);
  }
  return files;
}

const htmlFiles = (await walk(root)).filter((file) => file.endsWith(".html"));
const references = new Map();

for (const file of htmlFiles) {
  const source = await readFile(file, "utf8");
  for (const match of source.matchAll(
    /\b(?:href|content)=["'](https:\/\/[^"']+)["']/gi,
  )) {
    const url = new URL(match[1].replaceAll("&amp;", "&"));
    url.hash = "";
    if (url.hostname === "qbitsonly.com") continue;
    const locations = references.get(url.href) || [];
    locations.push(path.relative(root, file).split(path.sep).join("/"));
    references.set(url.href, locations);
  }
}

const urls = [...references.keys()].sort();
const results = new Array(urls.length);
let nextIndex = 0;

async function check(index) {
  const url = urls[index];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMilliseconds);
  try {
    const response = await fetch(url, {
      headers: {
        accept:
          "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8",
        "user-agent": "QbitsOnly-Link-Check/1.0 (+https://qbitsonly.com)",
      },
      // A DOI redirect proves that the identifier resolves. Following it often
      // lands on publisher bot protection and tests the crawler, not the link.
      redirect: new URL(url).hostname === "doi.org" ? "manual" : "follow",
      signal: controller.signal,
    });
    await response.body?.cancel();
    const status = response.status;
    results[index] = {
      finalUrl: response.url,
      kind:
        status >= 200 && status < 400
          ? "ok"
          : restrictedStatuses.has(status) ||
              ((status === 503 || status === 999) &&
                botRestrictedHosts.has(new URL(url).hostname))
            ? "restricted"
            : status === 404 || status === 410
              ? "broken"
              : "inconclusive",
      status,
      url,
    };
  } catch (error) {
    results[index] = {
      error: error instanceof Error ? error.message : String(error),
      kind: "inconclusive",
      url,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function worker() {
  while (nextIndex < urls.length) {
    const index = nextIndex;
    nextIndex += 1;
    await check(index);
  }
}

await Promise.all(
  Array.from({ length: Math.min(concurrency, urls.length) }, () => worker()),
);

for (const result of results) {
  if (result.kind === "ok") continue;
  const detail = result.status ? `HTTP ${result.status}` : result.error;
  console.log(
    `${result.kind.toUpperCase()}: ${result.url} (${detail}) — ${[
      ...new Set(references.get(result.url)),
    ].join(", ")}`,
  );
}

const counts = Object.groupBy(results, (result) => result.kind);
const count = (kind) => counts[kind]?.length || 0;
console.log(
  `External link check: ${count("ok")} reachable, ${count(
    "restricted",
  )} bot-restricted, ${count("inconclusive")} inconclusive, ${count(
    "broken",
  )} broken (${results.length} unique URLs).`,
);

if (count("broken") > 0) process.exitCode = 1;
else if (count("inconclusive") > 0) process.exitCode = 2;
