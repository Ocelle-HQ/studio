// Story catalogue of mission 029 (research R14): the settings story ids of the contract and the stories in the story
// files must agree, with exact counts per title. The contract's "Shell stories" table
// (specs/029-shell-settings-tools/contracts/shell-options.md) names each id, its width tag and the phase that builds
// it; every id of a built phase is tagged on exactly one story (tag `set-s-nn`, export `SetSnn`), no story carries an
// unknown or repeated id, its width tag matches the table, and each title has its exact count. Phase 4 adds its rows:
// SET-S-26 and SET-S-27 of the shell table, and SET-S-01 to SET-S-15 of the External tools screen's table
// (contracts/external-tools-screen.md "Stories", no phase column; a `—` width means no width tag), in its story file. The parser runs against the real files and, as
// the negative cases, against temporary copies with a story removed, repeated or mistagged. An empty parse fails
// because counts are asserted.
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONTRACT = 'specs/029-shell-settings-tools/contracts/shell-options.md';
const SCREEN_CONTRACT = 'specs/029-shell-settings-tools/contracts/external-tools-screen.md';
const STORY_FILES = [
  'packages/mission-shell/src/stories/settings.stories.ts',
  'packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.stories.ts',
];

/** The phases whose stories are built. */
const BUILT_PHASES = [2, 4];
const TITLES = { 'Shell/Settings': 8, 'External tools screen': 15 };
const EXPECTED = { rows: 23, stories: 23 };

const read = (root, rel) => readFileSync(join(root, rel), 'utf8');

/** The contract's story rows of the built phases: `| SET-S-nn | story | \`vw-nnn\` | phase |`. */
export function parseRows(contract) {
  return [...contract.matchAll(/^\| (SET-S-\d{2}) \| [^|]+ \| `(vw-\d+)` \| (\d+) \|$/gm)]
    .filter((m) => BUILT_PHASES.includes(Number(m[3])))
    .map((m) => ({ id: m[1], width: m[2] }));
}

/**
 * The External tools screen's story rows (all phase 4): `| SET-S-nn | story | seeded by | \`vw-nnn\` or — |`; `width`
 * is `null` for `—` (no width tag).
 */
export function parseScreenRows(contract) {
  return [...contract.matchAll(/^\| (SET-S-\d{2}) \| [^|]+ \| [^|]+ \| (?:`(vw-\d+)`|—) \|$/gm)].map((m) => ({ id: m[1], width: m[2] ?? null }));
}

/** The stories of the story files: id from the one `set-s-nn` tag, export name and width tag checked. */
export function parseStoryFiles(root, files = STORY_FILES) {
  const stories = [];
  const problems = [];
  for (const file of files) {
    const text = read(root, file);
    const title = /title:\s*'([^']+)'/.exec(text)?.[1] ?? '';
    for (const part of text.split(/^export const /m).slice(1)) {
      const name = /^(\w+)/.exec(part)?.[1] ?? '';
      if (!/^SetS\d{2}$/.test(name)) continue;
      const tags = /tags:\s*\[([^\]]*)\]/.exec(part)?.[1] ?? '';
      const ids = [...tags.matchAll(/'(set-s-\d{2})'/g)].map((m) => m[1]);
      const widths = [...tags.matchAll(/'(vw-\d+)'/g)].map((m) => m[1]);
      if (ids.length !== 1) {
        problems.push(`${file}: ${name} has ${ids.length} id tags`);
        continue;
      }
      const id = ids[0].toUpperCase();
      if (name !== `SetS${ids[0].slice(6)}`) problems.push(`${file}: export ${name} disagrees with tag ${ids[0]}`);
      stories.push({ id, title, file, widths });
    }
  }
  const seen = new Set();
  for (const story of stories) {
    if (seen.has(story.id)) problems.push(`${story.id} is repeated`);
    seen.add(story.id);
  }
  return { stories, problems };
}

/** Every check, over one tree; returns the list of failures (empty means the tree is consistent). */
export function checkTree(root) {
  const failures = [];
  const rows = [...parseRows(read(root, CONTRACT)), ...parseScreenRows(read(root, SCREEN_CONTRACT))];
  if (rows.length !== EXPECTED.rows) failures.push(`rows: expected ${EXPECTED.rows}, got ${rows.length}`);
  const { stories, problems } = parseStoryFiles(root);
  failures.push(...problems);
  if (stories.length !== EXPECTED.stories) failures.push(`stories: expected ${EXPECTED.stories}, got ${stories.length}`);
  for (const [title, n] of Object.entries(TITLES)) {
    const got = stories.filter((s) => s.title === title).length;
    if (got !== n) failures.push(`title ${title}: expected ${n}, got ${got}`);
  }
  const byId = new Map(rows.map((row) => [row.id, row]));
  for (const story of stories) {
    const row = byId.get(story.id);
    if (row === undefined) failures.push(`story ${story.id} maps to no row`);
    else if (row.width === null ? story.widths.length !== 0 : story.widths.length !== 1 || story.widths[0] !== row.width) failures.push(`story ${story.id}: width tags ${story.widths.join(',') || 'none'}, expected ${row.width ?? 'none'}`);
  }
  for (const row of rows) if (!stories.some((s) => s.id === row.id)) failures.push(`row ${row.id} has no story`);
  return { failures, rows, stories };
}

function copyTree() {
  const tmp = mkdtempSync(join(tmpdir(), 'settings-catalogue-'));
  for (const rel of [CONTRACT, SCREEN_CONTRACT, ...STORY_FILES]) {
    mkdirSync(join(tmp, dirname(rel)), { recursive: true });
    cpSync(join(ROOT, rel), join(tmp, rel));
  }
  return tmp;
}

const ids = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => `SET-S-${String(from + i).padStart(2, '0')}`);

test('the real tree: SET-S-01 to SET-S-15 and SET-S-20 to SET-S-27, each on exactly one story with its width', () => {
  const { failures, rows, stories } = checkTree(ROOT);
  assert.deepEqual(failures, []);
  assert.deepEqual(rows.map((r) => r.id).sort(), [...ids(1, 15), ...ids(20, 27)]);
  assert.deepEqual(stories.map((s) => s.id).sort(), rows.map((r) => r.id).sort());
  assert.equal(stories.filter((s) => s.title === 'Shell/Settings').length, 8);
  assert.equal(stories.filter((s) => s.title === 'External tools screen').length, 15);
});

test('the screen table: widths where named, none for —', () => {
  const rows = parseScreenRows(readFileSync(join(ROOT, SCREEN_CONTRACT), 'utf8'));
  assert.equal(rows.length, 15);
  assert.deepEqual(rows.find((r) => r.id === 'SET-S-13'), { id: 'SET-S-13', width: 'vw-390' });
  assert.deepEqual(rows.find((r) => r.id === 'SET-S-04'), { id: 'SET-S-04', width: null });
});

test('negative case: a story removed fails; the unmodified copy passes', () => {
  const tmp = copyTree();
  try {
    assert.deepEqual(checkTree(tmp).failures, [], 'positive control: the unmodified copy passes');
    const file = join(tmp, STORY_FILES[0]);
    const original = readFileSync(file, 'utf8');
    assert.match(original, /^export const SetS23: Story = \{$/m);
    writeFileSync(file, original.replace(/^export const SetS23: Story = \{$/m, 'const SetS23: Story = {'));
    const { failures } = checkTree(tmp);
    assert.ok(failures.some((f) => f === 'row SET-S-23 has no story'), failures.join('; '));
    assert.ok(failures.some((f) => f.startsWith('stories: expected 23, got 22')), failures.join('; '));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('negative case: a repeated id, a mismatched export and a wrong width fail', () => {
  const tmp = copyTree();
  try {
    const file = join(tmp, STORY_FILES[0]);
    const original = readFileSync(file, 'utf8');
    assert.match(original, /tags: \['set-s-21', 'vw-1280'\]/);
    writeFileSync(file, original.replace("tags: ['set-s-21', 'vw-1280']", "tags: ['set-s-20', 'vw-1280']"));
    const dup = checkTree(tmp).failures;
    assert.ok(dup.some((f) => f.includes('disagrees')), dup.join('; '));
    assert.ok(dup.some((f) => f === 'SET-S-20 is repeated'), dup.join('; '));
    writeFileSync(file, original.replace("tags: ['set-s-22', 'vw-900']", "tags: ['set-s-22', 'vw-1280']"));
    const width = checkTree(tmp).failures;
    assert.ok(width.some((f) => f === 'story SET-S-22: width tags vw-1280, expected vw-900'), width.join('; '));
    const screenFile = join(tmp, STORY_FILES[1]);
    const screenOriginal = readFileSync(screenFile, 'utf8');
    assert.match(screenOriginal, /tags: \['set-s-04'\]/);
    writeFileSync(file, original);
    writeFileSync(screenFile, screenOriginal.replace("tags: ['set-s-04']", "tags: ['set-s-04', 'vw-1280']"));
    const extra = checkTree(tmp).failures;
    assert.deepEqual(extra, ['story SET-S-04: width tags vw-1280, expected none']);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('an empty parse fails: no rows and no stories cannot pass as equal', () => {
  const tmp = copyTree();
  try {
    writeFileSync(join(tmp, CONTRACT), '');
    writeFileSync(join(tmp, SCREEN_CONTRACT), '');
    writeFileSync(join(tmp, STORY_FILES[0]), "const meta = { title: 'Shell/Settings' };\n");
    writeFileSync(join(tmp, STORY_FILES[1]), "const meta = { title: 'External tools screen' };\n");
    const { failures } = checkTree(tmp);
    assert.ok(failures.some((f) => f.startsWith('rows: expected 23, got 0')), failures.join('; '));
    assert.ok(failures.some((f) => f.startsWith('stories: expected 23, got 0')), failures.join('; '));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('rows of a phase not built yet are not counted (positive control: phase 2 and phase 4 rows are)', () => {
  const rows = parseRows('| SET-S-20 | a | `vw-1280` | 2 |\n| SET-S-26 | b | `vw-1280` | 4 |\n| SET-S-28 | c | `vw-1280` | 5 |\n');
  assert.deepEqual(rows, [
    { id: 'SET-S-20', width: 'vw-1280' },
    { id: 'SET-S-26', width: 'vw-1280' },
  ]);
});
