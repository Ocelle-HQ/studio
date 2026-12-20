// The deterministic legacy-reference rewrite (Studio #2) and its mapping document.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { CODE_FILES, LEGACY, SPEC_KITTY, SPEC_KITTY_DESIGN, rewriteCodeText, rewriteRecordText } from './legacy-refs.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const TOOL = join(HERE, 'legacy-refs.mjs');
const H = '#';

test('records: legacy, spec-kitty and spec-kitty-design numbers get their namespace', () => {
  const input = `as ${H}4 did (${H}17's port); upstream ${H}5625 and ${H}492-${H}504\n"${H}16": {`;
  const { text, unknown } = rewriteRecordText(input);
  assert.deepEqual(unknown, []);
  assert.equal(text, `as legacy${H}4 did (legacy${H}17's port); upstream spec-kitty${H}5625 and spec-kitty-design${H}492-spec-kitty-design${H}504\n"legacy${H}16": {`);
});

test('records: a number in no table is reported with its line and left as it is', () => {
  const { text, unknown } = rewriteRecordText(`fine\nsee ${H}6`);
  assert.deepEqual(unknown, [{ line: 2, number: 6 }]);
  assert.equal(text, `fine\nsee ${H}6`);
});

test('records: namespaced references, entities, anchors and colours stay; the rewrite is idempotent', () => {
  const input = `legacy${H}4 spec-kitty${H}957 &${H}74; [a](${H}4-x) color: ${H}999 ${H}888;`;
  assert.deepEqual(rewriteRecordText(input), { text: input, unknown: [] });
  const once = rewriteRecordText(`${H}4 and ${H}5528`).text;
  assert.equal(rewriteRecordText(once).text, once);
});

test('code: a legacy number becomes a description, Studio #20 to #22 stay, upstream gets its namespace', () => {
  assert.equal(rewriteCodeText(`// as ${H}4's panel`), "// as the Missions and Pipeline screens mission's panel");
  assert.equal(rewriteCodeText(`// arrives with ${H}20, ${H}21 and ${H}22`), `// arrives with ${H}20, ${H}21 and ${H}22`);
  assert.equal(rewriteCodeText(`// provisional (${H}5528)`), `// provisional (spec-kitty${H}5528)`);
  assert.equal(rewriteCodeText(`// follow-up ${H}38`), '// follow-up Studio #31'.replace('#', H));
  // idempotent: an explicit Studio reference is never re-mapped
  const once = rewriteCodeText(`// ${H}28 and ${H}38 and ${H}4`);
  assert.equal(rewriteCodeText(once), once);
});

test('code: quoted literals (fixture data) and colours stay untouched', () => {
  for (const line of [`expect(x).toBe('${H}5558');`, `"${H}5558"`, `'background: ${H}123456;'`, `color: ${H}212830;`]) {
    assert.equal(rewriteCodeText(line), line, line);
  }
});

test('every table entry is explained in kitty-specs/LEGACY-REFERENCES.md, and the tables do not overlap', () => {
  const doc = readFileSync(join(ROOT, 'kitty-specs/LEGACY-REFERENCES.md'), 'utf8');
  for (const n of Object.keys(LEGACY)) assert.ok(doc.includes(`| legacy${H}${n} |`), `legacy ${n}`);
  for (const [name, list] of [['spec-kitty', SPEC_KITTY], ['spec-kitty-design', SPEC_KITTY_DESIGN]]) {
    assert.ok(doc.includes(`\`${name}\``), name);
    for (const n of list) assert.ok(!Object.hasOwn(LEGACY, n), `${name} ${n} is also legacy`);
  }
  assert.equal(SPEC_KITTY.filter((n) => SPEC_KITTY_DESIGN.includes(n)).length, 0);
  for (const [n, e] of Object.entries(LEGACY)) {
    if (e.studio !== null) assert.ok(doc.includes(`studio/issues/${e.studio})`), `legacy ${n} -> studio ${e.studio}`);
  }
});

test('the code-file list names files that exist', () => {
  for (const f of CODE_FILES) assert.ok(readFileSync(join(ROOT, f), 'utf8').length > 0, f);
});

test('the committed tree is already rewritten: the tool in check mode changes nothing', () => {
  const r = spawnSync('node', [TOOL], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /0 file\(s\) to rewrite, 0 unknown/);
});

test('records: the former tracker aliases become legacy, another prefix is reported, a namespace is left alone', () => {
  assert.deepEqual(rewriteRecordText(`Mission-ui${H}4 and ui${H}9`), { text: `legacy${H}4 and legacy${H}9`, unknown: [] });
  assert.deepEqual(rewriteRecordText(`see PR${H}17`), { text: `see PR${H}17`, unknown: [{ line: 1, number: 17 }] });
  assert.deepEqual(rewriteRecordText(`post-legacy${H}19`), { text: `post-legacy${H}19`, unknown: [] });
});

test('code: descriptions read as sentences: no doubled article, a capital after a full stop or at a comment start', () => {
  assert.equal(rewriteCodeText(`/** (the ${H}5 precedent). */`), '/** (the Work Package screen mission precedent). */');
  assert.equal(rewriteCodeText(`// still scan it. ${H}9's code is not changed.`), "// still scan it. The Projects screen mission's code is not changed.");
  assert.equal(rewriteCodeText(`// ${H}4 proved it`), '// The Missions and Pipeline screens mission proved it');
  assert.equal(rewriteCodeText(`// as ${H}4 did`), '// as the Missions and Pipeline screens mission did');
  assert.equal(rewriteCodeText(`// sunset, design-library ${H}501):`), `// sunset, spec-kitty-design${H}501):`);
  assert.equal(rewriteCodeText(`// see PR${H}17`), `// see PR${H}17`);
});

test('code: sentence starts are a bare comment marker or a full stop followed by space, nothing else', () => {
  assert.equal(rewriteCodeText(`/** ${'#'}4 did`), '/** The Missions and Pipeline screens mission did');
  assert.equal(rewriteCodeText(`  * ${'#'}4 did`), '  * The Missions and Pipeline screens mission did');
  assert.equal(rewriteCodeText(`// done.  ${'#'}4 did`), '// done.  The Missions and Pipeline screens mission did');
  assert.equal(rewriteCodeText(`// a.b ${'#'}4 did`), '// a.b the Missions and Pipeline screens mission did');
  assert.equal(rewriteCodeText(`x = 1; ${'#'}4`), 'x = 1; the Missions and Pipeline screens mission');
});
