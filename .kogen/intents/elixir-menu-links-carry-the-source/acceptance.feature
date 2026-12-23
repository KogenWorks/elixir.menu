Feature: Outbound product links say they came from elixir.menu
  This feature checks a fresh production build, offline: its pages, Markdown, text and JSON files.

  Background:
    Given elixir-menu-links-carry-the-source: these addresses are not tagged
      | kind  | value                                     |
      | host  | stack.menu                                |
      | host  | elixir.menu                               |
      | host  | kogen.dev                                 |
      | host  | optimum.ba                                |
      | host  | almirsarajcic.com                         |
      | host  | phx.tools                                 |
      | under | github.com/KogenWorks                     |
      | under | github.com/optimumBA                      |
      | under | x.com/optimumBA                           |
      | under | www.linkedin.com/company/optimum-tech-llc |
      | under | www.cloudflare.com/privacypolicy/         |
      | under | plausible.io/data-policy                  |
      | host  | scripts.sil.org                           |
      | file  | LICENSE                                   |
      | host  | html.spec.whatwg.org                      |
      | host  | fetch.spec.whatwg.org                     |
      | host  | www.w3.org                                |
      | host  | schema.org                                |
      | host  | json-schema.org                           |
      | host  | www.sitemaps.org                          |
      | host  | www.ftc.gov                               |
      | host  | elixir-hub.com                            |
      | host  | localhost                                 |
      | host  | 127.0.0.1                                 |
      | host  | example.com                               |

  Scenario: Every published product link names elixir.menu and nothing else changes
    Given elixir-menu-links-carry-the-source: the site has had a fresh production build
    Then elixir-menu-links-carry-the-source: every anchor in every built HTML page carries the source unless its address is not tagged
    And elixir-menu-links-carry-the-source: every address in the published Markdown, text and JSON files carries the source unless it is not tagged
    And elixir-menu-links-carry-the-source: each built page and its Markdown copies give the same tool link the same address
    And elixir-menu-links-carry-the-source: taking the added parameter back out leaves exactly these published files
      | file                      | sha256                                                           |
      | 404.html                  | 4af08cfa5988f9ec7d0c51fc1f2d5d77bafdc6663ff1d3cc20bfdde3db6ac27c |
      | LICENSE                   | cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30 |
      | NOTICE                    | 2151b6560b59691312241055d5bffc467afa20eee7bdf0fd7b4ef3d7773dd9db |
      | _routes.json              | fcca0b349c8ed31485215f4900cc5a947e1b5c52868b0d7f7bb75478d28dfc69 |
      | about.md                  | 30f8e0de0dce13f2a681dd88a6ddc3f3aab14ffdd59d72d3f39407ce4d6618a6 |
      | about/index.html          | 684c36eddd7407b9036ba030dee2e71424c9876c447cb7d5e15ecf4acd958de9 |
      | agent-content/about.md    | 30f8e0de0dce13f2a681dd88a6ddc3f3aab14ffdd59d72d3f39407ce4d6618a6 |
      | agent-content/contact.md  | 3f242b760828c2b7642d0b6d658f6140ca73f01bae49b42edf6f8af498a45b0d |
      | agent-content/index.md    | e4473e46d70f4da7491636c9b3dd8c67dadccb00f9f73cc220aa14258d56176c |
      | agent-content/privacy.md  | b1ec353fef30640ad29d3c9a0cbd5978f2a8e2509fd3f9748cceb9d5a9ff9ee2 |
      | agent-content/sponsors.md | 7da7add39d09b626cc3f812b90956dd7d7597bbee072431c53ecb9aa825c0ed2 |
      | agents.md                 | 93ced2c2f1ce254ff5e86ce8d7dcf40256f567f7cafcd774d070e403f3469fe4 |
      | app-guide.json            | 508b6a97b64221bfa5fb29a7c66622cf0375a721db43da773a477b06e5f68922 |
      | app-guide.json.md         | c40725e6adb86ac130898f5371e39dd7947b73c5566d2bcd923c0db73165802a |
      | app-guide.md              | c40725e6adb86ac130898f5371e39dd7947b73c5566d2bcd923c0db73165802a |
      | brand/fonts/OFL.txt       | 453da5aa5ad479f38cfec84f83ea03fa89106e728e286272db8a4198d681a9db |
      | contact.md                | 3f242b760828c2b7642d0b6d658f6140ca73f01bae49b42edf6f8af498a45b0d |
      | contact/index.html        | 1e3f11becf4646264006f01e9b24cc2e30acad8abcb5008ee9bf21ec054ca4cb |
      | index.html                | 31f144595634950f082def73e014b56f89beac868763b9d11d1c17fd24680573 |
      | index.md                  | e4473e46d70f4da7491636c9b3dd8c67dadccb00f9f73cc220aa14258d56176c |
      | llms.txt                  | 4f2778301e0028bfbbc35724e1b8b650ac6572bbf1a5c8847daacd7972fc2953 |
      | optional.json             | e356d53289a7836d5fe1da9f8ef76e5feee49e24b1c669124b9f12cdebafd8bb |
      | optional.json.md          | ac22a9adbe4a0c43049dd0926dc755113052dea74fe688bb6fa96c44b5d1ae66 |
      | optional.md               | ac22a9adbe4a0c43049dd0926dc755113052dea74fe688bb6fa96c44b5d1ae66 |
      | privacy.md                | b1ec353fef30640ad29d3c9a0cbd5978f2a8e2509fd3f9748cceb9d5a9ff9ee2 |
      | privacy/index.html        | c1592bee092a2c5f708c49ce98548d48486db07e1732aa2d9f8f49f0abf73ae2 |
      | robots.txt                | caddd4d71966cd93c427740ad70359c52da0046945a00d405647fb75a215f25a |
      | runtime.json              | 206c68f5a68f53ea7bdbd933600ad52097d9ed7fcb25ceed6b2fe3d9d3e51ba9 |
      | runtime.json.md           | 8412ae97928a140157f29013c252d4352fd976b6a4080fd8160279ae0eb86bfe |
      | runtime.md                | 8412ae97928a140157f29013c252d4352fd976b6a4080fd8160279ae0eb86bfe |
      | setup.md                  | e03d3697c974b86be2712a43a579d971f90483c69fb7b63f96115bc045e8c412 |
      | sponsors.md               | 7da7add39d09b626cc3f812b90956dd7d7597bbee072431c53ecb9aa825c0ed2 |
      | sponsors/index.html       | 721d71d8160de29b952acecfca9830dcd73a31597ecf9d59e0511d58eb9f6722 |
      | stack.json                | b5b0d46fceaefa9502b7b14fa98678f8b3bbc22b97ffa6b92156a12d5cec4d83 |
      | stack.json.md             | 4435479532f1de73d3961cc30faa66ddaec07ab2639531626e1be3aceb01da55 |
      | stack.md                  | 4435479532f1de73d3961cc30faa66ddaec07ab2639531626e1be3aceb01da55 |
    And elixir-menu-links-carry-the-source: the maintained build replay still passes

  Scenario: Fixture links keep their query, fragment, text and every excepted form
    Given elixir-menu-links-carry-the-source: a disposable copy of the project whose first stack tool also links to these addresses
      | address                                                |
      | https://fixture-tool.test/guide?tab=setup&v=2#install  |
      | https://fixture-tool.test/anchor#part                  |
      | http://fixture-tool.test/plain                         |
      | https://fixture-tool.test/kept?utm_source=partner#part |
      | https://github.com/KogenWorksFork/tool                 |
      | https://plausible.io/docs                              |
      | https://blog.optimum.ba/post                           |
      | https://www.cloudflare.com/developer-platform/         |
      | https://stack.menu/                                    |
      | https://elixir.menu/setup.md                           |
      | https://kogen.dev/                                     |
      | https://optimum.ba/blog                                |
      | https://almirsarajcic.com/                             |
      | https://phx.tools/                                     |
      | https://github.com/KogenWorks/elixir.menu              |
      | https://github.com/optimumBA/elixir.menu               |
      | https://x.com/optimumBA                                |
      | https://www.linkedin.com/company/optimum-tech-llc/     |
      | https://www.cloudflare.com/privacypolicy/              |
      | https://plausible.io/data-policy                       |
      | https://scripts.sil.org/OFL                            |
      | https://fixture-tool.test/blob/main/LICENSE.md         |
      | https://html.spec.whatwg.org/                          |
      | https://fetch.spec.whatwg.org/                         |
      | https://www.w3.org/TR/                                 |
      | https://schema.org/WebPage                             |
      | https://json-schema.org/draft                          |
      | https://www.sitemaps.org/protocol.html                 |
      | https://www.ftc.gov/business-guidance                  |
      | https://elixir-hub.com/surveys/2025                    |
      | http://localhost:4000/dev                              |
      | http://127.0.0.1:4000/                                 |
      | https://example.com/demo                               |
    And elixir-menu-links-carry-the-source: that tool gives "Read https://fixture-tool.test/prose. Then run `curl https://fixture-tool.test/inline` once." as its next step
    And elixir-menu-links-carry-the-source: the first setup step of that copy also runs "curl -fsSL https://fixture-tool.test/setup-command"
    And elixir-menu-links-carry-the-source: the About page of that copy links "https://fixture-tool.test/visible" under its own address as text
    And elixir-menu-links-carry-the-source: that copy also publishes "fixture-links.json" with this content
      """
      {
        "docs": "https://fixture-tool.test/pkg?x=1#frag",
        "list": ["https://fixture-tool.test/listed"],
        "note": "Read https://fixture-tool.test/inside for more.",
        "command": "curl https://fixture-tool.test/cmd",
        "$schema": "https://fixture-tool.test/schema",
        "$id": "https://fixture-tool.test/id",
        "@id": "https://fixture-tool.test/node",
        "@context": "https://fixture-tool.test/context",
        "sameAs": ["https://fixture-tool.test/same"]
      }
      """
    And elixir-menu-links-carry-the-source: the disposable copy has had a fresh production build
    Then elixir-menu-links-carry-the-source: the homepage, the stack exports and their copies publish the fixture links as
      | address                                                | published                                                                   |
      | https://fixture-tool.test/guide?tab=setup&v=2#install  | https://fixture-tool.test/guide?tab=setup&v=2&utm_source=elixirmenu#install |
      | https://fixture-tool.test/anchor#part                  | https://fixture-tool.test/anchor?utm_source=elixirmenu#part                 |
      | http://fixture-tool.test/plain                         | http://fixture-tool.test/plain?utm_source=elixirmenu                        |
      | https://fixture-tool.test/kept?utm_source=partner#part | https://fixture-tool.test/kept?utm_source=partner#part                      |
      | https://github.com/KogenWorksFork/tool                 | https://github.com/KogenWorksFork/tool?utm_source=elixirmenu                |
      | https://plausible.io/docs                              | https://plausible.io/docs?utm_source=elixirmenu                             |
      | https://blog.optimum.ba/post                           | https://blog.optimum.ba/post?utm_source=elixirmenu                          |
      | https://www.cloudflare.com/developer-platform/         | https://www.cloudflare.com/developer-platform/?utm_source=elixirmenu        |
      | https://stack.menu/                                    | https://stack.menu/                                                         |
      | https://elixir.menu/setup.md                           | https://elixir.menu/setup.md                                                |
      | https://kogen.dev/                                     | https://kogen.dev/                                                          |
      | https://optimum.ba/blog                                | https://optimum.ba/blog                                                     |
      | https://almirsarajcic.com/                             | https://almirsarajcic.com/                                                  |
      | https://phx.tools/                                     | https://phx.tools/                                                          |
      | https://github.com/KogenWorks/elixir.menu              | https://github.com/KogenWorks/elixir.menu                                   |
      | https://github.com/optimumBA/elixir.menu               | https://github.com/optimumBA/elixir.menu                                    |
      | https://x.com/optimumBA                                | https://x.com/optimumBA                                                     |
      | https://www.linkedin.com/company/optimum-tech-llc/     | https://www.linkedin.com/company/optimum-tech-llc/                          |
      | https://www.cloudflare.com/privacypolicy/              | https://www.cloudflare.com/privacypolicy/                                   |
      | https://plausible.io/data-policy                       | https://plausible.io/data-policy                                            |
      | https://scripts.sil.org/OFL                            | https://scripts.sil.org/OFL                                                 |
      | https://fixture-tool.test/blob/main/LICENSE.md         | https://fixture-tool.test/blob/main/LICENSE.md                              |
      | https://html.spec.whatwg.org/                          | https://html.spec.whatwg.org/                                               |
      | https://fetch.spec.whatwg.org/                         | https://fetch.spec.whatwg.org/                                              |
      | https://www.w3.org/TR/                                 | https://www.w3.org/TR/                                                      |
      | https://schema.org/WebPage                             | https://schema.org/WebPage                                                  |
      | https://json-schema.org/draft                          | https://json-schema.org/draft                                               |
      | https://www.sitemaps.org/protocol.html                 | https://www.sitemaps.org/protocol.html                                      |
      | https://www.ftc.gov/business-guidance                  | https://www.ftc.gov/business-guidance                                       |
      | https://elixir-hub.com/surveys/2025                    | https://elixir-hub.com/surveys/2025                                         |
      | http://localhost:4000/dev                              | http://localhost:4000/dev                                                   |
      | http://127.0.0.1:4000/                                 | http://127.0.0.1:4000/                                                      |
      | https://example.com/demo                               | https://example.com/demo                                                    |
    And elixir-menu-links-carry-the-source: the About page links "https://fixture-tool.test/visible" as "https://fixture-tool.test/visible?utm_source=elixirmenu" with the same text, rel and target
    And elixir-menu-links-carry-the-source: "stack.md" and "agent-content/index.md" say "Read https://fixture-tool.test/prose?utm_source=elixirmenu. Then run `curl https://fixture-tool.test/inline` once."
    And elixir-menu-links-carry-the-source: the next step in "stack.json" is still "Read https://fixture-tool.test/prose. Then run `curl https://fixture-tool.test/inline` once."
    And elixir-menu-links-carry-the-source: the code block line "curl -fsSL https://fixture-tool.test/setup-command" is unchanged in "setup.md", "agent-content/index.md" and "index.html"
    And elixir-menu-links-carry-the-source: "fixture-links.json" and the JSON block of "fixture-links.json.md" publish
      """
      {
        "docs": "https://fixture-tool.test/pkg?x=1&utm_source=elixirmenu#frag",
        "list": ["https://fixture-tool.test/listed?utm_source=elixirmenu"],
        "note": "Read https://fixture-tool.test/inside for more.",
        "command": "curl https://fixture-tool.test/cmd",
        "$schema": "https://fixture-tool.test/schema",
        "$id": "https://fixture-tool.test/id",
        "@id": "https://fixture-tool.test/node",
        "@context": "https://fixture-tool.test/context",
        "sameAs": ["https://fixture-tool.test/same"]
      }
      """
    And elixir-menu-links-carry-the-source: every other link in that build follows the same rule
