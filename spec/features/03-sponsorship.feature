Feature: Editorial independence and sponsorship boundaries

  @SPON-1
  Scenario: Self-hosted-first default policy is published and tool exports stay sponsor-free
    Given the site build outputs are present
    Then published sponsor surfaces, agents.md, and README.md state the self-hosted-first policy and paid sponsor label
    And all curated tool exports and homepage recommendation sections remain free of sponsor content

  @SPON-2
  Scenario: Sponsor surfaces keep visitor protections, verified contact, and omit commercial or vendor claims
    Given the site build outputs are present
    Then sponsors HTML and Markdown copies publish all four visitor protections and verified contact email
    And sponsors HTML and Markdown copies omit pricing, traffic figures, and analytics or hosting vendor names
    And the homepage sponsor card sits outside recommendation sections and links to /sponsors/ and verified contact

  @SPON-3
  Scenario: Opt-in coding-agent sponsor guidance keeps recommendations independent and isolated in discovery indexes
    Given the site build outputs are present
    Then dist/sponsors.md defines opt-in, off-by-default coding-agent guidance
    And dist/llms.txt and dist/agents.md isolate sponsor references from tool recommendations and retrieval instructions
