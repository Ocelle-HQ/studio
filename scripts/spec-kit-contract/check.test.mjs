// Red cases of research R10 for the Spec Kit check (FR-007, FR-009, SC-001). Each case runs the check on a scratch copy
// of the read model built in a temporary directory: as a command (exit code and output, as CI sees it) or by importing
// check.mjs directly, so a missing module is raised in-process (analysis U6). A mutation adds one example file and
// regenerates, so the only problems left are the ones the mutation causes; each must name the file and the rule.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { stringify } from 'yaml';
import { ROOT, runChecks } from './check.mjs';
import { generateAll } from './generate.mjs';

const CHECK = join(ROOT, 'scripts/spec-kit-contract/check.mjs');
const EXAMPLES = 'contracts/spec-kit/read-model/examples';
const GENERATED = [
  'contracts/fixtures/spec-kit.openapi.json',
  'contracts/fixtures/spec-kit.examples.json',
  'contracts/fixtures/spec-kit.routes.json',
  'packages/mission-ui/src/contract/spec-kit.types.generated.ts',
  'packages/mission-shell/src/contract/spec-kit.generated.ts',
];
const CAP = 262144;

/** A scratch copy of the read model and its generated files; removed after the test. */
function scratch(t) {
  const root = mkdtempSync(join(tmpdir(), 'spec-kit-check-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const rel of ['contracts/spec-kit', ...GENERATED]) {
    if (!existsSync(join(ROOT, rel))) continue;
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    cpSync(join(ROOT, rel), join(root, rel), { recursive: true });
  }
  return root;
}

function cli(root) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, [CHECK, '--root', root], { encoding: 'utf8', env });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

/** Add one example, regenerate, and check: the problems the example causes. */
async function withExample(t, name, doc) {
  const root = scratch(t);
  const rel = `${EXAMPLES}/${name}.yaml`;
  mkdirSync(join(root, EXAMPLES), { recursive: true });
  writeFileSync(join(root, rel), stringify(doc));
  await generateAll(root);
  const { problems } = await runChecks({ root });
  return { rel, problems };
}

/** Some problem has `check` and `rule` and names `rel`; every problem names `rel` (nothing else broke). */
function assertNamed(problems, rel, check, rule, ...words) {
  const hit = problems.find((p) => p.check === check && (rule instanceof RegExp ? rule.test(p.rule) : p.rule === rule));
  assert.ok(hit, `expected ${check} ${rule}; got ${JSON.stringify(problems.map((p) => [p.check, p.rule, p.file]))}`);
  for (const p of problems) assert.equal(p.file, rel, `an unrelated problem: ${p.check} ${p.rule} ${p.file}: ${p.message}`);
  assert.ok(hit.message.includes(rel), `the message names the file: ${hit.message}`);
  for (const w of words) assert.ok(hit.message.includes(w), `the message names ${w}: ${hit.message}`);
  return hit;
}

const project = () => ({
  schemaVersion: '0.1',
  kind: 'spec-kit',
  specKitVersion: { state: 'known', value: '1.4.8' },
  integration: { state: 'known', value: 'generic' },
  constitution: { state: 'present', path: '.specify/memory/constitution.md' },
  featureDirectory: 'specs',
  featureCount: 1,
});

const ID = '004-garden-log';
const specified = () => ({ state: 'known', value: 'specified', evidence: [{ kind: 'document-present', document: 'spec', path: `specs/${ID}/spec.md` }] });
const summary = () => ({ id: ID, title: { state: 'known', value: 'Garden log' }, path: `specs/${ID}`, stage: specified(), documentCount: 1, taskCount: { total: 0, checked: 0 } });
const detail = () => ({ schemaVersion: '0.1', ...summary(), documents: [{ kind: 'spec', path: `specs/${ID}/spec.md`, size: 900 }], unknown: [], checklists: [] });

test('a clean copy passes: exit 0 and "validated <n> documents" with n > 0', (t) => {
  const { code, out } = cli(scratch(t));
  assert.equal(code, 0, out);
  const m = /spec-kit-contract: validated (\d+) documents/.exec(out);
  assert.ok(m, out);
  assert.ok(Number(m[1]) > 0, out);
});

test('zero examples: prints validated 0 documents and exits 2', (t) => {
  const root = scratch(t);
  rmSync(join(root, EXAMPLES), { recursive: true, force: true });
  mkdirSync(join(root, EXAMPLES), { recursive: true });
  const { code, out } = cli(root);
  assert.equal(code, 2, out);
  assert.match(out, /spec-kit-contract: validated 0 documents/);
});

test('a generated file edited by hand fails the byte comparison (command: exit 1, the file named)', (t) => {
  const root = scratch(t);
  const rel = 'contracts/fixtures/spec-kit.openapi.json';
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  appendFileSync(join(root, rel), ' ');
  const { code, out } = cli(root);
  assert.equal(code, 1, out);
  assert.ok(out.includes(`spec-kit-contract: stale generated file: ${rel}`), out);
});

test('each generated file edited by hand fails the byte comparison, naming it', async (t) => {
  for (const rel of GENERATED) {
    const root = scratch(t);
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    appendFileSync(join(root, rel), '\n// edited by hand\n');
    const { problems } = await runChecks({ root });
    assertNamed(problems, rel, 'stale', 'stale generated file');
  }
});

test('an example missing a required field fails, naming the file, the rule and the field', async (t) => {
  const doc = project();
  delete doc.kind;
  const { rel, problems } = await withExample(t, 'Project.test-missing-kind', doc);
  assertNamed(problems, rel, 'schema', 'required', 'kind');
});

test('an example with a wrong type fails', async (t) => {
  const { rel, problems } = await withExample(t, 'Project.test-wrong-type', { ...project(), featureCount: '1' });
  assertNamed(problems, rel, 'schema', 'type', '/featureCount');
});

test('an unknown Stage.state fails', async (t) => {
  const { rel, problems } = await withExample(t, 'FeatureDetail.test-stage-state', { ...detail(), stage: { state: 'maybe', evidence: [] } });
  assertNamed(problems, rel, 'schema', /^(discriminator|oneOf|const|enum)$/, '/stage');
});

test('a schemaVersion outside ^0\\.[0-9]+$ fails', async (t) => {
  const { rel, problems } = await withExample(t, 'Project.test-version', { ...project(), schemaVersion: '1.0' });
  assertNamed(problems, rel, 'schema', 'pattern', '/schemaVersion');
});

test('an integer outside its range fails in ajv (Count above 1000000)', async (t) => {
  const { rel, problems } = await withExample(t, 'FeatureList.test-range', { schemaVersion: '0.1', features: [{ ...summary(), documentCount: 1000001 }] });
  assertNamed(problems, rel, 'schema', 'maximum', '/features/0/documentCount');
});

test('an integer outside its range fails in ajv (Size below 0)', async (t) => {
  const { rel, problems } = await withExample(t, 'DocumentRef.test-range', { kind: 'spec', path: `specs/${ID}/spec.md`, size: -1 });
  assertNamed(problems, rel, 'schema', 'minimum', '/size');
});

test('a truncated DocumentContent whose text exceeds DOCUMENT_TEXT_CAP fails', async (t) => {
  const doc = { schemaVersion: '0.1', encoding: 'utf-8', path: `specs/${ID}/tasks.md`, size: 300000, truncated: true, text: 'a'.repeat(CAP + 1) };
  const { rel, problems } = await withExample(t, 'DocumentContent.test-over-cap', doc);
  assertNamed(problems, rel, 'document-size', 'document-size', String(CAP));
});

test('a DocumentContent with truncated: false whose size differs from the UTF-8 byte length of text fails', async (t) => {
  // 'héllo\n' is 6 characters and 7 UTF-8 bytes: a check that counts characters passes it.
  const doc = { schemaVersion: '0.1', encoding: 'utf-8', path: `specs/${ID}/spec.md`, size: 6, truncated: false, text: 'héllo\n' };
  const { rel, problems } = await withExample(t, 'DocumentContent.test-size', doc);
  assertNamed(problems, rel, 'document-size', 'document-size', '7');
});

test('a DocumentContent at exactly DOCUMENT_TEXT_CAP bytes, truncated, passes beside a failing one', async (t) => {
  const root = scratch(t);
  mkdirSync(join(root, EXAMPLES), { recursive: true });
  const at = { schemaVersion: '0.1', encoding: 'utf-8', path: `specs/${ID}/tasks.md`, size: 400000, truncated: true, text: 'é'.repeat(CAP / 2) };
  const over = { ...at, text: `${at.text}a` };
  writeFileSync(join(root, EXAMPLES, 'DocumentContent.test-at-cap.yaml'), stringify(at));
  writeFileSync(join(root, EXAMPLES, 'DocumentContent.test-over.yaml'), stringify(over));
  await generateAll(root);
  const { problems } = await runChecks({ root });
  assertNamed(problems, `${EXAMPLES}/DocumentContent.test-over.yaml`, 'document-size', 'document-size');
});

test('an UnknownValue reason outside its field set fails coherence rule 5', async (t) => {
  const { rel, problems } = await withExample(t, 'Project.test-reason', { ...project(), integration: { state: 'unknown', reason: 'no-marker' } });
  assertNamed(problems, rel, 'coherence', 'rule 5', 'integration');
});

test('an example feature whose stage disagrees with the table fails the derivation check', async (t) => {
  const { rel, problems } = await withExample(t, 'FeatureDetail.test-flip', { ...detail(), stage: { ...specified(), value: 'planned' } });
  assertNamed(problems, rel, 'derivation', 'invariant 1', ID, 'expected specified', 'found planned');
});

test('a NotFound example whose resource is neither a feature nor a document fails', async (t) => {
  const doc = { schemaVersion: '0.1', type: 'not-found', title: 'No such feature', resource: { type: 'project' } };
  const { rel, problems } = await withExample(t, 'NotFound.test-resource', doc);
  assertNamed(problems, rel, 'not-found', 'not-found-resource');
});

test('an example of a schema the contract does not define fails', async (t) => {
  const { rel, problems } = await withExample(t, 'NoSuchSchema.test', { a: 1 });
  assertNamed(problems, rel, 'schema', 'unknown-schema', 'NoSuchSchema');
});
