/**
 * Internal link checker for the built site.
 *
 * This exists because of a real failure: the site was written with root
 * absolute links but deployed to a subpath, so every nav link and the
 * stylesheet 404'd in production while the build stayed green. A build
 * that succeeds is not evidence that the site works.
 *
 * Walks dist/, resolves every internal href and src against the files on
 * disk, and exits non zero if any of them points at nothing. Run after a
 * build, including builds with SITE_BASE set, so a base path mistake fails
 * CI rather than reaching readers.
 */
import { readdir, readFile } from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const DIST = resolve("dist");
const BASE = (process.env.SITE_BASE ?? "/").replace(/\/+$/, "");

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(full);
    else if (entry.name.endsWith(".html")) yield full;
  }
}

/** Resolve a site absolute path to the file that would serve it. */
function resolves(pathname) {
  let p = decodeURIComponent(pathname.split("#")[0].split("?")[0]);

  // Strip the deployment base, and fail loudly if a link is missing it.
  if (BASE) {
    if (!p.startsWith(BASE + "/") && p !== BASE) return false;
    p = p.slice(BASE.length) || "/";
  }

  const target = join(DIST, p);
  // A file serves directly; a directory only serves via its index.html.
  if (existsSync(target) && !statSync(target).isDirectory()) return true;
  return existsSync(join(target, "index.html")) || existsSync(`${target}.html`);
}

const problems = [];
let checked = 0;

for await (const file of htmlFiles(DIST)) {
  const html = await readFile(file, "utf8");
  const page = relative(DIST, file);

  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const link = m[1];
    // External, protocol relative, anchors, and non http schemes are out
    // of scope: this checks that the site's own routing is coherent.
    if (/^([a-z][a-z0-9+.-]*:|\/\/|#|data:)/i.test(link)) continue;
    if (!link.startsWith("/")) continue;

    checked++;
    if (!resolves(link)) problems.push(`${page}  ->  ${link}`);
  }
}

if (problems.length) {
  console.error(`\n${problems.length} broken internal link(s) of ${checked} checked:\n`);
  for (const p of [...new Set(problems)].sort()) console.error("  " + p);
  console.error(
    `\nBase in use: "${BASE || "/"}". If these links are missing a base path, ` +
      `build with SITE_BASE set to the subpath the site is served from.\n`,
  );
  process.exit(1);
}

console.log(`Link check passed: ${checked} internal links resolve (base "${BASE || "/"}").`);
