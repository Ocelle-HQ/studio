// Red cases of research R10 for the Spec Kit check (FR-007, FR-009, SC-001). Each case runs the check on a scratch copy
// of the read model built in a temporary directory: as a command (exit code and output, as CI sees it) or by importing
// check.mjs directly, so a missing module is raised in-process (analysis U6). A mutation adds one example file and
// regenerates, so the only problems left are the ones the mutation causes; each must name the file and the rule.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { parse, stringify } from 'yaml';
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
  'contracts/fixtures/spec-kit.fixtures.json',
  'contracts/fixtures/spec-kit.changes.json',
];
const CAP = 262144;
const FIXTURES = 'contracts/spec-kit/fixtures';
const MODEL = `${FIXTURES}/model`;
const PROVENANCE = `${FIXTURES}/PROVENANCE.md`;
const CHANGES = 'contracts/spec-kit/read-model/changes.yaml';
/** The situations of US3 scenario 5 (FR-018, research R11). */
const SITUATIONS = ['empty-project', 'spec-only', 'tasks-in-progress', 'with-checklists', 'with-workflow-run', 'unknown-content'];
/** What a scratch copy holds: the read model, the hand-authored model fixtures and the provenance record; never a raw tree. */
const COPIED = ['contracts/spec-kit/README.md', 'contracts/spec-kit/read-model', MODEL, PROVENANCE];

/** A scratch copy of the read model and its generated files; removed after the test. */
function scratch(t) {
  const root = mkdtempSync(join(tmpdir(), 'spec-kit-check-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const rel of [...COPIED, ...GENERATED]) {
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
  // Since phase 3 the model fixtures and the change script are validated documents too, so a copy with no example
  // still validates those: zero documents means none of the three. A copy without examples alone still fails.
  const root = scratch(t);
  rmSync(join(root, EXAMPLES), { recursive: true, force: true });
  mkdirSync(join(root, EXAMPLES), { recursive: true });
  const some = cli(root);
  assert.equal(some.code, 1, some.out);
  assert.match(some.out, /the component Project has no example/);
  rmSync(join(root, MODEL), { recursive: true, force: true });
  rmSync(join(root, CHANGES), { force: true });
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

// ---- the model fixtures, the provenance mapping and the change script (research R10, R11; FR-015a, FR-018) ----------
/** Every model YAML file under `root`, repository-relative and sorted; none when the model directory is missing. */
function modelFiles(root) {
  const out = [];
  const walk = (rel) => {
    const abs = join(root, rel);
    if (!existsSync(abs)) return;
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(`${rel}/${entry.name}`);
      else if (entry.name.endsWith('.yaml')) out.push(`${rel}/${entry.name}`);
    }
  };
  walk(MODEL);
  return out.sort();
}

/** A YAML file under `root`, parsed; a missing file reads as null, so the assertion that follows names what is missing. */
const readYaml = (root, rel) => (existsSync(join(root, rel)) ? parse(readFileSync(join(root, rel), 'utf8')) : null);
const writeYaml = (root, rel, value) => writeFileSync(join(root, rel), stringify(value));

/** The first model file of `situation` whose read is `op` (and, when given, for `featureId`). */
function modelOf(root, situation, op, featureId) {
  const rel = modelFiles(root).find((f) => {
    if (!f.startsWith(`${MODEL}/${situation}/`) || f.includes('/steps/')) return false;
    const v = readYaml(root, f);
    return v?.op === op && (featureId === undefined || v.params?.featureId === featureId);
  });
  assert.ok(rel, `the corpus has a ${op} model file in ${situation}`);
  return rel;
}

/** Remove the mapping row of the model file `rel` from PROVENANCE.md; asserts there was one. */
function dropMappingRow(root, rel) {
  const text = readFileSync(join(root, PROVENANCE), 'utf8');
  const cell = `\`${rel.slice(FIXTURES.length + 1)}\``;
  const lines = text.split('\n');
  const kept = lines.filter((l) => !(l.startsWith('|') && l.split('|')[1]?.trim() === cell));
  assert.equal(kept.length, lines.length - 1, `PROVENANCE.md has one mapping row for ${cell}`);
  writeFileSync(join(root, PROVENANCE), kept.join('\n'));
}

const has = (problems, check, rule, ...words) => {
  const hit = problems.find((p) => p.check === check && p.rule === rule && words.every((w) => p.message.includes(w)));
  assert.ok(hit, `expected ${check} ${rule} naming ${words.join(', ')}; got ${JSON.stringify(problems.map((p) => [p.check, p.rule, p.message]))}`);
  return hit;
};

test('the check validates every model fixture and every change-script event beside the examples', async (t) => {
  const root = scratch(t);
  const models = modelFiles(root);
  assert.ok(models.length > 0, 'the corpus has model files');
  const steps = readYaml(root, CHANGES)?.steps ?? [];
  assert.equal(steps.length, 6, 'changes.yaml has the six steps of client-port.md § Scripted sequence');
  const examples = readdirSync(join(root, EXAMPLES)).filter((n) => n.endsWith('.yaml')).length;
  const { problems, count } = await runChecks({ root });
  assert.deepEqual(problems, []);
  assert.equal(count, examples + models.length + steps.length);
});

test('every situation of US3 scenario 5 has a model directory, and each is a complete view that passes', async (t) => {
  const root = scratch(t);
  for (const situation of SITUATIONS) assert.ok(existsSync(join(root, MODEL, situation)), `model/${situation} exists`);
  const fixtures = JSON.parse(readFileSync(join(ROOT, 'contracts/fixtures/spec-kit.fixtures.json'), 'utf8'));
  assert.deepEqual(Object.keys(fixtures.situations).sort(), [...SITUATIONS].sort());
  assert.ok(fixtures.count >= 1);
});

test('a model fixture that violates its schema fails, naming the model file', async (t) => {
  const root = scratch(t);
  const rel = modelOf(root, 'spec-only', 'getProject');
  const doc = readYaml(root, rel);
  doc.document.featureCount = String(doc.document.featureCount);
  writeYaml(root, rel, doc);
  await generateAll(root);
  const { problems } = await runChecks({ root });
  const hit = has(problems, 'schema', 'type', rel, '/featureCount');
  assert.equal(hit.file, rel);
});

test('a truncated model document over DOCUMENT_TEXT_CAP fails, naming the model file', async (t) => {
  const root = scratch(t);
  const rel = modelFiles(root).find((f) => readYaml(root, f)?.document?.truncated === true);
  assert.ok(rel, 'the corpus has a truncated DocumentContent');
  const doc = readYaml(root, rel);
  doc.document.text = `${doc.document.text}a`;
  writeYaml(root, rel, doc);
  await generateAll(root);
  const { problems } = await runChecks({ root });
  has(problems, 'document-size', 'document-size', rel, String(CAP));
});

test('a model file missing from the PROVENANCE.md mapping table fails, naming the file (FR-015a)', async (t) => {
  const root = scratch(t);
  const rel = modelOf(root, 'with-checklists', 'listFeatures');
  dropMappingRow(root, rel);
  const { problems } = await runChecks({ root });
  const hit = has(problems, 'provenance', 'unmapped-model-file', rel.slice(FIXTURES.length + 1));
  assert.equal(hit.file, PROVENANCE);
});

test('a replacement document missing from the mapping table fails too', async (t) => {
  const root = scratch(t);
  const rel = modelFiles(root).find((f) => f.includes('/steps/'));
  assert.ok(rel, 'the corpus has replacement documents');
  dropMappingRow(root, rel);
  const { problems } = await runChecks({ root });
  has(problems, 'provenance', 'unmapped-model-file', rel.slice(FIXTURES.length + 1));
});

test('a mapping row that names no model file fails, naming the row', async (t) => {
  const root = scratch(t);
  const text = readFileSync(join(root, PROVENANCE), 'utf8');
  const lines = text.split('\n');
  const at = lines.findIndex((l) => /^\|\s*`model\//.test(l));
  assert.ok(at > 0, 'PROVENANCE.md has a mapping table');
  lines.splice(at, 0, '| `model/spec-only/ghost.yaml` | raw/spec-only | none |');
  writeFileSync(join(root, PROVENANCE), lines.join('\n'));
  const { problems } = await runChecks({ root });
  has(problems, 'provenance', 'mapping-without-model-file', 'model/spec-only/ghost.yaml');
});

test('a situation of US3 scenario 5 with no model directory fails, naming it (FR-018)', async (t) => {
  const root = scratch(t);
  assert.ok(existsSync(join(root, MODEL, 'with-checklists')), 'model/with-checklists exists');
  rmSync(join(root, MODEL, 'with-checklists'), { recursive: true, force: true });
  await generateAll(root);
  const { problems } = await runChecks({ root });
  has(problems, 'fixtures', 'situation-missing', 'with-checklists');
});

test('zero model fixtures fail (command: non-zero exit)', async (t) => {
  const root = scratch(t);
  assert.ok(modelFiles(root).length > 0, 'the corpus has model files');
  rmSync(join(root, MODEL), { recursive: true, force: true });
  await generateAll(root);
  const { problems } = await runChecks({ root });
  has(problems, 'fixtures', 'no-fixture');
  const { code, out } = cli(root);
  assert.notEqual(code, 0, out);
  assert.match(out, /no model fixture/);
});

test('per R11, a situation that is not a complete view fails rule 6, naming the situation', async (t) => {
  const root = scratch(t);
  const rel = modelOf(root, 'spec-only', 'getTasks');
  const featureId = readYaml(root, rel).params.featureId;
  rmSync(join(root, rel));
  dropMappingRow(root, rel);
  await generateAll(root);
  const { problems } = await runChecks({ root });
  has(problems, 'coherence', 'rule 6', `${MODEL}/spec-only`, 'getTasks', featureId);
});

test('a changes.yaml step whose seq is not previous + 1 fails, naming the step (ChangeEvent.seq, R5)', async (t) => {
  const root = scratch(t);
  const script = readYaml(root, CHANGES);
  assert.ok(script?.steps?.length >= 2, 'changes.yaml has steps');
  script.steps[1].event.seq = 3;
  writeYaml(root, CHANGES, script);
  await generateAll(root);
  const { problems } = await runChecks({ root });
  has(problems, 'changes', 'change-seq', CHANGES, 'seq 3');
});

test('a changes.yaml that does not open with reset opened at seq 1 fails', async (t) => {
  for (const mutate of [(e) => (e.reason = 'gap'), (e) => (e.seq = 2), (e) => Object.assign(e, { kind: 'changed', resource: { type: 'project' }, reason: undefined })]) {
    const root = scratch(t);
    const script = readYaml(root, CHANGES);
    assert.ok(script?.steps?.length >= 1, 'changes.yaml has steps');
    mutate(script.steps[0].event);
    if (script.steps[0].event.reason === undefined) delete script.steps[0].event.reason;
    writeYaml(root, CHANGES, script);
    await generateAll(root);
    const { problems } = await runChecks({ root });
    has(problems, 'changes', 'change-seq', CHANGES, 'opened');
  }
});

test('a changes.yaml event that violates ChangeEvent fails, naming the file', async (t) => {
  const root = scratch(t);
  const script = readYaml(root, CHANGES);
  assert.ok(script?.steps?.length >= 6, 'changes.yaml has steps');
  script.steps[5].event.resource = { type: 'workflow-run' };
  writeYaml(root, CHANGES, script);
  await generateAll(root);
  const { problems } = await runChecks({ root });
  const hit = problems.find((p) => p.check === 'schema' && p.file === CHANGES);
  assert.ok(hit, JSON.stringify(problems.map((p) => [p.check, p.rule, p.file])));
  assert.ok(hit.message.includes('ChangeEvent'), hit.message);
});

test('a change script that names an unknown situation or replacement fails (R10)', async (t) => {
  for (const [mutate, word] of [[(s) => (s.base = 'no-such-situation'), 'no-such-situation'], [(s) => s.steps[1].replace.push('no-such-replacement'), 'no-such-replacement']]) {
    const root = scratch(t);
    const script = readYaml(root, CHANGES);
    assert.ok(script?.steps?.length >= 2, 'changes.yaml has steps');
    mutate(script);
    writeYaml(root, CHANGES, script);
    await generateAll(root);
    const { problems } = await runChecks({ root });
    has(problems, 'coherence', 'script-reference', word);
  }
});
