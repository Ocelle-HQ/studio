// Op 015 (#97): every `*.test.mjs` in a directory that `test:scripts` passes to `node --test` must be imported by
// that directory's `index.js`, or it never runs there (Node 22 loads `<dir>/index.js` for a directory argument).
// This guard derives the directories from `package.json`, compares each directory's test files with the imports in
// its `index.js`, and lists every gap at once.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const OWN_DIR = relative(ROOT, HERE).split('\\').join('/');

const IMPORT_LINE = /^\s*(?:void\s+)?import\(\s*(['"])\.\/([^'"/]+)\1\s*\)\s*;?\s*$/;

// The directory arguments of a `node --test ...` command, in command order, without a trailing `/`.
function entryPointDirs(testScript, isDirectory) {
  const tokens = testScript.trim().split(/\s+/);
  if (tokens[0] !== 'node' || tokens[1] !== '--test') {
    throw new Error(`test:scripts does not start with "node --test": ${testScript}`);
  }
  return tokens.slice(2)
    .filter((t) => !t.startsWith('-'))
    .filter((t) => isDirectory(t))
    .map((t) => t.replace(/\/+$/, ''));
}

// The `./<name>` files an `index.js` imports, and the lines with `import(` in a form not accepted.
function importsOf(indexSource) {
  const source = indexSource.replace(/\/\*[\s\S]*?\*\//g, '');
  const names = [];
  const unrecognised = [];
  for (const line of source.split(/\r?\n/)) {
    if (/^\s*\/\//.test(line)) continue;
    if (!line.includes('import(')) continue;
    const m = IMPORT_LINE.exec(line);
    if (m) names.push(m[2]);
    else unrecognised.push(line.trim());
  }
  return { names, unrecognised };
}

// The gaps of one directory: no index.js, no test file, test files not imported, imports of absent files, and
// unrecognised import lines.
function entryPointGaps({ indexSource, testFiles, existingFiles }) {
  const noIndex = indexSource === null;
  const noTests = testFiles.length === 0;
  const { names, unrecognised } = noIndex ? { names: [], unrecognised: [] } : importsOf(indexSource);
  const imported = new Set(names);
  const existing = new Set(existingFiles);
  return {
    noIndex,
    noTests,
    missing: testFiles.filter((f) => !imported.has(f)).sort(),
    dead: [...new Set(names)].filter((n) => !existing.has(n)).sort(),
    unrecognised: [...unrecognised].sort(),
  };
}

// FR-004: the derived list must be non-empty and contain the guard's own directory.
function assertCoversOwnDir(dirs, ownDir) {
  assert.ok(dirs.length > 0, 'test:scripts names no directory entry point; the guard would check nothing');
  assert.ok(dirs.includes(ownDir), `test:scripts directory entry points ${JSON.stringify(dirs)} do not include ${ownDir}`);
}

function gapLines(dir, gaps) {
  const lines = [];
  if (gaps.noIndex) lines.push(`no-index: ${dir}/index.js`);
  if (gaps.noTests) lines.push(`no-tests: ${dir}/*.test.mjs`);
  for (const f of gaps.missing) lines.push(`missing: ${dir}/${f}`);
  for (const f of gaps.dead) lines.push(`dead: ${dir}/${f}`);
  for (const l of gaps.unrecognised) lines.push(`unrecognised: ${dir}/index.js: ${l}`);
  return lines;
}

test('entry points: every *.test.mjs in a test:scripts directory is imported by its index.js', () => {
  const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'));
  const isDirectory = (p) => {
    try {
      return statSync(resolve(ROOT, p)).isDirectory();
    } catch {
      return false;
    }
  };
  const dirs = entryPointDirs(pkg.scripts['test:scripts'], isDirectory);
  assertCoversOwnDir(dirs, OWN_DIR);
  const gaps = [];
  for (const dir of dirs) {
    const abs = resolve(ROOT, dir);
    const files = readdirSync(abs, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name);
    const indexSource = files.includes('index.js') ? readFileSync(resolve(abs, 'index.js'), 'utf8') : null;
    const testFiles = files.filter((f) => f.endsWith('.test.mjs'));
    gaps.push(...gapLines(dir, entryPointGaps({ indexSource, testFiles, existingFiles: files })));
  }
  assert.deepEqual(gaps, [], `directory test entry points with gaps:\n${gaps.join('\n')}`);
});

test('entry points: bare and void imports, with or without ";", single or double quotes, are accepted', () => {
  const src = [
    "'use strict';",
    "import('./a.test.mjs');",
    "import('./b.test.mjs')",
    'void import("./c.test.mjs");',
    'void import("./d.test.mjs")',
    "  void  import( './e.test.mjs' ) ;  ",
  ].join('\n');
  assert.deepEqual(importsOf(src), {
    names: ['a.test.mjs', 'b.test.mjs', 'c.test.mjs', 'd.test.mjs', 'e.test.mjs'],
    unrecognised: [],
  });
});

test('entry points: an import only in a // or /* */ comment counts as not imported (scenario 4)', () => {
  const indexSource = [
    "void import('./a.test.mjs');",
    "// void import('./b.test.mjs');",
    "/* void import('./c.test.mjs');",
    "   import('./d.test.mjs'); */",
    "/* one line */ void import('./e.test.mjs');",
  ].join('\n');
  assert.deepEqual(importsOf(indexSource).names, ['a.test.mjs', 'e.test.mjs']);
  const gaps = entryPointGaps({
    indexSource,
    testFiles: ['a.test.mjs', 'b.test.mjs', 'c.test.mjs', 'd.test.mjs', 'e.test.mjs'],
    existingFiles: ['index.js', 'a.test.mjs', 'b.test.mjs', 'c.test.mjs', 'd.test.mjs', 'e.test.mjs'],
  });
  assert.deepEqual(gaps.missing, ['b.test.mjs', 'c.test.mjs', 'd.test.mjs']);
  assert.deepEqual(gaps.unrecognised, []);
});

test('entry points: an import of a file that does not exist is a dead import (scenario 3)', () => {
  const gaps = entryPointGaps({
    indexSource: "void import('./a.test.mjs');\nvoid import('./gone.test.mjs');\n",
    testFiles: ['a.test.mjs'],
    existingFiles: ['index.js', 'a.test.mjs', 'lib.mjs'],
  });
  assert.deepEqual(gaps, { noIndex: false, noTests: false, missing: [], dead: ['gone.test.mjs'], unrecognised: [] });
});

test('entry points: any other line with import( is unrecognised; require is not an import (scenario 5)', () => {
  const indexSource = [
    "await import('./a.test.mjs');",
    'import(path);',
    "void import('./b.test.mjs'); // trailing comment",
    "import('./sub/c.test.mjs');",
    "require('./d.test.mjs');",
  ].join('\n');
  const parsed = importsOf(indexSource);
  assert.deepEqual(parsed.names, []);
  assert.deepEqual(parsed.unrecognised, [
    "await import('./a.test.mjs');",
    'import(path);',
    "void import('./b.test.mjs'); // trailing comment",
    "import('./sub/c.test.mjs');",
  ]);
  const gaps = entryPointGaps({
    indexSource,
    testFiles: ['a.test.mjs', 'b.test.mjs', 'd.test.mjs'],
    existingFiles: ['index.js', 'a.test.mjs', 'b.test.mjs', 'd.test.mjs'],
  });
  assert.deepEqual(gaps.missing, ['a.test.mjs', 'b.test.mjs', 'd.test.mjs']);
  assert.equal(gaps.unrecognised.length, 4);
});

test('entry points: a directory without index.js or without test files is a gap', () => {
  assert.deepEqual(entryPointGaps({ indexSource: null, testFiles: ['a.test.mjs'], existingFiles: ['a.test.mjs'] }), {
    noIndex: true, noTests: false, missing: ['a.test.mjs'], dead: [], unrecognised: [],
  });
  assert.deepEqual(entryPointGaps({ indexSource: "'use strict';\n", testFiles: [], existingFiles: ['index.js', 'lib.mjs'] }), {
    noIndex: false, noTests: true, missing: [], dead: [], unrecognised: [],
  });
});

test('entry points: files that are not *.test.mjs are not required imports', () => {
  const gaps = entryPointGaps({
    indexSource: "void import('./a.test.mjs');",
    testFiles: ['a.test.mjs'],
    existingFiles: ['index.js', 'a.test.mjs', 'rules.mjs', 'lib.mjs'],
  });
  assert.deepEqual(gaps, { noIndex: false, noTests: false, missing: [], dead: [], unrecognised: [] });
  assert.deepEqual(gapLines('scripts/x', gaps), []);
});

test('entry points: directories come from node --test arguments, flags dropped, trailing / removed', () => {
  const dirs = new Set(['scripts/hygiene', 'scripts/hygiene/', 'scripts/vendor']);
  const isDirectory = (p) => dirs.has(p);
  assert.deepEqual(
    entryPointDirs('node --test --test-concurrency=1 scripts/hygiene/ scripts/a.test.mjs scripts/vendor', isDirectory),
    ['scripts/hygiene', 'scripts/vendor'],
  );
  assert.deepEqual(entryPointDirs('node --test scripts/a.test.mjs scripts/b.test.mjs', isDirectory), []);
  assert.throws(() => entryPointDirs('vitest run scripts/hygiene', isDirectory), /node --test/);
});

test('entry points: no derived directory, or none equal to the guard\'s own, fails (scenario 6)', () => {
  assert.throws(() => assertCoversOwnDir([], 'scripts/hygiene'), /names no directory entry point/);
  assert.throws(() => assertCoversOwnDir(['scripts/vendor'], 'scripts/hygiene'), /do not include scripts\/hygiene/);
  assert.doesNotThrow(() => assertCoversOwnDir(['scripts/vendor', 'scripts/hygiene'], 'scripts/hygiene'));
});

test('entry points: a failure lists every gap with repository-relative paths', () => {
  const gaps = entryPointGaps({
    indexSource: "void import('./a.test.mjs');\nvoid import('./gone.test.mjs');\nawait import('./b.test.mjs');",
    testFiles: ['c.test.mjs', 'a.test.mjs', 'b.test.mjs'],
    existingFiles: ['index.js', 'a.test.mjs', 'b.test.mjs', 'c.test.mjs'],
  });
  assert.deepEqual(gapLines('scripts/x', gaps), [
    'missing: scripts/x/b.test.mjs',
    'missing: scripts/x/c.test.mjs',
    'dead: scripts/x/gone.test.mjs',
    "unrecognised: scripts/x/index.js: await import('./b.test.mjs');",
  ]);
});

// ---- The hygiene job's install covers what `test:scripts` loads (029 phase 4 review round 3, OP-03). The job fetches
// only the packages named in its `fetch:` input (.github/actions/node: a locked fetch, no workspace install), so every
// bare package that a `test:scripts` test file reaches through its static imports, followed through relative imports,
// must be a Node built-in or one of those packages. A test that needs another package (`typescript` for the manifest
// rules) runs in a job that installs the workspace: `manifest:check`. Read as text, built-ins only. ----

/** The `fetch:` packages of the hygiene job in ci.yml: its block from `  hygiene:` to the next job. */
function hygieneFetch(ci) {
  const lines = ci.split('\n');
  const start = lines.indexOf('  hygiene:');
  assert.ok(start >= 0, 'no job hygiene in ci.yml');
  let end = start + 1;
  while (end < lines.length && !/^ {2}\S/.test(lines[end]) && !/^\S/.test(lines[end])) end += 1;
  const fetch = lines.slice(start, end).map((line) => /^\s+fetch:\s*(.*)$/.exec(line)).find((m) => m !== null);
  assert.ok(fetch, 'the hygiene job has no fetch: input');
  return fetch[1].trim().split(/\s+/).filter((name) => name !== '');
}

/** The test files `test:scripts` runs: each file argument, and each `*.test.mjs` in a directory argument. */
function testFiles(script) {
  const tokens = script.trim().split(/\s+/);
  assert.deepEqual(tokens.slice(0, 2), ['node', '--test'], `test:scripts is not a "node --test" command: ${script}`);
  const files = [];
  for (const token of tokens.slice(2).filter((t) => !t.startsWith('-'))) {
    const abs = resolve(ROOT, token);
    if (statSync(abs).isDirectory()) files.push(...readdirSync(abs).filter((f) => f.endsWith('.test.mjs')).map((f) => join(abs, f)));
    else files.push(abs);
  }
  return files;
}

// Static import and re-export declarations at the start of a line (a declaration may span lines up to `from`). Text in
// a string or a template, such as a fixture source, does not start a line with `import`, so it is not followed.
const STATIC = /^(?:import|export)\b[^'"`;]*?\bfrom\s*(['"])([^'"]+)\1|^import\s*(['"])([^'"]+)\3/gm;

/** The package name of a bare specifier (`@scope/name/sub` is `@scope/name`, `name/sub` is `name`). */
const packageOf = (specifier) => specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/');

/** Every `file -> package` for a bare, non-built-in package reached from `entries`, sorted. */
function bareImports(entries, read = (f) => readFileSync(f, 'utf8'), exists = existsSync) {
  const seen = new Set();
  const found = new Set();
  const pending = [...entries];
  while (pending.length > 0) {
    const file = pending.pop();
    if (seen.has(file) || !exists(file)) continue;
    seen.add(file);
    for (const match of read(file).matchAll(STATIC)) {
      const specifier = match[2] ?? match[4];
      if (specifier.startsWith('.')) pending.push(resolve(dirname(file), specifier));
      else if (!specifier.startsWith('node:') && !builtinModules.includes(specifier)) {
        found.add(`${relative(ROOT, file).split('\\').join('/')} -> ${packageOf(specifier)}`);
      }
    }
  }
  return [...found].sort();
}

test('test:scripts imports: the walk follows relative imports to a bare package and skips built-ins and string text (positive control)', () => {
  const files = new Map([
    [join(ROOT, 'plant/a.test.mjs'), ["import assert from 'node:assert/strict';", "import { x } from './lib.mjs';", "const src = \"import y from 'not-followed';\";"].join('\n')],
    [join(ROOT, 'plant/lib.mjs'), ["import fs from 'fs';", 'export {', '  z,', "} from '@scope/pkg/sub.js';", "import 'side-effect-pkg';"].join('\n')],
  ]);
  const got = bareImports([join(ROOT, 'plant/a.test.mjs')], (f) => files.get(f), (f) => files.has(f));
  assert.deepEqual(got, ['plant/lib.mjs -> @scope/pkg', 'plant/lib.mjs -> side-effect-pkg']);
});

test('test:scripts imports: every bare package a test:scripts file reaches is fetched by the hygiene job', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const fetched = new Set(hygieneFetch(readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf8')));
  assert.ok(fetched.size > 0, 'the hygiene job fetches nothing; the check would compare against an empty list');
  const files = testFiles(pkg.scripts['test:scripts']);
  assert.ok(files.length > 50, `test:scripts names only ${files.length} test files`);
  const missing = bareImports(files).filter((line) => !fetched.has(line.slice(line.indexOf(' -> ') + 4)));
  assert.deepEqual(missing, [], `packages the hygiene job does not fetch (fetch: ${[...fetched].join(' ')}):\n${missing.join('\n')}`);
});

test('test:scripts imports: the manifest rules test runs in manifest:check, not in test:scripts', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.ok(!pkg.scripts['test:scripts'].split(/\s+/).includes('scripts/check-manifest.test.mjs'), 'test:scripts still runs scripts/check-manifest.test.mjs');
  assert.match(pkg.scripts['manifest:check'], /&& node --test scripts\/check-manifest\.test\.mjs$/);
});
