# Editorial Independence and Sponsorship Specification

## SPON-1: Self-hosted-first default policy and sponsor-free tool exports

Published sponsorship pages (`dist/sponsors/index.html`, `dist/sponsors.md`, and `dist/agent-content/sponsors.md`), `dist/agents.md`, and `README.md` mention the self-hosted-first default and carry the label `Paid sponsor of elixir.menu`. All curated tool exports (`app-guide`, `stack`, `runtime`, `optional` `.json`/`.md`/`.json.md`, and `setup.md`) contain no paid-sponsor label, sponsored suggestion, sponsor card, or link to the site's `/sponsors` pages, and homepage recommendation sections (`#starting-points`, `#stack`, `#runtime`, `#optional-tools`) contain no sponsor card.

## SPON-2: Visitor protections, verified contact, and prohibited claims on sponsor surfaces

`dist/sponsors/index.html`, `dist/sponsors.md`, and `dist/agent-content/sponsors.md` state disclosure, user choice, editorial independence, and export separation protections, direct sponsor inquiries to the verified `mailto:` contact from `agent-site.json`, and omit pricing or currency figures, traffic metrics, and analytics or hosting vendor names (`Plausible`, `Cloudflare`). The homepage sponsor card sits outside the recommendation sections and links to `/sponsors/` and the verified contact email.

## SPON-3: Opt-in coding-agent sponsor guidance and index separation

Coding-agent sponsor guidance on `dist/sponsors.md` says suggestions are off by default, need project opt-in, respect existing choices and ad-free requests, leave the choice with the user, and carry the `Paid sponsor of elixir.menu` label. `dist/llms.txt` lists `/sponsors/` only under `## Business information`, and `dist/agents.md` keeps sponsor mentions strictly inside `## Optional sponsor guidance` after its retrieval instructions.
