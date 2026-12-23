# Axons

**A production-minded Next.js 16 base for niche SEO sites with a light AI layer.**

Axons is the starting point for small, fast, multilingual sites that rank on search engines and
add a focused AI feature (a greeting, a correction, a rewrite) without turning into an AI
platform. Clone it, rewrite the identity, delete the demo, ship.

**Live preview:** [axons-preview.netlify.app](https://axons-preview.netlify.app/) ·
**License:** [AGPL-3.0-only](LICENSE) (commercial license on request)

> Status: work in progress. The preview validates the architecture end to end; it is not yet a
> stable production release.

## What you get

- **SEO first.** Localized URLs per language (`/de/artikel/…`), canonical and hreflang on every
  page, JSON-LD, a sitemap dated from real content, generated social images (og:image, Twitter
  card), real HTTP 404s, and pages readable without JavaScript.
- **Six languages.** `next-intl` with French, English, Spanish, German, Italian and Portuguese,
  translated slugs, and a per-site choice of served locales.
- **Light, safe AI.** One server route (`/api/run`) composes a prompt with a declared agent and an
  optional skill, read from plain Markdown files. The OpenRouter key never reaches the browser,
  every call needs a declared agent (no open relay), and a daily quota per visitor is enforced
  in the browser and on the server (Netlify Blobs), with a burst limit and refunds on failed
  replies. Without a key, the whole AI layer switches off.
- **Markdown collections.** Articles (or any collection) as one Markdown file per language, with
  listings, pagination, "New" / archive badges, a home "latest" block and optional comments
  behind consent.
- **Accessible.** axe-core checks (WCAG 2.1 A + AA) on every page type, in both themes and two
  languages; skip link, landmarks, keyboard-only flows, reduced motion.
- **Verified.** ~930 Vitest unit tests with 100% coverage enforced on pure logic, 22 Playwright
  end-to-end specs (no-JS, slow JS, HTTP status, theme flash, accessibility), 21 Storybook
  stories, and a CI that runs it all on every pull request.
- **Clean boundaries.** Material UI 9 stays behind a neutral component API, AI logic lives in
  `lib/ai/`, model-facing content in `capabilities/`, copy in `messages/`. Coding-agent rules live
  in `AGENTS.md` and `docs/`, loaded on demand.

**Stack:** Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Material UI 9 ·
next-intl 4 · Vercel AI SDK + OpenRouter · Vitest · Playwright · Storybook 10 · Node 24 ·
Netlify (OpenNext adapter).

## Quick start

Prerequisites: Node.js 24+, npm, and an OpenRouter API key if you want the AI layer.

```bash
git clone https://github.com/YoannB/axons.git
cd axons
npm ci
cp .env.example .env.local     # PowerShell: Copy-Item .env.example .env.local
npm run dev                    # http://localhost:3000
```

Then fill `.env.local` (see below). Never commit it, and never commit real values in
`.env.example`. End-to-end tests also need the browsers once: `npx playwright install`.

## Scripts

| Script                    | What it does                                                               |
| ------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`             | Development server (Turbopack)                                             |
| `npm run build` / `start` | Production build / serve it                                                |
| `npm run typecheck`       | `tsc --noEmit`                                                             |
| `npm run lint`            | ESLint                                                                     |
| `npm run format`          | Prettier (`format:check` to verify only)                                   |
| `npm run test`            | Vitest unit tests with coverage thresholds (`test:watch` without coverage) |
| `npm run test:e2e`        | Playwright end-to-end tests                                                |
| `npm run storybook`       | Storybook (`storybook:build` for the static build)                         |

Definition of done (also run by CI on every pull request):

```bash
npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build && npm run test:e2e && npm run storybook:build
```

## Environment variables

Server-only (never prefixed `NEXT_PUBLIC_`, never inlined in the browser bundle):

| Variable                   | Required          | Purpose                                                                                                             |
| -------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| `OPENROUTER_API_KEY`       | Yes for AI        | OpenRouter key. Empty = the AI layer is off. Read at build time too: on Netlify scope it to Builds and Functions.   |
| `OPENROUTER_MODEL`         | No                | Site default model id (default `openrouter/free`) for every agent/skill without `model:`.                           |
| `AI_QUOTA_SECRET`          | Yes in production | HMAC secret (>= 32 chars) hashing visitor IPs in the server quota.                                                  |
| `AI_GLOBAL_DAILY_CAP`      | No                | AI calls per day across all visitors (default `1000`).                                                              |
| `AI_RATE_PER_MIN`          | No                | Burst limit per IP and minute (default `2`).                                                                        |
| `AI_QUOTA_FAIL_MODE`       | No                | `closed` (default: `503` when the quota store is down in production) or `open`.                                     |
| `FRAME_ANCESTORS`          | No                | Extra origins allowed to embed the site in an iframe. Empty = same origin only.                                     |
| `GOOGLE_SITE_VERIFICATION` | No                | Google Search Console token (the `content` of the HTML tag; not a secret). Empty = no tag. Redeploy after a change. |
| `OPENROUTER_BASE_URL`      | Tests only        | Points the server at the E2E fake provider. Never set it in a deployment.                                           |

Public (inlined by Next.js):

| Variable                            | Purpose                                                                                                     |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`              | Canonical site URL (metadata, sitemap, social images).                                                      |
| `NEXT_PUBLIC_LOCALES`               | Served locales, a subset of `fr,en,es,de,it,pt`. Empty = all six.                                           |
| `NEXT_PUBLIC_DEFAULT_LOCALE`        | Default locale (`en` when served). Must be a served locale.                                                 |
| `NEXT_PUBLIC_AI_DAILY_LIMIT`        | Daily AI calls per visitor (browser and server). `0` or empty hides the AI.                                 |
| `NEXT_PUBLIC_AI_QUOTA_TZ`           | IANA time zone where the AI day starts (e.g. `Europe/Paris`). Empty = UTC.                                  |
| `NEXT_PUBLIC_ADVERTISING_LAYOUT`    | `true` = site designed for ads (ad rails and slots). Empty or `false` = no ad space (width: `PAGE_WIDTH`).  |
| `NEXT_PUBLIC_ADVERTISING_CLIENT_ID` | Ad network client id. Ads enter the cookie banner and legal pages only with the layout and this id.         |
| `NEXT_PUBLIC_GTM_ID`                | Google Tag Manager id. Empty = not loaded. The cookie banner exists only with GTM, ads or comments enabled. |

Legal publisher information (server-side, shown on the legal pages, not secrets):
`LEGAL_EDITOR_NAME`, `LEGAL_EDITOR_TRADE_NAME`, `LEGAL_EDITOR_SIREN`, `LEGAL_EDITOR_APE_CODE`,
`LEGAL_EDITOR_ADDRESS`, `LEGAL_EDITOR_ADDRESS_KIND` (`street` or `city`),
`LEGAL_PUBLICATION_DIRECTOR`, `LEGAL_CONTACT_EMAIL`, `LEGAL_ACTIVITY_DECLARED_DATE` (`YYYY-MM-DD`).
How they are processed: `docs/i18n.md` → Legal publisher variables.

The AI layer is on only when `OPENROUTER_API_KEY` is present at build time and
`NEXT_PUBLIC_AI_DAILY_LIMIT` is above 0. The server quota is not a spending guarantee: set a
credit limit on the OpenRouter key itself.

## Deploy on Netlify

Axons targets Netlify with the managed Next.js/OpenNext adapter: connect the repository, let
Netlify detect Next.js, set the environment variables, deploy a preview, then check the AI route,
localized pages, metadata, sitemap and theme on it before promoting to production
(post-deploy check: `docs/ai-capabilities.md`). A local `next dev` does not validate function
limits, production variables or platform caching. Do not pin the adapter without a documented
reason, and verify the OpenRouter model id at deploy time. Locale routing runs through a root
`middleware.ts` because the adapter does not support the `proxy.ts` convention yet: the
deprecation warning at build time is expected (`docs/architecture.md`).

## Create a site from Axons

A site is a **clone** of Axons that keeps it as its `upstream` remote: it rewrites the identity
files in place, deletes the demo, and merges Axons releases deliberately. There is no extension
layer: the site is one plain Next.js app.

**1. Clone, with Axons as `upstream`**

```bash
git clone https://github.com/YoannB/axons.git my-site
cd my-site
git remote rename origin upstream
git config remote.upstream.tagOpt --no-tags
git remote add origin https://github.com/<you>/my-site.git
git push -u origin main
```

`tagOpt --no-tags` keeps the Axons tags out of the site: each Axons release is fetched on its own,
under `axons/` (step 4). Never run `git push --tags`; push the site's own tags by name. A site that
already imported Axons tags can delete them locally (`git tag -d <tag>`) after comparing with
`git ls-remote --tags upstream`, since the site's own tags may share names.

**2. Rewrite the identity files**

| File                                                         | What to rewrite                                                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `constants/site.ts`                                          | name, titles, URLs, chrome switches, MUI `PALETTE`, `NAV`, collections, comments, `SPLASH`, `OG_PAGES`… |
| `constants/built-with.ts`                                    | the sites and filters of the "Built with" page (empty = no page)                                        |
| `messages/<locale>.json` (every served locale)               | all the copy: home, navigation, metadata, FAQ, legal pages                                              |
| `i18n/locales.ts`, `i18n/pathnames.ts`                       | supported locales, the site's localized routes                                                          |
| `components/home/*`                                          | the home body and its sections                                                                          |
| `components/ui/Logo.tsx`                                     | the logo (keep its SVG ids built from `useId`, keep it animated or decide it: `docs/seo-layout.md`)     |
| `styles/tokens.css`                                          | colour tokens, in step with `PALETTE`                                                                   |
| `app/icon.svg`, `components/og/OgImage.tsx`                  | favicon, social image drawing and colours                                                               |
| `capabilities/agents/`, `capabilities/skills/`               | the demo `hello` agent and any skill                                                                    |
| `README.md`, `package.json`, `LICENSE`, `AGENTS.md` (line 1) | the project's own description, metadata and license                                                     |

**3. Delete the Axons demo:** the sites of `constants/built-with.ts` (`BUILT_WITH = []` turns the page
off) and `public/built-with/`, `content/articles/writing-articles/`,
`content/articles/architecture-tour/` and `public/articles/` (or `ARTICLES_ENABLED = false`), the
demo expectations in `tests/e2e/articles.spec.ts` and `tests/e2e/comments.spec.ts`, `mockups/`,
and `capabilities/agents/json-demo.md` with `tests/e2e/api-run-output.spec.ts` (unless the site
keeps an `output: json` agent). Then `git grep -i axons` should only find what the site
keeps, including `lib/axons.ts`: it records the Axons version the site runs, never edit it.

**4. Merge an Axons update.** Releases are tagged `vX.Y.Z`; their notes list what changed and how
to migrate. Take one on a branch:

```bash
git checkout -b chore/upstream-vX.Y.Z
git fetch --no-tags upstream "refs/tags/vX.Y.Z:refs/tags/axons/vX.Y.Z"
git merge axons/vX.Y.Z
```

The merge updates `lib/axons.ts`, the Axons version the site runs (also shown by `/version.json`):
never edit it by hand; the site's own version stays in its `package.json`.

Resolve each conflict on purpose: for **identity** files keep the site's version and port by hand
any new key or constant the release added (e.g. a message key in every locale); for the
**engine** take the Axons change, keeping the site's version only where it deliberately differs
(say why in the merge commit). Then run the definition of done, open a pull request on the site's
repository and check the deploy preview before merging.

## Working with a coding agent

Point the agent at `AGENTS.md` first: it is the only always-loaded file and routes each task to
one document under `docs/`. Ask it to read before editing, keep the boundaries (no `@mui/*`
outside `components/ui/material/`, no hard-coded labels, AI logic in `lib/ai/`), and run the
definition of done after each step.

## Documentation

| Topic                                                                  | Document                                             |
| ---------------------------------------------------------------------- | ---------------------------------------------------- |
| Rules router for coding agents                                         | [`AGENTS.md`](AGENTS.md)                             |
| Repository layout, root vs segment, security headers, site identity    | [`docs/architecture.md`](docs/architecture.md)       |
| AI: agents, skills, `/api/run`, quota, rate limit, deploy checks       | [`docs/ai-capabilities.md`](docs/ai-capabilities.md) |
| Markdown collections, pagination, badges, SEO, comments                | [`docs/articles.md`](docs/articles.md)               |
| Locales, localized URLs, messages, legal variables                     | [`docs/i18n.md`](docs/i18n.md)                       |
| Layout, splash, video, social images, accessibility, design references | [`docs/seo-layout.md`](docs/seo-layout.md)           |
| React state, effects, hydration, theme persistence                     | [`docs/react-effects.md`](docs/react-effects.md)     |
| Material UI adapter and theme                                          | [`docs/ui-material.md`](docs/ui-material.md)         |
| Global CSS map and cascade                                             | [`docs/styles.md`](docs/styles.md)                   |
| Text diff and similarity kit                                           | [`docs/text-tools.md`](docs/text-tools.md)           |
| Tests, coverage thresholds, CI, npm audit, Lighthouse budget           | [`docs/testing.md`](docs/testing.md)                 |
| Storybook                                                              | [`docs/storybook.md`](docs/storybook.md)             |

## License

Copyright (C) 2026 Yoann Barbier. Axons is free software under the **GNU Affero General Public
License v3.0 only** ([`LICENSE`](LICENSE)). You may use, modify and redistribute it, commercially
too; if you distribute a modified version or **run it as a network service** (a public website,
a SaaS), you must publish its complete source under the same license and keep the notices. No
warranty. This summary is informative; the `LICENSE` file is the binding text.

If the AGPL does not fit your project (e.g. a closed-source product), a commercial license can be
discussed, and if you need an expert to build your next SEO and AI application on this
architecture, reach out through the [GitHub profile](https://github.com/YoannB).

Built with Next.js, React, TypeScript, Material UI, next-intl, the Vercel AI SDK, OpenRouter,
Vitest, Playwright, Storybook and Netlify.
