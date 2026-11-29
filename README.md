# Pelvic Organ Prolapse Support Society

An accessibility first information site for women with pelvic organ
prolapse, and the front door to the society's private Facebook group of more
than 3,000 members. Built with [Astro](https://astro.build) and deployed as
static files to GitHub Pages (and Netlify, once connected).

Live: https://ssivasa10033.github.io/Pelvic-Organ-Prolapse-Society-Website/

## Getting started

Requires Node 22.23.4 or newer (see `.nvmrc`).

```bash
npm install
npm run dev       # http://localhost:4321
npm run verify    # types, formatting, build, link check, tests
```

## Before launch

1. Set `ADMIN_EMAIL` in [`src/config.ts`](src/config.ts). Until then, email
   links are hidden.
2. In Netlify, add an email notification for the `contact` form under
   **Site configuration, Forms, Form notifications**.

Everything else you might want to change (site name, navigation, Facebook
group, content review date) is also in `src/config.ts`.

## Deploying

- **Netlify:** every push to `main` deploys, using `netlify.toml`.
- **GitHub Pages:** `.github/workflows/deploy.yml` publishes from `main` at
  `/Pelvic-Organ-Prolapse-Society-Website/`. Run `npm run verify:pages` to
  check that build locally.

Internal links must use `url()` from [`src/lib/url.ts`](src/lib/url.ts) so
they work under the Pages subpath.

## Content rules

- Update `LAST_REVIEWED` in `src/config.ts` whenever medical content is
  reviewed.
- Keep the medical disclaimer in the footer.
- The symptom self check must never store or send answers.
- No em or en dashes in body copy.
