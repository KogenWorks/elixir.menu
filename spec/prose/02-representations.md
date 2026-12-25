# Representations, Discovery, and Preview Specification

## REPR-1: Generated page Markdown twins and clean extraction

Every public built HTML page (`/`, `/about/`, `/contact/`, `/privacy/`, and `/sponsors/`) has byte-identical Markdown twins at `dist/<route>.md` and `dist/agent-content/<route>.md` ending with its `Canonical page:` footer. Generated Markdown keeps every visible text run of the page `<main>` in order, and drops the markup and text of `script`, `style`, `nav`, `footer`, `button`, `svg`, `hidden`, and `aria-hidden="true"` elements.

## REPR-2: Agent instructions and discovery index

`dist/agents.md` is generated from `agent-site.json` `agentEntry`, directs agents to fetch `llms.txt` and `Accept: text/markdown` representations, states the self-hosted-first default rule before any sponsor mention, and isolates optional sponsor guidance in `## Optional sponsor guidance` pointing to `/sponsors.md`. `dist/llms.txt` lists every curated Markdown and JSON reference under `## References`, includes `## When to use` and `## Public site resources`, and separates `/sponsors/` under `## Business information`.

## REPR-3: Accept negotiation and Pages Functions middleware

`wantsMarkdown` in `lib/agent-response.js` evaluates `Accept` media types case-insensitively with `q=` weights, rejects `q=0`, and selects Markdown when its quality weight is greater than or equal to HTML/wildcard weights. `functions/_middleware.js` preserves existing `Vary` tokens while adding `Accept`, sets `Cache-Control: private, no-cache`, emits `Link` headers (`alternate`, `help`, `describedby`, `sitemap`) on `200` HTML and Markdown responses, strips conditional/range request headers downstream and stale entity validators on `200`, `404`, and `503` Markdown responses, serves `200` Markdown from `/agent-content/` with empty `HEAD` bodies, returns `404` Markdown without `Link` (and empty `HEAD` body) for missing pages, returns `503` Markdown (and empty `HEAD` body) when backing Markdown assets fail, and passes non-`GET`/`HEAD` and non-HTML responses through untouched.

## REPR-4: Public SEO metadata, sitemap, robots, security headers, routes, and analytics scoping

In public builds, `dist/index.html` emits `index,follow`, canonical URL, Open Graph and Twitter card metadata pointing to an existing `/brand/share.png`, and valid JSON-LD `@graph` (`WebPage` and `Organization`), while loading `/analytics.js` only on the homepage (never on `/about/`, `/contact/`, `/privacy/`, or `/sponsors/`). `public/analytics.js` loads Plausible only when `location.origin` matches `data-origin`, `location.pathname === '/'`, and `data-script` is under `https://plausible.io/js/`. The Content-Security-Policy keeps `default-src 'self'` and allows neither `*` nor `'unsafe-inline'` in `script-src`. `dist/sitemap.xml` lists every public route once without `404.html`; `dist/robots.txt` allows `/` and points to `https://elixir.menu/sitemap.xml`. `dist/_headers` includes security headers, MIME types, and canonical `Link` rules for each page and its two Markdown copies, within 100 rules; `dist/_routes.json` includes `/*` while excluding static asset patterns.

## REPR-5: Preview build mode suppresses indexing, sitemap, and analytics

Building with `SITE_MODE=preview` writes `Disallow: /` in `dist/robots.txt`, removes any stale `public/sitemap.xml` and `dist/sitemap.xml`, marks `dist/index.html` `noindex,nofollow`, omits canonical, `og:url`, JSON-LD, and `/analytics.js` from `dist/index.html`, and keeps curated exports (`app-guide`, `stack`, `runtime`, `optional`, `agents.md`, `llms.txt`, and `sponsors.md`) byte-identical to the public build.
