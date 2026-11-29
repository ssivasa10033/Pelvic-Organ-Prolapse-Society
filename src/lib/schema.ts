/**
 * JSON-LD builders for content pages, so each page declares what it is
 * in one line instead of repeating the same object shape.
 */
import { SITE } from "../config";
import { absolute } from "./url";

export type Crumb = { href?: string; label: string };

/** A WebPage (or MedicalWebPage) entry plus its BreadcrumbList.
 *  Pages pass `medical` only once the content has been reviewed, since
 *  that is what lets them claim a review date. */
export function pageSchema(
  path: string,
  name: string,
  trail: Crumb[],
  opts: { type?: string; medical?: boolean; reviewed?: string } = {},
): Record<string, unknown>[] {
  const page: Record<string, unknown> = {
    "@type": opts.type ?? (opts.medical ? "MedicalWebPage" : "WebPage"),
    "@id": `${absolute(path, SITE.url)}#page`,
    name,
    url: absolute(path, SITE.url),
  };
  if (opts.medical) {
    page.about = { "@type": "MedicalCondition", name: "Pelvic organ prolapse" };
  }
  if (opts.reviewed) {
    page.lastReviewed = opts.reviewed;
    page.reviewedBy = { "@id": `${SITE.url}/#organization` };
  }
  return [
    page,
    {
      "@type": "BreadcrumbList",
      itemListElement: trail.map((t, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: t.label,
        ...(t.href ? { item: absolute(t.href, SITE.url) } : {}),
      })),
    },
  ];
}
