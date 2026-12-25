import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { onRequest as middlewareRequest } from '../functions/_middleware.js';
import { wantsMarkdown } from '../lib/agent-response.js';

export const steps = [];

function defineStep(pattern, fn) {
  steps.push({ pattern, fn });
}

export function matchStep(text) {
  const matched = [];
  for (const def of steps) {
    if (typeof def.pattern === 'string') {
      if (def.pattern === text) matched.push({ def, args: [] });
    } else {
      const m = def.pattern.exec(text);
      if (m) matched.push({ def, args: m.slice(1) });
    }
  }
  return matched;
}

const PUBLIC_PAGES = [
  { route: '/', html: 'dist/index.html', md: 'dist/index.md', mirror: 'dist/agent-content/index.md' },
  { route: '/about/', html: 'dist/about/index.html', md: 'dist/about.md', mirror: 'dist/agent-content/about.md' },
  { route: '/contact/', html: 'dist/contact/index.html', md: 'dist/contact.md', mirror: 'dist/agent-content/contact.md' },
  { route: '/privacy/', html: 'dist/privacy/index.html', md: 'dist/privacy.md', mirror: 'dist/agent-content/privacy.md' },
  { route: '/sponsors/', html: 'dist/sponsors/index.html', md: 'dist/sponsors.md', mirror: 'dist/agent-content/sponsors.md' },
];

const CURATED_EXPORTS = [
  ['app-guide', 'app-types'],
  ['stack', 'stack'],
  ['runtime', 'runtime'],
  ['optional', 'optional'],
];

const EXCEPTED_HOSTS = new Set([
  'stack.menu',
  'elixir.menu',
  'kogen.dev',
  'optimum.ba',
  'almirsarajcic.com',
  'phx.tools',
  'scripts.sil.org',
  'html.spec.whatwg.org',
  'fetch.spec.whatwg.org',
  'www.w3.org',
  'schema.org',
  'json-schema.org',
  'www.sitemaps.org',
  'www.ftc.gov',
  'elixir-hub.com',
  'localhost',
  '127.0.0.1',
  'example.com',
]);

const EXCEPTED_UNDER = [
  ['github.com', ['KogenWorks']],
  ['github.com', ['optimumBA']],
  ['x.com', ['optimumBA']],
  ['www.linkedin.com', ['company', 'optimum-tech-llc']],
  ['www.cloudflare.com', ['privacypolicy']],
  ['plausible.io', ['data-policy']],
];

const IDENTIFYING_KEYS = new Set(['$schema', '$id', '@id', '@context', 'sameAs']);

const readText = (world, rel) => fs.readFileSync(path.join(world.rootDir, rel), 'utf8');
const readJson = (world, rel) => JSON.parse(readText(world, rel));

function stripSourceParam(url) {
  return url.replace(/(\?|&amp;|&)utm_source=elixirmenu(?=([&#"'\s)]|$))/g, '');
}

function untagObject(value) {
  if (typeof value === 'string') {
    return /^https?:\/\/\S+$/i.test(value) ? stripSourceParam(value) : value;
  }
  if (Array.isArray(value)) return value.map(untagObject);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = IDENTIFYING_KEYS.has(k) ? v : untagObject(v);
    }
    return out;
  }
  return value;
}

function isExcepted(address) {
  let parsed;
  try {
    parsed = new URL(address);
  } catch {
    return true;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return true;
  const host = parsed.hostname.toLowerCase();
  if (EXCEPTED_HOSTS.has(host)) return true;
  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length > 0 && segments[segments.length - 1].includes('LICENSE')) return true;
  for (const [owner, prefix] of EXCEPTED_UNDER) {
    if (host === owner && prefix.every((seg, i) => segments[i] === seg)) return true;
  }
  return false;
}

function hasSourceTag(address) {
  try {
    const parsed = new URL(address);
    return parsed.searchParams.get('utm_source') === 'elixirmenu';
  } catch {
    return false;
  }
}

function readAuthored(world) {
  const files = ['agent-site.json', 'README.md', 'public/llms.txt'].map((rel) => path.join(world.rootDir, rel));
  for (const dir of ['content', 'src', 'scripts']) files.push(...walkFiles(path.join(world.rootDir, dir)));
  return files.map((file) => fs.readFileSync(file, 'utf8')).join('\n').replaceAll('&amp;', '&');
}

const HTML_TREE = `
import json, sys
from html.parser import HTMLParser
VOID = set('area base br col embed hr img input link meta param source track wbr'.split())
class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = {'tag': '', 'attrs': {}, 'children': []}
        self.stack = [self.root]
    def add(self, tag, attrs):
        node = {'tag': tag, 'attrs': {name: value or '' for name, value in attrs}, 'children': []}
        self.stack[-1]['children'].append(node)
        return node
    def handle_starttag(self, tag, attrs):
        node = self.add(tag, attrs)
        if tag not in VOID:
            self.stack.append(node)
    def handle_startendtag(self, tag, attrs):
        self.add(tag, attrs)
    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i]['tag'] == tag:
                del self.stack[i:]
                break
    def handle_data(self, data):
        self.stack[-1]['children'].append(data)
tree = Tree()
tree.feed(sys.stdin.read())
tree.close()
json.dump(tree.root, sys.stdout)
`;

const PAGE_TEXT_CHECK = `
import json, re, sys
from html.parser import HTMLParser
VOID = set('area base br col embed hr img input link meta param source track wbr'.split())
DROPPED = set('script style svg head nav footer button'.split())
class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.runs = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag not in VOID:
            self.stack.append((tag, tag in DROPPED or 'hidden' in a or a.get('aria-hidden') == 'true'))
    def handle_startendtag(self, tag, attrs):
        pass
    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break
    def handle_data(self, data):
        if any(t == 'main' for t, _ in self.stack) and not any(d for _, d in self.stack):
            self.runs.append(data)
def squash(value):
    return re.sub(r'[\\W_]+', '', re.sub(r'[?&]utm_source=[\\w-]+', '', value))
for html_path, md_path in json.loads(sys.argv[1]):
    parser = Text()
    parser.feed(open(html_path, encoding='utf-8').read())
    md = squash(open(md_path, encoding='utf-8').read())
    cursor = 0
    for run in parser.runs:
        found = md.find(squash(run), cursor)
        if found < 0:
            sys.exit(md_path + ' is missing page text: ' + run.strip()[:80])
        cursor = found + len(squash(run))
`;

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function parseHtml(text) {
  return JSON.parse(execFileSync('python3', ['-c', HTML_TREE], { input: text, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
}

function elements(node, matches = () => true) {
  return node.children
    .filter((child) => typeof child !== 'string')
    .flatMap((child) => [...(matches(child) ? [child] : []), ...elements(child, matches)]);
}

const byTag = (tag) => (node) => node.tag === tag;
const byId = (tag, id) => (node) => node.tag === tag && node.attrs.id === id;
const hasClass = (node, name) => (node.attrs.class ?? '').split(/\s+/).includes(name);
const hasHref = (node, href) => elements(node, (child) => child.attrs.href === href).length > 0;

function textOf(node, skipped = () => false, separator = '') {
  if (typeof node === 'string') return node;
  if (skipped(node)) return ' ';
  return node.children.map((child) => textOf(child, skipped, separator)).join(separator);
}

const linkTargets = (node) => elements(node, byTag('a')).flatMap((a) => (a.attrs.href === undefined ? [] : [a.attrs.href]));

function extractProseUrls(text) {
  const urls = [];
  const token =
    /(^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$)|(`[^`\n]*`)|(!\[(?:\\.|[^\]\\])*\]\([^)\s]*\))|(\[(?:\\.|[^\]\\])*\]\()([^)\s]+)(\))|(https?:\/\/[^\s<>()[\]`"']+)/gm;
  for (const m of text.matchAll(token)) {
    if (m[1] || m[2] || m[3]) continue;
    if (m[5]) urls.push(m[5]);
    else if (m[7]) urls.push(m[7].replace(/[.,;:!?*]+$/, ''));
  }
  return urls;
}

function collectJsonUrls(value, out) {
  if (typeof value === 'string') {
    if (/^https?:\/\/\S+$/i.test(value)) out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectJsonUrls(item, out);
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (!IDENTIFYING_KEYS.has(k)) collectJsonUrls(v, out);
    }
  }
}

function extractMeta(tree, attrName, attrValue) {
  return elements(tree, (node) => node.tag === 'meta' && node.attrs[attrName] === attrValue && node.attrs.content !== undefined).map(
    (node) => node.attrs.content
  );
}

function countHeaderRules(text) {
  let count = 0;
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (!/^\s/.test(line)) count += 1;
  }
  return count;
}

function runAnalyticsScript(code, origin, pathname, dataOrigin, dataScript) {
  const appended = [];
  const windowObj = {};
  const locationObj = { origin, pathname };
  const documentObj = {
    currentScript: { dataset: { origin: dataOrigin, script: dataScript } },
    createElement: (tag) => ({ tag }),
    head: { appendChild: (node) => appended.push(node) },
  };
  vm.runInNewContext(code, { window: windowObj, location: locationObj, document: documentObj, URL });
  return { appended, windowObj };
}

defineStep('the site build outputs are present', (world) => {
  assert.ok(fs.existsSync(path.join(world.rootDir, 'dist', 'index.html')), 'dist/index.html must exist');
  assert.ok(fs.existsSync(path.join(world.rootDir, 'dist', '_routes.json')), 'dist/_routes.json must exist');
});

defineStep('dist structured JSON exports match content owners after stripping source tags', (world) => {
  const optional = readJson(world, 'content/optional.json');
  const tools = new Map(optional.groups.flatMap((g) => g.items).map((item) => [item.id, item]));
  for (const [output, owner] of CURATED_EXPORTS) {
    const expected = readJson(world, `content/${owner}.json`);
    if (owner === 'runtime') {
      expected.pipelines = expected.pipeline_ids.map((id) => tools.get(id));
    }
    const built = readJson(world, `dist/${output}.json`);
    assert.deepEqual(untagObject(built), untagObject(expected), `dist/${output}.json diverged from content/${owner}.json`);
  }
});

defineStep('every structured JSON export has a .json.md twin matching its curated Markdown export', (world) => {
  for (const [output] of CURATED_EXPORTS) {
    const md = readText(world, `dist/${output}.md`);
    const twin = readText(world, `dist/${output}.json.md`);
    assert.ok(md.trim().length > 0, `dist/${output}.md is empty`);
    assert.equal(twin, md, `dist/${output}.json.md must equal dist/${output}.md`);
  }
});

defineStep('every curated Markdown export names every entry of its content owner', (world) => {
  for (const [output, owner] of CURATED_EXPORTS) {
    const data = readJson(world, `content/${owner}.json`);
    const md = readText(world, `dist/${output}.md`);
    const names = data.types
      ? data.types.map((item) => item.name)
      : data.groups.flatMap((g) => g.items).map((item) => item.tool);
    for (const name of names) assert.ok(md.includes(name), `dist/${output}.md missing entry ${name}`);
  }
});

defineStep('dist/setup.md includes every setup step title and command from content/setup.json', (world) => {
  const setup = readJson(world, 'content/setup.json');
  const md = readText(world, 'dist/setup.md');
  assert.ok(md.includes(`# ${setup.title}`), 'dist/setup.md missing title');
  for (const step of setup.steps) {
    assert.ok(md.includes(step.title), `dist/setup.md missing step title: ${step.title}`);
    assert.ok(md.includes(step.code), `dist/setup.md missing step code: ${step.code}`);
  }
});

defineStep('dist/index.html renders all application paths with web-project first and none forced open', (world) => {
  const tree = parseHtml(readText(world, 'dist/index.html'));
  const appTypes = readJson(world, 'content/app-types.json');
  const [section] = elements(tree, byId('section', 'starting-points'));
  assert.ok(section, 'missing #starting-points section');
  const blocks = elements(section, (node) => node.tag === 'details' && hasClass(node, 'application-path'));
  assert.equal(blocks.length, appTypes.types.length, 'application path count mismatch');
  assert.equal(blocks[0].attrs.id, 'web-project', 'web-project must be the first application path');
  const renderedIds = new Set(blocks.map((block) => block.attrs.id));
  for (const item of appTypes.types) {
    assert.ok(renderedIds.has(item.id), `missing application path ${item.id}`);
  }
  for (const block of blocks) {
    assert.equal(block.attrs.open, undefined, `application path ${block.attrs.id} must not be forced open`);
  }
});

defineStep('dist/index.html renders every stack, runtime, optional, specialist, and setup entry with accurate counts', (world) => {
  const tree = parseHtml(readText(world, 'dist/index.html'));
  const stack = readJson(world, 'content/stack.json');
  const runtime = readJson(world, 'content/runtime.json');
  const optional = readJson(world, 'content/optional.json');
  const setup = readJson(world, 'content/setup.json');
  const stackItems = stack.groups.flatMap((g) => g.items);
  const [stackSection] = elements(tree, byId('section', 'stack'));
  assert.ok(stackSection, 'missing #stack section');
  const intro = textOf(stackSection, (node) => node.tag === 'section' && hasClass(node, 'category'), ' ');
  assert.match(intro, new RegExp(`(^|\\s)${stackItems.length}(\\s|$)`), 'stack recommendation count mismatch');
  for (const group of [...stack.groups, ...runtime.groups, ...optional.groups]) {
    const [section] = elements(tree, byId('section', group.id));
    assert.ok(section, `missing group ${group.id}`);
    assert.ok(elements(section, byTag('h3')).some((heading) => textOf(heading).trim()), `group ${group.id} missing heading`);
    for (const item of group.items) {
      assert.ok(elements(section, (node) => node.attrs.id === item.id).length > 0, `missing item ${item.id} in group ${group.id}`);
    }
  }
  for (const pid of runtime.pipeline_ids) {
    assert.ok(hasHref(tree, `#${pid}`), `missing runtime pipeline link #${pid}`);
  }
  const text = textOf(tree);
  for (const note of runtime.notes) {
    assert.ok(text.includes(note.title), `missing runtime note ${note.title}`);
  }
  const [optionalTools] = elements(tree, byId('section', 'optional-tools'));
  assert.ok(optionalTools, 'missing #optional-tools section');
  const trackRows = elements(optionalTools, byTag('li')).map((row) => textOf(row));
  for (const track of optional.specialist_tracks) {
    assert.ok(trackRows.some((row) => row.includes(track.tool)), `missing specialist track ${track.tool}`);
  }
  for (const step of setup.steps) {
    assert.ok(text.includes(step.title), `missing setup step ${step.title}`);
  }
});

defineStep('dist/index.html includes the authored shared checks and links to all primary agent exports', (world) => {
  const tree = parseHtml(readText(world, 'dist/index.html'));
  const appTypes = readJson(world, 'content/app-types.json');
  const [quality] = elements(tree, byId('div', 'quality'));
  assert.ok(quality, 'missing #quality shared checks block');
  const qualityText = textOf(quality);
  assert.ok(qualityText.includes(appTypes.shared_checks.title), 'shared checks missing title');
  assert.ok(qualityText.includes(appTypes.shared_checks.body), 'shared checks missing body');
  for (const [label] of appTypes.shared_checks.sources) {
    assert.ok(qualityText.includes(label), `shared checks missing source ${label}`);
  }
  for (const href of ['/agents.md', '/llms.txt', '/app-guide.md', '/stack.md', '/runtime.md', '/optional.md', '/setup.md']) {
    assert.ok(hasHref(tree, href), `homepage missing link to ${href}`);
  }
});

defineStep('public information pages publish title, description, canonical URL, heading, and shared footer links', (world) => {
  const site = readJson(world, 'content/site.json');
  const agentSite = readJson(world, 'agent-site.json');
  const expectedFooter = [
    '/about/',
    '/contact/',
    '/privacy/',
    '/sponsors/',
    '/app-guide.json',
    '/stack.json',
    '/optional.json',
    'https://github.com/KogenWorks/elixir.menu',
    '/LICENSE',
    `mailto:${agentSite.contact}`,
  ];
  for (const page of PUBLIC_PAGES.filter((p) => p.route !== '/')) {
    const tree = parseHtml(readText(world, page.html));
    const hasText = (tag) => elements(tree, byTag(tag)).some((node) => textOf(node).trim());
    assert.ok(hasText('title'), `${page.route} missing title`);
    const desc = extractMeta(tree, 'name', 'description');
    assert.ok(desc.length === 1 && desc[0].trim().length > 0, `${page.route} missing description`);
    const canonical = elements(tree, (node) => node.tag === 'link' && node.attrs.rel === 'canonical').map((node) => node.attrs.href);
    assert.deepEqual(canonical, [`${site.origin}${page.route}`], `${page.route} canonical mismatch`);
    assert.ok(hasText('h1'), `${page.route} missing h1`);
    const [footer] = elements(tree, byTag('footer'));
    assert.ok(footer, `${page.route} missing footer`);
    for (const href of expectedFooter) {
      assert.ok(hasHref(footer, href), `${page.route} footer missing ${href}`);
    }
  }
});

defineStep('dist/404.html is noindex without analytics and has no generated Markdown twin', (world) => {
  const html = readText(world, 'dist/404.html');
  const tree = parseHtml(html);
  const robots = extractMeta(tree, 'name', 'robots');
  assert.ok(robots.some((r) => /noindex/i.test(r)), '404.html must include noindex');
  assert.ok(!html.includes('/analytics.js'), '404.html must not load analytics.js');
  assert.ok(hasHref(tree, '/'), '404.html must link back to /');
  assert.equal(fs.existsSync(path.join(world.rootDir, 'dist', '404.md')), false, 'dist/404.md must not exist');
  assert.equal(
    fs.existsSync(path.join(world.rootDir, 'dist', 'agent-content', '404.md')),
    false,
    'dist/agent-content/404.md must not exist'
  );
});

defineStep('every published HTML, JSON, Markdown, and text file tags only non-excepted outbound links with utm_source=elixirmenu', (world) => {
  const distDir = path.join(world.rootDir, 'dist');
  const authored = readAuthored(world);
  let taggedCount = 0;
  let exceptedCount = 0;
  for (const full of walkFiles(distDir)) {
    const rel = path.relative(distDir, full);
    const name = path.basename(full);
    const published =
      name.endsWith('.html') ||
      name.endsWith('.md') ||
      name.endsWith('.txt') ||
      name.endsWith('.json') ||
      name.startsWith('LICENSE') ||
      name.startsWith('NOTICE');
    if (!published || name === '_routes.json') continue;
    const text = fs.readFileSync(full, 'utf8');
    let urls = [];
    if (name.endsWith('.html')) urls = linkTargets(parseHtml(text)).filter((u) => /^https?:\/\//i.test(u));
    else if (name.endsWith('.json')) collectJsonUrls(JSON.parse(text), urls);
    else urls = extractProseUrls(text);
    for (const url of urls) {
      if (isExcepted(url)) {
        exceptedCount += 1;
        assert.ok(!hasSourceTag(url) || authored.includes(url), `excepted URL must not be tagged in ${rel}: ${url}`);
      } else {
        taggedCount += 1;
        assert.ok(
          hasSourceTag(url) || (new URL(url).searchParams.has('utm_source') && authored.includes(url)),
          `outbound URL missing utm_source=elixirmenu in ${rel}: ${url}`
        );
      }
    }
  }
  assert.ok(taggedCount > 0, 'expected tagged outbound links');
  assert.ok(exceptedCount > 0, 'expected excepted links');
});

defineStep('each built page and its Markdown twin give the same tool link the same tagged address', (world) => {
  for (const page of PUBLIC_PAGES) {
    const [main] = elements(parseHtml(readText(world, page.html)), byTag('main'));
    assert.ok(main, `${page.route} missing main`);
    const chrome = (node) => node.tag === 'nav' || node.tag === 'footer';
    const nested = new Set(elements(main, chrome).flatMap((node) => elements(node)));
    const anchors = elements(main, (node) => node.tag === 'a' && !nested.has(node));
    const htmlTagged = new Set(anchors.map((a) => a.attrs.href).filter((u) => u && hasSourceTag(u)));
    const mainText = textOf(main, chrome);
    const mdTagged = new Set(extractProseUrls(readText(world, page.md)).filter((u) => hasSourceTag(u)));
    for (const url of htmlTagged) assert.ok(mdTagged.has(url), `${page.md} missing tagged link ${url}`);
    for (const url of mdTagged) {
      assert.ok(htmlTagged.has(url) || mainText.includes(stripSourceParam(url)), `${page.md} has a link its page lacks: ${url}`);
    }
  }
});

defineStep('scripts/tag_outbound_links.py preserves queries, fragments, excepted targets, identifier keys, and code blocks', (world) => {
  const pyScript = [
    'import json, sys',
    'sys.path.insert(0, "scripts")',
    'import tag_outbound_links as t',
    'cases = [',
    '  ("https://fixture.test/guide?tab=setup&v=2#install", "https://fixture.test/guide?tab=setup&v=2&utm_source=elixirmenu#install"),',
    '  ("https://fixture.test/anchor#part", "https://fixture.test/anchor?utm_source=elixirmenu#part"),',
    '  ("http://fixture.test/plain", "http://fixture.test/plain?utm_source=elixirmenu"),',
    '  ("https://fixture.test/kept?utm_source=partner#part", "https://fixture.test/kept?utm_source=partner#part"),',
    '  ("https://github.com/KogenWorksFork/tool", "https://github.com/KogenWorksFork/tool?utm_source=elixirmenu"),',
    '  ("https://plausible.io/docs", "https://plausible.io/docs?utm_source=elixirmenu"),',
    '  ("https://blog.optimum.ba/post", "https://blog.optimum.ba/post?utm_source=elixirmenu"),',
    '  ("https://elixir.menu/setup.md", "https://elixir.menu/setup.md"),',
    '  ("https://github.com/KogenWorks/elixir.menu", "https://github.com/KogenWorks/elixir.menu"),',
    '  ("https://plausible.io/data-policy", "https://plausible.io/data-policy"),',
    '  ("https://fixture.test/blob/main/LICENSE.md", "https://fixture.test/blob/main/LICENSE.md"),',
    '  ("https://schema.org/WebPage", "https://schema.org/WebPage"),',
    '  ("http://localhost:4000/dev", "http://localhost:4000/dev"),',
    ']',
    'for src, exp in cases:',
    '  got = t.tag_url(src)',
    '  assert got == exp, f"tag_url({src}): {got} != {exp}"',
    'md = "See https://fixture.test/prose. Run `curl https://fixture.test/inline` now.\\n\\n```sh\\ncurl https://fixture.test/block\\n```\\n"',
    'got_md = t.tag_prose(md)',
    'assert "https://fixture.test/prose?utm_source=elixirmenu." in got_md',
    'assert "`curl https://fixture.test/inline`" in got_md',
    'assert "curl https://fixture.test/block\\n" in got_md',
    'raw_json = json.dumps({"docs": "https://fixture.test/pkg?x=1#f", "cmd": "curl https://fixture.test/c", "$schema": "https://fixture.test/s", "@id": "https://fixture.test/i", "sameAs": ["https://fixture.test/same"], "$id": "https://fixture.test/id", "@context": "https://fixture.test/ctx"})',
    'got_json = json.loads(t.tag_json(raw_json))',
    'assert got_json["docs"] == "https://fixture.test/pkg?x=1&utm_source=elixirmenu#f"',
    'assert got_json["cmd"] == "curl https://fixture.test/c"',
    'assert got_json["$schema"] == "https://fixture.test/s"',
    'assert got_json["@id"] == "https://fixture.test/i"',
    'assert got_json["sameAs"] == ["https://fixture.test/same"]',
    'assert got_json["$id"] == "https://fixture.test/id"',
    'assert got_json["@context"] == "https://fixture.test/ctx"',
    'print("ok")',
  ].join('\n');
  const out = execFileSync('python3', ['-c', pyScript], { cwd: world.rootDir, encoding: 'utf8' });
  assert.equal(out.trim(), 'ok');
});

defineStep('every public HTML page has matching root and agent-content Markdown twins with a canonical footer', (world) => {
  const site = readJson(world, 'content/site.json');
  for (const page of PUBLIC_PAGES) {
    const rootMd = readText(world, page.md);
    const mirrorMd = readText(world, page.mirror);
    assert.ok(rootMd.trim().length > 0, `${page.md} is empty`);
    assert.equal(rootMd, mirrorMd, `${page.md} must match ${page.mirror}`);
    const canonicalRoute = page.route === '/' ? '/' : page.route.replace(/\/$/, '');
    const expectedFooter = `\n\n---\n\nCanonical page: ${site.origin}${canonicalRoute}\n`;
    assert.ok(rootMd.endsWith(expectedFooter), `${page.md} missing canonical footer ${expectedFooter.trim()}`);
  }
});

defineStep('every page Markdown keeps the visible text of its page in order', (world) => {
  const pairs = PUBLIC_PAGES.map((page) => [page.html, page.md]);
  execFileSync('python3', ['-c', PAGE_TEXT_CHECK, JSON.stringify(pairs)], { cwd: world.rootDir, stdio: 'pipe' });
});

defineStep('generated page Markdown strips script, style, nav, footer, button, svg, hidden, and aria-hidden markup and text', (world) => {
  const agentSite = readJson(world, 'agent-site.json');
  const escapedLegalName = agentSite.organization.legalName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const page of PUBLIC_PAGES) {
    const prose = readText(world, page.md).replace(/^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$/gm, '').replace(/`[^`\n]*`/g, '');
    assert.doesNotMatch(prose, new RegExp(`©\\s*\\d{4}\\s+${escapedLegalName}`), `${page.md} leaked footer copyright text`);
    assert.doesNotMatch(prose, /\{\s*"@context"/, `${page.md} leaked JSON-LD script text`);
  }

  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'elixir-menu-strip-'));
  try {
    fs.copyFileSync(path.join(world.rootDir, 'agent-site.json'), path.join(work, 'agent-site.json'));
    fs.mkdirSync(path.join(work, 'dist', 'fixture'), { recursive: true });
    fs.writeFileSync(
      path.join(work, 'dist', 'fixture', 'index.html'),
      [
        '<!doctype html><html><head><title>Fixture</title></head><body><main>',
        '<h1>Fixture Heading</h1><p>Keep visible body.</p>',
        '<script>window.SCRIPT_LEAK = 1;</script>',
        '<style>.style-leak { color: red; }</style>',
        '<nav><a href="/x">NAV_LEAK</a></nav>',
        '<footer>FOOTER_LEAK</footer>',
        '<button type="button">BUTTON_LEAK</button>',
        '<svg><title>SVG_LEAK</title></svg>',
        '<span hidden>HIDDEN_LEAK</span>',
        '<span aria-hidden="true">ARIA_LEAK</span>',
        '</main></body></html>',
      ].join('')
    );
    execFileSync('python3', [path.join(world.rootDir, 'scripts', 'build-agent-content.py')], {
      cwd: work,
      stdio: 'pipe',
    });
    for (const rel of ['dist/fixture.md', 'dist/agent-content/fixture.md']) {
      const md = fs.readFileSync(path.join(work, rel), 'utf8');
      assert.ok(md.includes('# Fixture Heading'), `${rel} missing heading`);
      assert.ok(md.includes('Keep visible body.'), `${rel} missing visible body`);
      for (const token of [
        'SCRIPT_LEAK',
        'style-leak',
        'NAV_LEAK',
        'FOOTER_LEAK',
        'BUTTON_LEAK',
        'SVG_LEAK',
        'HIDDEN_LEAK',
        'ARIA_LEAK',
      ]) {
        assert.ok(!md.includes(token), `${rel} leaked stripped content: ${token}`);
      }
    }
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
});

defineStep('dist/agents.md matches agent-site.json instructions and isolates optional sponsor guidance', (world) => {
  const agentSite = readJson(world, 'agent-site.json');
  const md = readText(world, 'dist/agents.md');
  assert.ok(md.includes(agentSite.agentEntry.summary), 'dist/agents.md missing summary');
  assert.ok(md.includes(agentSite.agentEntry.prompt), 'dist/agents.md missing prompt');
  for (const step of agentSite.agentEntry.steps) {
    assert.ok(md.includes(`## ${step.title}`), `dist/agents.md missing step ${step.title}`);
    assert.ok(stripSourceParam(md).includes(stripSourceParam(step.body)), `dist/agents.md missing body of step ${step.title}`);
  }
  assert.ok(md.includes('Accept: text/markdown'), 'dist/agents.md missing Accept header example');
  assert.ok(md.includes(`${agentSite.origin}/llms.txt`), 'dist/agents.md missing llms.txt link');
  assert.ok(md.includes('## Optional sponsor guidance'), 'dist/agents.md missing Optional sponsor guidance section');
  const [beforeSponsor, sponsorSection] = md.split('## Optional sponsor guidance');
  assert.doesNotMatch(beforeSponsor, /sponsor/i, 'dist/agents.md mentions sponsor before Optional sponsor guidance');
  assert.match(beforeSponsor, /self-hosted/i);
  assert.ok(sponsorSection.includes('https://elixir.menu/sponsors.md'), 'sponsor section must link to sponsors.md');
});

defineStep('dist/llms.txt lists every curated reference, when-to-use guidance, public resources, and separate business info', (world) => {
  const agentSite = readJson(world, 'agent-site.json');
  const llms = readText(world, 'dist/llms.txt');
  const refsIdx = llms.indexOf('## References');
  const whenIdx = llms.indexOf('## When to use');
  const pubIdx = llms.indexOf('## Public site resources');
  const bizIdx = llms.indexOf('## Business information');
  assert.ok(refsIdx !== -1 && whenIdx > refsIdx && pubIdx > whenIdx && bizIdx > pubIdx, 'dist/llms.txt sections missing or out of order');
  const refsSection = llms.slice(refsIdx, whenIdx);
  for (const ref of ['./runtime.md', './runtime.json', './app-guide.md', './app-guide.json', './optional.md', './optional.json', './stack.md', './setup.md', './stack.json']) {
    assert.ok(refsSection.includes(ref), `dist/llms.txt ## References missing ${ref}`);
  }
  assert.doesNotMatch(refsSection, /sponsors/i, 'dist/llms.txt ## References must not include sponsors');
  const whenSection = llms.slice(whenIdx, pubIdx);
  assert.ok(whenSection.includes(agentSite.whenToUse), 'dist/llms.txt ## When to use missing agent-site.json whenToUse');
  const pubSection = llms.slice(pubIdx, bizIdx);
  for (const url of ['https://elixir.menu/agent-content/index.md', 'https://elixir.menu/about/', 'https://elixir.menu/contact/', 'https://elixir.menu/privacy/', 'https://elixir.menu/sitemap.xml']) {
    assert.ok(pubSection.includes(url), `dist/llms.txt ## Public site resources missing ${url}`);
  }
  const bizSection = llms.slice(bizIdx);
  assert.ok(bizSection.includes('https://elixir.menu/sponsors/'), 'dist/llms.txt ## Business information missing /sponsors/');
});

defineStep('content negotiation evaluates Accept headers and HTML or Markdown asset responses', async (world) => {
  world.acceptCases = [
    ['text/markdown', true],
    ['TEXT/MARKDOWN; q=0.9, text/html; q=0.8', true],
    ['text/markdown;q=0.5, text/html;q=0.5', true],
    ['text/markdown;q=0.5, */*;q=0.5', true],
    ['text/markdown;q=0.4, text/html;q=0.5', false],
    ['text/markdown;q=0, */*;q=0.1', false],
    ['text/html,application/xhtml+xml,*/*;q=0.8', false],
    ['', false],
  ];
  const downstreamCaptured = [];
  const callMiddleware = (url, method, headers, nextResp, assetResp) =>
    middlewareRequest({
      request: new Request(url, { method, headers }),
      next: async (req) => {
        downstreamCaptured.push(req);
        return nextResp;
      },
      env: { ASSETS: { fetch: async (req) => assetResp(req) } },
    });

  world.htmlRes = await callMiddleware(
    'https://elixir.menu/about/',
    'GET',
    { Accept: 'text/html' },
    new Response('<html><body>About</body></html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8', Vary: 'Accept-Encoding' },
    }),
    () => new Response('unused', { status: 500 })
  );
  world.mdGetRes = await callMiddleware(
    'https://elixir.menu/about/?ref=1',
    'GET',
    {
      Accept: 'text/markdown',
      'If-None-Match': '"v1"',
      'If-Modified-Since': 'Wed, 21 Oct 2015 07:28:00 GMT',
      Range: 'bytes=0-10',
      'If-Range': '"v1"',
    },
    new Response('<html><body>About</body></html>', {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        Vary: 'Accept-Encoding',
        ETag: '"html-etag"',
        'Last-Modified': 'Wed, 21 Oct 2015 07:28:00 GMT',
        'Content-Length': '31',
        'Content-Encoding': 'gzip',
      },
    }),
    (req) => {
      world.fetchedAssetUrl = req.url;
      return new Response('# About\n', { status: 200, headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
    }
  );
  world.mdDownstreamReq = downstreamCaptured[1];
  const validatorHeaders = {
    'Content-Type': 'text/html; charset=utf-8',
    ETag: '"e"',
    'Last-Modified': 'Wed, 21 Oct 2015 07:28:00 GMT',
    'Content-Length': '16',
    'Content-Encoding': 'gzip',
  };
  world.mdHeadRes = await callMiddleware(
    'https://elixir.menu/',
    'HEAD',
    { Accept: 'text/markdown' },
    new Response(null, { status: 200, headers: validatorHeaders }),
    () => new Response('# Home\n', { status: 200, headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
  );
  world.md404Res = await callMiddleware(
    'https://elixir.menu/missing/',
    'GET',
    { Accept: 'text/markdown' },
    new Response('<html>404</html>', { status: 404, headers: validatorHeaders }),
    () => new Response('unused', { status: 500 })
  );
  world.md404HeadRes = await callMiddleware(
    'https://elixir.menu/missing/',
    'HEAD',
    { Accept: 'text/markdown' },
    new Response(null, { status: 404, headers: validatorHeaders }),
    () => new Response('unused', { status: 500 })
  );
  world.md503MissingRes = await callMiddleware(
    'https://elixir.menu/about/',
    'GET',
    { Accept: 'text/markdown' },
    new Response('<html>About</html>', { status: 200, headers: validatorHeaders }),
    () => new Response('not found', { status: 404, headers: { 'Content-Type': 'text/plain' } })
  );
  world.md503WrongTypeRes = await callMiddleware(
    'https://elixir.menu/about/',
    'GET',
    { Accept: 'text/markdown' },
    new Response('<html>About</html>', { status: 200, headers: validatorHeaders }),
    () => new Response('<html>oops</html>', { status: 200, headers: { 'Content-Type': 'text/html' } })
  );
  world.md503HeadRes = await callMiddleware(
    'https://elixir.menu/about/',
    'HEAD',
    { Accept: 'text/markdown' },
    new Response(null, { status: 200, headers: validatorHeaders }),
    () => new Response('not found', { status: 404, headers: { 'Content-Type': 'text/plain' } })
  );
  world.postRes = await callMiddleware(
    'https://elixir.menu/',
    'POST',
    { Accept: 'text/markdown' },
    new Response('<html>ok</html>', { status: 200, headers: { 'Content-Type': 'text/html', 'X-Pass': '1' } }),
    () => new Response('unused', { status: 500 })
  );
  world.assetRes = await callMiddleware(
    'https://elixir.menu/stack.json',
    'GET',
    { Accept: 'text/markdown' },
    new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json', 'X-Pass': '1' } }),
    () => new Response('unused', { status: 500 })
  );
});

defineStep('wantsMarkdown parses quality weights, mixed case, zero weights, and tie preference accurately', (world) => {
  for (const [header, expected] of world.acceptCases) {
    assert.equal(wantsMarkdown(header), expected, `wantsMarkdown(${JSON.stringify(header)})`);
  }
});

defineStep('the Pages middleware emits Vary, Cache-Control, and Link headers and handles 200, HEAD, 404, 503, and passthrough requests', async (world) => {
  for (const res of [world.htmlRes, world.mdGetRes]) {
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Vary'), 'Accept-Encoding, Accept');
    assert.equal(res.headers.get('Cache-Control'), 'private, no-cache');
    const link = res.headers.get('Link') || '';
    assert.ok(link.includes('<https://elixir.menu/about.md>; rel="alternate"; type="text/markdown"'));
    assert.ok(link.includes('<https://elixir.menu/agents.md>; rel="help"; type="text/markdown"'));
    assert.ok(link.includes('<https://elixir.menu/llms.txt>; rel="describedby"; type="text/plain"'));
    assert.ok(link.includes('<https://elixir.menu/sitemap.xml>; rel="sitemap"; type="application/xml"'));
  }

  for (const header of ['If-None-Match', 'If-Modified-Since', 'Range', 'If-Range']) {
    assert.equal(world.mdDownstreamReq.headers.get(header), null, `downstream request kept ${header}`);
  }
  assert.equal(world.fetchedAssetUrl, 'https://elixir.menu/agent-content/about.md');
  assert.equal(world.mdGetRes.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  const validators = ['ETag', 'Last-Modified', 'Content-Length', 'Content-Encoding'];
  for (const h of validators) assert.equal(world.mdGetRes.headers.get(h), null, `200 Markdown kept ${h}`);
  assert.equal(await world.mdGetRes.text(), '# About\n');

  assert.equal(world.mdHeadRes.status, 200);
  for (const h of validators) assert.equal(world.mdHeadRes.headers.get(h), null, `200 HEAD Markdown kept ${h}`);
  assert.equal(world.mdHeadRes.headers.get('Vary'), 'Accept');
  assert.equal(world.mdHeadRes.headers.get('Cache-Control'), 'private, no-cache');
  assert.ok((world.mdHeadRes.headers.get('Link') || '').includes('<https://elixir.menu/index.md>; rel="alternate"; type="text/markdown"'));
  assert.equal(world.mdHeadRes.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.equal(await world.mdHeadRes.text(), '');

  for (const res of [world.md404Res, world.md404HeadRes]) {
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('Link'), null);
    assert.equal(res.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
    for (const h of validators) assert.equal(res.headers.get(h), null, `404 Markdown kept ${h}`);
  }
  assert.match(await world.md404Res.text(), /^# Page not found/);
  assert.equal(await world.md404HeadRes.text(), '');

  for (const res of [world.md503MissingRes, world.md503WrongTypeRes, world.md503HeadRes]) {
    assert.equal(res.status, 503);
    assert.equal(res.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
    for (const h of validators) assert.equal(res.headers.get(h), null, `503 Markdown kept ${h}`);
  }
  assert.match(await world.md503MissingRes.text(), /^# Representation unavailable/);
  assert.match(await world.md503WrongTypeRes.text(), /^# Representation unavailable/);
  assert.equal(await world.md503HeadRes.text(), '');

  assert.equal(world.postRes.headers.get('X-Pass'), '1');
  assert.equal(world.postRes.headers.get('Link'), null);
  assert.equal(world.assetRes.headers.get('X-Pass'), '1');
  assert.equal(world.assetRes.headers.get('Content-Type'), 'application/json');
});

defineStep('dist/index.html publishes indexable SEO metadata, share image, and WebPage plus Organization JSON-LD', (world) => {
  const tree = parseHtml(readText(world, 'dist/index.html'));
  const site = readJson(world, 'content/site.json');
  const agentSite = readJson(world, 'agent-site.json');
  assert.deepEqual(extractMeta(tree, 'name', 'robots'), ['index,follow']);
  const canonical = elements(tree, (node) => node.tag === 'link' && node.attrs.rel === 'canonical').map((node) => node.attrs.href);
  assert.deepEqual(canonical, [`${site.origin}/`], 'homepage canonical link mismatch');
  assert.deepEqual(extractMeta(tree, 'property', 'og:url'), [`${site.origin}/`], 'homepage og:url mismatch');
  const ogImages = extractMeta(tree, 'property', 'og:image');
  assert.deepEqual(ogImages, [`${site.origin}/brand/share.png`]);
  assert.ok(fs.existsSync(path.join(world.rootDir, 'dist', 'brand', 'share.png')), 'dist/brand/share.png missing');
  assert.deepEqual(extractMeta(tree, 'name', 'twitter:card'), ['summary_large_image']);
  assert.deepEqual(extractMeta(tree, 'name', 'twitter:image'), [`${site.origin}/brand/share.png`]);
  const ldScripts = elements(tree, (node) => node.tag === 'script' && node.attrs.type === 'application/ld+json');
  assert.equal(ldScripts.length, 1, 'homepage must contain one JSON-LD script');
  const ld = JSON.parse(textOf(ldScripts[0]));
  assert.equal(ld['@context'], 'https://schema.org');
  const types = new Set((ld['@graph'] || []).map((n) => n['@type']));
  assert.ok(types.has('WebPage') && types.has('Organization'), 'JSON-LD @graph must include WebPage and Organization');
  const org = ld['@graph'].find((n) => n['@type'] === 'Organization');
  assert.equal(org['@id'], agentSite.organization['@id']);
});

defineStep('public/analytics.js loads Plausible only on the apex homepage while information pages omit analytics', (world) => {
  const site = readJson(world, 'content/site.json');
  const homeHtml = readText(world, 'dist/index.html');
  assert.ok(homeHtml.includes('src="/analytics.js"'), 'homepage must load /analytics.js in public mode');
  assert.ok(homeHtml.includes(`data-origin="${site.origin}"`), 'homepage analytics missing data-origin');
  assert.ok(homeHtml.includes(`data-script="${site.plausibleScriptUrl}"`), 'homepage analytics missing data-script');
  for (const page of PUBLIC_PAGES.filter((p) => p.route !== '/')) {
    assert.ok(!readText(world, page.html).includes('/analytics.js'), `${page.route} must not load /analytics.js`);
  }
  const code = readText(world, 'public/analytics.js');
  for (const [origin, pathname, scriptUrl] of [
    ['http://elixir.menu', '/', site.plausibleScriptUrl],
    ['https://preview.elixir-menu.pages.dev', '/', site.plausibleScriptUrl],
    [site.origin, '/about/', site.plausibleScriptUrl],
    [site.origin, '/', 'https://evil.example/js/script.js'],
    [site.origin, '/', 'https://plausible.io/other/script.js'],
  ]) {
    const res = runAnalyticsScript(code, origin, pathname, site.origin, scriptUrl);
    assert.equal(res.appended.length, 0, `analytics must not load for ${origin}${pathname} ${scriptUrl}`);
  }
  const ok = runAnalyticsScript(code, site.origin, '/', site.origin, site.plausibleScriptUrl);
  assert.equal(ok.appended.length, 1);
  assert.equal(ok.appended[0].src, site.plausibleScriptUrl);
  assert.equal(ok.windowObj.plausible.o.autoCapturePageviews, true);
  assert.equal(ok.windowObj.plausible.o.outboundLinks, false);
});

defineStep('dist/sitemap.xml, dist/robots.txt, dist/_headers, and dist/_routes.json uphold discovery, security, and routing contracts', (world) => {
  const site = readJson(world, 'content/site.json');
  const sitemap = readText(world, 'dist/sitemap.xml');
  const locs = elements(parseHtml(sitemap), byTag('loc')).map((node) => textOf(node));
  const distDir = path.join(world.rootDir, 'dist');
  const expectedLocs = walkFiles(distDir)
    .map((file) => path.relative(distDir, file))
    .filter((rel) => rel.endsWith('.html') && rel !== '404.html')
    .map((rel) => `${site.origin}/${rel.replace(/index\.html$/, '')}`);
  assert.deepEqual([...locs].sort(), [...expectedLocs].sort(), 'sitemap URLs mismatch');
  assert.equal(new Set(locs).size, locs.length, 'duplicate sitemap URLs');
  assert.ok(!locs.some((u) => u.includes('404')), 'sitemap must exclude 404');

  const robots = readText(world, 'dist/robots.txt');
  assert.equal(robots, `User-agent: *\nAllow: /\n\nSitemap: ${site.origin}/sitemap.xml\n`);

  const headers = readText(world, 'dist/_headers');
  assert.ok(countHeaderRules(headers) <= 100, 'dist/_headers exceeds 100 rules');
  const csp = /Content-Security-Policy: (.*)/.exec(headers)?.[1] || '';
  assert.match(csp, /default-src 'self'/, 'CSP must default to self');
  assert.doesNotMatch(/script-src ([^;]*)/.exec(csp)?.[1] || '', /\*|'unsafe-inline'/, 'CSP script-src is open');
  for (const token of [
    'X-Content-Type-Options: nosniff',
    'Referrer-Policy: strict-origin-when-cross-origin',
    'X-Frame-Options: DENY',
    'Strict-Transport-Security: max-age=31536000; includeSubDomains',
    "frame-ancestors 'none'",
    "form-action 'none'",
    'Content-Type: text/markdown; charset=utf-8',
    'Content-Type: text/plain; charset=utf-8',
  ]) {
    assert.ok(headers.includes(token), `dist/_headers missing ${token}`);
  }
  for (const page of PUBLIC_PAGES) {
    assert.ok(
      headers.includes(`Link: <${site.origin}${page.route}>; rel="canonical"`),
      `dist/_headers missing canonical Link for ${page.route}`
    );
    for (const file of [page.md, page.mirror]) {
      const rule = `${file.slice('dist'.length)}\n  Link: <${site.origin}${page.route}>; rel="canonical"`;
      assert.ok(headers.includes(rule), `dist/_headers missing Markdown canonical Link ${rule}`);
    }
  }

  const routes = readJson(world, 'dist/_routes.json');
  assert.deepEqual(routes.include, ['/*']);
  for (const pat of ['/_astro/*', '/agent-content/*', '/*.md', '/*.json', '/*.txt', '/*.xml']) {
    assert.ok(routes.exclude.includes(pat), `dist/_routes.json missing exclude ${pat}`);
  }
});

defineStep('a disposable copy of the site is built with SITE_MODE=preview over a stale sitemap', (world) => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'elixir-menu-preview-'));
  try {
    for (const file of ['package.json', 'astro.config.mjs', 'agent-site.json', 'LICENSE', 'NOTICE']) {
      fs.copyFileSync(path.join(world.rootDir, file), path.join(work, file));
    }
    for (const dir of ['content', 'src', 'scripts', 'assets']) {
      fs.cpSync(path.join(world.rootDir, dir), path.join(work, dir), { recursive: true });
    }
    fs.mkdirSync(path.join(work, 'public'), { recursive: true });
    for (const file of ['_headers', 'analytics.js', 'llms.txt']) {
      fs.copyFileSync(path.join(world.rootDir, 'public', file), path.join(work, 'public', file));
    }
    fs.writeFileSync(path.join(work, 'public', 'sitemap.xml'), '<urlset></urlset>\n');
    fs.mkdirSync(path.join(work, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(work, 'dist', 'sitemap.xml'), '<urlset></urlset>\n');
    fs.symlinkSync(path.join(world.rootDir, 'node_modules'), path.join(work, 'node_modules'), 'dir');
    const env = { ...process.env, SITE_MODE: 'preview', ASTRO_TELEMETRY_DISABLED: '1' };
    execFileSync('npm', ['run', 'build'], { cwd: work, env, stdio: 'pipe' });
    world.preview = {
      robots: fs.readFileSync(path.join(work, 'dist', 'robots.txt'), 'utf8'),
      publicSitemapExists: fs.existsSync(path.join(work, 'public', 'sitemap.xml')),
      distSitemapExists: fs.existsSync(path.join(work, 'dist', 'sitemap.xml')),
      indexHtml: fs.readFileSync(path.join(work, 'dist', 'index.html'), 'utf8'),
      exports: Object.fromEntries(
        [
          'app-guide.json',
          'app-guide.md',
          'stack.json',
          'stack.md',
          'runtime.json',
          'runtime.md',
          'optional.json',
          'optional.md',
          'setup.md',
          'agents.md',
          'llms.txt',
          'sponsors.md',
        ].map((f) => [f, fs.readFileSync(path.join(work, 'dist', f), 'utf8')])
      ),
    };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
});

defineStep('the preview build writes Disallow all in robots.txt and removes stale source and output sitemaps', (world) => {
  assert.equal(world.preview.robots, 'User-agent: *\nDisallow: /\n');
  assert.equal(world.preview.publicSitemapExists, false, 'preview build left stale public/sitemap.xml');
  assert.equal(world.preview.distSitemapExists, false, 'preview build left stale dist/sitemap.xml');
});

defineStep('the preview homepage is noindex without canonical, og:url, JSON-LD, or analytics while curated exports stay identical', (world) => {
  const html = world.preview.indexHtml;
  assert.deepEqual(extractMeta(parseHtml(html), 'name', 'robots'), ['noindex,nofollow']);
  assert.ok(!html.includes('rel="canonical"'), 'preview homepage must omit canonical');
  assert.ok(!html.includes('property="og:url"'), 'preview homepage must omit og:url');
  assert.ok(!html.includes('application/ld+json'), 'preview homepage must omit JSON-LD');
  assert.ok(!html.includes('/analytics.js'), 'preview homepage must omit analytics.js');
  for (const [file, previewContent] of Object.entries(world.preview.exports)) {
    assert.equal(previewContent, readText(world, `dist/${file}`), `preview build altered dist/${file}`);
  }
});

defineStep('published sponsor surfaces, agents.md, and README.md state the self-hosted-first policy and paid sponsor label', (world) => {
  const required = [/self-hosted/i, /Paid sponsor of elixir\.menu/i];
  for (const file of ['dist/sponsors/index.html', 'dist/sponsors.md', 'dist/agent-content/sponsors.md', 'dist/agents.md']) {
    const text = readText(world, file);
    for (const pat of required) {
      assert.match(text, pat, `${file} missing policy match ${pat}`);
    }
  }
  const readme = readText(world, 'README.md');
  for (const pat of required) assert.match(readme, pat, `README.md missing policy match ${pat}`);
});

defineStep('all curated tool exports and homepage recommendation sections remain free of sponsor content', (world) => {
  const exportFiles = [
    'dist/app-guide.json',
    'dist/app-guide.md',
    'dist/app-guide.json.md',
    'dist/stack.json',
    'dist/stack.md',
    'dist/stack.json.md',
    'dist/runtime.json',
    'dist/runtime.md',
    'dist/runtime.json.md',
    'dist/optional.json',
    'dist/optional.md',
    'dist/optional.json.md',
    'dist/setup.md',
  ];
  for (const file of exportFiles) {
    const text = readText(world, file);
    assert.doesNotMatch(
      text,
      /sponsor-card|Paid sponsor|Sponsored suggestion|(\]\(|href=\\?"|"|https:\/\/elixir\.menu)\/sponsors\b/i,
      `${file} must remain free of sponsor content`
    );
  }
  const home = parseHtml(readText(world, 'dist/index.html'));
  const sponsored = (node) =>
    (node.attrs.class ?? '').startsWith('sponsor-card') || /^(https:\/\/elixir\.menu)?\/sponsors\b/i.test(node.attrs.href ?? '');
  for (const id of ['starting-points', 'stack', 'runtime', 'optional-tools']) {
    const [section] = elements(home, byId('section', id));
    assert.ok(section, `missing homepage section #${id}`);
    assert.deepEqual(elements(section, sponsored), [], `homepage section #${id} must not include sponsor content`);
  }
});

defineStep('sponsors HTML and Markdown copies publish all four visitor protections and verified contact email', (world) => {
  const agentSite = readJson(world, 'agent-site.json');
  const mailto = `mailto:${agentSite.contact}`;
  for (const file of ['dist/sponsors/index.html', 'dist/sponsors.md', 'dist/agent-content/sponsors.md']) {
    const text = readText(world, file);
    for (const pat of [/disclos/i, /choice|choose/i, /independen|never changes?/i, /separat/i]) {
      assert.match(text, pat, `${file} missing visitor protection ${pat}`);
    }
    assert.ok(text.includes(mailto), `${file} missing verified contact ${mailto}`);
  }
});

defineStep('sponsors HTML and Markdown copies omit pricing, traffic figures, and analytics or hosting vendor names', (world) => {
  for (const file of ['dist/sponsors/index.html', 'dist/sponsors.md', 'dist/agent-content/sponsors.md']) {
    const text = readText(world, file);
    assert.doesNotMatch(text, /[$€£]\s*\d|\b\d[\d,.]*\s*(usd|eur|per month|\/mo|pageviews|visitors|impressions)\b/i, `${file} must not publish pricing or traffic figures`);
    assert.doesNotMatch(text, /\b(plausible|cloudflare)\b/i, `${file} must not name Plausible or Cloudflare`);
  }
});

defineStep('the homepage sponsor card sits outside recommendation sections and links to /sponsors/ and verified contact', (world) => {
  const agentSite = readJson(world, 'agent-site.json');
  const home = parseHtml(readText(world, 'dist/index.html'));
  const [card] = elements(home, (node) => node.tag === 'section' && hasClass(node, 'sponsor-card'));
  assert.ok(card, 'homepage missing .sponsor-card section');
  const [optionalSection] = elements(home, byId('section', 'optional-tools'));
  assert.ok(optionalSection, 'homepage missing #optional-tools section');
  const order = elements(home);
  assert.ok(
    order.indexOf(card) > order.indexOf(optionalSection) && !elements(optionalSection).includes(card),
    'homepage sponsor card must appear after recommendation sections'
  );
  assert.ok(hasHref(card, '/sponsors/'), 'sponsor card must link to /sponsors/');
  assert.ok(hasHref(card, `mailto:${agentSite.contact}`), 'sponsor card must link to verified contact');
});

defineStep('dist/sponsors.md defines opt-in, off-by-default coding-agent guidance', (world) => {
  const md = readText(world, 'dist/sponsors.md');
  for (const pat of [/coding[- ]agent/i, /(off|disabled) by default/i, /opts?[- ]in/i, /existing/i, /ad[- ]free/i, /choice/i, /Paid sponsor of elixir\.menu/i]) {
    assert.match(md, pat, `dist/sponsors.md missing coding-agent guidance ${pat}`);
  }
});

defineStep('dist/llms.txt and dist/agents.md isolate sponsor references from tool recommendations and retrieval instructions', (world) => {
  const llms = readText(world, 'dist/llms.txt');
  const bizIdx = llms.indexOf('## Business information');
  assert.ok(bizIdx > 0, 'dist/llms.txt missing ## Business information');
  assert.doesNotMatch(llms.slice(0, bizIdx), /sponsor/i, 'dist/llms.txt mentions sponsor before ## Business information');
  const agents = readText(world, 'dist/agents.md');
  const optIdx = agents.indexOf('## Optional sponsor guidance');
  assert.ok(optIdx > 0, 'dist/agents.md missing ## Optional sponsor guidance');
  assert.doesNotMatch(agents.slice(0, optIdx), /sponsor/i, 'dist/agents.md mentions sponsor before ## Optional sponsor guidance');
});
