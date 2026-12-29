// The FR-012 old-name check (specs/005-rust-crate-rename, research R4 and R5, contracts/names.md §2). Every checked
// name in this file is assembled from parts at run time, so the file itself holds none; every title starts with
// `crate-names:`. Node built-ins and the module under test only: the hygiene job runs without node_modules.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { crateNameFindings } from './crate-names.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const RUNNER = join(ROOT, 'scripts', 'check-hygiene.mjs');

const RULE = 'old-crate-name';
const MESSAGE = 'old crate-owned name (value withheld)';

// The parts.
const k = 'kit' + 'ty';
const K = 'Kit' + 'ty';
const KU = 'KIT' + 'TY';
const RECORD = `${k}-specs/${k}-core-01M50D10`;
const ENV_SERVICE = `${KU}_MISSION_STATUS_SERVICE`;
const ENV_HOST_ROOT = `${KU}_SUPERVISION_TEST_HOST_ROOT`;

const lines = (file, text) => crateNameFindings(file, text).map((f) => f.line);
const count = (file, text) => crateNameFindings(file, text).length;
// A path outside every exclusion.
const OUT = 'docs/notes.md';

// ---- groups --------------------------------------------------------------------------------------------------------

test('crate-names: groups — group A with each separator and suffix is matched, case-insensitively', () => {
  const separators = ['-', '_', ' ', '   ', '\t', ' \t ', '\n', ' \n ', '\t\n\t', '\r\n', ' \r\n '];
  for (const suffix of ['core', 'stub', 'fake', 'CORE', 'Stub', 'fAkE']) {
    for (const sep of separators) {
      for (const head of [k, K, KU]) {
        const text = `before ${head}${sep}${suffix} after\n`;
        assert.equal(count(OUT, text), 1, JSON.stringify(text));
      }
    }
  }
});

test('crate-names: groups — group A followed by anything is matched', () => {
  for (const text of [
    `${k}-core-test-ports`,
    `the .${k}-stub directory`,
    `X-${K}-Stub-Example: Project.a`,
    `use ${k}_core::Core;`,
    `${k}-fake-service`,
    `${K} core`,
    `${k}\r\ncore`,
    `${k} \r\n core`,
  ]) {
    assert.equal(count(OUT, `${text}\n`), 1, JSON.stringify(text));
  }
});

test('crate-names: groups — two line breaks between the words are not matched', () => {
  for (const text of [`${k}\n\ncore`, `${k}\r\n\r\ncore`, `${K} \n \n stub`, `${k}\n\t\ndesktop`]) {
    assert.equal(count(OUT, text), 0, JSON.stringify(text));
  }
  // Positive control: one line break is a separator.
  assert.equal(count(OUT, `${k}\n\tcore`), 1);
});

test('crate-names: groups — kitty preceded by a letter or a digit is not matched', () => {
  for (const text of [`a${k}-core`, `X${K} core`, `9${k}_stub`, `open${k}-fake`, `s${k}-desktop`]) {
    assert.equal(count(OUT, text), 0, text);
  }
  // A non-alphanumeric character before it does not protect it.
  for (const text of [`.${k}-core`, `/${k}-stub`, `(${K} core)`, `-${k}-fake`, `_${k}-dashboard`]) {
    assert.equal(count(OUT, text), 1, text);
  }
});

test('crate-names: groups — group A does not match other suffixes', () => {
  for (const text of [`${k}-specs/`, `${k}-mission-ui`, `Open ${K} Community`, `${k}-co`, `${k}-cor e`]) {
    assert.equal(count(OUT, text), 0, text);
  }
  // Positive control: the same lines with a checked suffix.
  assert.deepEqual(lines(OUT, `${k}-specs/\n${k}-mission-ui ${k}-core\n`), [2]);
});

test('crate-names: groups — group B variables are matched case-sensitively', () => {
  assert.equal(count(OUT, `export ${ENV_SERVICE}=/x\n`), 1);
  assert.equal(count(OUT, `env ${ENV_HOST_ROOT}\n`), 1);
  assert.equal(count(OUT, `${ENV_SERVICE.toLowerCase()} and ${ENV_HOST_ROOT.toLowerCase()}\n`), 0);
  assert.equal(count(OUT, `${K}_Mission_Status_Service\n`), 0);
});

test('crate-names: groups — group C with desktop and dashboard is matched', () => {
  for (const text of [`${k}-desktop`, `${K} Desktop`, `${k} dashboard`, `${K}-Dashboard`, `${k}_desktop`, `${K}\nDesktop`]) {
    assert.equal(count(OUT, `${text}\n`), 1, JSON.stringify(text));
  }
});

test('crate-names: groups — the spec exception skips Spec Kitty, but not across two line breaks', () => {
  assert.equal(count(OUT, `Spec ${K} core\n`), 0);
  assert.equal(count(OUT, `spec-${k}-dashboard\n`), 0);
  assert.equal(count(OUT, `SPEC_${KU}_STUB\n`), 0);
  assert.equal(count(OUT, `Spec\n${K} Desktop\n`), 0);
  assert.equal(count(OUT, `Spec  \n\n ${K} core\n`), 1);
  assert.equal(count(OUT, `Specs ${K} core\n`), 1);
});

// ---- allowed forms -------------------------------------------------------------------------------------------------

test('crate-names: allowed forms — (a) the record path alone and with a path below it passes', () => {
  for (const text of [
    `${RECORD}\n`,
    `see \`${RECORD}\` for it\n`,
    `${RECORD}/contracts/${k}-core-api.md\n`,
    `(${RECORD}/plan.md)`,
    `${RECORD}`,
    `"${RECORD}/a/b/${k}_stub.rs"`,
  ]) {
    assert.deepEqual(crateNameFindings(OUT, text), [], JSON.stringify(text));
  }
  // The mask is bounded: a checked name beside the allowed form is still reported.
  assert.deepEqual(lines(OUT, `${RECORD} and ${k}-core\n${RECORD}/x ${k}-stub\n`), [1, 2]);
});

test('crate-names: allowed forms — (a) a glued suffix, a .. segment or a leading path character is reported', () => {
  for (const text of [
    `${RECORD}-x\n`,
    `${RECORD}_x\n`,
    `${RECORD}.x\n`,
    `${RECORD}x\n`,
    `${RECORD}/../${k}-core\n`,
    `${RECORD}/a/../../${k}-stub/x\n`,
    `a${RECORD}\n`,
    `x/${RECORD}\n`,
    `-${RECORD}\n`,
    `.${RECORD}\n`,
  ]) {
    assert.ok(count(OUT, text) >= 1, JSON.stringify(text));
  }
});

test('crate-names: allowed forms — (a) a full stop directly after the bare record path is reported', () => {
  assert.deepEqual(lines(OUT, `line one\nThe record is ${RECORD}.\n`), [2]);
  assert.deepEqual(crateNameFindings(OUT, `The record is \`${RECORD}\`.\n`), []);
});

test('crate-names: allowed forms — (b) the phrase with spaces, tabs, an LF or a CRLF passes', () => {
  for (const text of [
    `Came with the ${k}-core mission.`,
    `the  ${k}-core\tmission`,
    `the\t${k}-core   mission`,
    `the\n${k}-core mission`,
    `the ${k}-core\r\nmission`,
    `the \r\n ${k}-core \n mission`,
    `(the ${k}-core mission)`,
    `the ${k}-core mission's options`,
  ]) {
    assert.deepEqual(crateNameFindings(OUT, text), [], JSON.stringify(text));
  }
  // The mask is bounded: a checked name beside the phrase is still reported.
  assert.deepEqual(lines(OUT, `the ${k}-core mission and ${k}-stub\n`), [1]);
});

test('crate-names: allowed forms — (b) other mission references are reported', () => {
  for (const text of [
    `the ${k}-core missions`,
    `bathe ${k}-core mission`,
    `the mission-shell and ${k}-core missions`,
    `The ${k}-core mission`,
    `the ${k}-core\n\nmission`,
    `the ${k}-core mission2`,
    `the ${k} core mission`,
    `the ${k}-stub mission`,
  ]) {
    assert.equal(count(OUT, text), 1, JSON.stringify(text));
  }
});

// contracts/names.md §1, exact text.
const README_NOTE = [
  'The service variable is `STUDIO_MISSION_STATUS_SERVICE`, the stub\'s selection headers are `X-Studio-Stub-Example`',
  'and `X-Studio-Stub-Fixture`, and its default fixtures directory is `<project-root>/.studio-stub/fixtures`. Names',
  `that began \`${KU}_\`, \`X-${K}-\` or \`.${k}-\` were removed without an alias and are no longer read. A service`,
  `variable that began \`${KU}_\` is ignored: with only that set, the core searches \`PATH\` for \`mission-status-api\`.`,
  'Rename a local fixtures directory to `.studio-stub/fixtures`.',
  '',
];

test('crate-names: allowed forms — the README note on the removed names yields no finding, LF and CRLF', () => {
  assert.deepEqual(crateNameFindings('README.md', README_NOTE.join('\n')), []);
  assert.deepEqual(crateNameFindings('README.md', README_NOTE.join('\r\n')), []);
  // Positive control: the same note with an old prose name added to its last line.
  assert.deepEqual(lines('README.md', `${README_NOTE.join('\n')}${K} core\n`), [6]);
});

// ---- exclusions ----------------------------------------------------------------------------------------------------

const ALL = `${k}-core ${ENV_SERVICE} ${K} Desktop\n`;

test('crate-names: exclusions — item 1: kitty-specs/, .kittify/ and vendor/ are not reported', () => {
  for (const file of [`${k}-specs/a/b.md`, '.kittify/charter/x.md', 'vendor/ocelle/README.md']) {
    assert.deepEqual(crateNameFindings(file, ALL), [], file);
  }
  // A prefix, not a substring.
  assert.equal(count(`docs/${k}-specs/a.md`, ALL), 3);
  assert.equal(count('src/vendor/x.md', ALL), 3);
});

test('crate-names: exclusions — item 2: specs/, ops/ and triage/ are not reported', () => {
  for (const file of ['specs/005-rust-crate-rename/plan.md', 'ops/004-supervisor-exit-race/repro/loop.sh', 'triage/006-x.md']) {
    assert.deepEqual(crateNameFindings(file, ALL), [], file);
  }
  assert.equal(count('docs/specs/a.md', ALL), 3);
  assert.equal(count('specsx/a.md', ALL), 3);
});

const LEGACY_FILE = 'scripts/hygiene/legacy-refs.mjs';
const LEGACY_TEXT = [
  `// ${k}-core outside the table`,
  'export const LEGACY = Object.freeze({',
  `  19: { meaning: 'M3 ${k}-core mission', code: 'x' },`,
  `  38: { meaning: '${k}-core follow-ups', code: 'y' },`,
  '});',
  `export const AFTER = '${k}-stub';`,
  '',
].join('\n');

test('crate-names: exclusions — item 3: a name inside LEGACY is not reported, one outside it is', () => {
  assert.deepEqual(lines(LEGACY_FILE, LEGACY_TEXT), [1, 6]);
  // The span belongs to that file only.
  assert.deepEqual(lines('scripts/hygiene/other.mjs', LEGACY_TEXT), [1, 3, 4, 6]);
});

const DESKTOP = `${k}-desktop`;
const RULES_FILE = 'scripts/hygiene/rules.mjs';
const RULES_TEXT = [
  'export const ALLOW_LIST = [',
  `    // Upstream documentation, vendored byte for byte (#8): the listbox example names three folders (${DESKTOP}, ocelle-console, archive) of a fictional user \`ana\`.`,
  '    file: \'vendor/x.md\',',
  `    linePattern: new RegExp(\`^ {2}<ocelle-option value="\${HOME}ana/(${DESKTOP}|ocelle-console|archive)"\`),`,
  `    // ${DESKTOP} elsewhere`,
  '];',
  '',
].join('\n');
const TEST_FILE = 'scripts/hygiene/hygiene.test.mjs';
const TEST_TEXT = [
  'test(\'x\', () => {',
  `  // only the three folders of the upstream example: ${DESKTOP}, ocelle-console and archive`,
  `  for (const folder of ['${DESKTOP}', 'ocelle-console']) {`,
  '  }',
  `  const other = '${DESKTOP}';`,
  '});',
  '',
].join('\n');

test('crate-names: exclusions — item 4: kitty-desktop on the anchored lines is not reported, elsewhere it is', () => {
  assert.deepEqual(lines(RULES_FILE, RULES_TEXT), [5]);
  assert.deepEqual(lines(TEST_FILE, TEST_TEXT), [5]);
  // Another checked name, or another spelling, on an anchored line is reported.
  const rulesOther = RULES_TEXT.replace('archive) of a fictional', `archive) of a fictional ${k}-core`);
  assert.deepEqual(lines(RULES_FILE, rulesOther), [2, 5]);
  const testOther = TEST_TEXT.replace('ocelle-console and archive', `ocelle-console and ${K} Desktop`);
  assert.deepEqual(lines(TEST_FILE, testOther), [2, 5]);
  const forOther = TEST_TEXT.replace(`'ocelle-console']`, `'ocelle-console', '${ENV_SERVICE}']`);
  assert.deepEqual(lines(TEST_FILE, forOther), [3, 5]);
  // The anchors belong to those two files only.
  assert.deepEqual(lines('scripts/hygiene/other.mjs', RULES_TEXT), [2, 4, 5]);
  // The for line counts only when it directly follows the comment.
  const detached = TEST_TEXT.replace('archive\n  for', 'archive\n\n  for');
  assert.deepEqual(lines(TEST_FILE, detached), [4, 6]);
});

test('crate-names: exclusions — item 5: in packages/mission-ui/, group C is not reported and groups A and B are', () => {
  const file = 'packages/mission-ui/src/defaults/projects-copy.ts';
  assert.deepEqual(crateNameFindings(file, `'${K} Desktop never changes it; ${k} dashboard'\n`), []);
  assert.deepEqual(lines(file, `a\n${k}-core\n${ENV_HOST_ROOT}\nX-${K}-Stub-Fixture\n`), [2, 3, 4]);
  assert.equal(count('packages/mission-uix/a.ts', `${K} Desktop\n`), 1);
});

test('crate-names: exclusions — item 6: the exact lowercase brand copy in the three mission-shell files only', () => {
  const files = [
    'packages/mission-shell/src/ui/copy.ts',
    'packages/mission-shell/test/shell/banners.test.ts',
    'packages/mission-shell/README.md',
  ];
  for (const file of files) {
    assert.deepEqual(crateNameFindings(file, `desktop: '${k} desktop',\ndashboard: '${k} dashboard',\n`), [], file);
    assert.deepEqual(lines(file, `'${K} Desktop'\n${k}-core\n${k}  desktop\n${k}-dashboard\n`), [1, 2, 3, 4], file);
  }
  assert.equal(count('packages/mission-shell/src/ui/other.ts', `'${k} desktop'\n`), 1);
});

const plantLeg = (expectFailPattern, generator) => ({
  gate: 'hygiene',
  ciCommand: 'node scripts/check-hygiene.mjs',
  expectFailPattern,
  overlays: [{ target: 'x.txt', generated: 'a file', generator }],
});

test('crate-names: exclusions — item 7: the FR-012 files and only the FR-012 plant leg are not reported', () => {
  for (const file of ['scripts/hygiene/crate-names.mjs', 'scripts/hygiene/crate-names.test.mjs']) {
    assert.deepEqual(crateNameFindings(file, ALL), [], file);
  }
  const plant = `${JSON.stringify([
    plantLeg('cargo-pin', `write ${k}-core = "^1"`),
    plantLeg('[old-crate-name] plant-hygiene-crate-name.txt', `write ${k}-core`),
    plantLeg('email-address', 'write nothing'),
  ], null, 2)}\n`;
  const file = 'gates/plants/hygiene/plant.json';
  const found = lines(file, plant);
  assert.equal(found.length, 1);
  assert.ok(plant.split('\n')[found[0] - 1].includes('^1'), 'the caret-pin leg is the one reported');
  // The same text elsewhere is reported in full; a leg with another pattern is not excluded.
  assert.equal(count('gates/plants/rust/plant.json', plant), 2);
  const noLeg = plant.replace('[old-crate-name] plant-hygiene-crate-name.txt', '[old-crate-name] other.txt');
  assert.equal(count(file, noLeg), 2);
});

test('crate-names: exclusions — a path not on the list is reported', () => {
  for (const file of ['README.md', 'docs/ci.md', 'crates/studio-core/src/lib.rs', '.gitattributes', 'scripts/hygiene/hygiene.mjs']) {
    assert.equal(count(file, ALL), 3, file);
  }
});

// ---- finding shape -------------------------------------------------------------------------------------------------

test('crate-names: finding — each finding has the rule, file, line and the withheld message', () => {
  const text = `one\ntwo ${k}-core\nthree ${ENV_HOST_ROOT} and ${K} Dashboard\n`;
  assert.deepEqual(crateNameFindings(OUT, text), [
    { rule: RULE, file: OUT, line: 2, message: MESSAGE },
    { rule: RULE, file: OUT, line: 3, message: MESSAGE },
    { rule: RULE, file: OUT, line: 3, message: MESSAGE },
  ]);
});

test('crate-names: finding — the line of a wrapped match is the line of kitty', () => {
  assert.deepEqual(lines(OUT, `a\nb\nthe ${K}\ncore crate\n`), [3]);
  assert.deepEqual(lines(OUT, `a\r\nb ${k} \r\n stub\r\n`), [2]);
});

test('crate-names: finding — no field carries the matched text', () => {
  const values = [`${k}-core`, `${K} Desktop`, ENV_SERVICE, `${k}\ncore`];
  const found = crateNameFindings(OUT, `${values.join('\n\n')}\n`);
  assert.equal(found.length, values.length);
  const serialised = JSON.stringify(found).toLowerCase();
  assert.ok(!serialised.includes(k), 'no finding field holds the checked word');
  for (const f of found) assert.deepEqual(Object.keys(f).sort(), ['file', 'line', 'message', 'rule']);
});

// ---- runner --------------------------------------------------------------------------------------------------------

// git is resolved from PATH: the same trust boundary as the node binary that runs the tests. Test-only code.
const git = (dir, ...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8' }); // NOSONAR S4036: PATH trusted as for node; test-only

/** A throwaway repository with one committed text file holding a checked name on line 2. */
function withRepo(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'crate-names-'));
  try {
    git(dir, 'init', '-q');
    writeFileSync(join(dir, 'notes.txt'), `first line\nsee ${k}-core here\n`);
    git(dir, 'add', 'notes.txt');
    git(dir, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'x');
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const run = (args) => {
  const r = spawnSync(process.execPath, [RUNNER, ...args], { encoding: 'utf8' });
  assert.notEqual(r.status, 2, `the runner failed closed: ${r.stderr}`);
  return `${r.stdout}${r.stderr}`;
};

test('crate-names: runner — --scan-dir and --scan-dir with --record give no old-crate-name finding', () => {
  withRepo((dir) => {
    const scan = run(['--scan-dir', dir]);
    assert.match(scan, /hygiene: \d+ finding/);
    assert.doesNotMatch(scan, /\[old-crate-name\]/);
    const withRecord = run(['--scan-dir', dir, '--record', join(dir, 'notes.txt')]);
    assert.match(withRecord, /hygiene: \d+ finding/);
    assert.doesNotMatch(withRecord, /\[old-crate-name\]/);
  });
});

test('crate-names: runner — the default mode reports the file and line, never the matched text', () => {
  withRepo((dir) => {
    const out = run(['--root', dir]);
    assert.ok(out.split('\n').includes(`FINDING [old-crate-name] notes.txt:2: ${MESSAGE}`), out);
    assert.ok(!out.toLowerCase().includes(`${k}-core`), 'the output never holds the matched text');
  });
});

// ---- tree ----------------------------------------------------------------------------------------------------------

test('crate-names: tree — the repository holds no checked name outside the exclusions and allowed forms', () => {
  const files = git(ROOT, 'ls-files', '-co', '--exclude-standard', '-z').split('\0').filter(Boolean);
  const found = [];
  for (const file of files) {
    let text;
    try {
      text = readFileSync(join(ROOT, file)).toString('latin1');
    } catch (err) {
      if (err.code === 'ENOENT' || err.code === 'EISDIR') continue;
      throw err;
    }
    found.push(...crateNameFindings(file, text));
  }
  assert.deepEqual(found.map((f) => `${f.file}:${f.line}`), []);
});
