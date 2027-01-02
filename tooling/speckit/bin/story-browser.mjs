#!/usr/bin/env node
// The story runner's browser start (specs/032 plan D1, data-model.md "Runner environment" and "Run result file
// additions", contracts/exit-mapping.md). story-test.sh runs it once before the first browser tool of a suite:
//
//   node story-browser.mjs --label <suite> --package <dir> --dir <browser-dir> --out <result.json>
//                          [--variable <name>] [--timeout-ms <n>]
//
// 1. The cache: STORY_BROWSER_CACHE, else the caller's PLAYWRIGHT_BROWSERS_PATH (the runner copies it there before it
//    clears the PLAYWRIGHT_ prefix and names it with --variable); neither set: cause `no-browser`, naming both.
// 2. The cached build: the highest revision R for which chromium-R and chromium_headless_shell-R both exist in the
//    cache with an INSTALLATION_COMPLETE marker; none: cause `no-browser`, naming the variable.
// 3. The pinned builds: from the package's vitest.config.ts, the provider chain @vitest/browser-playwright ->
//    playwright -> playwright-core, each resolved from the realpath of the previous package.json by a node_modules
//    walk (never NODE_PATH, never the root or the package directly); browsers.json is read by path next to
//    playwright-core's package.json (the subpath is not exported). A broken chain: cause `launch-failed`, naming the
//    package that did not resolve.
// 4. The per-run directory (--dir, outside the worktree; the runner removes it on exit): two symlinks named for the
//    pinned revisions, chromium-<pinned> and chromium_headless_shell-<pinned>, to the cached build's directories.
// 5. The launch check: a child process imports that playwright-core, launches headless Chromium with
//    PLAYWRIGHT_BROWSERS_PATH=<browser-dir>, opens about:blank, reads browser.version() and closes, within the timeout
//    (30 s by default; the whole process group is killed on timeout). Any failure (spawn error, not executable, crash,
//    timeout): cause `launch-failed` with the first error line.
//
// Writes {started, pinned, launched, cause} to --out (build numbers, never paths) and prints its log lines as
// `story-test: <label>: browser: ...`. Exit 0 when the browser started, 2 otherwise. Every printed or recorded line has
// the cache (and its realpath) replaced by $STORY_BROWSER_CACHE and the per-run directory (and its realpath) by
// <browser-dir>, also for a cache outside the temp root and home, which the flow's redactor does not cover. The only
// write into the cache is Playwright's own DEPENDENCIES_VALIDATED marker (accepted, R-07); this module writes nothing
// there, and a read-only cache still starts.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const CHAIN = ['@vitest/browser-playwright', 'playwright', 'playwright-core'];
export const DEFAULT_TIMEOUT_MS = 30_000;
const HEADLESS = 'chromium_headless_shell';
const FULL = 'chromium';

const realOr = (p) => {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
};

/**
 * The cache the environment names: STORY_BROWSER_CACHE, else PLAYWRIGHT_BROWSERS_PATH (its only default).
 * @param {Record<string, string|undefined>} env
 * @returns {{variable: string|null, dir: string|null}}
 */
export function cacheFrom(env) {
  if (env.STORY_BROWSER_CACHE) return { variable: 'STORY_BROWSER_CACHE', dir: env.STORY_BROWSER_CACHE };
  if (env.PLAYWRIGHT_BROWSERS_PATH) return { variable: 'PLAYWRIGHT_BROWSERS_PATH', dir: env.PLAYWRIGHT_BROWSERS_PATH };
  return { variable: null, dir: null };
}

/**
 * The highest revision R with chromium-R and chromium_headless_shell-R both present and both holding an
 * INSTALLATION_COMPLETE marker, or null.
 * @param {string} cache
 * @returns {string|null}
 */
export function cachedBuild(cache) {
  let names;
  try {
    names = readdirSync(cache);
  } catch {
    return null;
  }
  const complete = (name) => existsSync(join(cache, name, 'INSTALLATION_COMPLETE'));
  const revs = names
    .map((n) => new RegExp(`^${HEADLESS}-(\\d+)$`).exec(n)?.[1])
    .filter((r) => r !== undefined && complete(`${HEADLESS}-${r}`) && complete(`${FULL}-${r}`))
    .sort((a, b) => Number(b) - Number(a));
  return revs[0] ?? null;
}

// Node's node_modules lookup for `name` from a file, without NODE_PATH or the global folders: the first
// <ancestor>/node_modules/<name>/package.json, as its realpath; null when none.
function lookup(name, fromFile) {
  let d = dirname(fromFile);
  for (;;) {
    const p = join(d, 'node_modules', ...name.split('/'), 'package.json');
    if (existsSync(p)) return realOr(p);
    const up = dirname(d);
    if (up === d) return null;
    d = up;
  }
}

/**
 * The provider chain from a package's vitest.config.ts and the revisions its playwright-core pins.
 * @param {string} pkgDir the package directory (absolute)
 * @returns {{ok: true, core: string, pinned: {chromium: string, headless: string}} | {ok: false, missing: string}}
 */
export function providerChain(pkgDir) {
  let from = join(resolve(pkgDir), 'vitest.config.ts');
  for (const name of CHAIN) {
    const found = lookup(name, from);
    if (!found) return { ok: false, missing: name };
    from = found;
  }
  const core = dirname(from);
  let browsers;
  try {
    browsers = JSON.parse(readFileSync(join(core, 'browsers.json'), 'utf8')).browsers;
  } catch {
    return { ok: false, missing: 'playwright-core/browsers.json' };
  }
  const rev = (n) => (Array.isArray(browsers) ? browsers.find((b) => b?.name === n)?.revision : undefined);
  const chromium = rev('chromium');
  const headless = rev('chromium-headless-shell') ?? chromium;
  if (!/^\d+$/.test(String(chromium ?? '')) || !/^\d+$/.test(String(headless ?? ''))) return { ok: false, missing: 'playwright-core/browsers.json (no chromium revision)' };
  return { ok: true, core, pinned: { chromium: String(chromium), headless: String(headless) } };
}

/**
 * Builds the per-run directory: chromium-<pinned> and chromium_headless_shell-<pinned> as symlinks to the cached
 * build's directories.
 */
export function makeBrowserDir(dir, cache, build, pinned) {
  mkdirSync(dir, { recursive: true });
  symlinkSync(join(resolve(cache), `${FULL}-${build}`), join(dir, `${FULL}-${pinned.chromium}`));
  symlinkSync(join(resolve(cache), `${HEADLESS}-${build}`), join(dir, `${HEADLESS}-${pinned.headless}`));
}

/**
 * A function that replaces the cache and the per-run directory (each also as its realpath) in a text.
 * @param {{cache?: string|null, browserDir?: string|null}} paths
 */
export function redactor({ cache = null, browserDir = null } = {}) {
  const pairs = [];
  const add = (p, label) => {
    if (!p) return;
    for (const v of new Set([p, resolve(p), realOr(p)])) if (v && v !== '/') pairs.push([v.replace(/\/+$/, ''), label]);
  };
  add(browserDir, '<browser-dir>');
  add(cache, '$STORY_BROWSER_CACHE');
  pairs.sort((a, b) => b[0].length - a[0].length);
  return (text) => pairs.reduce((t, [p, label]) => t.split(p).join(label), String(text ?? ''));
}

// The launch check's child: imports playwright-core by file URL and prints {"version": "..."} on success, or
// {"error": "<message>"} when the launch throws.
const CHILD = `
try {
  const core = await import(process.argv[1]);
  const chromium = core.chromium ?? core.default?.chromium;
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto('about:blank');
    process.stdout.write(JSON.stringify({ version: String(browser.version()) }) + '\\n');
  } finally {
    await browser.close();
  }
} catch (e) {
  process.stdout.write(JSON.stringify({ error: String(e?.message ?? e) }) + '\\n');
  process.exitCode = 1;
}
`;

/**
 * Launches headless Chromium once through the given playwright-core and per-run directory.
 * @param {string} core playwright-core's package directory
 * @param {string} browserDir the per-run directory
 * @param {{timeoutMs?: number, env?: Record<string, string|undefined>}} [opts]
 * @returns {Promise<{ok: true, version: string} | {ok: false, error: string}>}
 */
export function launchCheck(core, browserDir, { timeoutMs = DEFAULT_TIMEOUT_MS, env = process.env } = {}) {
  let entry;
  try {
    const pkg = JSON.parse(readFileSync(join(core, 'package.json'), 'utf8'));
    const exp = pkg.exports?.['.'];
    entry = join(core, (typeof exp === 'object' ? exp.import ?? exp.default : typeof exp === 'string' ? exp : null) ?? pkg.module ?? 'index.mjs');
  } catch {
    entry = join(core, 'index.mjs');
  }
  const childEnv = {};
  for (const [k, v] of Object.entries(env)) {
    if (/^(PLAYWRIGHT_|PW_|PWTEST_)/.test(k) || ['PWDEBUG', 'DEBUG', 'DEBUG_FILE', 'NODE_OPTIONS', 'NODE_PATH'].includes(k)) continue;
    childEnv[k] = v;
  }
  childEnv.PLAYWRIGHT_BROWSERS_PATH = browserDir;
  childEnv.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = '1';
  return new Promise((done) => {
    let out = '';
    let err = '';
    let finished = false;
    const finish = (r) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      done(r);
    };
    let child;
    try {
      child = spawn(process.execPath, ['--input-type=module', '-e', CHILD, pathToFileURL(entry).href], { env: childEnv, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    } catch (e) {
      finish({ ok: false, error: `could not start the launch check: ${e.message}` });
      return;
    }
    const killGroup = () => {
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {
        try {
          child.kill('SIGKILL');
        } catch {
          // already gone
        }
      }
    };
    const timer = setTimeout(() => {
      killGroup();
      finish({ ok: false, error: `the launch did not finish within ${Math.round(timeoutMs / 1000) || timeoutMs / 1000} s (timeout)` });
    }, timeoutMs);
    child.stdout.on('data', (c) => { out += c; });
    child.stderr.on('data', (c) => { err += c; });
    child.on('error', (e) => finish({ ok: false, error: `could not start the launch check: ${e.message}` }));
    child.on('close', (code, signal) => {
      const line = out.split('\n').find((l) => l.startsWith('{'));
      let record;
      try {
        record = line ? JSON.parse(line) : {};
      } catch {
        record = {};
      }
      if (code === 0 && typeof record.version === 'string') {
        finish({ ok: true, version: record.version });
        return;
      }
      killGroup();
      const first = (s) => String(s ?? '').split('\n').map((l) => l.trim()).find(Boolean);
      const why = first(record.error)
        ?? (signal ? `the launch check was killed by ${signal} (crash)` : first(err.split('\n').filter((l) => /Error/.test(l)).join('\n')) ?? `the launch check exited ${code} with no message`);
      finish({ ok: false, error: why });
    });
  });
}

/**
 * The browser start of one suite.
 * @param {{env?: object, pkgDir: string, browserDir: string, variable?: string|null, timeoutMs?: number}} opts
 * @returns {Promise<{result: {started: boolean, pinned: string|null, launched: string|null, cause: string|null}, lines: string[]}>}
 */
export async function startBrowser({ env = process.env, pkgDir, browserDir, variable = null, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const lines = [];
  const result = { started: false, pinned: null, launched: null, cause: null };
  const { variable: found, dir: cache } = cacheFrom(env);
  const name = variable || found;
  const clean = redactor({ cache, browserDir });
  const fail = (cause, why) => {
    result.cause = cause;
    lines.push(clean(`unusable (${cause}): ${why}`));
    return { result, lines };
  };
  if (!cache) return fail('no-browser', 'neither STORY_BROWSER_CACHE nor PLAYWRIGHT_BROWSERS_PATH is set, so there is no browser cache to start from');
  lines.push(`cache from $${name}`);
  const build = cachedBuild(cache);
  if (!build) return fail('no-browser', `no cached build in $${name} with both ${FULL}-<R> and ${HEADLESS}-<R> installed (INSTALLATION_COMPLETE)`);
  const chain = providerChain(pkgDir);
  if (!chain.ok) return fail('launch-failed', `the provider chain ${CHAIN.join(' -> ')} did not resolve ${chain.missing} from the package's vitest.config.ts`);
  result.pinned = chain.pinned.headless;
  try {
    makeBrowserDir(browserDir, cache, build, chain.pinned);
  } catch (e) {
    return fail('launch-failed', `the per-run browser directory could not be made: ${e.message}`);
  }
  const launch = await launchCheck(chain.core, browserDir, { timeoutMs, env });
  if (!launch.ok) return fail('launch-failed', launch.error);
  result.started = true;
  result.launched = build;
  lines.push(clean(`pinned ${result.pinned}, launched ${build} (${launch.version})`));
  return { result, lines };
}

async function main(argv) {
  const opts = { label: 'browser', timeoutMs: DEFAULT_TIMEOUT_MS, variable: null };
  for (let i = 0; i < argv.length; i += 2) {
    const [k, v] = [argv[i], argv[i + 1]];
    if (v === undefined) throw new Error(`usage: story-browser.mjs --label <suite> --package <dir> --dir <browser-dir> --out <file> [--variable <name>] [--timeout-ms <n>] (got '${k}')`);
    if (k === '--label') opts.label = v;
    else if (k === '--package') opts.pkgDir = v;
    else if (k === '--dir') opts.browserDir = v;
    else if (k === '--out') opts.out = v;
    else if (k === '--variable') opts.variable = v;
    else if (k === '--timeout-ms') opts.timeoutMs = Number(v);
    else throw new Error(`unknown option ${k}`);
  }
  if (!opts.pkgDir || !opts.browserDir || !opts.out) throw new Error('usage: story-browser.mjs --label <suite> --package <dir> --dir <browser-dir> --out <file>');
  const { result, lines } = await startBrowser(opts);
  for (const l of lines) process.stdout.write(`story-test: ${opts.label}: browser: ${l}\n`);
  writeFileSync(opts.out, `${JSON.stringify(result)}\n`);
  process.exitCode = result.started ? 0 : 2;
}

const invoked = () => {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
};
if (process.argv[1] && invoked()) {
  main(process.argv.slice(2)).catch((e) => {
    process.stdout.write(`story-test: browser: unusable (launch-failed): ${String(e?.message ?? e)}\n`);
    process.exitCode = 2;
  });
}
