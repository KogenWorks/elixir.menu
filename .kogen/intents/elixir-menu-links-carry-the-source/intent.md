# Tag every outbound product link with its source

Slug: elixir-menu-links-carry-the-source
Model: not applicable — the change is a deterministic rewrite of static build output with no state
Acceptance:
- .kogen/intents/elixir-menu-links-carry-the-source/acceptance.feature
- features/steps/elixir-menu-links-carry-the-source__site.js

A tool's maker must be able to verify referral clicks from elixir.menu in their own analytics. On a fresh production build every outbound product link in the published site carries `utm_source=elixirmenu`; no `utm_` parameter is published today.

The renderers `scripts/build.py`, `build_reference.py`, `build_app_types.py`, `build_optional.py` and `build_runtime.py` build pages from the JSON under `content/`, and `content/menu.html`, `content/reference.html`, `content/app-types.html` and the footer hold hand-written links. One shared rule applied to all of them, for example over the build output, is enough. Stored source data may keep clean addresses.

## Which addresses

Tagged: every absolute http or https link that leaves elixir.menu. Documentation, package and source-repository pages count as product links. The Markdown, text and JSON exports are included.

Not tagged:
- the publisher's sites: the hosts `stack.menu`, `elixir.menu`, `kogen.dev`, `optimum.ba`, `almirsarajcic.com` and `phx.tools`, and addresses under `github.com/KogenWorks`, `github.com/optimumBA`, `x.com/optimumBA` and `www.linkedin.com/company/optimum-tech-llc`
- legal pages: `www.cloudflare.com/privacypolicy/`, `plausible.io/data-policy`, `scripts.sil.org`, and licence files (a last path segment containing LICENSE)
- standards and regulators: `html.spec.whatwg.org`, `fetch.spec.whatwg.org`, `www.w3.org`, `schema.org`, `json-schema.org`, `www.sitemaps.org` and `www.ftc.gov`
- survey citations: `elixir-hub.com`
- local and example hosts: `localhost`, `127.0.0.1`, `example.com`
- addresses inside code blocks, inline code, commands and setup snippets
- addresses that identify rather than link: canonical and alternate tags, structured data, JSON `$schema`, `$id`, `@id`, `@context` and `sameAs`, script and asset sources

Where an address is a link:
- HTML: the target of an anchor.
- Markdown and text: a link target or a bare address in prose.
- JSON: a string that is a whole address. Addresses inside longer text or commands stay as they are.
- The `.json.md` copies that wrap JSON in a fenced block follow the JSON rule, not the code-block exception.

The address itself:
- add only `utm_source`; no medium, campaign or content parameter
- keep any existing query string and join with `&`
- keep the fragment, after the query
- a link that already has `utm_source` stays byte for byte as it is
- visible link text does not change; where the text is the address itself, the target carries the parameter
- `rel` and `target` attributes do not change

The HTML pages and their Markdown copies give the same tool link the same address.

## Build scope

Add the shared rule and update the export comparisons of `scripts/replay.mjs`, so that the replay still passes. `package.json` is protected and needs no change. No sponsor link exists today and none is added.

The request names the `export-baseline.json` files of two earlier sponsorship Intents and the step files `elixir-menu-sponsors-page-20261121__site.js` and `elixir-menu-homepage-agent-sponsorship-20261201__site.js` in `features/steps`. No current check runs them. This change alters the pinned bytes on purpose and edits none of them.

## Decisions
- Every outbound product link that elixir.menu publishes carries `utm_source=elixirmenu`, for sponsors and non-sponsors: every absolute http or https link that leaves elixir.menu, in built HTML, published Markdown and text, and published JSON, except the exception list. A check decides each address from that rule alone, and a new exception means a new entry in the list (decision: D1, round 1) (evidence: scripts/build.py; scripts/build-agent-content.py) (source: request)
- Published files are every .html, .md, .txt and .json file of dist plus LICENSE and NOTICE; the Rethink Sans repository address in brand/fonts/OFL.txt is a source-repository page and is tagged (decision: D4, round 1) (evidence: assets/brand/fonts/OFL.txt; NOTICE; LICENSE) (assumption: confirm that the copyright line of the served font licence may gain the parameter) (source: request)
- Only `utm_source` is added, with no medium, campaign or content parameter; an existing query string is kept and joined with `&`, the fragment stays after the query, a link that already has `utm_source` stays byte for byte, and visible link text, `rel` and `target` do not change. No excepted address, code block, command, link host, path, query or fragment changes, and no link is added or removed (decision: D5, round 1) (evidence: scripts/build-agent-content.py) (source: request)
- Every run of `npm run build` applies the rule, preview mode included, with no setting or flag (decision: D6, round 1) (evidence: scripts/build.py) (source: request)
- scripts/replay.mjs compares published JSON and Markdown exports with their owners after taking the added `utm_source=elixirmenu` back out, and stays as strict in every other respect (decision: D7, round 1) (evidence: scripts/replay.mjs; README.md) (source: request)
- No earlier Intent, baseline or step is edited, including elixir-menu-defaults-are-self-hostable, which also pins export and homepage hashes; no configured check runs them, and the comparison with the unchanged build replaces that guarantee (decision: D8, round 1) (evidence: .kogen/project.yaml) (assumption: confirm that leaving the old Intents unedited also covers elixir-menu-defaults-are-self-hostable) (source: request)
- Recommendations, picks, order, text and the illustrative sponsor preview stay unchanged; no sponsor is added, no sponsor link is invented and the exports still contain no mention of a sponsor (decision: D9, round 1) (evidence: scripts/build_menu.py; content/menu.html) (source: request)
- A licence file is a last path segment containing LICENSE as the request writes it, so `http://www.apache.org/licenses/` in the served LICENSE copy is not excepted and carries the parameter; listed hosts are matched exactly and listed path entries cover the address and everything under it by whole path segments (decision: D10, round 1) (evidence: LICENSE) (assumption: confirm that the Apache licence address in the served LICENSE copy may gain the parameter; the repository LICENSE file itself is not edited) (revises: D3 because the contract check found that matching LICENSE without regard to case is stated by no source) (source: request)
- One shared rule applied to all of the published files, for example over the build output, is enough; stored source data may keep clean addresses, and package.json is protected and needs no change (decision: D11, round 1) (evidence: package.json; scripts/build-agent-content.py) (revises: D2 because the contract check found that D2 fixed where the rule runs, which the request leaves open) (source: request)

## Source comparison
- Parameter on every outbound product link, sponsors or not: D1; first scenario, HTML and export walks.
- Exception list, link positions per format and `.json.md` rule: "Which addresses", D4, D10; both scenarios.
- Address rule, unchanged text, `rel` and `target`: D5; second scenario.
- Same address in HTML and Markdown: first scenario.
- Fixture with query and fragment: second scenario.
- Comparison with the unchanged build: first scenario, per-file SHA-256 taken from a build of the unchanged tree.
- Recommendations, sponsor preview and sponsor-free exports: D9; the same comparison.
- Earlier pinned hashes: D8; superseded by the comparison.

## Proof size
The feature file is larger than the change because the request's last acceptance line needs a recorded value for every published file of the unchanged build, and each exception needs one fixture address. No existing step observes published links.

## Tests
- every anchor of every built page carries the source once unless excepted: acceptance.feature, first scenario (scenario)
- every Markdown, text and JSON address follows the same rule and matches its page: acceptance.feature, first scenario (scenario)
- nothing but the added parameter differs from the unchanged build: acceptance.feature, first scenario (scenario)
- query, fragment, existing source, visible text, code, commands, JSON identifiers, fenced JSON copies and exceptions behave as stated: acceptance.feature, second scenario (scenario)
- the maintained build replay still passes: scripts/replay.mjs run by acceptance.feature, first scenario (regression)
- none: no record-count scenario applies; the rewrite reads and writes only local build files and calls no data store or external service

## Feasibility
- none
