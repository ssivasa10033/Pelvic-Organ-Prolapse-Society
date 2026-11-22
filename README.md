# Pelvic Organ Prolapse Support Society

An accessibility first information and support site, built with [Astro](https://astro.build)
and deployed as static files.

```bash
npm install
npm run dev       # http://localhost:4321
npm run verify    # everything CI runs: types, format, build, links, tests
```

Node 22.23.4 or newer is required (`.nvmrc` pins the version CI uses).

## Before you launch

One value must be set before the contact form is useful:

1. Open [`src/config.ts`](src/config.ts) and replace `ADMIN_EMAIL` with the
   real admin inbox. Until you do, the site deliberately hides every
   `mailto:` link rather than shipping a dead address.
2. In Netlify, go to **Site configuration, Forms, Form notifications**, add an
   **Email notification** for the `contact` form, and point it at that address.
   Netlify stores submissions either way, but without this nobody is told.

## Configuration

Everything a non developer might need to change lives in
[`src/config.ts`](src/config.ts): the admin email, the Facebook group URL, the
navigation, the site name, and the content review date. Each of these is used
in several places but defined once.

Hosting is driven by two environment variables, read in `astro.config.mjs`:

| Variable    | Meaning                              | Netlify | GitHub Pages                              |
| ----------- | ------------------------------------ | ------- | ----------------------------------------- |
| `SITE_URL`  | Origin, for canonical URLs & sitemap | auto    | `https://ssivasa10033.github.io`          |
| `SITE_BASE` | Subpath the site is served from      | `/`     | `/Pelvic-Organ-Prolapse-Society-Website/` |

### Why the base path matters

This repository is a GitHub **project** page, so Pages serves it from
`/Pelvic-Organ-Prolapse-Society-Website/`, not from the domain root. The site
previously used root absolute links (`/about/`), which meant the stylesheet
and every navigation link returned 404 in production while the build stayed
green.

Every internal link now goes through `url()` in [`src/lib/url.ts`](src/lib/url.ts),
which prefixes the base. Nothing is hardcoded to one host, and
`npm run verify:pages` builds and link checks the site exactly as GitHub Pages
serves it, so the failure cannot come back silently.

## Deploying

### Netlify (primary)

`netlify.toml` holds the build command, the Node version, security headers,
and cache rules. Connect the repository once and every push to `main` deploys.
Pull requests get deploy previews, which build with their own `SITE_URL` so
their canonical URLs point at themselves rather than at production.

### GitHub Pages (secondary)

`.github/workflows/deploy.yml` still publishes to Pages on every push to
`main`, building with `SITE_BASE` set to the project subpath. Both hosts are
kept working from the same commit on purpose, so neither becomes a trap.

## How the contact form works

Netlify discovers forms by parsing deployed HTML at build time. The form in
`src/pages/contact.astro` is prerendered, so no separate detection stub is
needed (an earlier `public/__forms.html` existed for this and has been removed).

There are two submission paths:

- **With scripting**: validation runs inline, the form posts with `fetch`, and
  the reader stays on the page. Errors are tied to their fields with
  `aria-describedby` and `aria-invalid`, and focus moves to the first problem.
- **Without scripting**: the browser posts the form normally, Netlify accepts
  it, and the reader lands on `/thank-you/`.

Spam is handled by a honeypot field (`bot-field`) plus Netlify's own filtering.

## Checks

| Command                | What it does                                        |
| ---------------------- | --------------------------------------------------- |
| `npm run check`        | `astro check` under strict TypeScript               |
| `npm run format:check` | Prettier                                            |
| `npm run check:links`  | Resolves every internal link against `dist/`        |
| `npm test`             | End to end and accessibility tests                  |
| `npm run verify`       | All of the above, the same sequence CI runs         |
| `npm run verify:pages` | Build and link check at the GitHub Pages subpath    |
| `npm run og`           | Regenerate `public/og.png`, the social sharing card |

`tests/e2e.test.mjs` covers the self check tool, contact form validation and
submission (including what the POST body contains, which is what Netlify
depends on), the mobile navigation, the FAQ accordion, and an
[axe](https://github.com/dequelabs/axe-core) audit of six pages in both light
and dark mode at WCAG 2.1 A and AA.

The link checker exists because of a real production failure, so it is worth
keeping: a build that succeeds is not evidence that the site works.

## Structure

```
src/
  config.ts               Everything a non developer might change
  lib/url.ts              Base aware link helpers
  layouts/Base.astro      Document shell, head, preference scripts
  components/
    Seo.astro             Meta, canonical, Open Graph, JSON-LD
    SiteNav.astro         Main nav, collapses on small screens
    UtilityBar.astro      Text size and dark mode controls
    Breadcrumb.astro      Trail, paired with BreadcrumbList schema
    PageNav.astro         Previous and next across a reading sequence
    Reviewed.astro        "Last reviewed" stamp for medical content
    Closer.astro          Closing calls to action
    SiteFooter.astro      Disclaimer, links, colophon
  styles/global.css       Design tokens, components, dark scheme, print
  pages/                  One file per route
scripts/
  check-links.mjs         Internal link checker
  og-image.mjs            Social card generator
tests/
  e2e.test.mjs            End to end and accessibility tests
  server.mjs              Static server for the tests
```

## Design system

Editorial and print inspired, chosen deliberately over the usual card grid:

- **One centre axis.** Every band is full bleed; every inner wrapper shares
  `--page` (60rem) or `--measure` (62ch) and centres with `margin-inline: auto`.
- **Measure in `ch` and `rem`**, so the column scales with the text size
  control and characters per line stay roughly constant at all three sizes.
- **Hairline rules instead of floating cards.** Near zero corner radius, no
  drop shadows, no hover lift transforms.
- **Numbered indexes.** Entry numbers come from a CSS counter.
- **Fixed column counts** so a row never orphans a single item.
- **Two colours used with discipline**: forest for structure, clay for accent.

Colour is defined in two layers: a raw brand palette, and a semantic layer on
top of it (`--surface`, `--text`, `--btn-bg`). Only the semantic layer is used
by components, which is why the dark scheme is a short override block rather
than a second stylesheet. Use the semantic tokens when adding anything.

## Accessibility decisions

The audience skews older, so these are deliberate, not incidental:

- **20px base font size**, with a persistent **text-size control** offering
  20 / 22 / 24px, saved to `localStorage` and applied before first paint.
- **Dark mode** that follows the operating system, with an explicit toggle
  that overrides it in both directions.
- **Atkinson Hyperlegible** body typeface, designed by the Braille Institute
  to increase character distinction for low-vision readers. Fonts are
  self hosted, so reading a page tells no third party that you visited.
- Line length capped at 62 characters; line-height 1.7 on body copy.
- All tap targets at least 44x48px.
- Colour contrast meets WCAG AA in both schemes. The focus ring is a high
  contrast colour that never blends into the palette.
- Skip link, semantic landmarks, `aria-current` on the active nav item, real
  `<label>` elements, and focus moved to results and errors when they appear.
- The navigation collapses on small screens rather than wrapping into an
  unusable stack, and closes on `Escape` with focus returned to the toggle.
- Without scripting the site still works: the nav stays expanded, the contact
  form posts normally, and only the controls that cannot function are hidden.
- `prefers-reduced-motion` respected.
- **Print styles**, because readers take these pages to appointments. Site
  furniture is dropped, accordions print open, and external link targets are
  written out.

## The self-check tool

`src/pages/symptoms.astro`. Deliberately simple and deliberately limited:

- Runs entirely in the browser. **Nothing is stored, sent, or logged.** There
  is a test asserting the page makes no network request when you use it, so
  the promise on the page stays true.
- Never returns a diagnosis, score, or percentage. Three or more checked items
  shows the "worth a conversation" result; fewer shows the "can't rule
  anything out, trust yourself" result. Both point to a healthcare provider.
- Framed as "Is it worth talking to someone?" rather than "Do I have prolapse?"
- Produces a plain list of what you ticked that you can copy or print and take
  to an appointment, since saying it out loud is often the hardest part.

If you ever add analytics to this site, **do not** track individual checkbox
answers. Page views only, and update `/privacy/` if you do.

## House style

- **No em dashes or en dashes anywhere in body copy.** Use a comma, a colon,
  or a full stop instead. Numeric ranges are written out ("30 to 40 percent"),
  not hyphenated. Ordinary hyphens in compound words are fine.
- Plain, direct, second person. Short sentences are welcome.
- Avoid rhetorical scaffolding and three-part lists used for rhythm rather
  than meaning.

## Content

All copy comes from the approved content pack, drafted from Cleveland Clinic,
peer-reviewed urogynecology journals, Cochrane reviews, and patient advocacy
sources.

Medical pages carry a "last reviewed" date, driven by `LAST_REVIEWED` in
`src/config.ts`. **Update it whenever you review the content**, since readers
use it to judge how current the information is.

The medical disclaimer appears in the footer of every page via
`SiteFooter.astro`; don't remove it.
