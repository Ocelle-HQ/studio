// Fixture builders for the story runner's browser tests that need no real browser (specs/032 T001, T002, T004, T006;
// test:scripts): a browser cache laid out as Playwright's (chromium-<R> and chromium_headless_shell-<R> with their
// INSTALLATION_COMPLETE markers and a shell-script "executable"), a provider chain @vitest/browser-playwright ->
// playwright -> playwright-core whose playwright-core is the stand-in in provider/, a stub vitest that replays the
// recorded reports kept in this directory, and the recorded reports themselves with their placeholders filled in.
import { chmodSync, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const write = (p, text, mode) => {
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text);
  if (mode) chmodSync(p, mode);
};

/**
 * A browser cache under `dir`. Each build: {rev, full = true, headless = true, exec = true, version}: `full` and
 * `headless` say whether chromium-<rev> and chromium_headless_shell-<rev> carry INSTALLATION_COMPLETE (false: the
 * directory without the marker; null: no directory); `exec: false` leaves the executable without its x bit.
 */
export function makeCache(dir, builds) {
  mkdirSync(dir, { recursive: true });
  for (const { rev, full = true, headless = true, exec = true, version = `159.0.0.${rev}` } of builds) {
    if (full !== null) {
      write(join(dir, `chromium-${rev}`, 'chrome-linux64', 'chrome'), '#!/bin/sh\nexit 0\n', 0o755);
      if (full) write(join(dir, `chromium-${rev}`, 'INSTALLATION_COMPLETE'), '');
    }
    if (headless !== null) {
      write(join(dir, `chromium_headless_shell-${rev}`, 'chrome-headless-shell-linux64', 'chrome-headless-shell'), `#!/bin/sh\necho "Chromium ${version}"\n`, exec ? 0o755 : 0o644);
      if (headless) write(join(dir, `chromium_headless_shell-${rev}`, 'INSTALLATION_COMPLETE'), '');
    }
  }
  return dir;
}

const browsersJson = (rev) => `${JSON.stringify({ comment: 'fixture', browsers: [
  { name: 'chromium', revision: String(rev), installByDefault: true },
  { name: 'chromium-headless-shell', revision: String(rev), installByDefault: true },
  { name: 'firefox', revision: '9001', installByDefault: true },
] }, null, 2)}\n`;

/** A stand-in playwright-core package in `dir` pinning `rev`; `behaviour` picks a launch failure (provider/). */
export function makeCore(dir, rev, behaviour = null) {
  write(join(dir, 'package.json'), `${JSON.stringify({ name: 'playwright-core', version: '0.0.0-fixture', type: 'module', exports: { '.': { import: './index.mjs' }, './package.json': './package.json' } })}\n`);
  copyFileSync(join(here, 'provider', 'playwright-core.index.mjs'), join(dir, 'index.mjs'));
  write(join(dir, 'browsers.json'), browsersJson(rev));
  if (behaviour) write(join(dir, 'behaviour'), `${behaviour}\n`);
  return dir;
}

/**
 * The provider chain under `nodeModules` (a node_modules directory): @vitest/browser-playwright with playwright and
 * playwright-core nested below it, as pnpm's layout reaches them, pinning `rev`. Returns the playwright-core directory.
 * `chain: 'flat'` puts the three side by side instead; `missing` leaves one of them out.
 */
export function installProvider(nodeModules, { rev = 1234, behaviour = null, chain = 'nested', missing = '' } = {}) {
  const bp = join(nodeModules, '@vitest', 'browser-playwright');
  const pw = chain === 'nested' ? join(bp, 'node_modules', 'playwright') : join(nodeModules, 'playwright');
  const core = chain === 'nested' ? join(pw, 'node_modules', 'playwright-core') : join(nodeModules, 'playwright-core');
  if (missing !== '@vitest/browser-playwright') write(join(bp, 'package.json'), '{"name":"@vitest/browser-playwright","version":"0.0.0-fixture"}\n');
  if (missing !== 'playwright') write(join(pw, 'package.json'), '{"name":"playwright","version":"0.0.0-fixture"}\n');
  if (missing !== 'playwright-core') makeCore(core, rev, behaviour);
  return core;
}

/** A decoy playwright and playwright-core (pinning `rev`) directly under `nodeModules`. */
export function installDecoy(nodeModules, rev) {
  write(join(nodeModules, 'playwright', 'package.json'), '{"name":"playwright","version":"0.0.0-decoy"}\n');
  makeCore(join(nodeModules, 'playwright-core'), rev);
}

/** The stub vitest at <root>/node_modules/.bin/vitest; returns its data directory (<root>/node_modules/.stub). */
export function installVitestStub(root) {
  const bin = join(root, 'node_modules', '.bin', 'vitest');
  mkdirSync(dirname(bin), { recursive: true });
  copyFileSync(join(here, 'provider', 'vitest-stub.sh'), bin);
  chmodSync(bin, 0o755);
  const data = join(root, 'node_modules', '.stub');
  mkdirSync(data, { recursive: true });
  return data;
}

/**
 * One project's replay for the stub vitest: `report` (a JSON text or object, or null for none), `code`, `unhandled`
 * (messages, or null for no story-reporter record), `out` (the tool's output) and `hang` (null: the stub exits with
 * `code`; 'hang': after the replay it writes its pid to <project>.pid and sleeps; 'term-parent': the same, after
 * sending SIGTERM to its parent).
 */
export function stubProject(data, project, { report = null, code = 0, unhandled = [], out = '', hang = null } = {}) {
  if (report !== null) writeFileSync(join(data, `${project}.json`), typeof report === 'string' ? report : JSON.stringify(report));
  writeFileSync(join(data, `${project}.code`), String(code));
  if (Array.isArray(unhandled)) writeFileSync(join(data, `${project}.unhandled`), JSON.stringify({ unhandled }));
  writeFileSync(join(data, `${project}.out`), out);
  if (hang !== null) writeFileSync(join(data, `${project}.hang`), hang);
}

/**
 * A recorded file of this directory (no-browser, missing-package, disconnect) with its placeholders filled in:
 * @PKG@ the package directory, @BROWSER_DIR@ the browser directory, @REPORT@ the report file.
 */
export function recorded(name, { pkg, browserDir = '/nonexistent-browser-dir', report = 'report.json' }) {
  return readFileSync(join(here, name), 'utf8').split('@PKG@').join(pkg).split('@BROWSER_DIR@').join(browserDir).split('@REPORT@').join(report);
}

/** A vitest 4 JSON report; each file is {file (absolute), status, message, assertions: [status | {status, failure}]}. */
export function vitestReport(files) {
  const st = (a) => (typeof a === 'string' ? a : a.status);
  const all = files.flatMap((f) => (f.assertions ?? []).map(st));
  const failedFiles = files.filter((f) => f.status === 'failed').length;
  return JSON.stringify({
    numTotalTestSuites: files.length, numPassedTestSuites: files.length - failedFiles, numFailedTestSuites: failedFiles,
    numPendingTestSuites: 0, numTotalTests: all.length, numPassedTests: all.filter((s) => s === 'passed').length,
    numFailedTests: all.filter((s) => s === 'failed').length, numPendingTests: 0, numTodoTests: 0, startTime: 1798669660769,
    success: failedFiles === 0,
    testResults: files.map((f) => ({
      assertionResults: (f.assertions ?? []).map((a, i) => ({
        ancestorTitles: [], fullName: `case ${i}`, status: st(a), title: `case ${i}`, duration: 1,
        failureMessages: st(a) === 'failed' ? [a.failure ?? `AssertionError: expected 3 to be 4 // Object.is equality\n    at ${f.file}:3:40`] : [], meta: {}, tags: [],
      })),
      startTime: 1798669662021, endTime: 1798669662023, status: f.status ?? 'passed', message: f.message ?? '', name: f.file,
    })),
  });
}
