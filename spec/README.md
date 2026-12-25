# Living Specification

This directory holds the living behavioral specification for `elixir.menu`, executed on every Build by `sh spec/check.sh` via the built-in Node test runner, with no added dependencies.

## Layout

- `spec/prose/` — Behavioral requirements by domain:
  - `spec/prose/01-guide-exports.md` (`GUID-1` through `GUID-4`)
  - `spec/prose/02-representations.md` (`REPR-1` through `REPR-5`)
  - `spec/prose/03-sponsorship.md` (`SPON-1` through `SPON-3`)
- `spec/features/` — Executable Gherkin scenarios tagged with requirement IDs:
  - `spec/features/01-guide-exports.feature`
  - `spec/features/02-representations.feature`
  - `spec/features/03-sponsorship.feature`
- `spec/check.sh` — Entry point that ensures `dist/` is fresh and runs the specification suite.
- `spec/ensure-build.mjs` — Rebuilds `dist/` (clearing stale `dist/` and `.generated/` outputs) when `dist/index.html` or `dist/_routes.json` is missing or when any build input is newer than `dist/_routes.json`.
- `spec/lib/gherkin.mjs` — Zero-dependency Gherkin and prose requirement ID parser.
- `spec/steps.mjs` — Offline step bindings exercising real built outputs, tagging logic, middleware handlers, analytics gating, and preview builds.
- `spec/spec.test.mjs` — Traceability checks (unique prose IDs, complete tag coverage, unique step matches, zero unused steps) and all 12 Gherkin scenarios.

## Formal model

There is no Quint model in `spec/` for this repository: `elixir.menu` is a static guide with stateless content negotiation and no server-side state machine or multi-step protocol. Its earlier build-mode replay model remains under `.kogen/models/quint-spec-replay-overhaul/model.qnt` for `scripts/replay.mjs`.
