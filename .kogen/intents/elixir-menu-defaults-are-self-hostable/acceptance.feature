Feature: Self-hosted-first defaults and the paid sponsor label
  This feature checks that the sponsors page, the agent instructions and the maintainer
  documentation state the policy, while the recommendations and tool exports stay as they were.

  Background:
    Given elixir-menu-defaults-are-self-hostable: the site has been built once

  Scenario: A reader follows the homepage to the policy on the sponsors page
    Then elixir-menu-defaults-are-self-hostable: the sponsors page and "sponsors.md" say no sponsor is active, name no real sponsor, show no price or traffic figure and name neither Plausible nor Cloudflare
    And elixir-menu-defaults-are-self-hostable: the command "node tests/sponsor-guidance.mjs" passes
    And elixir-menu-defaults-are-self-hostable: the sponsors page and "sponsors.md" still contain these independence sentences
      | sentence |
      | A sponsor never changes a recommendation, ranking, alternative or independent criterion. |
      | Independence: sponsors do not alter recommendations, alternatives, rankings or criteria. |
    Then elixir-menu-defaults-are-self-hostable: the sponsors page reached from the homepage and "sponsors.md" each contain these sentences
      | sentence |
      | Defaults are open-source or self-hosted tools wherever a team can reasonably run them. |
      | A paid placement for a managed service is optional, labelled Paid sponsor of elixir.menu, and never replaces the default. |
      | Where self-hosting is not viable, such as payments, email relay and domain registration, any pick the guide makes is unpaid. |
      | Sponsorship never changes recommendations or rankings. |

  Scenario: An agent reads the policy in its instructions and the exports stay as they were
    Then elixir-menu-defaults-are-self-hostable: these tool exports are unchanged and mention no sponsor
      | file              | sha256                                                           |
      | stack.json        | b5b0d46fceaefa9502b7b14fa98678f8b3bbc22b97ffa6b92156a12d5cec4d83 |
      | stack.md          | 4435479532f1de73d3961cc30faa66ddaec07ab2639531626e1be3aceb01da55 |
      | stack.json.md     | 4435479532f1de73d3961cc30faa66ddaec07ab2639531626e1be3aceb01da55 |
      | optional.json     | e356d53289a7836d5fe1da9f8ef76e5feee49e24b1c669124b9f12cdebafd8bb |
      | optional.md       | ac22a9adbe4a0c43049dd0926dc755113052dea74fe688bb6fa96c44b5d1ae66 |
      | optional.json.md  | ac22a9adbe4a0c43049dd0926dc755113052dea74fe688bb6fa96c44b5d1ae66 |
      | runtime.json      | 206c68f5a68f53ea7bdbd933600ad52097d9ed7fcb25ceed6b2fe3d9d3e51ba9 |
      | runtime.md        | 8412ae97928a140157f29013c252d4352fd976b6a4080fd8160279ae0eb86bfe |
      | runtime.json.md   | 8412ae97928a140157f29013c252d4352fd976b6a4080fd8160279ae0eb86bfe |
      | app-guide.json    | 508b6a97b64221bfa5fb29a7c66622cf0375a721db43da773a477b06e5f68922 |
      | app-guide.md      | c40725e6adb86ac130898f5371e39dd7947b73c5566d2bcd923c0db73165802a |
      | app-guide.json.md | c40725e6adb86ac130898f5371e39dd7947b73c5566d2bcd923c0db73165802a |
      | setup.md          | e03d3697c974b86be2712a43a579d971f90483c69fb7b63f96115bc045e8c412 |
    And elixir-menu-defaults-are-self-hostable: "agents.md" mentions no sponsor before its sponsor guidance section
    And elixir-menu-defaults-are-self-hostable: "agents.md" reached from the homepage has these sentences before its sponsor guidance section
      | sentence |
      | Defaults are open-source or self-hosted tools wherever a team can reasonably run them. |
    And elixir-menu-defaults-are-self-hostable: "agents.md" has these sentences inside its sponsor guidance section
      | sentence |
      | A paid placement for a managed service is optional, labelled Paid sponsor of elixir.menu, and never replaces the default. |
      | Where self-hosting is not viable, such as payments, email relay and domain registration, any pick the guide makes is unpaid. |
      | Sponsorship never changes recommendations or rankings. |

  Scenario: The illustrative suggestion carries the paid label and the homepage stays as it was
    Then elixir-menu-defaults-are-self-hostable: the built homepage main content still has SHA-256 "b18be47ed0919d348073570ed6bcf3c842c782d7d736542c938776349e782edf"
    And elixir-menu-defaults-are-self-hostable: these recommendation files are unchanged
      | file                   | sha256                                                           |
      | content/app-types.html | c432555d569fbd53341a760c5269d98459f0991a4acdf2b696cdadcaab60f59b |
      | content/app-types.json | 508b6a97b64221bfa5fb29a7c66622cf0375a721db43da773a477b06e5f68922 |
      | content/menu.html      | e0e83356cadeb3eb1c94f3485f544ea7a0ec2c3b4b7f26722ce3c51201241930 |
      | content/optional.json  | e356d53289a7836d5fe1da9f8ef76e5feee49e24b1c669124b9f12cdebafd8bb |
      | content/reference.html | 0d32b2266d34deba962f4bc37dc42fb22813971802e1eefca50c2e184f5eee10 |
      | content/runtime.json   | 6530da5feed6f96f418f2d3aac902bc665ef16610626000068910716e551dcc6 |
      | content/setup.json     | 9de7a6cfb31803e0932e95cb03986ba215cedee8c85e41b06b90f690322cb479 |
      | content/stack.json     | b5b0d46fceaefa9502b7b14fa98678f8b3bbc22b97ffa6b92156a12d5cec4d83 |
    And elixir-menu-defaults-are-self-hostable: on the sponsors page and "sponsors.md", the paragraph starting "Sponsored suggestion" follows the independent recommendation and says it is illustrative, optional, a placeholder and that the user keeps the choice
    And elixir-menu-defaults-are-self-hostable: the paragraph starting "Sponsored suggestion" also says "Paid sponsor of elixir.menu"

  Scenario: A maintainer finds the rule in the repository documentation
    Then elixir-menu-defaults-are-self-hostable: "README.md" states that defaults are self-hosted
    And elixir-menu-defaults-are-self-hostable: "README.md" names the label "Paid sponsor of elixir.menu"
