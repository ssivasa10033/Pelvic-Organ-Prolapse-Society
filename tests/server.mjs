/**
 * Minimal static server for dist/, used by the end to end tests.
 *
 * Deliberately not `astro preview`: that runs as a shared singleton daemon,
 * so a stray instance from a dev session makes the suite fail in confusing
 * ways. Serving the built output directly keeps tests hermetic, and matches
 * how a static host resolves directory URLs to index.html.
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, resolve } from "node:path";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
};

export function startServer(dist = resolve("dist")) {
  const server = createServer(async (req, res) => {
    // Form posts are intercepted by the tests; anything reaching here is
    // answered so the page's own error path is not exercised by accident.
    if (req.method === "POST") {
      res.writeHead(200).end("ok");
      return;
    }

    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const candidates = [
      join(dist, path),
      join(dist, path, "index.html"),
      join(dist, `${path}.html`),
    ];

    for (const file of candidates) {
      try {
        if (!(await stat(file)).isFile()) continue;
        const body = await readFile(file);
        res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
        res.end(body);
        return;
      } catch {
        /* try the next candidate */
      }
    }

    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end(await readFile(join(dist, "404.html")).catch(() => "Not found"));
  });

  return new Promise((ready) => {
    server.listen(0, "127.0.0.1", () =>
      ready({ server, base: `http://127.0.0.1:${server.address().port}` }),
    );
  });
}
