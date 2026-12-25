import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const {Given, When, Then, After} = createRequire(import.meta.url)('@cucumber/cucumber');

const P = 'living-spec-checked-by-every-build: ';
const LIMIT = {timeout: 110000};
const GUARD = path.resolve('features/steps/living-spec-checked-by-every-build__offline/guard.cjs');
const REGISTRATION = "    - name: build\n      run: 'npm run build'\n    - name: spec\n      run: 'sh spec/check.sh'\n";
const INSERTED = "    - name: spec\n      run: 'sh spec/check.sh'\n";
const SKIPPED = ['node_modules', 'dist', '.generated', '.astro', '.git', path.join('.kogen', 'local')];

const sha256 = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

function disposableCopy(world) {
  const root = process.cwd();
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'living-spec-'));
  (world.livingSpecCopies ??= []).push(copy);
  fs.cpSync(root, copy, {recursive: true, filter: (source) => !SKIPPED.includes(path.relative(root, source))});
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(copy, 'node_modules'), 'dir');
  return copy;
}

function run(cwd, command, args, extra = {}) {
  const env = {...process.env, NO_COLOR: '1', ...extra};
  for (const name of ['SITE_MODE', 'ASTRO_TELEMETRY_DISABLED', 'FORCE_COLOR', 'NODE_TEST_CONTEXT']) delete env[name];
  const result = spawnSync(command, args, {cwd, env, encoding: 'utf8', timeout: 100000, maxBuffer: 64 * 1024 * 1024});
  return {status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}`.replace(/\x1b\[[0-9;]*m/g, '')};
}

function registeredCheck(cwd) {
  const registered = fs.readFileSync(path.join(cwd, '.kogen/project.yaml'), 'utf8').includes(REGISTRATION);
  if (!registered) return {registered, status: null, output: ''};
  const offline = {NODE_OPTIONS: `--require ${JSON.stringify(GUARD)}`};
  return {registered, ...run(cwd, 'sh', ['spec/check.sh'], offline)};
}

const tail = (result) => `exit ${result.status}\n${result.output.slice(-3000)}`;

function assertGreen(check) {
  assert.equal(check.status, 0, tail(check));
  assert.match(check.output, /^\S+ pass [1-9]\d*$/m, tail(check));
  assert.match(check.output, /^\S+ fail 0$/m, tail(check));
}

function assertFailedTest(check, cause) {
  assert.ok(check.registered, `no registered spec check rejects ${cause}`);
  assert.notEqual(check.status, 0, `the spec check accepts ${cause}`);
  assert.match(check.output, /^\S+ fail [1-9]\d*$/m, `the spec check ran no failing test for ${cause}\n${tail(check)}`);
}

After(function () {
  for (const copy of this.livingSpecCopies ?? []) fs.rmSync(copy, {recursive: true, force: true});
});

Given(P + 'a disposable copy of the checkout without build outputs', function () {
  this.copy = disposableCopy(this);
});

When(P + 'the spec check registered for every Build runs in the copy', LIMIT, function () {
  this.check = registeredCheck(this.copy);
});

Then(P + 'the registered check is an executable script that passes offline', function () {
  assert.ok(this.check.registered, '.kogen/project.yaml does not register the spec check directly after the build check');
  assert.ok(fs.statSync(path.join(this.copy, 'spec/check.sh')).mode & 0o111, 'spec/check.sh is not executable');
  assertGreen(this.check);
});

const DOMAINS = {GUID: '01-guide-exports', REPR: '02-representations', SPON: '03-sponsorship'};
const specFile = (copy, kind, domain) => fs.readFileSync(path.join(copy, 'spec', kind, `${domain}.${kind === 'prose' ? 'md' : 'feature'}`), 'utf8');

Then(P + 'the features hold {int} scenarios and define and tag these requirements', function (count, table) {
  const scenarios = Object.values(DOMAINS)
    .flatMap((domain) => specFile(this.copy, 'features', domain).split('\n'))
    .filter((line) => /^\s*Scenario( Outline)?:/.test(line));
  assert.equal(scenarios.length, count);
  for (const {id} of table.hashes()) {
    const domain = DOMAINS[id.split('-')[0]];
    assert.match(specFile(this.copy, 'prose', domain), new RegExp(`\\b${id}(?!\\d)`), `prose does not define ${id}`);
    assert.match(specFile(this.copy, 'features', domain), new RegExp(`^\\s*@.*${id}(?!\\d)`, 'm'), `no scenario is tagged ${id}`);
  }
});

Then(P + 'the specification holds these files', function (table) {
  for (const {path: file} of table.hashes()) assert.ok(fs.existsSync(path.join(this.copy, file)), `missing ${file}`);
});

Given(P + 'copies of the checkout that each break one kept promise', function (table) {
  this.broken = table.hashes().map(({file, text, replacement, requirement}) => {
    const copy = disposableCopy(this);
    replace(copy, file, text, replacement);
    return {file, requirement, copy};
  });
});

When(P + 'the spec check registered for every Build runs in each broken copy', LIMIT, function () {
  for (const item of this.broken) item.check = registeredCheck(item.copy);
});

Then(P + 'each of those broken copies fails a test', function () {
  for (const {file, requirement, check} of this.broken) assertFailedTest(check, `a break of ${requirement} in ${file}`);
});

Given(P + 'a disposable copy of the checkout with fresh build outputs', LIMIT, function () {
  this.copy = disposableCopy(this);
  const built = run(this.copy, 'npm', ['run', 'build']);
  assert.equal(built.status, 0, tail(built));
});

function setTimes(target, seconds) {
  fs.utimesSync(target, seconds, seconds);
}

function age(copy, seconds) {
  for (const entry of fs.readdirSync(copy, {withFileTypes: true})) {
    if (['node_modules', 'dist', '.generated'].includes(entry.name)) continue;
    const full = path.join(copy, entry.name);
    if (entry.isDirectory()) age(full, seconds);
    else if (entry.isFile()) setTimes(full, seconds);
  }
  setTimes(copy, seconds);
}

When(P + 'the build freshness script runs after each of these changes', LIMIT, function (table) {
  this.freshness = table.hashes().map(({change, path: file}) => {
    const now = Math.floor(Date.now() / 1000);
    age(this.copy, now - 7200);
    setTimes(path.join(this.copy, 'dist/_routes.json'), now - 3600);
    const markers = ['dist', '.generated'].map((dir) => path.join(this.copy, dir, 'stale-marker'));
    for (const marker of markers) {
      fs.mkdirSync(path.dirname(marker), {recursive: true});
      fs.writeFileSync(marker, '');
    }
    if (change === 'newer') setTimes(path.join(this.copy, file), now);
    if (change === 'missing') fs.rmSync(path.join(this.copy, file));
    const result = run(this.copy, 'node', ['spec/ensure-build.mjs']);
    const kept = markers.filter((marker) => fs.existsSync(marker)).length;
    return {change, file, result, outputs: kept === 0 ? 'rebuilt' : kept === 2 ? 'reused' : 'partly cleared'};
  });
});

Then(P + 'the outputs are reused or rebuilt as follows', function (table) {
  for (const {result} of this.freshness) assert.equal(result.status, 0, tail(result));
  assert.deepEqual(
    this.freshness.map(({change, file, outputs}) => ({change, path: file, outputs})),
    table.hashes(),
  );
  for (const file of ['dist/index.html', 'dist/_routes.json']) assert.ok(fs.existsSync(path.join(this.copy, file)), `missing ${file}`);
});

Then(P + 'a rebuild that produces no outputs runs with telemetry off and fails', LIMIT, function () {
  const manifest = path.join(this.copy, 'package.json');
  const json = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  json.scripts.build = `node -e "require('fs').writeFileSync('telemetry.txt', String(process.env.ASTRO_TELEMETRY_DISABLED))"`;
  fs.writeFileSync(manifest, JSON.stringify(json));
  fs.rmSync(path.join(this.copy, 'dist'), {recursive: true, force: true});
  const result = run(this.copy, 'node', ['spec/ensure-build.mjs']);
  assert.equal(fs.readFileSync(path.join(this.copy, 'telemetry.txt'), 'utf8'), '1');
  assert.notEqual(result.status, 0, 'a build without dist outputs must fail');
});

Then(P + '{string} states {string} and names these paths', function (file, statement, table) {
  const text = fs.readFileSync(file, 'utf8');
  assert.ok(text.includes(statement), `${file} must state ${statement}`);
  for (const {path: named} of table.hashes()) assert.ok(text.includes(named), `${file} must name ${named}`);
});

Then(P + '{string} has SHA-256 {string}', function (file, expected) {
  assert.equal(sha256(file), expected, file);
});

Then(P + 'removing only the spec check restores SHA-256 {string}', function (expected) {
  const yaml = fs.readFileSync('.kogen/project.yaml', 'utf8');
  assert.equal(createHash('sha256').update(yaml.replace(INSERTED, '')).digest('hex'), expected);
});

Then(P + '{string} records SHA-256 {string} for {string}', function (file, expected, subject) {
  assert.ok(fs.readFileSync(file, 'utf8').includes(`| ${subject} | ${expected} |`), `${file} does not record ${expected} for ${subject}`);
});

const append = (copy, file, text) => fs.appendFileSync(path.join(copy, file), text);

const lines = (copy, file) => fs.readFileSync(path.join(copy, file), 'utf8').split('\n');

function findLine(copy, file, pattern) {
  const found = lines(copy, file).find((line) => pattern.test(line));
  assert.ok(found, `${file} holds no line matching ${pattern}`);
  return found;
}

function replace(copy, file, text, replacement) {
  const target = path.join(copy, file);
  const source = fs.readFileSync(target, 'utf8');
  assert.ok(source.includes(text), `${file} no longer holds ${text}`);
  fs.writeFileSync(target, source.replaceAll(text, replacement));
}

function editJson(copy, file, edit) {
  const target = path.join(copy, file);
  const data = JSON.parse(fs.readFileSync(target, 'utf8'));
  edit(data);
  fs.writeFileSync(target, JSON.stringify(data, null, 2));
}

const addItem = (file) => (copy) => editJson(copy, file, ({groups}) => {
  const {items} = groups[0];
  items.push({...items.at(-1), id: `${items.at(-1).id}-added`, tool: 'Added Tool'});
});

const CHANGES = {
  'one more stack recommendation': addItem('content/stack.json'),
  'one more optional tool': addItem('content/optional.json'),
  'one more setup step': (copy) => editJson(copy, 'content/setup.json', ({steps}) => {
    steps.push({...steps.at(-1), title: 'Added step', code: 'mix added'});
  }),
  'an active, named sponsor': (copy) => {
    const page = 'src/pages/sponsors.astro';
    replace(copy, page, 'Example Sponsor', 'Acme Queues');
    replace(copy, page, 'There is no active sponsor today.', 'Acme Queues is the active sponsor.');
    replace(copy, page, 'There is no active sponsor.', 'Acme Queues is the active sponsor.');
  },
};

const PROSE = 'spec/prose/01-guide-exports.md';
const FEATURE = 'spec/features/01-guide-exports.feature';
const definition = (copy) => lines(copy, PROSE).find((line) => /^#.*\bGUID-1(?!\d)/.test(line)) ?? findLine(copy, PROSE, /\bGUID-1(?!\d)/);

const GAPS = {
  'a duplicate prose ID': (copy) => append(copy, PROSE, `\n${definition(copy)}\n`),
  'a prose ID without a scenario': (copy) => append(copy, PROSE, `\n${definition(copy).replace('GUID-1', 'GUID-99')}\n`),
  'an unknown requirement tag': (copy) => {
    const tags = findLine(copy, FEATURE, /^\s*@.*GUID-1(?!\d)/);
    const tag = tags.trim().split(/\s+/).find((token) => token.includes('GUID-1'));
    replace(copy, FEATURE, tags, `${tags} ${tag.replace('GUID-1', 'GUID-99')}`);
  },
  'a scenario without a requirement tag': (copy) => append(copy, FEATURE, `\n  Scenario: Untagged\n${findLine(copy, FEATURE, /^\s*(Given|When|Then) /)}\n`),
  'a step without a definition': (copy) => append(copy, FEATURE, '\n    And a step nothing defines\n'),
  'step definitions left unused': (copy) => {
    for (const file of ['spec/prose/03-sponsorship.md', 'spec/features/03-sponsorship.feature']) fs.rmSync(path.join(copy, file));
  },
};

Given(P + 'a copy of the checkout with these legitimate changes', function (table) {
  this.copy = disposableCopy(this);
  for (const {change} of table.hashes()) CHANGES[change](this.copy);
});

Then(P + 'the spec check stays green', function () {
  assert.ok(this.check.registered, 'no registered spec check stays green after legitimate changes');
  assertGreen(this.check);
});

When(P + 'the spec check registered for every Build runs with each of these traceability gaps', LIMIT, function (table) {
  const copy = disposableCopy(this);
  const spec = path.join(copy, 'spec');
  const pristine = path.join(copy, 'spec-pristine');
  if (fs.existsSync(spec)) fs.cpSync(spec, pristine, {recursive: true});
  this.gaps = table.hashes().map(({gap}) => {
    if (fs.existsSync(pristine)) {
      fs.rmSync(spec, {recursive: true, force: true});
      fs.cpSync(pristine, spec, {recursive: true});
      GAPS[gap](copy);
    }
    return {gap, check: registeredCheck(copy)};
  });
});

Then(P + 'each of those runs fails a test', function () {
  for (const {gap, check} of this.gaps) assertFailedTest(check, gap);
});
