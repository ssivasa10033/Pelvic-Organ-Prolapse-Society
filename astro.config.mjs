import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

/**
 * Hosting is driven by two env vars so the same commit deploys correctly
 * to Netlify (served from the domain root) and to GitHub Pages (served
 * from a project subpath). Nothing here is hardcoded to one host.
 *
 *   SITE_URL   absolute origin, for canonical URLs and the sitemap
 *   SITE_BASE  subpath the site is served from, with leading+trailing slash
 */
const site = process.env.SITE_URL ?? "https://pelvicorganprolapsesupport.netlify.app";
const base = process.env.SITE_BASE ?? "/";

export default defineConfig({
  site,
  base,
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [sitemap({ filter: (page) => !page.includes("/__forms") })],
});
