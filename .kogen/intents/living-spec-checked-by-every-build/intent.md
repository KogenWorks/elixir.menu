# Add a living spec checked by every Build

Slug: living-spec-checked-by-every-build
Model: not applicable — the change adds a specification and a check for a static guide and has no meaningful state
Acceptance:
- .kogen/intents/living-spec-checked-by-every-build/acceptance.feature
- features/steps/living-spec-checked-by-every-build__spec.js
- features/steps/living-spec-checked-by-every-build__offline/guard.cjs

Earlier Intent scenarios are not run again on later Builds, and the repository has no `spec/` directory and no `spec` check. Add a living behavioral specification under `spec/` that every Build runs through a configured check named `spec`.

A ready source for the change is the single commit on branch `lab/living-spec` of this repository (`origin`). Fetch that branch and apply its commit to the working tree, uncommitted. The commit is a convenience for the Build: the delivered tree is judged against Required content below and the acceptance, all readable from the checkout. The two `.kogen/` edits are delivered as the exact bytes recorded in `.kogen/intents/living-spec-checked-by-every-build/protected-changes.json` (entries of `path`, `before`, `after`).

## Required content

- `spec/README.md` maps the layout and states that there is no Quint model in `spec/` (the words `no Quint model`): a static guide with stateless negotiation and no server-side state machine or multi-step protocol. The earlier replay model stays at `.kogen/models/quint-spec-replay-overhaul/model.qnt`.
- Prose in `spec/prose/`: `01-guide-exports.md` defines `GUID-1`..`GUID-4`, `02-representations.md` defines `REPR-1`..`REPR-5`, `03-sponsorship.md` defines `SPON-1`..`SPON-3`.
- Features in `spec/features/` (`01-guide-exports.feature`, `02-representations.feature`, `03-sponsorship.feature`) cover every ID with lasting, falsifiable promises: no pinned counts, hashes, placeholder sponsor names or active-sponsor state, so the check stays green when content gains entries or a named sponsor becomes active.
- `GUID-1`..`GUID-4`: JSON exports match content owners apart from source tags; `.json.md` twins match `.md` exports, which name every entry; `dist/setup.md` parity; homepage paths (`web-project` first, none open), every group and entry, stack count, authored `#quality` checks, agent links; `/about/`, `/contact/`, `/privacy/`, `/sponsors/` metadata and footer; noindex `dist/404.html` without analytics or Markdown twins; outbound `utm_source` tagging (an authored one is kept), HTML/Markdown link parity, direct `scripts/tag_outbound_links.py` checks.
- `REPR-1`..`REPR-5`: matching root and `agent-content/` Markdown twins with canonical footers that keep visible page text in order and drop script, style, nav, footer, button, svg, hidden and aria-hidden content (synthetic fixture via `scripts/build-agent-content.py`); `dist/agents.md` and `dist/llms.txt` (`whenToUse`, separate business info); `wantsMarkdown` and `functions/_middleware.js` `Vary`, `Cache-Control`, `Link` (`200`), stripped validators and empty `HEAD` (`200`/`404`/`503`), `404` without `Link`, passthrough; homepage SEO, share image, JSON-LD, apex-root analytics gating, sitemap of every built page, robots, `_headers` (rule limit, security, CSP, canonical `Link` rules), `_routes.json`; disposable `SITE_MODE=preview` build without indexing, canonical, JSON-LD, analytics or stale sitemaps, with identical curated exports.
- `SPON-1`..`SPON-3`: self-hosted default and `Paid sponsor of elixir.menu` label on sponsor surfaces, `dist/agents.md` and `README.md`; sponsor-free exports and recommendation sections; visitor protections, verified `mailto:` contact, no pricing, traffic or vendor names, sponsor card after `#optional-tools`; opt-in, off-by-default agent guidance; sponsor mentions isolated in the indexes.
- Runners: `spec/check.sh` (mode 0755), `spec/ensure-build.mjs`, `spec/lib/gherkin.mjs`, `spec/steps.mjs`, `spec/spec.test.mjs`, using Node's test runner.
- `spec/ensure-build.mjs` clears `dist/` and `.generated/` and rebuilds with telemetry off when `dist/index.html` or `dist/_routes.json` is missing or any build input (including package.json and dir mtimes outside `scripts/`) is newer than `dist/_routes.json`, failing if either is missing afterward.
- `spec/spec.test.mjs` checks unique prose IDs, scenario and requirement tag coverage, unique step matches, zero unused steps, and all 12 scenarios offline.
- `.kogen/project.yaml` stays byte for byte except for these lines inserted after the `build` check, which changes its SHA-256 from `bc46933d8e5ee1150e1d5b12a0186ba1248d0f356d207591ba7882bfb1f6e69f` to `0c3cdb3aba3cdb359ea6518f35961a30f1e32111442f5a37c0e6c193c3399541`:

```yaml
    - name: spec
      run: 'sh spec/check.sh'
```

- `.kogen/intents/replay-maintained-menu-build-model/acceptance.feature` (earlier Intent `replay-maintained-menu-build-model`) changes only that one SHA-256.

Unchanged: exports, pages, outbound attribution, preview builds, middleware responses and sponsorship boundaries. `package.json`, `package-lock.json`, existing files under `features/steps` and product source files do not change. Other content of earlier Intents is history, and the `build` check stays green.

The request's acceptance commands each exit 0 after the change:

- `test -x spec/check.sh && sh spec/check.sh`
- `grep -q 'no Quint model' spec/README.md`
- `grep -A1 'name: spec' .kogen/project.yaml | grep -q 'sh spec/check.sh'`
- `grep -q 0c3cdb3aba3cdb359ea6518f35961a30f1e32111442f5a37c0e6c193c3399541 .kogen/intents/replay-maintained-menu-build-model/acceptance.feature`

## Decisions
- Build the change by applying the `lab/living-spec` commit uncommitted; the result is judged by Required content and the acceptance. (assumption: the Build host can fetch `lab/living-spec` from origin) (source: request)
- No new dependencies; no comments, docstrings or TODOs in code. (evidence: package.json) (source: request)
- `.kogen/project.yaml` and the earlier replay acceptance feature change only through `protected-changes.json`. (evidence: .kogen/project.yaml; .kogen/intents/replay-maintained-menu-build-model/acceptance.feature) (source: request)
- Verify that `package.json`, `package-lock.json`, existing step files and product sources are unchanged with `git diff` against base `15f73e08dfcdd532caea4ed2f13d1215fa7a7124`, not with typed hashes. (source: request)
- `spec/spec.test.mjs` checks unique step matches. Adding a second matching definition would depend on the shape of `spec/steps.mjs`, which the request leaves open, so rejection of an ambiguous step needs human evaluation by reading `spec/spec.test.mjs`; no scenario claims it. (source: request)

## Source comparison
- Addressed: every need and acceptance command of the request, in Required content and the acceptance feature. Nothing is omitted, conflicting or superseded.
- "Apply the commit with `.kogen/project.yaml` and the earlier feature via `protected-changes.json`": the recorded bytes make exactly the two edits listed in Required content.
- Unchanged behaviour is covered by the configured `build` check and by the spec scenarios, which run against the unchanged product sources.

## Proof size
No existing step observes a configured check or `spec/`, so one step file is added. It works only on disposable copies, breaking a promise, changing content or adding a traceability gap there and running the registered check. `guard.cjs` is a few lines preloaded into the check's Node processes to refuse non-local connections, which is what makes "offline" observable.

## Tests
- The registered spec check runs the whole specification offline: registered check scenario in acceptance.feature (scenario)
- The specification fails when a kept promise breaks: broken promise scenario for one promise of each domain (scenario)
- Legitimate content and sponsor changes keep the specification green: legitimate changes scenario (scenario)
- Duplicate or uncovered IDs, unknown or missing requirement tags, undefined steps and unused steps fail the check: traceability gaps scenario (integration)
- Stale or missing build outputs are rebuilt and fresh ones reused: freshness scenario (integration)
- The README explains the layout and the missing Quint model: README scenario (integration)
- The earlier replay Intent records the new configuration hash: recorded hash scenario (regression)
- The site build stays green: configured build check (existing)

## Feasibility
- In a scratch clone of the lab commit, `sh spec/check.sh` passed 16 tests (4 traceability, 12 scenarios) with exit 0, including the first build.
- The acceptance feature and step file passed all 7 scenarios in a scratch clone of the lab commit, the slowest step taking under 50 s on a loaded host, and failed all 7 in a scratch clone of the base commit, each at a Then step.
- The offline guard refused connections to an external host from `net` and `fetch` and allowed a loopback connection.
