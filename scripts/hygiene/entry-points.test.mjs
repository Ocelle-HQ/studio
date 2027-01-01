// Op 015 (#97): every `*.test.mjs` in a directory that `test:scripts` passes to `node --test` must be imported by
// that directory's `index.js`, or it never runs there (Node 22 loads `<dir>/index.js` for a directory argument).
// This guard derives the directories from `package.json`, compares each directory's test files with the imports in
// its `index.js`, and lists every gap at once.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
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
