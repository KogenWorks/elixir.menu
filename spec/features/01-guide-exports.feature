Feature: Guide content, structured exports, pages, and outbound link attribution

  @GUID-1
  Scenario: Curated JSON and Markdown exports match authored content owners
    Given the site build outputs are present
    Then dist structured JSON exports match content owners after stripping source tags
    And every structured JSON export has a .json.md twin matching its curated Markdown export
    And every curated Markdown export names every entry of its content owner
    And dist/setup.md includes every setup step title and command from content/setup.json

  @GUID-2
  Scenario: Homepage renders every authored path, stack, runtime, optional, and setup owner
    Given the site build outputs are present
    Then dist/index.html renders all application paths with web-project first and none forced open
    And dist/index.html renders every stack, runtime, optional, specialist, and setup entry with accurate counts
    And dist/index.html includes the authored shared checks and links to all primary agent exports

  @GUID-3
  Scenario: Information pages share metadata and footer while 404 stays noindex without Markdown twins
    Given the site build outputs are present
    Then public information pages publish title, description, canonical URL, heading, and shared footer links
    And dist/404.html is noindex without analytics and has no generated Markdown twin

  @GUID-4
  Scenario: Outbound product links carry utm_source=elixirmenu while exceptions and code stay untouched
    Given the site build outputs are present
    Then every published HTML, JSON, Markdown, and text file tags only non-excepted outbound links with utm_source=elixirmenu
    And each built page and its Markdown twin give the same tool link the same tagged address
    And scripts/tag_outbound_links.py preserves queries, fragments, excepted targets, identifier keys, and code blocks
