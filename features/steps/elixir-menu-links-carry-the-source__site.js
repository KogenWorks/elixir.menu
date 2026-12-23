import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const {Given, Then, After} = createRequire(import.meta.url)('@cucumber/cucumber');

const P = 'elixir-menu-links-carry-the-source: ';
const PARAMETER = 'utm_source=elixirmenu';
const WHOLE = /^https?:\/\/\S+$/i;
const IDENTIFYING = new Set(['$schema', '$id', '@id', '@context', 'sameAs']);
let built = false;

function build(cwd) {
  const env = {...process.env, ASTRO_TELEMETRY_DISABLED: '1'};
  delete env.SITE_MODE;
  execFileSync('npm', ['run', 'build'], {cwd, env, stdio: 'pipe', timeout: 100000, maxBuffer: 64 * 1024 * 1024});
}

const dist = (world) => path.join(world.copy || process.cwd(), 'dist');
const read = (world, file) => fs.readFileSync(path.join(dist(world), file), 'utf8');
const published = (world) => fs.readdirSync(dist(world), {recursive: true, withFileTypes: true})
  .filter((entry) => entry.isFile() && /(\.(html|md|txt|json)|^LICENSE|^NOTICE)$/.test(entry.name))
  .map((entry) => path.relative(dist(world), path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
  .sort();

const decode = (text) => text.replace(/&(amp|#38|#x26);/gi, '&');
function anchors(html) {
  const visible = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  return [...visible.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map((match) => {
    const attribute = (name) => {
      const found = match[1].match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
      return found ? decode(found[1] ?? found[2]) : undefined;
    };
    return {href: attribute('href'), rel: attribute('rel'), target: attribute('target'), text: match[2]};
  });
}
const anchorAddresses = (html) => anchors(html).map((a) => a.href).filter((href) => href && WHOLE.test(href));

// Link targets and bare addresses in prose; fenced blocks, inline code, images and link labels are not links.
const TOKEN = /(^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$)|(`[^`\n]*`)|(!\[(?:\\.|[^\]\\])*\]\([^)\s]*\))|\[(?:\\.|[^\]\\])*\]\(([^)\s]+)\)|(https?:\/\/[^\s<>()[\]`"']+)/gm;
function proseAddresses(text) {
  return [...text.matchAll(TOKEN)]
    .map((match) => match[4] ?? match[5]?.replace(/[.,;:!?*]+$/, ''))
    .filter((address) => address && WHOLE.test(address));
}
function jsonAddresses(value) {
  if (typeof value === 'string') return WHOLE.test(value) ? [value] : [];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) => IDENTIFYING.has(key) ? [] : jsonAddresses(child));
}
function wrappedJSON(file, text) {
  const found = file.endsWith('.json.md') && text.match(/^```json\n([\s\S]*?)\n```$/m);
  return found ? JSON.parse(found[1]) : undefined;
}
function addresses(world, file) {
  const text = read(world, file);
  if (file.endsWith('.html')) return anchorAddresses(text);
  if (file.endsWith('.json')) return jsonAddresses(JSON.parse(text));
  const wrapped = wrappedJSON(file, text);
  return wrapped === undefined ? proseAddresses(text) : jsonAddresses(wrapped);
}

function excepted(world, address) {
  const url = new URL(address);
  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split('/').filter(Boolean);
  return world.exceptions.some(({kind, value}) => {
    if (kind === 'host') return host === value;
    if (kind === 'file') return (segments.at(-1) || '').includes(value);
    assert.equal(kind, 'under', `unknown exception kind ${kind}`);
    const [owner, ...parts] = value.split('/').filter(Boolean);
    return host === owner && parts.every((part, i) => segments[i] === part);
  });
}

function assertTagged(world, files, kept = []) {
  const wrong = [];
  for (const file of files) {
    let tagged = 0;
    for (const address of addresses(world, file)) {
      const sources = new URL(address).searchParams.getAll('utm_source');
      if (address.includes(PARAMETER)) tagged += 1;
      if (kept.includes(address)) continue;
      if (excepted(world, address)) {
        if (address.includes(PARAMETER)) wrong.push(`${file}: excepted address is tagged: ${address}`);
      } else if (sources.length !== 1 || sources[0] !== 'elixirmenu') {
        wrong.push(`${file}: does not carry ${PARAMETER} exactly once: ${address}`);
      }
    }
    const occurrences = read(world, file).split(PARAMETER).length - 1;
    if (occurrences !== tagged) wrong.push(`${file}: ${PARAMETER} appears ${occurrences} times but on ${tagged} links`);
  }
  assert.ok(!wrong.length, `${wrong.length} problems:\n${wrong.slice(0, 30).join('\n')}`);
}

Given(P + 'these addresses are not tagged', function (table) {
  this.exceptions = table.hashes();
});

Given(P + 'the site has had a fresh production build', {timeout: 110000}, function () {
  if (built) return;
  build(process.cwd());
  built = true;
});

Then(P + 'every anchor in every built HTML page carries the source unless its address is not tagged', function () {
  const pages = published(this).filter((file) => file.endsWith('.html'));
  assert.ok(pages.includes('index.html') && pages.includes('about/index.html'), 'the build has no pages to walk');
  assertTagged(this, pages);
});

Then(P + 'every address in the published Markdown, text and JSON files carries the source unless it is not tagged', function () {
  assertTagged(this, published(this).filter((file) => !file.endsWith('.html')));
});

Then(P + 'each built page and its Markdown copies give the same tool link the same address', function () {
  const files = published(this);
  const clean = (address) => address.replace(/[?&]utm_source=elixirmenu/, '');
  for (const page of files.filter((file) => file.endsWith('.html') && file !== '404.html')) {
    const name = page === 'index.html' ? 'index' : page.replace(/\/index\.html$/, '');
    const inPage = new Set(anchorAddresses(read(this, page)));
    for (const copy of [`agent-content/${name}.md`, `${name}.md`]) {
      for (const address of addresses(this, copy)) {
        if (!excepted(this, address) && read(this, copy).includes(`](${address})`)) {
          assert.ok(inPage.has(address), `${copy} links ${address}, which ${page} does not`);
        }
      }
    }
  }
  const onHomepage = new Map(anchorAddresses(read(this, 'index.html')).map((address) => [clean(address), address]));
  let shared = 0;
  for (const file of ['stack.md', 'optional.md', 'runtime.md', 'app-guide.md', 'setup.md']) {
    for (const address of addresses(this, file)) {
      if (!onHomepage.has(clean(address))) continue;
      shared += 1;
      assert.equal(address, onHomepage.get(clean(address)), `${file} and index.html differ`);
    }
  }
  assert.ok(shared > 0, 'the guides share no link with the homepage');
});

Then(P + 'taking the added parameter back out leaves exactly these published files', function (table) {
  const expected = table.hashes();
  assert.deepEqual(published(this), expected.map((row) => row.file).sort(), 'the published files changed');
  const changed = expected.filter(({file, sha256}) => {
    const text = read(this, file).replace(/(\?|&amp;|&)utm_source=elixirmenu/g, '');
    return crypto.createHash('sha256').update(text).digest('hex') !== sha256;
  }).map((row) => row.file);
  assert.deepEqual(changed, [], 'these files differ from the unchanged build in more than the added parameter');
});

Then(P + 'the maintained build replay still passes', {timeout: 115000}, function () {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'links-replay-'));
  try {
    execFileSync(process.env.KOGEN_NODE || process.execPath, ['scripts/replay.mjs', path.join(temp, 'evidence')], {stdio: 'pipe', timeout: 105000});
  } finally {
    fs.rmSync(temp, {recursive: true, force: true});
  }
});

After(function () {
  if (this.copy) fs.rmSync(this.copy, {recursive: true, force: true});
});

const file = (world, name) => path.join(world.copy, name);
function editJSON(world, name, edit) {
  const data = JSON.parse(fs.readFileSync(file(world, name), 'utf8'));
  edit(data);
  fs.writeFileSync(file(world, name), JSON.stringify(data, null, 2) + '\n');
}

Given(P + 'a disposable copy of the project whose first stack tool also links to these addresses', function (table) {
  const root = process.cwd();
  this.copy = fs.mkdtempSync(path.join(os.tmpdir(), 'links-fixture-'));
  const skipped = new Set(['.git', 'node_modules', 'dist', '.generated', '.astro'].map((name) => path.join(root, name)));
  fs.cpSync(root, this.copy, {recursive: true, filter: (source) => !skipped.has(source)});
  fs.symlinkSync(path.join(root, 'node_modules'), file(this, 'node_modules'), 'dir');
  editJSON(this, 'content/stack.json', (data) => {
    data.groups[0].items[0].sources.push(...table.hashes().map(({address}, i) => [`Fixture ${i + 1}`, address]));
  });
});

Given(P + 'that tool gives {string} as its next step', function (words) {
  editJSON(this, 'content/stack.json', (data) => { data.groups[0].items[0].next = words; });
});

Given(P + 'the first setup step of that copy also runs {string}', function (command) {
  editJSON(this, 'content/setup.json', (data) => { data.steps[0].code += `\n${command}`; });
});

Given(P + 'the About page of that copy links {string} under its own address as text', function (address) {
  const page = file(this, 'src/pages/about.astro');
  const source = fs.readFileSync(page, 'utf8');
  assert.ok(source.includes('</Information>'), 'the About page has no Information layout to extend');
  fs.writeFileSync(page, source.replace('</Information>', `<p><a href="${address}" rel="noopener" target="_blank">${address}</a></p>\n</Information>`));
});

Given(P + 'that copy also publishes {string} with this content', function (name, content) {
  fs.writeFileSync(file(this, path.join('public', name)), content + '\n');
});

Given(P + 'the disposable copy has had a fresh production build', {timeout: 110000}, function () {
  build(this.copy);
});

Then(P + 'the homepage, the stack exports and their copies publish the fixture links as', function (table) {
  const rows = table.hashes();
  for (const name of ['index.html', 'stack.md', 'stack.json', 'stack.json.md', 'agent-content/index.md', 'index.md']) {
    const found = new Set(addresses(this, name));
    for (const {address, published: expected} of rows) {
      assert.ok(found.has(expected), `${name} does not link ${address} as ${expected}`);
    }
  }
  this.kept = rows.filter((row) => row.address === row.published && row.address.includes('utm_source=')).map((row) => row.address);
  assert.ok(read(this, 'index.html').includes(`href="${this.kept[0]}"`), 'an address that already had a source changed');
});

Then(P + 'the About page links {string} as {string} with the same text, rel and target', function (address, expected) {
  const link = anchors(read(this, 'about/index.html')).find((a) => a.text === address);
  assert.ok(link, 'the About page has no link with that visible text');
  assert.deepEqual([link.href, link.rel, link.target], [expected, 'noopener', '_blank']);
  for (const copy of ['about.md', 'agent-content/about.md']) {
    assert.ok(read(this, copy).includes(`[${address}](${expected})`), `${copy} does not give [${address}](${expected})`);
  }
});

Then(P + '{string} and {string} say {string}', function (first, second, words) {
  for (const name of [first, second]) assert.ok(read(this, name).includes(words), `${name} does not say: ${words}`);
});

Then(P + 'the next step in {string} is still {string}', function (name, words) {
  assert.equal(JSON.parse(read(this, name)).groups[0].items[0].next, words);
});

Then(P + 'the code block line {string} is unchanged in {string}, {string} and {string}', function (line, first, second, third) {
  for (const name of [first, second, third]) {
    const lines = read(this, name).split('\n').map((text) => text.replace(/<\/code><\/pre>.*$/, ''));
    assert.ok(lines.includes(line), `${name} changed the command: ${line}`);
  }
});

Then(P + '{string} and the JSON block of {string} publish', function (name, wrapper, content) {
  const expected = JSON.parse(content);
  assert.deepEqual(JSON.parse(read(this, name)), expected, `${name} differs`);
  assert.deepEqual(wrappedJSON(wrapper, read(this, wrapper)), expected, `${wrapper} differs`);
});

Then(P + 'every other link in that build follows the same rule', function () {
  assertTagged(this, published(this), this.kept);
});
