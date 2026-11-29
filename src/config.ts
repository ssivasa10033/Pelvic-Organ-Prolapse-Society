/**
 * Single source of truth for everything that differs between
 * environments or might need changing by a non developer.
 *
 * If you only ever edit one file in this repo, it should be this one.
 */

/** Where messages from the contact form are sent, and the address shown
 *  on the site as a fallback.
 *
 *  TODO: replace this placeholder with the real admin inbox before launch.
 *  It is referenced in exactly one place (this constant), so a single edit
 *  updates the contact page, the About page, and the structured data.
 */
export const ADMIN_EMAIL = "CHANGE-ME@example.org";

/** True once ADMIN_EMAIL has been set to a real address. The contact page
 *  uses this to decide whether to show the email fallback link, so a
 *  placeholder never ships as a dead mailto. */
export const ADMIN_EMAIL_CONFIGURED = !ADMIN_EMAIL.endsWith("@example.org");

export const SITE = {
  name: "Pelvic Organ Prolapse Support Society",
  shortName: "POPSS",
  tagline: "Information, Answers, Community",
  /** Used for canonical URLs, Open Graph, and the sitemap. Overridden at
   *  build time by the SITE_URL env var so Netlify deploy previews and
   *  GitHub Pages each get correct absolute URLs. */
  url: "https://pelvicorganprolapsesupport.netlify.app",
  description:
    "Plain language information and real community support for women with pelvic organ prolapse.",
  locale: "en",
} as const;

export const GROUP_URL = "https://www.facebook.com/share/g/14jtya1TGU2/";

/** Size of the Facebook group, shown wherever the site invites people to
 *  join. Update it as the group grows. */
export const GROUP_MEMBERS = "3,000";

/** Date the medical content was last reviewed by the admin team. Shown on
 *  content pages so readers can judge how current the information is. */
export const LAST_REVIEWED = "2026-11-22";

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/understanding/", label: "Understanding" },
  { href: "/symptoms/", label: "Symptoms" },
  { href: "/treatment/", label: "Treatment" },
  { href: "/living-well/", label: "Living well" },
  { href: "/tools/", label: "Tools" },
  { href: "/find-care/", label: "Find care" },
  { href: "/community/", label: "Community" },
  { href: "/contact/", label: "Contact" },
] as const;

/** Ordered reading path through the living well section. */
export const LIVING_SEQUENCE = [
  { href: "/living-well/pelvic-floor-exercises/", label: "Pelvic floor exercises" },
  { href: "/living-well/everyday-habits/", label: "Everyday habits" },
  { href: "/living-well/pregnancy-and-postpartum/", label: "Pregnancy and after birth" },
  { href: "/living-well/menopause/", label: "Menopause" },
] as const;

/** Ordered reading path through the treatment section, used to generate
 *  previous and next links at the foot of each page. */
export const TREATMENT_SEQUENCE = [
  { href: "/treatment/non-surgical/", label: "Non-surgical options" },
  { href: "/treatment/surgery/", label: "Understanding surgery" },
  { href: "/treatment/recovery/", label: "Recovery after surgery" },
  { href: "/treatment/recurrence/", label: "Will it come back?" },
] as const;
