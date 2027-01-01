// Op 019 (triage 035, #237): SonarCloud analyses no machine-written file. This suite holds the `sonar.exclusions`
// entry of .sonarcloud.properties to exactly that set: its value is pinned, its comment names the reason and the
// gates that check those files instead, every machine-written file matches a pattern, no hand-written file does,
// and the two paths mission 018 (#126) will add match as well. The set is derived independently of the patterns:
// from the outputs the generators declare, and from a header marker scan of the code files in the tree.
// Node built-ins and repository modules that need no dependency only: the hygiene job runs without node_modules.
// Nothing is written.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { LAYOUT } from '../contract/common.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const PROPERTIES = '.sonarcloud.properties';
const EXPECTED_PATTERNS = ['**/*.generated.ts', '**/src/generated/**'];
const CPD_LINE = 'sonar.cpd.exclusions=crates/studio-core/examples/support/**';
// The files on main when the op landed; the set must hold at least these.
const ON_MAIN = [
  'packages/mission-shell/src/generated/elements.d.ts',
  'packages/mission-ui/src/contract/fixtures.generated.ts',
  'packages/mission-ui/src/contract/types.generated.ts',
];
// Mission 018 (#126) adds these; they are not on main yet.
const MISSION_018 = [
  'packages/mission-ui/src/contract/spec-kit.types.generated.ts',
  'packages/mission-shell/src/contract/spec-kit.generated.ts',
];
const CODE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.svelte', '.rs']);
const HEADER_LINES = 8;
const MARKER_A = 'generated';
const MARKER_B = ['do', 'not', 'edit'].join(' ');

// ---- properties reader ---------------------------------------------------------------------------------------------

const PROPS_SPACE = new Set([' ', '\t', '\f']);

/** Undoes the escapes of a Java-properties key or value: `\uXXXX`, `\t`, `\n`, `\r`, `\f`, and `\x` for any other x. */
function unescapeProperty(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '\\' || i + 1 === s.length) { out += s[i]; continue; }
    const c = s[++i];
    if (c === 'u') {
      const hex = s.slice(i + 1, i + 5);
      if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new Error(`malformed \\uXXXX escape in ${JSON.stringify(s)}`);
      out += String.fromCharCode(Number.parseInt(hex, 16));
      i += 4;
    } else out += { t: '\t', n: '\n', r: '\r', f: '\f' }[c] ?? c;
  }
  return out;
}

/**
 * The Java-properties format as `java.util.Properties.load` reads it (Sonar reads the file that way): `#`/`!` comment
 * lines, blank lines, `\` continuation joined first (leading whitespace of the next line dropped). The key ends at the
 * first unescaped `=`, `:` or whitespace; whitespace and at most one `=` or `:` after it are skipped; key and value are
 * unescaped. Each entry carries `commentAbove`, the comment lines directly above it with no blank line between.
 */
function readProperties(text) {
  const physical = text.split(/\r\n|\r|\n/);
  const stripLead = (s) => s.replace(/^[ \t\f]+/, '');
  const logical = [];
  for (let i = 0; i < physical.length; i++) {
    let line = stripLead(physical[i]);
    const start = i + 1;
    const isComment = /^[#!]/.test(line);
    while (!isComment && /(^|[^\\])(\\\\)*\\$/.test(line)) {
      line = line.slice(0, -1);
      if (i + 1 >= physical.length) break;
      line += stripLead(physical[++i]);
    }
    logical.push({ text: line, line: start });
  }
  const entries = [];
  let comments = [];
  for (const { text: raw, line } of logical) {
    if (raw === '') { comments = []; continue; }
    if (/^[#!]/.test(raw)) { comments.push(raw.trim()); continue; }
    let keyEnd = 0;
    let valueStart = raw.length;
    let hasSeparator = false;
    let escaped = false;
    for (; keyEnd < raw.length; keyEnd++) {
      const c = raw[keyEnd];
      if (!escaped && (c === '=' || c === ':')) { valueStart = keyEnd + 1; hasSeparator = true; break; }
      if (!escaped && PROPS_SPACE.has(c)) { valueStart = keyEnd + 1; break; }
      escaped = c === '\\' ? !escaped : false;
    }
    for (; valueStart < raw.length; valueStart++) {
      const c = raw[valueStart];
      if (PROPS_SPACE.has(c)) continue;
      if (!hasSeparator && (c === '=' || c === ':')) { hasSeparator = true; continue; }
      break;
    }
    entries.push({
      key: unescapeProperty(raw.slice(0, keyEnd)),
      value: unescapeProperty(raw.slice(valueStart)),
      line,
      commentAbove: comments.join('\n'),
    });
    comments = [];
  }
  return entries;
}

// ---- Sonar wildcard matcher ----------------------------------------------------------------------------------------

/** SonarQube wildcards on a posix, repository-relative path: `**` directories, `*` and `?` within one segment. */
function sonarMatch(pattern, path) {
  let re = '';
  let i = 0;
  while (i < pattern.length) {
    if (pattern.startsWith('**/', i)) { re += '(?:.*/)?'; i += 3; continue; }
    if (pattern.startsWith('/**', i) && i + 3 === pattern.length) { re += '/.*'; i += 3; continue; }
    if (pattern.startsWith('**', i)) { re += '.*'; i += 2; continue; }
    const c = pattern[i];
    if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    i += 1;
  }
  return new RegExp(`^${re}$`).test(path);
}

const excluded = (path, patterns) => patterns.some((p) => sonarMatch(p, path));

// ---- the repository ------------------------------------------------------------------------------------------------

const propertiesText = () => readFileSync(join(ROOT, PROPERTIES), 'utf8');
const exclusionEntries = () => readProperties(propertiesText()).filter((e) => e.key === 'sonar.exclusions');
const patternsOf = (entries) => entries.flatMap((e) => e.value.split(',').map((p) => p.trim()).filter(Boolean));

function listedFiles() {
  const out = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  const seen = new Set();
  for (const f of out.split('\0')) {
    if (!f || seen.has(f)) continue;
    const abs = join(ROOT, f);
    if (existsSync(abs) && statSync(abs).isFile()) seen.add(f);
  }
  return [...seen].sort();
}

// `ELEMENTS_FILE` of scripts/typings.mjs, read from its source: that module imports `typescript`, which the hygiene
// job does not install, so it cannot be imported here. Only the two literal constants it is built from are read.
function declaredElementsFile() {
  const src = readFileSync(join(ROOT, 'scripts', 'typings.mjs'), 'utf8');
  const dir = /^export const GENERATED_DIR = '([^']+)';$/m.exec(src);
  const file = /^export const ELEMENTS_FILE = `\$\{GENERATED_DIR\}\/([^`$]+)`;$/m.exec(src);
  assert.ok(dir && file, 'scripts/typings.mjs: GENERATED_DIR or ELEMENTS_FILE is no longer a literal this test reads');
  return `${dir[1]}/${file[1]}`;
}

function hasMarkerHeader(rel) {
  const head = readFileSync(join(ROOT, rel), 'utf8').split(/\r?\n/, HEADER_LINES).join('\n').toLowerCase();
  return head.includes(MARKER_A) && head.includes(MARKER_B);
}

/** The declared outputs of the generators and every code file with a marker header; never the patterns. */
function generatedSet(files) {
  const declared = [declaredElementsFile(), LAYOUT.types, LAYOUT.fixtures];
  const marked = files.filter((f) => CODE_EXTENSIONS.has(extname(f)) && hasMarkerHeader(f));
  return [...new Set([...declared, ...marked])].sort();
}

// ---- tests ---------------------------------------------------------------------------------------------------------

test('the Sonar wildcard matcher follows SonarQube semantics', () => {
  const yes = [
    ['**/*.generated.ts', 'a.generated.ts'],
    ['**/*.generated.ts', 'a/b/c.generated.ts'],
    ['**/src/generated/**', 'p/src/generated/x.d.ts'],
    ['**/src/generated/**', 'p/src/generated/a/b.ts'],
    ['**/src/generated/**', 'src/generated/x.ts'],
    ['a/?.ts', 'a/b.ts'],
    ['**', 'any/path/at/all.md'],
  ];
  const no = [
    ['**/*.generated.ts', 'a/b.generated.tsx'],
    ['**/*.generated.ts', 'a/generated.ts'],
    ['**/src/generated/**', 'p/src/generated.ts'],
    ['**/src/generated/**', 'p/src/generatedx/y.ts'],
    ['a/?.ts', 'a/bc.ts'],
    ['a/?.ts', 'a/.ts'],
    ['a/?/c.ts', 'a/b/x/c.ts'],
    ['a/*.ts', 'a/b/c.ts'],
    ['a.b', 'axb'],
  ];
  for (const [p, path] of yes) assert.equal(sonarMatch(p, path), true, `${p} should match ${path}`);
  for (const [p, path] of no) assert.equal(sonarMatch(p, path), false, `${p} should not match ${path}`);
});

// Review round 1, R1-01: a Java-properties reader (which Sonar uses) ends a key at the first unescaped `=`, `:` or
// whitespace and undoes backslash escapes in it, so every one of these lines sets the key on the left.
const KEY_SYNTAX_CASES = [
  ['sonar.exclusions=**/src/**', 'sonar.exclusions', '**/src/**'],
  ['sonar.exclusions: **/src/**', 'sonar.exclusions', '**/src/**'],
  ['  sonar.exclusions  =  **/src/**', 'sonar.exclusions', '**/src/**'],
  ['sonar.exclusions **/src/**', 'sonar.exclusions', '**/src/**'],
  ['sonar.exclusions\t**/src/**', 'sonar.exclusions', '**/src/**'],
  ['sonar.exclusions \t = **/src/**', 'sonar.exclusions', '**/src/**'],
  ['sonar.exclusions', 'sonar.exclusions', ''],
  ['sonar\\.exclusions=**/src/**', 'sonar.exclusions', '**/src/**'],
  ['sonar\\.exclusions **/src/**', 'sonar.exclusions', '**/src/**'],
  ['sonar\\u002eexclusions=**/src/**', 'sonar.exclusions', '**/src/**'],
  ['so\\\n  nar.exclusions=**/src/**', 'sonar.exclusions', '**/src/**'],
  ['sonar.exclusions = = x', 'sonar.exclusions', '= x'],
  ['a\\=b=c', 'a=b', 'c'],
  ['a\\:b:c', 'a:b', 'c'],
  ['a\\ b = c', 'a b', 'c'],
];

test('the properties reader follows the Java-properties key rules', () => {
  const wrong = [];
  for (const [text, key, value] of KEY_SYNTAX_CASES) {
    const entries = readProperties(text);
    const got = entries.map((e) => [e.key, e.value]);
    if (JSON.stringify(got) !== JSON.stringify([[key, value]])) {
      wrong.push(`${JSON.stringify(text)} read as ${JSON.stringify(got)}, expected ${JSON.stringify([[key, value]])}`);
    }
  }
  assert.deepEqual(wrong, [], `lines the reader gets wrong:\n${wrong.join('\n')}`);
});

test('a second sonar.exclusions entry in any key syntax is counted', () => {
  const added = ['sonar.exclusions **/src/**', 'sonar\\.exclusions=**/src/**', 'sonar.exclusions\t**/src/**'];
  const uncounted = added.filter((line) => {
    const entries = readProperties(`${propertiesText()}\n${line}\n`).filter((e) => e.key === 'sonar.exclusions');
    return entries.length !== exclusionEntries().length + 1;
  });
  assert.deepEqual(uncounted, [], `appended sonar.exclusions entries the reader misses: ${uncounted.join(', ')}`);
});

test('sonar.cpd.exclusions of 006 D3 is unchanged', () => {
  const hits = propertiesText().split(/\r?\n/).filter((l) => l === CPD_LINE);
  assert.equal(hits.length, 1, `${PROPERTIES} must hold "${CPD_LINE}" exactly once`);
});

test('sonar.exclusions is exactly the two generated-file patterns', () => {
  const entries = exclusionEntries();
  assert.notEqual(entries.length, 0, `${PROPERTIES} has no sonar.exclusions entry`);
  assert.equal(entries.length, 1, `${PROPERTIES} has ${entries.length} sonar.exclusions entries; expected one`);
  assert.deepEqual(entries[0].value.split(',').map((p) => p.trim()), EXPECTED_PATTERNS);
});

test('the sonar.exclusions comment names #237 and the gates that check generated files', () => {
  const entries = exclusionEntries();
  assert.equal(entries.length, 1, `${PROPERTIES} needs exactly one sonar.exclusions entry; found ${entries.length}`);
  const missing = ['#237', 'contract:check', 'manifest:check'].filter((w) => !entries[0].commentAbove.includes(w));
  assert.deepEqual(missing, [], `the comment above sonar.exclusions does not mention: ${missing.join(', ')}`);
});

test('every generated file matches sonar.exclusions', () => {
  const patterns = patternsOf(exclusionEntries());
  assert.notEqual(patterns.length, 0, `${PROPERTIES} has no sonar.exclusions patterns, so nothing is excluded`);
  const set = generatedSet(listedFiles());
  const absentFromSet = ON_MAIN.filter((f) => !set.includes(f));
  assert.deepEqual(absentFromSet, [], `the generated set lacks files on main: ${absentFromSet.join(', ')}`);
  const absentOnDisk = set.filter((f) => !existsSync(join(ROOT, f)));
  assert.deepEqual(absentOnDisk, [], `generated files that do not exist: ${absentOnDisk.join(', ')}`);
  const misses = set.filter((f) => !excluded(f, patterns));
  assert.deepEqual(misses, [], `generated files not excluded by sonar.exclusions: ${misses.join(', ')}`);
});

test('no hand-written file matches sonar.exclusions', () => {
  const patterns = patternsOf(exclusionEntries());
  const files = listedFiles();
  const set = new Set(generatedSet(files));
  const matches = files.filter((f) => !set.has(f) && excluded(f, patterns));
  assert.deepEqual(matches, [], `hand-written files excluded by sonar.exclusions: ${matches.join(', ')}`);
});

test('mission 018 generated paths (#126) match sonar.exclusions', () => {
  const patterns = patternsOf(exclusionEntries());
  assert.notEqual(patterns.length, 0, `${PROPERTIES} has no sonar.exclusions patterns, so nothing is excluded`);
  const misses = MISSION_018.filter((f) => !excluded(f, patterns));
  assert.deepEqual(misses, [], `mission 018 paths not excluded by sonar.exclusions: ${misses.join(', ')}`);
});
