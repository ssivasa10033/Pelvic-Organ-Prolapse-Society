/**
 * Base aware internal links.
 *
 * The bug this exists to prevent: the site was written with root absolute
 * links ("/about/") but deployed to a GitHub *project* page, which serves
 * from "/Pelvic-Organ-Prolapse-Society-Website/". Every link and the
 * stylesheet returned 404 on the live site.
 *
 * Astro rewrites asset URLs for `base` automatically but leaves hand
 * written hrefs alone, so every internal link goes through url() instead.
 * Set the base once via the SITE_BASE env var and the whole site moves.
 */

/** Astro injects BASE_URL from `base` in astro.config.mjs. Always starts
 *  and ends with a slash, or is exactly "/". */
const BASE = import.meta.env.BASE_URL ?? "/";

/**
 * Turn a root relative path into one correct for the current deployment.
 *
 *   url("/about/")  ->  "/about/"                        (base "/")
 *   url("/about/")  ->  "/Pelvic-Organ-.../about/"       (base set)
 *
 * External URLs and anchors pass through untouched, so callers never have
 * to branch on what kind of link they hold.
 */
export function url(path: string): string {
  if (/^([a-z][a-z0-9+.-]*:|\/\/|#|mailto:|tel:)/i.test(path)) return path;
  const base = BASE.endsWith("/") ? BASE.slice(0, -1) : BASE;
  const rel = path.startsWith("/") ? path : `/${path}`;
  return `${base}${rel}` || "/";
}

/** Absolute URL for canonical tags, Open Graph, and the sitemap. */
export function absolute(path: string, siteUrl: string): string {
  return new URL(url(path), siteUrl).href;
}

/**
 * True when `navHref` is the nav item that should be marked current for
 * the page at `pathname`. Compares base stripped paths, so it keeps
 * working whatever the deployment base is.
 */
export function isCurrent(navHref: string, pathname: string): boolean {
  const strip = (p: string) => {
    const base = BASE.endsWith("/") ? BASE.slice(0, -1) : BASE;
    const out = base && p.startsWith(base) ? p.slice(base.length) : p;
    return out.endsWith("/") ? out : `${out}/`;
  };
  return strip(pathname) === strip(navHref);
}

/**
 * True when `pathname` sits inside the section that `navHref` heads, for
 * example /treatment/surgery/ inside /treatment/. Home never counts as a
 * section, or it would be highlighted on every page.
 */
export function inSection(navHref: string, pathname: string): boolean {
  if (navHref === "/") return false;
  const base = BASE.endsWith("/") ? BASE.slice(0, -1) : BASE;
  const path = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  return path.startsWith(navHref) && !isCurrent(navHref, pathname);
}
