// Story catalogue of mission 029 (research R14): the settings story ids of the contract and the stories in the story
// files must agree, with exact counts per title. The contract's "Shell stories" table
// (specs/029-shell-settings-tools/contracts/shell-options.md) names each id, its width tag and the phase that builds
// it; every id of a built phase is tagged on exactly one story (tag `set-s-nn`, export `SetSnn`), no story carries an
// unknown or repeated id, its width tag matches the table, and each title has its exact count. Phase 4 adds its rows
// (BUILT_PHASES, TITLES) and the External tools screen's story files. The parser runs against the real files and, as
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
const STORY_FILES = ['packages/mission-shell/src/stories/settings.stories.ts'];

/** The phases whose stories are built. */
const BUILT_PHASES = [2];
const TITLES = { 'Shell/Settings': 6 };
const EXPECTED = { rows: 6, stories: 6 };

const read = (root, rel) => readFileSync(join(root, rel), 'utf8');

/** The contract's story rows of the built phases: `| SET-S-nn | story | \`vw-nnn\` | phase |`. */
export function parseRows(contract) {
  return [...contract.matchAll(/^\| (SET-S-\d{2}) \| [^|]+ \| `(vw-\d+)` \| (\d+) \|$/gm)]
    .filter((m) => BUILT_PHASES.includes(Number(m[3])))
    .map((m) => ({ id: m[1], width: m[2] }));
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
  const rows = parseRows(read(root, CONTRACT));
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
    else if (story.widths.length !== 1 || story.widths[0] !== row.width) failures.push(`story ${story.id}: width tags ${story.widths.join(',') || 'none'}, expected ${row.width}`);
  }
  for (const row of rows) if (!stories.some((s) => s.id === row.id)) failures.push(`row ${row.id} has no story`);
  return { failures, rows, stories };
}

function copyTree() {
  const tmp = mkdtempSync(join(tmpdir(), 'settings-catalogue-'));
  for (const rel of [CONTRACT, ...STORY_FILES]) {
    mkdirSync(join(tmp, dirname(rel)), { recursive: true });
    cpSync(join(ROOT, rel), join(tmp, rel));
  }
  return tmp;
}

test('the real tree: SET-S-20 to SET-S-25, each on exactly one story with its width, six under Shell/Settings', () => {
  const { failures, rows, stories } = checkTree(ROOT);
  assert.deepEqual(failures, []);
  assert.deepEqual(rows.map((r) => r.id), ['SET-S-20', 'SET-S-21', 'SET-S-22', 'SET-S-23', 'SET-S-24', 'SET-S-25']);
  assert.deepEqual(stories.map((s) => s.id).sort(), rows.map((r) => r.id));
  assert.equal(stories.filter((s) => s.title === 'Shell/Settings').length, 6);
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
    assert.ok(failures.some((f) => f.startsWith('stories: expected 6, got 5')), failures.join('; '));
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
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('an empty parse fails: no rows and no stories cannot pass as equal', () => {
  const tmp = copyTree();
  try {
    writeFileSync(join(tmp, CONTRACT), '');
    writeFileSync(join(tmp, STORY_FILES[0]), "const meta = { title: 'Shell/Settings' };\n");
    const { failures } = checkTree(tmp);
    assert.ok(failures.some((f) => f.startsWith('rows: expected 6, got 0')), failures.join('; '));
    assert.ok(failures.some((f) => f.startsWith('stories: expected 6, got 0')), failures.join('; '));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('rows of a phase not built yet are not counted (positive control: a phase 2 row is)', () => {
  const rows = parseRows('| SET-S-20 | a | `vw-1280` | 2 |\n| SET-S-26 | b | `vw-1280` | 4 |\n');
  assert.deepEqual(rows, [{ id: 'SET-S-20', width: 'vw-1280' }]);
});
