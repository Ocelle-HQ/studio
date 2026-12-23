// Guard rails (research R12, FR-024, US8 s4, PLAN-FRESH-2-001, PLAN-SECURITY-1-003): no script that decides a gate,
// a lens, a bound, a class or a verdict runs or imports the scorecard script, or reads or parses the scorecard or the
// remote-signal snapshot. A textual check: the guarded files have no dynamic imports of other paths.
//
// Guarded: review-plan.mjs, route-implementer.mjs, sync-check.mjs, record-gate.sh, scope-check.sh, guard-commit.sh
// and their shared lib modules, check-hygiene.mjs and every hygiene module, every extension script and its installed
// copy, the CI workflows, and the package.json scripts a workflow runs (followed through pnpm and npm run). Allowed:
// scope-check.sh's `scorecard` role element (a scope pattern list names the files a scorecard branch may change and
// reads neither) may name exactly the scorecard and snapshot paths, as tokens of one single-quoted literal (R1-01);
// the rest of that element is scanned like any other line. Also allowed: the scorecard's own fixture tests in
// test:scripts. Plants are temporary copies of the guarded files. Fixture paths are built from segments.
// Run: node --test tooling/speckit/test/guard-rails.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ALLOW_LIST, RULE_EXCEPTIONS, scanText } from '../../../scripts/hygiene/rules.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const p = (...segments) => segments.join('/');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

// The names whose mention is a run, an import or a read of the scorecard, its output or its snapshot.
const NAMES = [p('profile-scorecard') + '.mjs', p('profile-scorecard') + '.md', p('remote-signals') + '.json'];
const SCORECARD = p('docs', 'governance', 'profile-scorecard.md');
const SNAPSHOT = p('docs', 'governance', 'remote-signals.json');
const SCORECARD_TEST = p('tooling', 'speckit', 'test', 'profile-scorecard.test.mjs');
const THIS_TEST = p('tooling', 'speckit', 'test', 'guard-rails.test.mjs');
const BIN = p('tooling', 'speckit', 'bin');
const SCOPE_CHECK = p(BIN, 'scope-check.sh');
const FIXED = [
  p(BIN, 'review-plan.mjs'), p(BIN, 'route-implementer.mjs'), p(BIN, 'sync-check.mjs'), p(BIN, 'record-gate.sh'),
  SCOPE_CHECK, p(BIN, 'guard-commit.sh'), p('scripts', 'check-hygiene.mjs'),
];

const files = (base, dir, keep = () => true) => {
  const abs = join(base, dir);
  if (!existsSync(abs)) return [];
  return readdirSync(abs).flatMap((name) => {
    const rel = p(dir, name);
    return statSync(join(base, rel)).isDirectory() ? files(base, rel, keep) : keep(rel) ? [rel] : [];
  });
};
const subdirs = (base, dir) => (existsSync(join(base, dir)) ? readdirSync(join(base, dir)).filter((n) => statSync(join(base, dir, n)).isDirectory()) : []);

// Every guarded file under base, repository-relative.
function guardedFiles(base) {
  const extScripts = (ext) => subdirs(base, ext).flatMap((id) => files(base, p(ext, id, 'scripts')));
  return [
    ...FIXED.filter((f) => existsSync(join(base, f))),
    ...files(base, p(BIN, 'lib')),
    ...files(base, p('scripts', 'hygiene')),
    ...extScripts(p('tooling', 'speckit', 'extensions')),
    ...extScripts(p('.specify', 'extensions')),
    ...files(base, p('.github', 'workflows'), (f) => /\.ya?ml$/.test(f)),
  ].sort();
}

// The package.json scripts a workflow runs, at least hygiene and test:scripts, followed through pnpm and npm run.
const RUNS = /\b(?:pnpm(?:\s+run)?|npm\s+run)\s+([A-Za-z0-9:_-]+)/g;
function workflowScripts(base) {
  const scripts = JSON.parse(readFileSync(join(base, 'package.json'), 'utf8')).scripts ?? {};
  const named = (text) => [...text.matchAll(RUNS)].map((m) => m[1]).filter((n) => Object.hasOwn(scripts, n));
  const todo = ['hygiene', 'test:scripts', ...files(base, p('.github', 'workflows'), (f) => /\.ya?ml$/.test(f)).flatMap((f) => named(readFileSync(join(base, f), 'utf8')))];
  const seen = new Set();
  while (todo.length) {
    const n = todo.pop();
    if (seen.has(n)) continue;
    seen.add(n);
    todo.push(...named(scripts[n]));
  }
  return { scripts, names: [...seen].sort() };
}

// The `[scorecard]=` element of scope-check.sh's `allowed` array must be one single-quoted literal: no quote, `$`,
// backtick or backslash inside it, nothing after it. Only its exact path tokens of the scorecard and the snapshot are
// excepted; everything else on the line stays in the text the names are scanned in.
const LITERAL_ELEMENT = /^(\s*\[scorecard\]=)'([^'$`\\]*)'\s*$/;
const EXCEPTED_TOKENS = new Set([SCORECARD, SNAPSHOT]);

// scope-check.sh with the two excepted path tokens removed from its `[scorecard]=` element, as { text }; or
// { problem } when the element is not there exactly once or is not one single-quoted literal.
function withoutScorecardRole(text) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => /^declare -A allowed=\($/.test(l));
  const end = start < 0 ? -1 : lines.findIndex((l, i) => i > start && l === ')');
  const hits = start < 0 || end < 0 ? [] : lines.map((l, i) => (i > start && i < end && /^\s*\[scorecard\]=/.test(l) ? i : -1)).filter((i) => i >= 0);
  if (hits.length !== 1) return { problem: 'no single [scorecard]= element in allowed' };
  const m = LITERAL_ELEMENT.exec(lines[hits[0]]);
  if (!m) return { problem: 'the [scorecard]= element is not one single-quoted literal' };
  const rest = m[2].split(/\s+/).filter((t) => t && !EXCEPTED_TOKENS.has(t));
  lines[hits[0]] = `${m[1]}'${rest.join(' ')}'`;
  return { text: lines.join('\n') };
}

// Every mention of a scorecard name in the guarded files and workflow scripts under base, as "where: name".
function violations(base) {
  const out = [];
  for (const rel of guardedFiles(base)) {
    let text = readFileSync(join(base, rel), 'utf8');
    if (rel === SCOPE_CHECK) {
      const role = withoutScorecardRole(text);
      if (role.problem) {
        out.push(`${rel}: ${role.problem}`);
        continue;
      }
      text = role.text;
    }
    for (const name of NAMES) if (text.includes(name)) out.push(`${rel}: ${name}`);
  }
  const { scripts, names } = workflowScripts(base);
  for (const n of names) {
    const cmd = scripts[n].replaceAll(SCORECARD_TEST, '');
    for (const name of NAMES) if (cmd.includes(name)) out.push(`package.json scripts.${n}: ${name}`);
  }
  return out;
}

// A temporary copy of every guarded file and package.json.
function copy() {
  const d = mkdtempSync(join(tmpdir(), 'guard-rails-'));
  temps.push(d);
  for (const rel of [...guardedFiles(root), 'package.json']) {
    mkdirSync(dirname(join(d, rel)), { recursive: true });
    cpSync(join(root, rel), join(d, rel));
  }
  return d;
}
const append = (d, rel, line) => writeFileSync(join(d, rel), `${readFileSync(join(d, rel), 'utf8')}${line}\n`);

test('the guarded set covers the gate scripts, the hygiene gate, both extension script copies and the workflows (R12)', () => {
  const list = guardedFiles(root);
  for (const f of FIXED) assert.ok(list.includes(f), `${f} is guarded and exists`);
  for (const ext of [p('tooling', 'speckit', 'extensions'), p('.specify', 'extensions')]) {
    for (const s of ['verdict.sh', 'status.sh', 'tdd-check.sh', 'route.sh']) assert.ok(list.some((f) => f.startsWith(`${ext}/`) && f.endsWith(`/scripts/${s}`)), `${ext} ${s}`);
  }
  assert.ok(list.some((f) => f.startsWith(p('scripts', 'hygiene') + '/')), 'the hygiene modules');
  assert.ok(list.some((f) => f.startsWith(p('.github', 'workflows') + '/')), 'the CI workflows');
});

test('no guarded script, workflow or workflow-run package.json script runs, imports or reads the scorecard (FR-024)', () => {
  assert.deepEqual(violations(root), []);
});

test('the real scope-check.sh passes with its scorecard role entry, which names the scorecard files (PLAN-FRESH-2-001)', () => {
  const text = readFileSync(join(root, SCOPE_CHECK), 'utf8');
  const element = text.split('\n').find((l) => /^\s*\[scorecard\]=/.test(l));
  const literal = LITERAL_ELEMENT.exec(element ?? '');
  assert.ok(literal, 'the element is one single-quoted literal');
  const tokens = literal[2].split(/\s+/).filter(Boolean);
  assert.ok(tokens.includes(SCORECARD) && tokens.includes(SNAPSHOT), 'the exception is used, not vacuous');
  const role = withoutScorecardRole(text);
  assert.ok(role.text !== undefined, `exactly one literal scorecard element in allowed: ${role.problem}`);
  assert.ok(!NAMES.some((n) => role.text.includes(n)), 'no other mention');
  assert.ok(!violations(root).some((v) => v.startsWith(SCOPE_CHECK)));
});

test('CI runs the guard rails: test:scripts, which a workflow runs, lists this file', () => {
  const { scripts, names } = workflowScripts(root);
  assert.ok(names.includes('test:scripts'), 'a workflow runs test:scripts');
  assert.ok(scripts['test:scripts'].split(/\s+/).includes(THIS_TEST), `test:scripts lists ${THIS_TEST}`);
  assert.ok(scripts['test:scripts'].split(/\s+/).includes(SCORECARD_TEST), 'the scorecard runs in CI only through its fixture tests');
});

test('plant: a workflow that mentions the scorecard script fails', () => {
  const d = copy();
  append(d, p('.github', 'workflows', 'ci.yml'), `      - run: node ${p(BIN, 'profile-scorecard.mjs')} generate`);
  assert.deepEqual(violations(d), [`${p('.github', 'workflows', 'ci.yml')}: ${NAMES[0]}`]);
});

test('plant: profile-scorecard.mjs check appended to the hygiene script fails', () => {
  const d = copy();
  const pkg = JSON.parse(readFileSync(join(d, 'package.json'), 'utf8'));
  pkg.scripts.hygiene += ` && node ${p(BIN, 'profile-scorecard.mjs')} check`;
  writeFileSync(join(d, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
  assert.deepEqual(violations(d), [`package.json scripts.hygiene: ${NAMES[0]}`]);
});

test('plant: a script a workflow reaches only through pnpm or npm run fails', () => {
  const d = copy();
  const pkg = JSON.parse(readFileSync(join(d, 'package.json'), 'utf8'));
  pkg.scripts['scorecard:peek'] = `cat ${SCORECARD}`;
  pkg.scripts.hygiene += ' && npm run scorecard:peek';
  writeFileSync(join(d, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
  assert.deepEqual(violations(d), [`package.json scripts.scorecard:peek: ${NAMES[1]}`]);
});

test('plant: a line reading the snapshot in a copy of scope-check.sh fails, outside the scorecard element', () => {
  const d = copy();
  append(d, SCOPE_CHECK, `cat ${SNAPSHOT}`);
  assert.deepEqual(violations(d), [`${SCOPE_CHECK}: ${NAMES[2]}`]);
  const twice = copy();
  const text = readFileSync(join(twice, SCOPE_CHECK), 'utf8');
  writeFileSync(join(twice, SCOPE_CHECK), text.replace(/^(\s*\[scorecard\]=.*)$/m, `$1\n  [scorecard]='${SNAPSHOT}'`));
  assert.deepEqual(violations(twice), [`${SCOPE_CHECK}: no single [scorecard]= element in allowed`], 'a second element is not the exception');
});

test('plant: an installed extension script that runs the scorecard fails', () => {
  const d = copy();
  const rel = p('.specify', 'extensions', 'story', 'scripts', 'verdict.sh');
  append(d, rel, `node "$root/${p(BIN, 'profile-scorecard.mjs')}" measure >/dev/null`);
  assert.deepEqual(violations(d), [`${rel}: ${NAMES[0]}`]);
});

test('the hygiene content scan covers the scorecard and the snapshot: a planted sandbox path is flagged, nothing excludes them (PLAN-SECURITY-1-003)', () => {
  const planted = `| x | ${'/' + 'tmp/' + 'claude-' + '0'}/scratch |\n`;
  for (const rel of [SCORECARD, SNAPSHOT]) {
    assert.ok(scanText(rel, planted).some((f) => f.rule === 'scratchpad-path'), `${rel} is scanned`);
    for (const e of RULE_EXCEPTIONS) assert.ok(!e.filePatterns.some((re) => re.test(rel)), `no rule exception covers ${rel}`);
    assert.ok(!ALLOW_LIST.some((e) => e.file === rel), `no allow-list entry for ${rel}`);
    const ignored = spawnSync('git', ['check-ignore', '-q', rel], { cwd: root });
    assert.equal(ignored.status, 1, `${rel} is not git-ignored, so the scan lists it`);
  }
  assert.ok(!readFileSync(join(root, 'scripts', 'check-hygiene.mjs'), 'utf8').includes(p('docs', 'governance')), 'check-hygiene.mjs excludes nothing under docs/governance');
});

// Review round 1 (R1-01): the exception covers only the two path tokens of a single-quoted literal element.
const plantElement = (value) => {
  const d = copy();
  const text = readFileSync(join(d, SCOPE_CHECK), 'utf8');
  const next = text.replace(/^(\s*)\[scorecard\]=.*$/m, (_, indent) => `${indent}[scorecard]=${value}`);
  assert.notEqual(next, text, 'the plant changed the element');
  writeFileSync(join(d, SCOPE_CHECK), next);
  return d;
};
const NOT_LITERAL = `${SCOPE_CHECK}: the [scorecard]= element is not one single-quoted literal`;

test('plant: a command substitution inside the scorecard element of scope-check.sh fails (R1-01)', () => {
  const d = plantElement(`'${SCORECARD} ${SNAPSHOT}'"$(node ${p(BIN, 'profile-scorecard.mjs')} check >/dev/null)"`);
  assert.deepEqual(violations(d), [NOT_LITERAL]);
  const bare = plantElement(`'${SCORECARD} ${SNAPSHOT}'$(true)`);
  assert.deepEqual(violations(bare), [NOT_LITERAL], 'a substitution that names nothing fails too');
});

test('plant: a profile-scorecard.mjs mention inside the single-quoted scorecard element fails (R1-01)', () => {
  const d = plantElement(`'${SCORECARD} ${SNAPSHOT} ${p(BIN, 'profile-scorecard.mjs')}'`);
  assert.deepEqual(violations(d), [`${SCOPE_CHECK}: ${NAMES[0]}`]);
  const suffixed = plantElement(`'${SCORECARD}.bak ${SNAPSHOT}'`);
  assert.deepEqual(violations(suffixed), [`${SCOPE_CHECK}: ${NAMES[1]}`], 'only the exact path tokens are excepted');
});

test('plant: a double-quoted scorecard element fails (R1-01)', () => {
  const d = plantElement(`"${SCORECARD} ${SNAPSHOT}"`);
  assert.deepEqual(violations(d), [NOT_LITERAL]);
});
