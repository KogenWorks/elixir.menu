Feature: A living specification checked by every Build

  Scenario: The registered spec check passes the whole living specification
    Given living-spec-checked-by-every-build: a disposable copy of the checkout without build outputs
    When living-spec-checked-by-every-build: the spec check registered for every Build runs in the copy
    Then living-spec-checked-by-every-build: the registered check is an executable script that passes offline
    And living-spec-checked-by-every-build: the features hold 12 scenarios and define and tag these requirements
      | id     |
      | GUID-1 |
      | GUID-2 |
      | GUID-3 |
      | GUID-4 |
      | REPR-1 |
      | REPR-2 |
      | REPR-3 |
      | REPR-4 |
      | REPR-5 |
      | SPON-1 |
      | SPON-2 |
      | SPON-3 |
    And living-spec-checked-by-every-build: the specification holds these files
      | path                                     |
      | spec/README.md                           |
      | spec/prose/01-guide-exports.md           |
      | spec/prose/02-representations.md         |
      | spec/prose/03-sponsorship.md             |
      | spec/features/01-guide-exports.feature   |
      | spec/features/02-representations.feature |
      | spec/features/03-sponsorship.feature     |
      | spec/check.sh                            |
      | spec/ensure-build.mjs                    |
      | spec/lib/gherkin.mjs                     |
      | spec/steps.mjs                           |
      | spec/spec.test.mjs                       |

  Scenario: The registered spec check fails when a kept promise breaks
    Given living-spec-checked-by-every-build: copies of the checkout that each break one kept promise
      | requirement | file                          | text                  | replacement          |
      | GUID-4      | scripts/tag_outbound_links.py | utm_source=elixirmenu | utm_source=elsewhere |
      | REPR-3      | lib/agent-response.js         | private, no-cache     | public, max-age=60   |
      | SPON-1      | README.md                     | self-hosted           | vendor-run           |
    When living-spec-checked-by-every-build: the spec check registered for every Build runs in each broken copy
    Then living-spec-checked-by-every-build: each of those broken copies fails a test

  Scenario: The spec check stays green after legitimate content and sponsor changes
    Given living-spec-checked-by-every-build: a copy of the checkout with these legitimate changes
      | change                        |
      | one more stack recommendation |
      | one more optional tool        |
      | one more setup step           |
      | an active, named sponsor      |
    When living-spec-checked-by-every-build: the spec check registered for every Build runs in the copy
    Then living-spec-checked-by-every-build: the spec check stays green

  Scenario: The registered spec check rejects traceability gaps
    When living-spec-checked-by-every-build: the spec check registered for every Build runs with each of these traceability gaps
      | gap                                  |
      | a duplicate prose ID                 |
      | a prose ID without a scenario        |
      | an unknown requirement tag           |
      | a scenario without a requirement tag |
      | a step without a definition          |
      | step definitions left unused         |
    Then living-spec-checked-by-every-build: each of those runs fails a test

  Scenario: Build outputs are rebuilt only when missing or older than an input
    Given living-spec-checked-by-every-build: a disposable copy of the checkout with fresh build outputs
    When living-spec-checked-by-every-build: the build freshness script runs after each of these changes
      | change  | path              |
      | none    | -                 |
      | newer   | package.json      |
      | newer   | content/site.json |
      | newer   | src               |
      | newer   | scripts           |
      | newer   | scripts/build.py  |
      | missing | dist/index.html   |
      | missing | dist/_routes.json |
    Then living-spec-checked-by-every-build: the outputs are reused or rebuilt as follows
      | change  | path              | outputs |
      | none    | -                 | reused  |
      | newer   | package.json      | rebuilt |
      | newer   | content/site.json | rebuilt |
      | newer   | src               | rebuilt |
      | newer   | scripts           | reused  |
      | newer   | scripts/build.py  | rebuilt |
      | missing | dist/index.html   | rebuilt |
      | missing | dist/_routes.json | rebuilt |
    And living-spec-checked-by-every-build: a rebuild that produces no outputs runs with telemetry off and fails

  Scenario: The spec README maps the layout and explains why it has no Quint model
    Then living-spec-checked-by-every-build: "spec/README.md" states "no Quint model" and names these paths
      | path                                               |
      | spec/prose/                                        |
      | spec/features/                                     |
      | spec/check.sh                                      |
      | spec/ensure-build.mjs                              |
      | spec/lib/gherkin.mjs                               |
      | spec/steps.mjs                                     |
      | spec/spec.test.mjs                                 |
      | .kogen/models/quint-spec-replay-overhaul/model.qnt |

  Scenario: The earlier replay Intent records the project configuration with the spec check
    Then living-spec-checked-by-every-build: ".kogen/project.yaml" has SHA-256 "0c3cdb3aba3cdb359ea6518f35961a30f1e32111442f5a37c0e6c193c3399541"
    And living-spec-checked-by-every-build: removing only the spec check restores SHA-256 "bc46933d8e5ee1150e1d5b12a0186ba1248d0f356d207591ba7882bfb1f6e69f"
    And living-spec-checked-by-every-build: ".kogen/intents/replay-maintained-menu-build-model/acceptance.feature" records SHA-256 "0c3cdb3aba3cdb359ea6518f35961a30f1e32111442f5a37c0e6c193c3399541" for ".kogen/project.yaml"
