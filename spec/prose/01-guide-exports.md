# Guide Content and Exports Specification

## GUID-1: Curated export parity with authored sources

Built structured exports under `dist/` agree with their authored sources under `content/`:
- `dist/app-guide.json`, `dist/stack.json`, `dist/runtime.json` (with `pipelines` resolved from `content/optional.json` via `pipeline_ids`), and `dist/optional.json` match their `content/` owners once outbound `utm_source=elixirmenu` query tags are stripped.
- Each structured JSON export has a matching `.json.md` twin identical to its curated `.md` export (`app-guide`, `stack`, `runtime`, and `optional`).
- Each curated `.md` export names every entry of its `content/` owner (application path names and tool names).
- `dist/setup.md` includes every setup step title and command from `content/setup.json`.

## GUID-2: Homepage composition from shared content owners

`dist/index.html` is composed from the shared `content/` owners:
- Every application path in `content/app-types.json` is rendered inside `#starting-points`, with `web-project` first and no `<details class="application-path">` forced open.
- Every group (with a heading) and recommendation in `content/stack.json`, `content/runtime.json` (including pipeline references and notes), `content/optional.json` (including specialist tracks), and `content/setup.json` is rendered on the homepage with the displayed stack recommendation count matching `content/stack.json`.
- Shared quality checks show the authored title, body and source labels, and the homepage links to `/agents.md`, `/llms.txt`, `/app-guide.md`, `/stack.md`, `/runtime.md`, `/optional.md`, and `/setup.md`.

## GUID-3: Information pages, shared footer, and noindex 404

Public information pages (`/about/`, `/contact/`, `/privacy/`, and `/sponsors/`) publish a non-empty `<h1>`, `<title>`, `<meta name="description">`, `<link rel="canonical">` matching their route under `content/site.json` origin, and shared footer links to `/about/`, `/contact/`, `/privacy/`, `/sponsors/`, the JSON exports, the source repository, `/LICENSE`, and the verified contact `mailto:` address from `agent-site.json`. `dist/404.html` carries `noindex` robots metadata, no analytics script, and a return link to `/`, and produces no `dist/404.md` or `dist/agent-content/404.md`.

## GUID-4: Outbound link attribution and exceptions

Every outbound HTTP(S) link across published HTML anchors, JSON whole-URL non-identifier values, Markdown prose links, and text exports carries `utm_source=elixirmenu` inserted before any URL fragment while preserving existing queries and fragments. Each built page and its Markdown copies publish matching tagged tool links. Publisher domains and trees, policy pages, license files, standards/regulator/survey hosts, local/example hosts, URLs authored with their own `utm_source`, JSON identifier keys (`$schema`, `$id`, `@id`, `@context`, `sameAs`), and fenced or inline code blocks remain untouched.
