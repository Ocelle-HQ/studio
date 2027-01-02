// The one TypeScript mapping (specs/034 plan D3, FR-013): the vitest classification every vitest tool shares
// (specs/014 D5/D14, specs/032 plan D4) and the typecheck mapping, as functions over recorded tool output, so the
// runner's suites share one mapping and tooling/speckit/test/story-ts-map.test.mjs feeds it recorded output directly.
//
// vitestRecord() maps one vitest run (its JSON report, its exit, the story reporter's record of the run's unhandled
// errors and, for the browser tools, its output) to the tool record {exit, unhandled, files, outside} and its
// tool-level problems: 2 on a missing report, zero tests, a file-level error (a file failed with a message and no
// failed assertion), a resolution error in a failed file's message or a failed assertion's messages (never 1), a
// non-zero exit with no failed test and no file-level error (recorded as unhandled), an unhandled error the story
// reporter recorded, or no record from it; else 1 on a failed test. The report's `success` field is never read (a run
// whose browser never started reports success with zero tests). A bare specifier gives the signal missing-package, also
// in vite's import analysis wording (`Failed to resolve import "<spec>" from "<file>"`, which a browser run prints in
// its output while the report says only "Failed to import test file") and in its dependency scan (`could not be
// resolved`). Playwright's closed or disconnected wording, vitest's "Failed to run the test <file>" unhandled error and
// its "Some tests are still running" report warning (the forms a browser killed mid-run gives, phase-1 probe) give the
// signal `disconnected`; the caller records the browser cause. browserRun() runs vitestTool() per browser tool after
// the browser start and the bound helper's status (plan D1, D12).
//
// Exports: mapVitest() and mapTypecheck() (plan D3), rel(), the problem vocabularies, vitestTool() and browserRun()
// (the runner's gates tool, mission-ui and mission-shell `unit`), and missionShell() (the runner's mission-shell
// mapping). The problem strings of FR-013 are recorded for mission-shell `logic` (mapVitest); the gates and browser
// tools' records are unchanged.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const realOf = (p) => { try { return fs.realpathSync(p); } catch { return p; } };
// The worktree's paths: rel() makes a path worktree-relative, or null when it is outside (constitution VII); strip()
// removes the worktree's path from a message.
function worktree(wt) {
  const roots = [...new Set([path.resolve(wt), realOf(path.resolve(wt))])];
  const rel = (p) => {
    if (typeof p !== 'string' || p === '') return null;
    const abs = path.resolve(wt, p);
    for (const variant of new Set([abs, realOf(abs)])) {
      for (const r of roots) {
        const x = path.relative(r, variant);
        if (x && !x.startsWith('..') && !path.isAbsolute(x)) return x.split(path.sep).join('/');
      }
    }
    return null;
  };
  const strip = (m) => roots.reduce((t, r) => t.split(`${r}/`).join('').split(r).join('.'), String(m));
  return { roots, rel, strip };
}
// Replaces each [path, label] pair (also as its realpath) in a text, longest first.
function pathRedactor(pairs) {
  const all = [];
  for (const [p, label] of pairs) {
    if (!p) continue;
    for (const v of new Set([p, path.resolve(p), realOf(p)])) if (v && v !== '/') all.push([v.replace(/\/+$/, ''), label]);
  }
  all.sort((a, b) => b[0].length - a[0].length);
  return (text) => all.reduce((t, [p, label]) => t.split(p).join(label), String(text ?? ''));
}
const firstLine = (s) => String(s ?? '').split('\n')[0].trim();
const isRelativeSpec = (s) => /^(\.{1,2}(\/|$)|\/|file:)/.test(s);
const addSignal = (entry, s) => { if (s && !entry.signals.includes(s)) entry.signals.push(s); };
const addModuleError = (entry, e) => {
  entry.module_errors = entry.module_errors ?? [];
  if (!entry.module_errors.some((x) => JSON.stringify(x) === JSON.stringify(e))) entry.module_errors.push(e);
};
// FR-018 condition 2 (plan D14): the TypeScript resolution candidates of a relative or path specifier, from the
// importer's directory: as written, and .js to .ts/.tsx, .mjs to .mts, .cjs to .cts, extensionless to .ts, .tsx and
// /index.ts; worktree-relative, a candidate outside the worktree dropped.
const SUBST = { '.js': ['.ts', '.tsx'], '.mjs': ['.mts'], '.cjs': ['.cts'] };
function tsCandidates(spec, importerAbs, rel) {
  let base;
  if (spec.startsWith('file:')) {
    try { base = fileURLToPath(spec); } catch { return []; }
  } else if (spec.startsWith('/')) {
    base = spec;
  } else {
    base = path.resolve(path.dirname(importerAbs), spec);
  }
  const ext = path.extname(base);
  const list = [base];
  if (SUBST[ext]) for (const e of SUBST[ext]) list.push(`${base.slice(0, -ext.length)}${e}`);
  else if (ext === '') list.push(`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'));
  return [...new Set(list.map(rel).filter((p) => p !== null))];
}
// specs/032 FR-017 (plan D8, workspace-deep): the TypeScript candidates of a bare `<pkg>/<subpath>` specifier whose
// package is an installed workspace member, or null. The member is the nearest node_modules/<pkg> above the importer
// whose real path lies inside the worktree and outside every node_modules directory (pnpm's link to the member, by the
// manifests the install used: HEAD's in the flow's base and scaffold runs); the candidates are those of the subpath in
// that directory. A package-root specifier, a subpath with an empty, `.` or `..` segment, a package that is not
// installed or not a workspace member gives null, and the import stays a missing package.
function workspaceCandidates(spec, importerAbs, rel) {
  if (typeof spec !== 'string' || isRelativeSpec(spec) || /^[A-Za-z][A-Za-z0-9+.-]*:/.test(spec)) return null;
  const parts = spec.split('/');
  const n = spec.startsWith('@') ? 2 : 1;
  if (parts.length <= n || parts.slice(n).some((x) => x === '' || x === '.' || x === '..')) return null;
  for (let d = path.dirname(importerAbs); ; d = path.dirname(d)) {
    const link = path.join(d, 'node_modules', ...parts.slice(0, n));
    if (fs.existsSync(link)) {
      const dir = realOf(link);
      if (/[\\/]node_modules([\\/]|$)/.test(dir) || rel(dir) === null) return null;
      return tsCandidates(path.join(dir, ...parts.slice(n)), importerAbs, rel);
    }
    if (path.dirname(d) === d) return null;
  }
}
// A package or module that did not resolve, in the wordings vitest 4 and vite 7 print (operator decision R1-01 option a):
// null when the message carries none, else the D14 signal. A specifier that cannot be parsed, or a resolution failure
// that is not a missing module, gets `other`.
const RESOLUTION = [
  [/Cannot find package '([^']+)'/, 'missing-package'],
  [/Cannot find module '([^']+)'/],
  [/Cannot find module (\S+) imported from /],
  [/Failed to load url (\S+)/],
  [/Failed to resolve import "([^"]+)"/],
  [/The following dependenc(?:y is|ies are) imported but could not be resolved/, 'missing-package'],
  [/Failed to resolve module specifier "[^"]*"/, 'other'],
  [/Directory import '[^']*' is not supported/, 'other'],
  [/ERR_MODULE_NOT_FOUND|Cannot find module/, 'other'],
];
function resolutionSignal(message) {
  for (const [re, fixed] of RESOLUTION) {
    const m = re.exec(message);
    if (!m) continue;
    if (fixed) return fixed;
    return isRelativeSpec(m[1]) ? 'module-not-found' : 'missing-package';
  }
  return null;
}
function vitestSignal(message) {
  const resolution = resolutionSignal(message);
  if (resolution) return resolution;
  if (/SyntaxError/.test(message)) return 'syntax';
  return 'other';
}
// Playwright's closed or disconnected wording and vitest's own forms for a browser that went away mid-run.
const DISCONNECT = /Target page, context or browser has been closed|Browser has been disconnected|browser has disconnected|Failed to run the test /;
const STILL_RUNNING = /Some tests are still running when generating the JSON report/;
// The specifier and the importer of a vitest import error, or null when the message names no relative specifier
// (with `bare`, no specifier) and no importer inside the worktree. vite writes the importer relative to the tool's
// working directory (pkgAbs).
function importError(message, pkgAbs, rel, { bare = false } = {}) {
  const forms = [
    [/Cannot find module '([^']+)' imported from (\S+)/, (imp) => path.resolve(imp)],
    // vitest's form for a bare specifier whose package path did not resolve (a workspace member's deep path included).
    [/Cannot find package '([^']+)' imported from (\S+)/, (imp) => path.resolve(imp)],
    [/Cannot find module (\S+) imported from (\S+)/, (imp) => path.resolve(imp)],
    [/Failed to resolve import "([^"]+)" from "([^"]+)"/, (imp) => path.resolve(pkgAbs, imp)],
  ];
  for (const [re, abs] of forms) {
    const m = re.exec(message);
    if (!m) continue;
    const importerAbs = abs(m[2]);
    const importer = rel(importerAbs);
    if ((!bare && !isRelativeSpec(m[1])) || importer === null) return null;
    return { spec: m[1], importer, importerAbs };
  }
  return null;
}
// The run's unhandled errors as the story reporter recorded them (D14), as written, from the text of its record (null:
// no record). No readable record fails closed: the run's unhandled errors are unknown.
function unhandledErrors(text) {
  let record;
  try { record = JSON.parse(text); } catch { record = null; }
  if (!record || !Array.isArray(record.unhandled)) return ['no record from the story reporter (story-vitest-reporter.mjs): the run\'s unhandled errors are unknown'];
  return record.unhandled.map(String);
}

/**
 * One vitest run's record from its recorded output.
 * @param {string|null} reportText  the JSON report's text (null: no report was written)
 * @param {string} codeArg  vitest's exit ("none" when vitest is not installed)
 * @param {string|null} unhandledText  the story reporter's record's text (null: no record)
 * @param {{label: string, log: (s: string) => void, wt: string, pkgAbs: string, outText?: string|null,
 *   clean?: (s: string) => string}} o  outText: the tool's output (the browser tools; null for `logic` and gates);
 *   clean: applied to every message logged or recorded (the browser tools' cache and per-run directory redaction)
 * @returns {{tool: {exit: number, unhandled: string[], files: object, outside: object[]}, disconnected: boolean,
 *   problems: string[]}}  problems: the tool-level causes of FR-013's closed list (VITEST_PROBLEMS), in that order
 */
function vitestRecord(reportText, codeArg, unhandledText, { label, log, wt, pkgAbs, outText = null, clean = (s) => s }) {
  const { rel, strip } = worktree(wt);
  const tool = { exit: 0, unhandled: [], files: {}, outside: [] };
  const problems = [];
  let disconnected = false;
  if (codeArg === 'none') {
    log(`${label}: unusable: vitest is not installed (no node_modules/.bin/vitest)`);
    problems.push('could not start: vitest is not installed');
    tool.exit = 2;
    return { tool, disconnected, problems };
  }
  const code = Number(codeArg);
  const toolExit = code === 0 || code === 1 ? [] : [`tool exit ${code}`];
  let report = null;
  if (typeof reportText === 'string') {
    try { report = JSON.parse(reportText); } catch { report = null; }
  }
  if (report === null || typeof report !== 'object') {
    log(`${label}: unusable: no readable vitest JSON report (vitest exit ${code})`);
    problems.push(typeof reportText === 'string' ? 'report could not be parsed' : 'no report', ...toolExit);
    tool.exit = 2;
    return { tool, disconnected, problems };
  }
  // vite's import analysis and dependency scan in the output (browser tools): the specifiers that did not resolve,
  // with their importers made worktree-relative from the tool's working directory.
  // eslint-disable-next-line no-control-regex -- the ANSI colour codes (ESC [ ... m) in the tool's output
  const text = String(outText ?? '').replace(/\x1b\[[0-9;]*m/g, '');
  const vite = [];
  for (const m of text.matchAll(/Failed to resolve import "([^"]+)" from "([^"]+)"/g)) {
    const importerAbs = path.resolve(pkgAbs, m[2]);
    if (!vite.some((v) => v.spec === m[1] && v.importerAbs === importerAbs)) vite.push({ spec: m[1], importer: rel(importerAbs), importerAbs });
  }
  const scanned = [];
  const scan = /The following dependenc(?:y is|ies are) imported but could not be resolved:([\s\S]*?)(?:Are they installed\?|$)/.exec(text);
  if (scan) for (const m of scan[1].matchAll(/^\s+(\S+)\s+\(imported by /gm)) scanned.push(m[1]);
  const bareMissing = [...new Set([...vite.filter((v) => !isRelativeSpec(v.spec)).map((v) => v.spec), ...scanned])];
  if (STILL_RUNNING.test(text)) disconnected = true;
  let worst = 0;
  let fileLevel = false;
  for (const result of Array.isArray(report.testResults) ? report.testResults : []) {
    const asserts = Array.isArray(result.assertionResults) ? result.assertionResults : [];
    const failed = asserts.filter((a) => a.status === 'failed');
    const entry = { exit: 0, signals: [] };
    let detail = '';
    const message = String(result.message ?? '');
    const file = rel(typeof result.name === 'string' ? result.name : '');
    // A failed file with a message is a file-level error when no assertion failed (none ran, every one skipped or
    // todo after a failing beforeAll, or a failing afterAll after they passed; R1-01, R1-07), or when its message is
    // a resolution error. A resolution error in a failed assertion's messages makes the file 2 as well, never 1.
    const resolved = failed.flatMap((a) => (Array.isArray(a.failureMessages) ? a.failureMessages : [])
      .map(String).filter((m) => resolutionSignal(m)).map((m) => [a, m]));
    const gone = failed.some((a) => (Array.isArray(a.failureMessages) ? a.failureMessages : []).some((m) => DISCONNECT.test(String(m))));
    if (result.status === 'failed' && message !== '' && (failed.length === 0 || resolutionSignal(message))) {
      entry.exit = 2;
      fileLevel = true;
      if (DISCONNECT.test(message)) {
        disconnected = true;
        addSignal(entry, 'disconnected');
        detail = ` (file-level error: ${clean(strip(firstLine(message)))})`;
      } else if (outText !== null && /^Failed to import test file\b/.test(message) && !resolutionSignal(message)) {
        // A browser run's import failure: the report names no cause, vite's output does. An import of this file that
        // did not resolve gives its own signal; otherwise a package the run could not resolve (imported through a
        // source file) gives missing-package; otherwise `other`.
        const own = vite.filter((v) => v.importer !== null && v.importer === file);
        if (own.length) {
          for (const v of own) {
            const deep = isRelativeSpec(v.spec) ? null : workspaceCandidates(v.spec, v.importerAbs, rel);
            if (isRelativeSpec(v.spec) || deep) {
              addSignal(entry, 'module-not-found');
              addModuleError(entry, { specifier: v.spec, importer: file, candidates: deep ?? tsCandidates(v.spec, v.importerAbs, rel) });
            } else {
              addSignal(entry, 'missing-package');
            }
          }
          detail = ` (file-level error: the test file did not load: ${own.map((v) => `Failed to resolve import "${v.spec}"`).join('; ')})`;
        } else if (bareMissing.length) {
          addSignal(entry, 'missing-package');
          detail = ` (file-level error: the test file did not load; packages the run could not resolve: ${bareMissing.join(', ')})`;
        } else {
          addSignal(entry, 'other');
          detail = ' (file-level error: the test file did not load, and the output names no import that did not resolve)';
        }
      } else {
        let signal = vitestSignal(message);
        // A workspace member's deep path that did not resolve, in a file with no assertion results (specs/032 FR-017):
        // the import is that file's own, and its module error carries the candidates in the member's directory.
        let parsed = null;
        if (signal === 'missing-package' && asserts.length === 0) {
          const bare = importError(message, pkgAbs, rel, { bare: true });
          const deep = bare && bare.importer === file ? workspaceCandidates(bare.spec, bare.importerAbs, rel) : null;
          if (deep) {
            signal = 'module-not-found';
            parsed = { ...bare, candidates: deep };
          }
        }
        // A relative module that did not resolve, in a file with no assertion results (D14): its module error from
        // vitest 4's "Cannot find module '<spec>' imported from <importer>" (or vite's "Failed to resolve import"
        // form), the importer made worktree-relative; a message that cannot be parsed, or an importer outside the
        // worktree, gets `other`.
        if (!parsed) parsed = signal === 'module-not-found' && asserts.length === 0 ? importError(message, pkgAbs, rel) : null;
        if (signal === 'module-not-found' && asserts.length === 0 && !parsed) addSignal(entry, 'other');
        else addSignal(entry, signal);
        if (parsed) addModuleError(entry, { specifier: parsed.spec, importer: parsed.importer, candidates: parsed.candidates ?? tsCandidates(parsed.spec, parsed.importerAbs, rel) });
        detail = ` (file-level error: ${clean(firstLine(message))})`;
      }
    } else if (resolved.length) {
      entry.exit = 2;
      for (const [, m] of resolved) addSignal(entry, resolutionSignal(m));
      detail = ` (resolution error: ${resolved.map(([a, m]) => `${a.fullName}: ${clean(firstLine(m))}`).join('; ')})`;
    } else if (gone) {
      entry.exit = 2;
      disconnected = true;
      addSignal(entry, 'disconnected');
      detail = ' (the browser went away during its tests)';
    } else if (failed.length) {
      entry.exit = 1;
      detail = ` (failed: ${failed.map((a) => `${a.fullName}: ${clean(firstLine(a.failureMessages?.[0]))}`).join('; ')})`;
    }
    if (file === null) tool.outside.push({ file: null, ...entry });
    else tool.files[file] = entry;
    worst = Math.max(worst, entry.exit);
    log(`${label}: ${file ?? '<outside the worktree>'} exit ${entry.exit}${detail}`);
  }
  const total = Number(report.numTotalTests);
  const failedTests = Number(report.numFailedTests);
  if (!(total > 0)) {
    log(`${label}: unusable: no tests ran (numTotalTests ${report.numTotalTests})`);
    problems.push('no tests ran');
    worst = 2;
  }
  if (failedTests > 0) worst = Math.max(worst, 1);
  for (const raw of unhandledErrors(unhandledText)) {
    const message = clean(strip(raw));
    tool.unhandled.push(message);
    log(`${label}: unusable: unhandled error: ${firstLine(message)}`);
    if (DISCONNECT.test(raw)) {
      disconnected = true;
      const named = /Failed to run the test (\S+?)\.?(?:\s|$)/.exec(raw);
      const file = named ? rel(named[1]) : null;
      if (file !== null) {
        const entry = tool.files[file] ?? { exit: 0, signals: [] };
        entry.exit = 2;
        addSignal(entry, 'disconnected');
        tool.files[file] = entry;
        log(`${label}: ${file} exit 2 (its tests did not finish: the browser went away)`);
      }
    }
  }
  if (code !== 0 && !(failedTests > 0) && !fileLevel && !tool.unhandled.length && !disconnected) {
    const message = `vitest exited ${code} with no failed test and no file-level error`;
    tool.unhandled.push(message);
    log(`${label}: unusable: ${message}`);
  }
  if (disconnected) log(`${label}: browser disconnected mid-run (the files the report omits did not run)`);
  if (tool.unhandled.length || disconnected) worst = 2;
  tool.exit = worst;
  problems.push(...toolExit);
  return { tool, disconnected, problems };
}
// A file's text, or null when it cannot be read.
const readText = (file) => { try { return fs.readFileSync(file, 'utf8'); } catch { return null; } };
/**
 * One vitest tool's record from its files (the runner's gates tool and browser tools): vitestRecord() over the JSON
 * report json, the exit code and the story reporter's record unhandledFile.
 * @returns {{tool: {exit: number, unhandled: string[], files: object, outside: object[]}, disconnected: boolean,
 *   problems: string[]}}
 */
export function vitestTool({ label, log, wt, pkgAbs, json, code, unhandledFile, outText = null, clean = (s) => s }) {
  return vitestRecord(readText(json), String(code), readText(unhandledFile), { label, log, wt, pkgAbs, outText, clean });
}
// The browser start's record and each browser tool's verdict (specs/032 plan D1, D4, D12), shared by the mission-ui
// mapper and mission-shell's `unit`. args holds, per tool, its name, its exit ("none" when vitest is not installed,
// "no-browser" when the browser did not start, "bound" when it ran under story-bound.mjs), the browser API port and the
// files of its JSON report, story-reporter record, output and bound status. Prints each tool's output and verdicts with
// the cache and the per-run directory redacted. Returns {browser, tools, exit}; exit is the worst tool, and 2 when a
// tool was due and the browser did not start.
export function browserRun({ log, wt, pkgAbs, browserDir, browserJson, boundSeconds, boundSource, args }) {
  const redact = pathRedactor([[browserDir, '<browser-dir>'], [path.dirname(browserDir), '<runner-temp>'], [process.env.STORY_BROWSER_CACHE, '$STORY_BROWSER_CACHE']]);
  const clean = (s) => redact(s);
  let browser = { started: false, pinned: null, launched: null, cause: null };
  try {
    const b = JSON.parse(fs.readFileSync(browserJson, 'utf8'));
    browser = { started: b.started === true, pinned: b.pinned ?? null, launched: b.launched ?? null, cause: b.cause ?? null };
  } catch {
    if (args.length) browser.cause = 'launch-failed';
  }
  const tools = {};
  let exit = 0;
  // A tool whose evidence is not read (plan D12): 2, its report and record left alone.
  const unread = (cause) => ({ exit: 2, cause, unhandled: [], files: {}, outside: [] });
  for (let i = 0; i + 7 <= args.length; i += 7) {
    const [name, code, port, json, unhandledFile, outPath, statusFile] = args.slice(i, i + 7);
    if (code === 'no-browser') {
      log(`${name}: not run: the browser did not start (${browser.cause ?? 'no result from the browser start'})`);
      tools[name] = unread(null);
      exit = 2;
      continue;
    }
    if (code !== 'none') log(`${name}: vitest run --project ${name} --reporter=json --reporter=story-vitest-reporter.mjs --browser.api.port=${port}`);
    let out;
    try { out = fs.readFileSync(outPath, 'utf8'); } catch { out = ''; }
    const shown = clean(out).replace(/\n+$/, '');
    if (shown) process.stdout.write(`${shown}\n`);
    // The bound helper's status (story-bound.mjs), read instead of its exit code.
    let vitestCode = code;
    let verdict = null;
    if (code === 'bound') {
      let st;
      try { st = JSON.parse(fs.readFileSync(statusFile, 'utf8')); } catch { st = null; }
      const survivors = Number.isInteger(st?.survivors) && st.survivors > 0 ? st.survivors : 0;
      if (st?.timed_out === true) {
        log(`${name}: unusable: tool timed out (${boundSeconds} s, ${boundSource})`);
        verdict = unread('timeout');
      } else if (st?.timed_out === false && typeof st.interrupted === 'string') {
        log(`${name}: unusable: the bound helper was interrupted (${st.interrupted})`);
        verdict = unread(null);
      } else if (st?.timed_out === false && typeof st.signal === 'string') {
        log(`${name}: unusable: vitest was ended by ${st.signal}`);
        verdict = unread(null);
      } else if (st?.timed_out === false && Number.isInteger(st.code)) {
        vitestCode = String(st.code);
      } else {
        log(`${name}: unusable: the bound helper wrote no status`);
        verdict = unread(null);
      }
      if (survivors) log(`${name}: ${survivors} processes still running after the kill`);
    }
    if (verdict === null) {
      const { tool, disconnected } = vitestTool({ label: name, log, wt, pkgAbs, json, code: vitestCode, unhandledFile, outText: out, clean });
      if (disconnected) browser.cause = 'disconnected';
      verdict = { exit: tool.exit, cause: null, unhandled: tool.unhandled, files: tool.files, outside: tool.outside };
    }
    tools[name] = verdict;
    log(`${name}: exit ${verdict.exit}`);
    exit = Math.max(exit, verdict.exit);
  }
  if (args.length && !browser.started) exit = 2;
  return { browser, tools, exit };
}

// ---- the TypeScript typecheck mapping (specs/034 plan D3): svelte-check for mission-shell, unchanged ----
// TypeScript's unresolved set: a module, package, type library or file that did not resolve (014 D5).
const UNRESOLVED = new Set([2307, 2792, 7016, 2688, 6053, 2306]);
// Whether a worktree-relative file lies under one of the test roots (worktree-relative directories).
const underRoots = (file, roots) => file !== null && roots.some((r) => file.startsWith(`${r.replace(/\/+$/, '')}/`));

/**
 * One svelte-check run (`--output machine-verbose`) mapped to its tool record {exit, files, outside, problems?}: 1 for
 * diagnostics in files under testRoots outside the unresolved set, 2 for an unresolved-set code, a diagnostic outside
 * testRoots or the worktree, or a tool-level cause (SVELTE_CHECK_PROBLEMS, recorded in problems). A relative TS2307 in
 * a test file records its module error with the candidates (014 D14); a workspace member's deep path the candidates in
 * the member's directory (specs/032 FR-017).
 */
function svelteCheck(output, codeArg, { wt, pkgAbs, testRoots, log }) {
  const { rel } = worktree(wt);
  const tool = { exit: 0, files: {}, outside: [] };
  if (codeArg === 'none') {
    log('svelte-check: unusable: svelte-check is not installed (no node_modules/.bin/svelte-check)');
    tool.exit = 2;
    return tool;
  }
  const code = Number(codeArg);
  const text = String(output ?? '');
  const diags = [];
  let completed = null;
  let unparsed = 0;
  for (const line of text.split('\n')) {
    const j = /^\d+\s+(\{.*\})\s*$/.exec(line);
    if (j) {
      try { diags.push(JSON.parse(j[1])); } catch { unparsed++; }
      continue;
    }
    const c = /^\d+\s+COMPLETED\s+\d+\s+FILES\s+(\d+)\s+ERRORS\s+(\d+)\s+WARNINGS/.exec(line);
    if (c) completed = Number(c[1]) + Number(c[2]);
  }
  const problems = [];
  if (code !== 0 && code !== 1) problems.push(`tool exit ${code}`);
  if (completed === null) problems.push('no COMPLETED line in its output');
  if (unparsed) problems.push(`${unparsed} diagnostic lines could not be parsed`);
  if (completed !== null && completed !== diags.length) problems.push(`COMPLETED counts ${completed} diagnostics, ${diags.length} parsed`);
  if (completed !== null && code === 1 && diags.length === 0) problems.push('tool exit 1 with no diagnostic');
  const outside = new Map();
  const details = new Map();
  for (const d of diags) {
    const name = typeof d.filename === 'string' ? d.filename : '';
    const abs = name ? path.resolve(pkgAbs, name) : '';
    const file = rel(abs);
    const code = Number(d.code);
    let exit = 1;
    let signal = null;
    let spec;
    let deep = null;
    if (code === 2307) {
      exit = 2;
      spec = /Cannot find module '([^']+)'/.exec(d.message ?? '')?.[1];
      // A workspace member's deep path (specs/032 FR-017) is a missing module in that member, not a missing package.
      deep = spec !== undefined && !isRelativeSpec(spec) && abs ? workspaceCandidates(spec, abs, rel) : null;
      signal = spec === undefined ? 'other' : isRelativeSpec(spec) || deep ? 'module-not-found' : 'missing-package';
    } else if (UNRESOLVED.has(code)) {
      exit = 2;
      signal = 'other';
    }
    if (!underRoots(file, testRoots)) {
      exit = 2;
      signal = 'other';
    }
    const key = file ?? `\0${abs}`;
    let entry;
    if (file === null) {
      entry = outside.get(key) ?? { file: null, exit: 0, signals: [] };
      outside.set(key, entry);
    } else {
      entry = tool.files[file] ?? { exit: 0, signals: [] };
      tool.files[file] = entry;
    }
    entry.exit = Math.max(entry.exit, exit);
    if (exit === 2) addSignal(entry, signal);
    // A relative TS2307 in a test file: its module error, with the importer (the file) and the candidates (D14, O3 a);
    // a workspace member's deep path: the candidates in the member's directory (FR-017).
    if (signal === 'module-not-found' && file !== null) addModuleError(entry, { specifier: spec, importer: file, candidates: deep ?? tsCandidates(spec, abs, rel) });
    details.set(key, [...(details.get(key) ?? []), `${d.type ?? 'ERROR'} TS${d.code} ${firstLine(d.message)}`]);
  }
  tool.outside = [...outside.values()];
  for (const [key, entry] of [...Object.entries(tool.files), ...outside.entries()]) {
    const shown = key.startsWith('\0') ? '<outside the worktree>' : key;
    log(`svelte-check: ${shown} exit ${entry.exit} (${details.get(key).join('; ')})`);
  }
  const worst = Math.max(0, ...Object.values(tool.files).map((e) => e.exit), ...tool.outside.map((e) => e.exit));
  if (problems.length) {
    log(`svelte-check: unusable: ${problems.join('; ')}`);
    tool.problems = problems;
  }
  tool.exit = problems.length ? 2 : worst;
  return tool;
}

// ---- the exported mapping (specs/034 plan D3) ----
/** The closed problem vocabularies (data-model.md "Problem entry"): each entry begins with one of these texts. */
export const VITEST_PROBLEMS = Object.freeze(['no tests ran', 'no report', 'could not start', 'tool exit', 'report could not be parsed']);
export const SVELTE_CHECK_PROBLEMS = Object.freeze(['tool exit', 'no COMPLETED line in its output', 'diagnostic lines could not be parsed', 'COMPLETED counts', 'tool exit 1 with no diagnostic']);

/** A path made worktree-relative (forward slashes), or null when it is outside the worktree, empty or not a string. */
export function rel(wt, p) {
  return worktree(wt).rel(p);
}

/**
 * A vitest tool's record from its recorded output: {exit, unhandled, files, outside} (014 FR-003, D14) plus
 * `problems` when it has a tool-level cause (FR-013: VITEST_PROBLEMS, one entry per cause); no key when it has none.
 * @param {string|null} report  the JSON report's text (null: no report was written)
 * @param {number|string} code  vitest's exit ("none" when vitest is not installed)
 * @param {string|null} unhandled  the story reporter's record's text (null: no record)
 * @param {{wt?: string, pkgDir: string, testRoots?: string[], rule: string, label?: string, log?: (s: string) => void}} o
 *   wt the worktree (default the working directory); pkgDir the package directory (worktree-relative or absolute),
 *   vitest's working directory; rule "014" (mission-shell `logic`: its exits do not change, FR-013). The new suites'
 *   rule "034" and their testRoots arrive with those suites (plan Phasing); until then any other rule is refused.
 */
export function mapVitest(report, code, unhandled, { wt = process.cwd(), pkgDir, rule, label = 'vitest', log = () => {} } = {}) {
  if (rule !== '014') throw new Error(`mapVitest: rule '${rule}' is not supported (rule 014 only)`);
  const { tool, problems } = vitestRecord(report ?? null, String(code), unhandled ?? null, { label, log, wt, pkgAbs: path.resolve(wt, pkgDir) });
  return problems.length ? { ...tool, problems } : tool;
}

/**
 * A typecheck tool's record from its recorded output. svelte-check (`--output machine-verbose`): {exit, files,
 * outside, problems?}, its rules and its problem strings (SVELTE_CHECK_PROBLEMS) as before the move. `tsc` and the
 * suppression arrive with the desktop suite (plan Phasing); until then any other tool is refused.
 * @param {string} tool  "svelte-check"
 * @param {string} output  the tool's output
 * @param {number|string} code  its exit ("none" when it is not installed)
 * @param {{wt?: string, pkgDir: string, testRoots: string[], log?: (s: string) => void}} o  testRoots: worktree-relative
 *   directories; a diagnostic in a file outside them is 2
 */
export function mapTypecheck(tool, output, code, { wt = process.cwd(), pkgDir, testRoots, log = () => {} } = {}) {
  if (tool !== 'svelte-check') throw new Error(`mapTypecheck: tool '${tool}' is not supported (svelte-check only)`);
  return svelteCheck(output, code === 'none' ? 'none' : String(code), { wt, pkgAbs: path.resolve(wt, pkgDir), testRoots, log });
}

/**
 * The runner's mission-shell mapping (story-test.sh): argv is the worktree, the package directory (worktree-relative),
 * the svelte-check output file and exit ("none" when not installed), the vitest JSON report and exit ("none"), the story
 * reporter's record of the run's unhandled errors (story-vitest-reporter.mjs, plan D14), and the file the suite's
 * result-file entry is written to; then, when `unit` was due, the per-run browser directory, the browser start's result
 * file, the bound in seconds and its source, and unit's seven browserRun() arguments. Prints the log lines, writes the
 * entry {exit, tools: {svelte_check, logic, unit?}, browser?} and sets the process exit code to the suite's exit.
 */
export function missionShell(argv) {
  const [wt, msRel, scOut, scCodeArg, vtJson, vtCodeArg, vtUnhandled, outFile, ...unitArgs] = argv;
  const log = (s) => console.log(`story-test: mission-shell: ${s}`);
  const msAbs = path.resolve(wt, msRel);
  const testRoots = [`${msRel}/test`];
  const sc = svelteCheck(scCodeArg === 'none' ? '' : readText(scOut) ?? '', scCodeArg, { wt, pkgAbs: msAbs, testRoots, log });
  log(`svelte-check: exit ${sc.exit}`);
  const lg = mapVitest(readText(vtJson), vtCodeArg, readText(vtUnhandled), { wt, pkgDir: msRel, testRoots, rule: '014', label: 'logic', log });
  log(`logic: exit ${lg.exit}`);
  let exit = Math.max(sc.exit, lg.exit);
  const entry = { exit, tools: { svelte_check: sc, logic: lg } };
  if (unitArgs.length) {
    const [browserDir, browserJson, boundSeconds, boundSource, ...args] = unitArgs;
    const unit = browserRun({ log, wt, pkgAbs: msAbs, browserDir, browserJson, boundSeconds, boundSource, args });
    entry.tools.unit = unit.tools.unit ?? { exit: 2, cause: null, unhandled: [], files: {}, outside: [] };
    entry.browser = unit.browser;
    exit = Math.max(exit, unit.exit, entry.tools.unit.exit);
  }
  entry.exit = exit;
  fs.writeFileSync(outFile, JSON.stringify(entry));
  // exitCode, not process.exit(), as in NODE_MAP: exiting at once would drop the tail of a large log (ARCH-002).
  process.exitCode = exit;
  return exit;
}
