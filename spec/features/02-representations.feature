Feature: Page Markdown representations, discovery, headers, content negotiation, and preview mode

  @REPR-1
  Scenario: Public HTML pages produce clean, byte-identical Markdown twins
    Given the site build outputs are present
    Then every public HTML page has matching root and agent-content Markdown twins with a canonical footer
    And every page Markdown keeps the visible text of its page in order
    And generated page Markdown strips script, style, nav, footer, button, svg, hidden, and aria-hidden markup and text

  @REPR-2
  Scenario: Agent instructions and llms.txt index advertise direct retrieval and separate business info
    Given the site build outputs are present
    Then dist/agents.md matches agent-site.json instructions and isolates optional sponsor guidance
    And dist/llms.txt lists every curated reference, when-to-use guidance, public resources, and separate business info

  @REPR-3
  Scenario: Accept negotiation and Pages middleware serve Markdown 200, 404, and 503 responses
    When content negotiation evaluates Accept headers and HTML or Markdown asset responses
    Then wantsMarkdown parses quality weights, mixed case, zero weights, and tie preference accurately
    And the Pages middleware emits Vary, Cache-Control, and Link headers and handles 200, HEAD, 404, 503, and passthrough requests

  @REPR-4
  Scenario: Public build publishes SEO metadata, sitemap, robots, security headers, routes, and apex-only homepage analytics
    Given the site build outputs are present
    Then dist/index.html publishes indexable SEO metadata, share image, and WebPage plus Organization JSON-LD
    And public/analytics.js loads Plausible only on the apex homepage while information pages omit analytics
    And dist/sitemap.xml, dist/robots.txt, dist/_headers, and dist/_routes.json uphold discovery, security, and routing contracts

  @REPR-5
  Scenario: Preview build suppresses indexing, sitemap, canonical, JSON-LD, and analytics while keeping editorial exports identical
    When a disposable copy of the site is built with SITE_MODE=preview over a stale sitemap
    Then the preview build writes Disallow all in robots.txt and removes stale source and output sitemaps
    And the preview homepage is noindex without canonical, og:url, JSON-LD, or analytics while curated exports stay identical
