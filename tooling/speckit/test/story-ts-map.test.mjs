// The one TypeScript mapping module (specs/034 plan D3, FR-013; US5): mission-shell's mapping moved out of the
// runner's MS_MAP heredoc into tooling/speckit/bin/story-ts-map.mjs, fed recorded tool output directly. mapVitest()
// maps a vitest JSON report (rule "014": mission-shell `logic`, exits unchanged) and records the tool-level causes of
// FR-013's closed list in `problems`; mapTypecheck("svelte-check", …) keeps svelte-check's rules and its own five
// problem strings. The recorded output is copied from the mission-shell fixtures of story-test-exit.test.mjs.
// The module is loaded with a dynamic import() inside each test, so a missing module is an assertion failure.
// Run: node --test tooling/speckit/test/story-ts-map.test.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

const MODULE = new URL('../bin/story-ts-map.mjs', import.meta.url).href;
const load = async () => {
  const mod = await import(MODULE).catch(() => ({}));
  assert.equal(typeof mod.mapVitest, 'function', 'tooling/speckit/bin/story-ts-map.mjs exports no mapVitest');
  assert.equal(typeof mod.mapTypecheck, 'function', 'tooling/speckit/bin/story-ts-map.mjs exports no mapTypecheck');
  return mod;
};

const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));
// A worktree directory; nothing is written in it (the mapping reads only the recorded output it is given).
const worktree = () => {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'story-ts-map-')));
  temps.push(d);
  return d;
};

const MS = 'packages/mission-shell';
const MS_TEST = `${MS}/test`;
const B = 'test/logic/b.test.ts';
// Built in two parts, so the runner reading this file's output never takes a recorded wording for a real one.
const NOT_FOUND_MODULE = 'Cannot ' + 'find module';
const NOT_FOUND_PACKAGE = 'Cannot ' + 'find package';

// ---- recorded vitest 4 JSON reports (the vtReport() fixture of story-test-exit.test.mjs) ----
const vtReport = (wt, files) => {
  const st = (a) => (typeof a === 'string' ? a : a.status);
  const all = files.flatMap((f) => (f.assertions ?? []).map(st));
  const failedFiles = files.filter((f) => f.status === 'failed').length;
  return JSON.stringify({
    numTotalTestSuites: files.length, numPassedTestSuites: files.length - failedFiles, numFailedTestSuites: failedFiles,
    numPendingTestSuites: 0, numTotalTests: all.length, numPassedTests: all.filter((s) => s === 'passed').length,
    numFailedTests: all.filter((s) => s === 'failed').length, numPendingTests: 0, numTodoTests: 0, startTime: 1797900200946,
    success: failedFiles === 0 && all.length > 0,
    testResults: files.map((f) => ({
      assertionResults: (f.assertions ?? []).map((a, i) => ({
        ancestorTitles: [], fullName: `case ${i}`, status: st(a), title: `case ${i}`, duration: 1,
        failureMessages: st(a) === 'failed' ? [`AssertionError: expected 3 to be 4 // Object.is equality\n    at ${join(wt, MS, f.file ?? 'x')}:3:40`] : [], meta: {}, tags: [],
      })),
      startTime: 1797900201108, endTime: 1797900201115, status: f.status ?? 'passed', message: f.message ?? '', name: f.name ?? join(wt, MS, f.file),
    })),
  });
};
const LOGIC_PASS = [{ file: 'test/logic/a.test.ts', assertions: ['passed', 'passed'] }];
const NO_UNHANDLED = JSON.stringify({ unhandled: [] });
const A_PASSED = { [`${MS_TEST}/logic/a.test.ts`]: { exit: 0, signals: [] } };

// mapVitest with mission-shell's options; returns the record and the log lines.
async function vitest(wt, report, code, unhandled = NO_UNHANDLED) {
  const { mapVitest } = await load();
  const lines = [];
  const rec = mapVitest(report, code, unhandled, { wt, pkgDir: MS, testRoots: [MS_TEST], rule: '014', label: 'logic', log: (s) => lines.push(s) });
  return { rec, lines };
}

// ---- mapVitest: the records of today (014 rule), unchanged ----
test('mapVitest: a passing logic run is exit 0 with the same record as before the move and no problems key', async () => {
  const wt = worktree();
  const { rec } = await vitest(wt, vtReport(wt, LOGIC_PASS), 0);
  assert.deepEqual(rec, { exit: 0, unhandled: [], files: A_PASSED, outside: [] });
  assert.equal(JSON.stringify(rec), JSON.stringify({ exit: 0, unhandled: [], files: A_PASSED, outside: [] }), 'key order changed');
});

test('mapVitest: a failed assertion is exit 1 and adds no problem entry', async () => {
  const wt = worktree();
  const { rec, lines } = await vitest(wt, vtReport(wt, [...LOGIC_PASS, { file: B, status: 'failed', assertions: ['passed', 'failed'] }]), 1);
  assert.deepEqual(rec, { exit: 1, unhandled: [], files: { ...A_PASSED, [`${MS}/${B}`]: { exit: 1, signals: [] } }, outside: [] });
  assert.ok(lines.some((l) => l.startsWith(`logic: ${MS}/${B} exit 1 (failed: case 1: AssertionError`)), lines.join('\n'));
});

test('mapVitest: a file-level module error is exit 2 with its module error and candidates, and adds no problem entry', async () => {
  const wt = worktree();
  const message = `${NOT_FOUND_MODULE} '../../src/core/nope' imported from ${join(wt, MS, B)}`;
  const { rec } = await vitest(wt, vtReport(wt, [...LOGIC_PASS, { file: B, status: 'failed', message, assertions: [] }]), 1);
  assert.deepEqual(rec, {
    exit: 2,
    unhandled: [],
    files: {
      ...A_PASSED,
      [`${MS}/${B}`]: {
        exit: 2,
        signals: ['module-not-found'],
        module_errors: [{ specifier: '../../src/core/nope', importer: `${MS}/${B}`, candidates: [`${MS}/src/core/nope`, `${MS}/src/core/nope.ts`, `${MS}/src/core/nope.tsx`, `${MS}/src/core/nope/index.ts`] }],
      },
    },
    outside: [],
  });
});

test('mapVitest: a missing package is exit 2 with missing-package and no problem entry', async () => {
  const wt = worktree();
  const message = `${NOT_FOUND_PACKAGE} 'story-absent-pkg' imported from ${join(wt, MS, B)}`;
  const { rec } = await vitest(wt, vtReport(wt, [{ file: B, status: 'failed', message, assertions: [] }]), 1);
  assert.equal(rec.exit, 2);
  assert.deepEqual(rec.files[`${MS}/${B}`], { exit: 2, signals: ['missing-package'] });
  assert.equal('problems' in rec, false, JSON.stringify(rec));
});

test('mapVitest: an unhandled error is exit 2, kept in unhandled, with no problem entry', async () => {
  const wt = worktree();
  const { rec } = await vitest(wt, vtReport(wt, LOGIC_PASS), 1, JSON.stringify({ unhandled: [`Error: boom at ${join(wt, MS, 'test/logic/a.test.ts')}:3:9`] }));
  assert.deepEqual(rec, { exit: 2, unhandled: [`Error: boom at ${MS}/test/logic/a.test.ts:3:9`], files: A_PASSED, outside: [] });
});

test('mapVitest: no record from the story reporter fails closed (2, an unhandled entry) with no problem entry', async () => {
  const wt = worktree();
  const { rec } = await vitest(wt, vtReport(wt, LOGIC_PASS), 0, null);
  assert.equal(rec.exit, 2);
  assert.equal(rec.unhandled.length, 1);
  assert.match(rec.unhandled[0], /story reporter/);
  assert.equal('problems' in rec, false, JSON.stringify(rec));
});

test('mapVitest: a file outside the worktree is an outside entry {file: null, exit 2, signals [other]}', async () => {
  const wt = worktree();
  const elsewhere = worktree();
  const { rec } = await vitest(wt, vtReport(wt, [...LOGIC_PASS, { name: join(elsewhere, 'other.test.ts'), status: 'failed', message: 'Transform failed.', assertions: [] }]), 1);
  assert.deepEqual(rec, { exit: 2, unhandled: [], files: A_PASSED, outside: [{ file: null, exit: 2, signals: ['other'] }] });
  assert.equal(JSON.stringify(rec).includes(elsewhere), false, 'the record holds a path outside the worktree');
});

// ---- mapVitest: the tool-level causes of FR-013's closed list (data-model.md "Problem entry", vitest list) ----
test('mapVitest: zero tests is exit 2 with problems ["no tests ran"], the log line unchanged', async () => {
  const wt = worktree();
  const { rec, lines } = await vitest(wt, vtReport(wt, []), 1);
  assert.equal(rec.exit, 2);
  assert.deepEqual(rec.problems, ['no tests ran']);
  assert.ok(lines.includes('logic: unusable: no tests ran (numTotalTests 0)'), lines.join('\n'));
});

test('mapVitest: no report is exit 2 with problems ["no report"], the log line unchanged', async () => {
  const wt = worktree();
  const { rec, lines } = await vitest(wt, null, 1);
  assert.deepEqual(rec, { exit: 2, unhandled: [], files: {}, outside: [], problems: ['no report'] });
  assert.ok(lines.includes('logic: unusable: no readable vitest JSON report (vitest exit 1)'), lines.join('\n'));
});

test('mapVitest: a report that is not JSON is exit 2 with problems ["report could not be parsed"]', async () => {
  const wt = worktree();
  const { rec } = await vitest(wt, '{"numTotalTests": 2, "testResults": [', 1);
  assert.deepEqual(rec, { exit: 2, unhandled: [], files: {}, outside: [], problems: ['report could not be parsed'] });
});

test('mapVitest: a report that parses to no object is exit 2 with problems ["report could not be parsed"]', async () => {
  const wt = worktree();
  const { rec } = await vitest(wt, 'null', 1);
  assert.deepEqual(rec, { exit: 2, unhandled: [], files: {}, outside: [], problems: ['report could not be parsed'] });
});

test('mapVitest: vitest not installed is exit 2 with one problem beginning "could not start", the log line unchanged', async () => {
  const wt = worktree();
  const { rec, lines } = await vitest(wt, null, 'none', null);
  assert.equal(rec.exit, 2);
  assert.equal(rec.problems?.length, 1, JSON.stringify(rec));
  assert.match(rec.problems[0], /^could not start(: |$)/);
  assert.ok(lines.includes('logic: unusable: vitest is not installed (no node_modules/.bin/vitest)'), lines.join('\n'));
});

test('mapVitest: tool exit 3 with no failed test is exit 2 with problems ["tool exit 3"], recorded as unhandled as before', async () => {
  const wt = worktree();
  const { rec } = await vitest(wt, vtReport(wt, LOGIC_PASS), 3);
  assert.deepEqual(rec, {
    exit: 2,
    unhandled: ['vitest exited 3 with no failed test and no file-level error'],
    files: A_PASSED,
    outside: [],
    problems: ['tool exit 3'],
  });
});

test('mapVitest: rule 014 keeps a failed test with tool exit 3 at 1 (exits unchanged) and still records "tool exit 3"', async () => {
  const wt = worktree();
  const { rec } = await vitest(wt, vtReport(wt, [...LOGIC_PASS, { file: B, status: 'failed', assertions: ['failed'] }]), 3);
  assert.equal(rec.exit, 1);
  assert.deepEqual(rec.problems, ['tool exit 3']);
});

test('mapVitest: tool exit 1 with a failed test and tool exit 0 give no "tool exit" problem', async () => {
  const wt = worktree();
  const { rec: one } = await vitest(wt, vtReport(wt, [{ file: B, status: 'failed', assertions: ['failed'] }]), 1);
  const { rec: zero } = await vitest(wt, vtReport(wt, LOGIC_PASS), 0);
  assert.equal('problems' in one, false, JSON.stringify(one));
  assert.equal('problems' in zero, false, JSON.stringify(zero));
});

test('mapVitest: two tool-level causes give two problem entries, one per cause', async () => {
  const wt = worktree();
  const { rec } = await vitest(wt, null, 4);
  assert.equal(rec.exit, 2);
  assert.deepEqual(rec.problems, ['no report', 'tool exit 4']);
});

test('mapVitest: a rule other than "014" is refused in this phase (the "034" rule comes with the new suites)', async () => {
  const { mapVitest } = await load();
  const wt = worktree();
  assert.throws(() => mapVitest(vtReport(wt, LOGIC_PASS), 0, NO_UNHANDLED, { wt, pkgDir: MS, testRoots: [MS_TEST], rule: 'nope' }), /rule/);
});

// ---- mapTypecheck("svelte-check", …): the rules and the five problem strings, unchanged ----
const diag = (file, code, message = 'Type error.', type = 'ERROR') =>
  `1797900200380 ${JSON.stringify({ type, filename: file, start: { line: 0, character: 6 }, end: { line: 0, character: 7 }, message, code })}`;
const START = (wt) => `1797900200379 START ${JSON.stringify(join(wt, MS))}`;
const COMPLETED = (errors, warnings = 0) => `1797900200381 COMPLETED 241 FILES ${errors} ERRORS ${warnings} WARNINGS ${errors + warnings ? 1 : 0} FILES_WITH_PROBLEMS`;
const scOutput = (wt, lines) => `${[START(wt), ...lines].join('\n')}\n`;

async function svelteCheck(wt, output, code) {
  const { mapTypecheck } = await load();
  const lines = [];
  const rec = mapTypecheck('svelte-check', output, code, { wt, pkgDir: MS, testRoots: [MS_TEST], log: (s) => lines.push(s) });
  return { rec, lines };
}

test('mapTypecheck svelte-check: no diagnostics is exit 0, {exit, files, outside} and no problems key', async () => {
  const wt = worktree();
  const { rec } = await svelteCheck(wt, scOutput(wt, [COMPLETED(0)]), 0);
  assert.equal(JSON.stringify(rec), JSON.stringify({ exit: 0, files: {}, outside: [] }));
});

test('mapTypecheck svelte-check: a test-located type mismatch is exit 1, the file at 1', async () => {
  const wt = worktree();
  const { rec, lines } = await svelteCheck(wt, scOutput(wt, [diag('test/types.test.ts', 2322, "Type 'number' is not assignable to type 'string'."), COMPLETED(1)]), 1);
  assert.deepEqual(rec, { exit: 1, files: { [`${MS_TEST}/types.test.ts`]: { exit: 1, signals: [] } }, outside: [] });
  assert.ok(lines.includes(`svelte-check: ${MS_TEST}/types.test.ts exit 1 (ERROR TS2322 Type 'number' is not assignable to type 'string'.)`), lines.join('\n'));
});

test('mapTypecheck svelte-check: TS2307 gives module-not-found with candidates for a relative specifier, missing-package for a bare one', async () => {
  const wt = worktree();
  const { rec } = await svelteCheck(wt, scOutput(wt, [
    diag('test/logic/a.test.ts', 2307, `${NOT_FOUND_MODULE} '../../src/core/nope' or its corresponding type declarations.`),
    diag('test/logic/b.test.ts', 2307, `${NOT_FOUND_MODULE} 'story-absent-pkg' or its corresponding type declarations.`),
    COMPLETED(2),
  ]), 1);
  assert.deepEqual(rec, {
    exit: 2,
    files: {
      [`${MS_TEST}/logic/a.test.ts`]: {
        exit: 2,
        signals: ['module-not-found'],
        module_errors: [{ specifier: '../../src/core/nope', importer: `${MS_TEST}/logic/a.test.ts`, candidates: [`${MS}/src/core/nope`, `${MS}/src/core/nope.ts`, `${MS}/src/core/nope.tsx`, `${MS}/src/core/nope/index.ts`] }],
      },
      [`${MS_TEST}/logic/b.test.ts`]: { exit: 2, signals: ['missing-package'] },
    },
    outside: [],
  });
});

test('mapTypecheck svelte-check: a diagnostic in a source file (outside the test roots) is exit 2 with signal other', async () => {
  const wt = worktree();
  const { rec } = await svelteCheck(wt, scOutput(wt, [diag('src/core/math.ts', 2322, 'Located outside test.'), COMPLETED(1)]), 1);
  assert.deepEqual(rec, { exit: 2, files: { [`${MS}/src/core/math.ts`]: { exit: 2, signals: ['other'] } }, outside: [] });
});

test('mapTypecheck svelte-check: a diagnostic outside the worktree is an outside entry, no path recorded', async () => {
  const wt = worktree();
  const elsewhere = worktree();
  const { rec } = await svelteCheck(wt, scOutput(wt, [diag(join(elsewhere, 'outside.d.ts'), 2322), COMPLETED(1)]), 1);
  assert.deepEqual(rec, { exit: 2, files: {}, outside: [{ file: null, exit: 2, signals: ['other'] }] });
});

test('mapTypecheck svelte-check: not installed is exit 2 with no problems key, the log line unchanged', async () => {
  const wt = worktree();
  const { rec, lines } = await svelteCheck(wt, '', 'none');
  assert.equal(JSON.stringify(rec), JSON.stringify({ exit: 2, files: {}, outside: [] }));
  assert.ok(lines.includes('svelte-check: unusable: svelte-check is not installed (no node_modules/.bin/svelte-check)'), lines.join('\n'));
});

// svelte-check's own vocabulary, each string pinned on a recorded case (plan D3: the same strings before and after).
for (const [want, lines, code] of [
  ['tool exit 3', () => [COMPLETED(0)], 3],
  ['no COMPLETED line in its output', () => [], 0],
  ['2 diagnostic lines could not be parsed', () => ['1797900200380 {"type":"ERROR","filename":"test/types.test.ts",}', '1797900200380 {not json}', COMPLETED(0)], 0],
  ['COMPLETED counts 2 diagnostics, 1 parsed', () => [diag('test/types.test.ts', 2322), COMPLETED(2)], 1],
  ['tool exit 1 with no diagnostic', () => [COMPLETED(0)], 1],
]) {
  test(`mapTypecheck svelte-check: "${want}" is its problem string, exit 2`, async () => {
    const wt = worktree();
    const { rec, lines: log } = await svelteCheck(wt, scOutput(wt, lines()), code);
    assert.equal(rec.exit, 2);
    assert.deepEqual(rec.problems, [want]);
    assert.ok(log.includes(`svelte-check: unusable: ${want}`), log.join('\n'));
  });
}

test('mapTypecheck: a tool other than svelte-check is refused in this phase (tsc comes with the desktop suite)', async () => {
  const { mapTypecheck } = await load();
  const wt = worktree();
  assert.throws(() => mapTypecheck('nope', '', 0, { wt, pkgDir: MS, testRoots: [MS_TEST] }), /tool/);
});

// ---- rel(): the worktree-relative path helper (constitution VII, FR-017) ----
test('rel: a path inside the worktree is worktree-relative with forward slashes; outside, empty or not a string is null', async () => {
  const mod = await load();
  assert.equal(typeof mod.rel, 'function', 'tooling/speckit/bin/story-ts-map.mjs exports no rel');
  const wt = worktree();
  const elsewhere = worktree();
  assert.equal(mod.rel(wt, join(wt, MS, 'test/a.test.ts')), `${MS}/test/a.test.ts`);
  assert.equal(mod.rel(wt, `${MS}/src/x.ts`), `${MS}/src/x.ts`);
  assert.equal(mod.rel(wt, join(elsewhere, 'x.ts')), null);
  assert.equal(mod.rel(wt, wt), null);
  assert.equal(mod.rel(wt, ''), null);
  assert.equal(mod.rel(wt, undefined), null);
});

// ---- the problem vocabularies (data-model.md "Problem entry") ----
test('the vitest and svelte-check problem vocabularies are exported as closed lists', async () => {
  const mod = await load();
  assert.deepEqual(mod.VITEST_PROBLEMS, ['no tests ran', 'no report', 'could not start', 'tool exit', 'report could not be parsed']);
  assert.deepEqual(mod.SVELTE_CHECK_PROBLEMS, ['tool exit', 'no COMPLETED line in its output', 'diagnostic lines could not be parsed', 'COMPLETED counts', 'tool exit 1 with no diagnostic']);
  assert.ok(Object.isFrozen(mod.VITEST_PROBLEMS) && Object.isFrozen(mod.SVELTE_CHECK_PROBLEMS), 'the vocabularies are not frozen');
});
