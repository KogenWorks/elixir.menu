import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';

const {Given, Then} = createRequire(import.meta.url)('@cucumber/cucumber');

const P = 'elixir-menu-defaults-are-self-hostable: ';
const DIST = path.join(process.cwd(), 'dist');
let built = false;

const read = (p) => fs.readFileSync(path.join(DIST, p), 'utf8');
const sha = (data) => crypto.createHash('sha256').update(data).digest('hex');
const flat = (s) => s.replace(/\s+/g, ' ').trim();
const htmlText = (html) => flat(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
  .replace(/<\/?(a|b|strong|em|i|span|code)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' '));
const mdText = (md) => flat(md.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`]/g, ''));
const sentences = (table) => table.hashes().map((row) => row.sentence);

// Follow the link the built homepage offers, so a page nobody can reach does not count.
function fromHomepage(href) {
  assert.ok(new RegExp(`<a [^>]*href="${href.replace(/\./g, '\\.')}"`).test(read('index.html')), `the homepage has no link to ${href}`);
  return read(href.endsWith('/') ? href.slice(1) + 'index.html' : href.slice(1));
}
const article = (html) => {
  const found = html.match(/<article class="information-copy">([\s\S]*?)<\/article>/);
  assert.ok(found, 'the sponsors page has no information article');
  return found[1];
};
function assertContains(label, text, list) {
  for (const sentence of list) assert.ok(text.includes(sentence), `${label} does not contain: ${sentence}`);
}
function agentParts(file, md) {
  const heading = md.match(/^## .*sponsor.*$/im);
  assert.ok(heading, `${file} has no sponsor guidance section`);
  const rest = md.slice(heading.index + heading[0].length);
  const next = rest.search(/^## /m);
  return {before: md.slice(0, heading.index), inside: next < 0 ? rest : rest.slice(0, next)};
}
// The paragraphs of the sponsors page and of its Markdown copy, as plain text.
const paragraphSets = (mdFile) => [
  ['the sponsors page', [...article(read('sponsors/index.html')).matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => htmlText(m[1]))],
  [mdFile, read(mdFile).split(/\n\s*\n/).map(mdText).filter(Boolean)],
];
function suggestion(label, paragraphs, start) {
  const found = paragraphs.filter((p) => p.startsWith(start));
  assert.equal(found.length, 1, `${label} does not have exactly one paragraph starting "${start}"`);
  return {text: found[0], before: paragraphs.slice(0, paragraphs.indexOf(found[0]))};
}

Given(P + 'the site has been built once', {timeout: 110000}, function () {
  if (built) return;
  execFileSync('npm', ['run', 'build'], {stdio: 'pipe', timeout: 100000, maxBuffer: 64 * 1024 * 1024});
  built = true;
});

Then(P + 'the sponsors page reached from the homepage and {string} each contain these sentences', function (mdFile, table) {
  assertContains('the sponsors page', htmlText(article(fromHomepage('/sponsors/'))), sentences(table));
  assertContains(mdFile, mdText(read(mdFile)), sentences(table));
});

Then(P + 'the sponsors page and {string} still contain these independence sentences', function (mdFile, table) {
  assertContains('the sponsors page', htmlText(article(read('sponsors/index.html'))), sentences(table));
  assertContains(mdFile, mdText(read(mdFile)), sentences(table));
});

Then(P + 'the sponsors page and {string} say no sponsor is active, name no real sponsor, show no price or traffic figure and name neither Plausible nor Cloudflare', function (mdFile) {
  const html = article(read('sponsors/index.html'));
  const md = read(mdFile).replace(/\n---\n\nCanonical page:[\s\S]*$/, '');
  for (const [label, text] of [['the sponsors page', htmlText(html)], [mdFile, mdText(md)]]) {
    assert.match(text, /no active sponsor|no sponsor is active/i, `${label} does not say that no sponsor is active`);
    assert.doesNotMatch(text, /sponsored by|presented by|\b(current|featured|official) sponsor\b/i, `${label} names a live sponsor`);
    assert.doesNotMatch(text, /[$€£]\s?\d|\b\d[\d.,]*\s?(usd|eur|dollars?|euros?)\b|\d\s?%/i, `${label} shows a price`);
    assert.doesNotMatch(text, /\d[\d.,]*\s?[km]?\+?\s*(visitors?|visits?|(page ?)?views?|impressions?|clicks?|sessions?|readers?|users?|downloads?)\b|\btraffic\b[^.]{0,40}\d/i, `${label} shows a traffic figure`);
    assert.doesNotMatch(text, /plausible|cloudflare/i, `${label} names Plausible or Cloudflare`);
  }
  const outside = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]).filter((url) => new URL(url).hostname !== 'elixir.menu');
  assert.deepEqual(outside, [], 'the sponsors page links to an outside site, as a real sponsor would be');
});

Then(P + 'the command {string} passes', {timeout: 60000}, function (command) {
  const [program, ...args] = command.split(' ');
  execFileSync(program, args, {stdio: 'pipe', timeout: 50000});
});

Then(P + 'these tool exports are unchanged and mention no sponsor', function (table) {
  for (const {file, sha256} of table.hashes()) {
    assert.equal(sha(fs.readFileSync(path.join(DIST, file))), sha256, `dist/${file} changed`);
    assert.doesNotMatch(read(file), /sponsor/i, `dist/${file} mentions a sponsor`);
  }
});

Then(P + '{string} mentions no sponsor before its sponsor guidance section', function (file) {
  assert.doesNotMatch(agentParts(file, read(file)).before, /sponsor/i, `${file} mentions a sponsor before its sponsor guidance section`);
});

Then(P + '{string} reached from the homepage has these sentences before its sponsor guidance section', function (file, table) {
  const parts = agentParts(file, fromHomepage('/' + file));
  assertContains(`${file} before the sponsor guidance section`, mdText(parts.before), sentences(table));
});

Then(P + '{string} has these sentences inside its sponsor guidance section', function (file, table) {
  assertContains(`the sponsor guidance section of ${file}`, mdText(agentParts(file, read(file)).inside), sentences(table));
});

Then(P + 'the built homepage main content still has SHA-256 {string}', function (expected) {
  const main = read('index.html').match(/<main[\s\S]*<\/main>/);
  assert.ok(main, 'the homepage has no main element');
  assert.equal(sha(main[0]), expected, 'the homepage content changed: picks, their order, the sponsor card and its inquiry link must stay');
});

Then(P + 'these recommendation files are unchanged', function (table) {
  for (const {file, sha256} of table.hashes()) assert.equal(sha(fs.readFileSync(file)), sha256, `${file} changed`);
});

Then(P + 'on the sponsors page and {string}, the paragraph starting {string} follows the independent recommendation and says it is illustrative, optional, a placeholder and that the user keeps the choice', function (mdFile, start) {
  for (const [label, paragraphs] of paragraphSets(mdFile)) {
    const {text, before} = suggestion(label, paragraphs, start);
    assert.ok(before.some((p) => /independent recommendation/i.test(p)), `${label}: the suggestion does not follow the independent recommendation`);
    for (const word of [/illustrative/i, /\boptional\b/i, /placeholder/i, /the user keeps the choice/i]) {
      assert.match(text, word, `${label}: the suggestion no longer says ${word.source}`);
    }
  }
});

Then(P + 'the paragraph starting {string} also says {string}', function (start, words) {
  for (const [label, paragraphs] of paragraphSets('sponsors.md')) {
    assert.ok(suggestion(label, paragraphs, start).text.includes(words), `${label}: the suggestion does not say "${words}"`);
  }
});

// The maintainer wording is free; the rule cannot be stated without these words.
Then(P + '{string} states that defaults are self-hosted', function (file) {
  const text = mdText(fs.readFileSync(file, 'utf8'));
  assert.match(text, /self-host/i, `${file} does not state the self-hosted rule`);
  assert.match(text, /\bdefaults?\b/i, `${file} does not say what the default is`);
});

Then(P + '{string} names the label {string}', function (file, label) {
  assert.ok(mdText(fs.readFileSync(file, 'utf8')).includes(label), `${file} does not name the label ${label}`);
});
