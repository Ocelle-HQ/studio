#!/usr/bin/env node
// Test inventory (specs/028-hygiene-leg-cpu, contracts/test-inventory-cli.md, plan D10): the sorted list of test names
// with their suite paths that a test command reports, so moving tests between files can be shown to keep every test.
// Usage: test-inventory.mjs record --out <file> [-- <command…>]
//        test-inventory.mjs compare --expected <file> [-- <command…>]
// The command defaults to package.json's test:scripts file list, run as `node --test --test-reporter=tap <list>`.
// Exit: record 0 when every test passed, 1 otherwise (the list is still written); compare 0 when identical, 1 when
// not; 2 on a parse or tool error. Node built-ins only.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

class ToolError extends Error {}

function parseArgs(argv) {
  const cut = argv.indexOf('--');
  const own = cut < 0 ? argv : argv.slice(0, cut);
  const command = cut < 0 ? null : argv.slice(cut + 1);
  const [mode, ...rest] = own;
  if (mode !== 'record' && mode !== 'compare') throw new ToolError('the first argument must be record or compare');
  const opts = { mode, command };
  for (let i = 0; i < rest.length; i += 1) {
    const a = rest[i];
    const value = () => {
      const v = rest[(i += 1)];
      if (v === undefined) throw new ToolError(`${a} needs a value`);
      return v;
    };
    if (mode === 'record' && a === '--out') opts.out = value();
    else if (mode === 'compare' && a === '--expected') opts.expected = value();
    else throw new ToolError(`unknown argument ${a}`);
  }
  if (mode === 'record' && !opts.out) throw new ToolError('record needs --out <file>');
  if (mode === 'compare' && !opts.expected) throw new ToolError('compare needs --expected <file>');
  if (command !== null && command.length === 0) throw new ToolError('no command after --');
  return opts;
}

/** The default command: test:scripts' file list with the TAP reporter, read from package.json (never a copy). */
function defaultCommand() {
  const script = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts?.['test:scripts'];
  const tokens = typeof script === 'string' ? script.trim().split(/\s+/) : [];
  if (tokens[0] !== 'node' || tokens[1] !== '--test') throw new ToolError('package.json test:scripts is not a "node --test" command');
  return { argv: [process.execPath, '--test', '--test-reporter=tap', ...tokens.slice(2)], cwd: ROOT };
}

function run({ argv, cwd }) {
  const env = { ...process.env };
  // A nested `node --test` must not report to a parent test runner.
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(argv[0], argv.slice(1), { cwd, env, encoding: 'utf8', maxBuffer: 1 << 30 });
  if (r.error) throw new ToolError(`the command could not run: ${r.error.code ?? r.error.message}`);
  return { status: r.status, stdout: r.stdout ?? '' };
}

const unescape = (s) => s.replace(/\\([#\\])/g, '$1');

/** One test name from a TAP description: the name unescaped, plus ` # SKIP` or ` # TODO` for a directive. */
function testName(description) {
  const m = /^((?:[^#\\]|\\.)*?)(?: # (SKIP|TODO)\b.*)?$/is.exec(description);
  if (!m) throw new ToolError(`unreadable test line: ${description}`);
  const name = unescape(m[1].trimEnd());
  return m[2] ? `${name} # ${m[2].toUpperCase()}` : name;
}

/**
 * The tests of a TAP stream: every `ok`/`not ok` entry whose YAML block says `type: 'test'` (a suite is never one),
 * as its ancestors' names and its own joined by ` > `. Checked against the run's `# tests` line.
 */
function inventory(tap) {
  const lines = tap.split(/\r?\n/);
  const stack = [];
  const tests = [];
  let total = null;
  let failed = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    let m = /^( *)# Subtest: (.*)$/.exec(line);
    if (m) {
      const depth = m[1].length / 4;
      stack.length = Math.floor(depth);
      stack[Math.floor(depth)] = unescape(m[2]);
      continue;
    }
    m = /^( *)(?:not )?ok \d+(?: - (.*))?$/.exec(line);
    if (m) {
      const indent = m[1].length;
      const depth = Math.floor(indent / 4);
      const yamlIndent = ' '.repeat(indent + 2);
      if (lines[i + 1] !== `${yamlIndent}---`) throw new ToolError(`no YAML block after: ${line.trim()}`);
      let type = null;
      let j = i + 2;
      for (; j < lines.length && lines[j] !== `${yamlIndent}...`; j += 1) {
        const t = new RegExp(`^${yamlIndent}type: '([a-z]+)'$`).exec(lines[j]);
        if (t) type = t[1];
      }
      if (j >= lines.length) throw new ToolError(`unterminated YAML block after: ${line.trim()}`);
      if (type === null) throw new ToolError(`no type in the YAML block after: ${line.trim()}`);
      if (type === 'test') tests.push([...stack.slice(0, depth), testName(m[2] ?? '')].join(' > '));
      stack.length = depth;
      i = j;
      continue;
    }
    m = /^# tests (\d+)$/.exec(line);
    if (m) total = Number(m[1]);
    m = /^# fail (\d+)$/.exec(line);
    if (m) failed = Number(m[1]);
  }
  if (total === null) throw new ToolError('no "# tests" line: the output is not a TAP test report');
  if (total !== tests.length) throw new ToolError(`the run reports ${total} tests, the list holds ${tests.length}`);
  tests.sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
  return { tests, failed: failed ?? 0 };
}

const render = (tests) => `${[...tests, `count: ${tests.length}`].join('\n')}\n`;

function readList(file) {
  const lines = readFileSync(file, 'utf8').replace(/\n$/, '').split('\n');
  const last = /^count: (\d+)$/.exec(lines.at(-1) ?? '');
  if (!last || Number(last[1]) !== lines.length - 1) throw new ToolError(`${file} is not a test inventory (no matching count line)`);
  return lines.slice(0, -1);
}

/** The first line of `a` (sorted) that `b` lacks, counting duplicates. */
function firstMissing(a, b) {
  const left = new Map();
  for (const x of b) left.set(x, (left.get(x) ?? 0) + 1);
  for (const x of a) {
    const n = left.get(x) ?? 0;
    if (n === 0) return x;
    left.set(x, n - 1);
  }
  return null;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const command = opts.command ? { argv: opts.command, cwd: process.cwd() } : defaultCommand();
  const result = run(command);
  const { tests, failed } = inventory(result.stdout);
  if (opts.mode === 'record') {
    writeFileSync(resolve(opts.out), render(tests));
    console.log(`test-inventory: ${tests.length} test(s) recorded`);
    return result.status === 0 && failed === 0 ? 0 : 1;
  }
  const expected = readList(resolve(opts.expected));
  const missing = firstMissing(expected, tests);
  const extra = firstMissing(tests, expected);
  if (missing === null && extra === null) {
    console.log(`test-inventory: identical, ${tests.length} test(s)`);
    return 0;
  }
  console.log(`test-inventory: differs (expected ${expected.length} test(s), actual ${tests.length})`);
  console.log(`first missing: ${missing ?? '(none)'}`);
  console.log(`first extra: ${extra ?? '(none)'}`);
  return 1;
}

try {
  process.exitCode = main();
} catch (err) {
  console.error(`test-inventory: ${err instanceof ToolError ? err.message : `tool error: ${err.message}`}`);
  process.exitCode = 2;
}
