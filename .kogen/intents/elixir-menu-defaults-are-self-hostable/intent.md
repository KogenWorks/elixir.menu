# State the self-hosted-first default policy

Slug: elixir-menu-defaults-are-self-hostable
Model: not applicable — the change is static page copy, generated agent guidance text and documentation; it has no meaningful state
Acceptance:
- .kogen/intents/elixir-menu-defaults-are-self-hostable/acceptance.feature
- features/steps/elixir-menu-defaults-are-self-hostable__site.js

State the self-hosted-first policy of elixir.menu and how a paid placement for a managed service is labelled: on the sponsors page `src/pages/sponsors.astro` and so in its Markdown copy `sponsors.md`, in the generated `agents.md`, and for maintainers in `README.md`. The illustrative `Sponsored suggestion` on the sponsors page also carries `Paid sponsor of elixir.menu`, so the example shows the label a real placement would use. The page and agent sentences and their places are in Decisions.

No pick changes. The request states that no current default names a managed service: PostgreSQL with Ecto, `phx.gen.auth`, Oban, Mix releases, and Swoosh with no provider named. There is no active sponsor, and the sponsors page keeps saying so, names no real sponsor, shows no price or traffic figure and does not name Plausible or Cloudflare.

Unchanged: all recommendations in `content/`, the homepage and its illustrative sponsor card and inquiry link, the tool exports (`stack`, `optional`, `runtime`, `app-guide` and `setup` files), `package.json`, and the choice of ExAws.S3 and ReqLLM. `node tests/sponsor-guidance.mjs` passes.

`dist/agents.md` is written by `scripts/build-agent-content.py`, partly from the `agentEntry` steps of `agent-site.json`; edit those sources, not `dist/`. The homepage generator renders the `agentEntry` title and label, which stay as they are.

## Decisions
- The sponsors page and its Markdown copy sponsors.md state these sentences: "Defaults are open-source or self-hosted tools wherever a team can reasonably run them. A paid placement for a managed service is optional, labelled Paid sponsor of elixir.menu, and never replaces the default. Where self-hosting is not viable, such as payments, email relay and domain registration, any pick the guide makes is unpaid. Sponsorship never changes recommendations or rankings." (decision: D1, round 1) (evidence: src/pages/sponsors.astro; scripts/build-agent-content.py) (source: request)
- agents.md puts "Defaults are open-source or self-hosted tools wherever a team can reasonably run them." in the general guidance before its sponsor guidance section, so an agent applies it when choosing tools, puts "A paid placement for a managed service is optional, labelled Paid sponsor of elixir.menu, and never replaces the default. Where self-hosting is not viable, such as payments, email relay and domain registration, any pick the guide makes is unpaid. Sponsorship never changes recommendations or rankings." inside that section, and mentions no sponsor before it. (decision: D2, round 1) (evidence: scripts/build-agent-content.py; agent-site.json) (source: request)
- The paragraph starting "Sponsored suggestion" still comes after the independent recommendation, still says it is illustrative, optional, a placeholder and that the user keeps the choice, and now also says "Paid sponsor of elixir.menu". (decision: D3, round 1) (evidence: src/pages/sponsors.astro; tests/sponsor-guidance.mjs) (source: request)
- README.md records the same rule for maintainers and names the label "Paid sponsor of elixir.menu"; its wording there may differ from the page. (decision: D9, round 1) (evidence: README.md) (revises: D4 because the request asks the maintainer documentation to state the rule and name the label, and fixes exact wording only for the sponsors page, its Markdown copy and agents.md) (source: request)
- A paid placement never replaces the default and sponsorship never changes recommendations or rankings; "A sponsor never changes a recommendation, ranking, alternative or independent criterion." and "Independence: sponsors do not alter recommendations, alternatives, rankings or criteria." stay word for word. (decision: D5, round 1) (evidence: src/pages/sponsors.astro) (source: request)
- The tool exports, the stack, optional, runtime, app-guide and setup files, are the same as before this change and mention no sponsor. (decision: D6, round 1) (evidence: scripts/build.py; scripts/build-agent-content.py) (assumption: the pinned export hashes were taken from a build of the unchanged tree) (source: request)
- Every default pick and its order on the homepage, the homepage illustrative sponsor card with its inquiry link and all recommendations in content/ stay unchanged; the built homepage main element and the content/ recommendation files are pinned by SHA-256. (decision: D7, round 1) (evidence: scripts/build_menu.py; scripts/build.py) (assumption: the pinned homepage and content hashes were taken from a build of the unchanged tree) (source: request)
- This change adds no payment or registrar pick, leaves ExAws.S3 and ReqLLM as they are and needs no change to package.json. (decision: D8, round 1) (evidence: .kogen/project.yaml) (source: request)

## Source comparison
- Four policy sentences on the sponsors page and `sponsors.md`: D1; scenario "A reader follows the homepage to the policy on the sponsors page".
- First sentence in the general guidance of `agents.md`, other three in its sponsor guidance section, no sponsor mentioned before that section: D2; scenario "An agent reads the policy in its instructions and the exports stay as they were".
- Label on the illustrative suggestion, with its existing statements and position: D3; scenario "The illustrative suggestion carries the paid label and the homepage stays as it was".
- Maintainer documentation and label: D9; scenario "A maintainer finds the rule in the repository documentation".
- Two existing independence sentences, no active or real sponsor, no price or traffic figure, no Plausible or Cloudflare, `node tests/sponsor-guidance.mjs`: D5; first scenario.
- Tool exports unchanged and sponsor-free: D6; second scenario.
- Homepage picks and order, sponsor card, inquiry link and `content/`: D7; third scenario.
- No new payment or registrar pick, ExAws.S3 and ReqLLM left open, `package.json` unchanged: D8; omitted from change.
- Existing Intents of the sponsors page and homepage sponsorship: the change only adds text, so none of their assertions becomes false.

## Tests
- The sponsors page and `sponsors.md` state the four policy sentences and keep the independence and no-sponsor statements: acceptance.feature, first scenario (scenario)
- `agents.md` carries the first sentence in general guidance and the other three in sponsor guidance: acceptance.feature, second scenario (scenario)
- The illustrative suggestion carries the paid label: acceptance.feature, third scenario (scenario)
- `README.md` records the rule and the label: acceptance.feature, fourth scenario (scenario)
- Exports, homepage and recommendations stay unchanged: hash comparisons in acceptance.feature (scenario)
- Sponsor guidance examples still hold: `tests/sponsor-guidance.mjs` (existing)

## Feasibility
- none
