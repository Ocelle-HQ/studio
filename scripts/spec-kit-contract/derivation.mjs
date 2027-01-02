// The derivation check (contracts/spec-kit/read-model/stage-derivation.md, FR-003a, SC-004): a feature's stage and
// evidence agree with the normative table. The rows come from its machine form, stage-derivation.yaml; the invariants
// are those of the table's § Invariants. Pure functions over documents; the CLI checks the repository's examples.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const TABLE_FILE = 'contracts/spec-kit/read-model/stage-derivation.yaml';

const tables = new Map();

/** The machine form of the table, stage-derivation.yaml, under `root` (the repository by default). */
export function loadDerivationTable(root = ROOT) {
  const file = join(root, TABLE_FILE);
  if (!tables.has(file)) tables.set(file, parse(readFileSync(file, 'utf8')));
  return tables.get(file);
}

const matches = (item, pattern) => Object.entries(pattern).every(([k, v]) => item?.[k] === v);
const taskCountOf = (evidence) => evidence.find((e) => e?.kind === 'task-count');

function meets(item, constraints) {
  if (!item) return false;
  return Object.entries(constraints).every(([field, c]) => {
    const value = item[field];
    if (!Number.isInteger(value)) return false;
    if (Object.hasOwn(c, 'min')) return value >= c.min;
    const expected = typeof c.equals === 'string' ? item[c.equals] : c.equals;
    return value === expected;
  });
}

function holds(condition, evidence) {
  if (condition.has) return evidence.some((e) => matches(e, condition.has));
  if (condition.lacks) return !evidence.some((e) => matches(e, condition.lacks));
  if (condition.taskCount) return meets(taskCountOf(evidence), condition.taskCount);
  throw new Error(`${TABLE_FILE}: unknown condition ${JSON.stringify(condition)}`);
}

/** The first row of the table that matches `evidence`: `{ row, stage }`. */
export function deriveStage(evidence, table = loadDerivationTable()) {
  const list = Array.isArray(evidence) ? evidence : [];
  for (const row of table.rows) if ((row.when ?? []).every((c) => holds(c, list))) return { row: row.row, stage: row.stage };
  throw new Error(`${TABLE_FILE}: no row matched; the last row must always match`);
}

/** The stage name a consumer reads: `value` when known, `unknown` otherwise. */
const claimedOf = (stage) => (stage?.state === 'known' ? stage.value : 'unknown');
const describe = (item) => Object.entries(item).map(([k, v]) => `${k} ${v}`).join(', ');

function problem(context, invariant, text) {
  const file = context.file ?? '';
  const featureId = context.featureId ?? null;
  const where = featureId === null ? file : `${file}: feature ${featureId}`;
  return { check: 'derivation', rule: `invariant ${invariant}`, file, featureId, message: `${where}: invariant ${invariant}: ${text}` };
}

/** The row whose required evidence the claimed stage must carry (invariant 2). */
function claimedRow(claimed, derived, evidence, table) {
  if (claimed !== 'unknown') return table.rows.find((r) => r.stage === claimed);
  if (derived.stage === 'unknown') return table.rows.find((r) => r.row === derived.row);
  // An unknown stage with a spec present can only come from the task-count row (5); without a spec, from row 1.
  const spec = evidence.some((e) => matches(e, { kind: 'document-present', document: 'spec' }));
  return table.rows.find((r) => r.stage === 'unknown' && (spec ? r.when.some((c) => c.taskCount) : !r.when.some((c) => c.taskCount)));
}

/** Invariants 1 to 3 over a stage alone: `{ check, rule, file, featureId, message }[]`. */
export function stageProblems(stage, context = {}) {
  const table = context.table ?? loadDerivationTable(context.root);
  const evidence = Array.isArray(stage?.evidence) ? stage.evidence : [];
  const claimed = claimedOf(stage);
  const derived = deriveStage(evidence, table);
  const out = [];
  if (derived.stage !== claimed) out.push(problem(context, 1, `expected ${derived.stage} (row ${derived.row}), found ${claimed}`));
  const row = claimedRow(claimed, derived, evidence, table);
  if (row) {
    for (const item of row.requires ?? []) {
      if (!evidence.some((e) => matches(e, item))) out.push(problem(context, 2, `stage ${claimed} (row ${row.row}) requires the evidence item ${describe(item)}`));
    }
    for (const extra of row.requiresWhen ?? []) {
      if (holds({ taskCount: extra.taskCount }, evidence) && !evidence.some((e) => matches(e, extra.item))) {
        out.push(problem(context, 2, `stage ${claimed} (row ${row.row}) requires an evidence item ${describe(extra.item)} when ${JSON.stringify(extra.taskCount)}`));
      }
    }
  }
  if (stage?.state === 'known' && evidence.length === 0) out.push(problem(context, 3, `the known stage ${claimed} has no evidence`));
  return out;
}

const sameLine = (a, b) => (a ?? null) === (b ?? null);

/** Invariants 1 to 8 over a FeatureDetail, or 1 to 3 and the count part of 7 over a FeatureSummary (`summary: true`). */
export function derivationProblems(feature, context = {}) {
  const ctx = { ...context, featureId: context.featureId ?? feature?.id ?? null };
  const out = stageProblems(feature?.stage, ctx);
  const evidence = Array.isArray(feature?.stage?.evidence) ? feature.stage.evidence : [];
  const counts = evidence.filter((e) => e?.kind === 'task-count');
  const taskCount = feature?.taskCount ?? {};
  for (const tc of counts) {
    if (tc.total !== taskCount.total || tc.checked !== taskCount.checked) {
      out.push(problem(ctx, 7, `the task-count item (${tc.total} total, ${tc.checked} checked) differs from taskCount (${taskCount.total} total, ${taskCount.checked} checked)`));
    }
  }
  if (context.summary) return out;

  const documents = Array.isArray(feature?.documents) ? feature.documents : [];
  // Invariant 4: every unknown entry is listed as an unknown-content item.
  for (const entry of feature?.unknown ?? []) {
    const listed = evidence.some((e) => e?.kind === 'unknown-content' && e.path === entry.path && e.rawKind === entry.rawKind && sameLine(e.line, entry.line));
    if (!listed) out.push(problem(ctx, 4, `the unknown entry ${entry.rawKind} at ${entry.path}${entry.line === undefined ? '' : `:${entry.line}`} has no unknown-content item`));
  }
  // Invariant 6: document-present items and the documents list agree.
  for (const item of evidence.filter((e) => e?.kind === 'document-present')) {
    if (!documents.some((d) => d.path === item.path && d.kind === item.document)) {
      out.push(problem(ctx, 6, `the document-present item ${item.document} ${item.path} has no documents entry of that path and kind`));
    }
  }
  for (const doc of documents) {
    if (!['spec', 'plan', 'tasks'].includes(doc.kind) || doc.path !== `${feature.path}/${doc.kind}.md`) continue;
    if (!evidence.some((e) => matches(e, { kind: 'document-present', document: doc.kind, path: doc.path }))) {
      out.push(problem(ctx, 6, `the documents entry ${doc.kind} ${doc.path} has no document-present item`));
    }
  }
  // Invariant 7: a task-count item exactly when a tasks document is present.
  const tasksDocument = documents.some((d) => d.kind === 'tasks' && d.path === `${feature.path}/tasks.md`);
  if (tasksDocument && counts.length === 0) out.push(problem(ctx, 7, `${feature.path}/tasks.md is present but there is no task-count item`));
  if (!tasksDocument && counts.length > 0) out.push(problem(ctx, 7, 'a task-count item is listed but there is no tasks document'));
  if (counts.length > 1) out.push(problem(ctx, 7, `${counts.length} task-count items are listed, one is expected`));
  // Invariant 8: one checklist-state item per checklist, with the same counts, and no other.
  const states = evidence.filter((e) => e?.kind === 'checklist-state');
  for (const list of feature?.checklists ?? []) {
    const own = states.filter((s) => s.path === list.path);
    if (own.length !== 1) out.push(problem(ctx, 8, `the checklist ${list.path} has ${own.length} checklist-state items, one is expected`));
    else if (own[0].total !== list.total || own[0].checked !== list.checked) {
      out.push(problem(ctx, 8, `the checklist-state item of ${list.path} (${own[0].total} total, ${own[0].checked} checked) differs from the checklist (${list.total} total, ${list.checked} checked)`));
    }
  }
  for (const s of states) {
    if (!(feature?.checklists ?? []).some((l) => l.path === s.path)) out.push(problem(ctx, 8, `the checklist-state item ${s.path} names no checklist of the feature`));
  }
  return out;
}

/**
 * The derivation problems of one document of the given schema: FeatureDetail (all invariants), FeatureSummary and each
 * feature of a FeatureList (invariants 1 to 3 and 7's counts), and a Stage, StageKnown or StageUnknown (1 to 3).
 */
export function documentDerivationProblems(schema, document, context = {}) {
  if (schema === 'FeatureDetail') return derivationProblems(document, context);
  if (schema === 'FeatureSummary') return derivationProblems(document, { ...context, summary: true });
  if (schema === 'FeatureList') return (document?.features ?? []).flatMap((f) => derivationProblems(f, { ...context, summary: true }));
  if (['Stage', 'StageKnown', 'StageUnknown'].includes(schema)) return stageProblems(document, context);
  return [];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { loadExamples } = await import('./generate.mjs');
  const examples = loadExamples();
  const problems = Object.entries(examples).flatMap(([key, { file, value }]) => documentDerivationProblems(key.split('.')[0], value, { file }));
  for (const p of problems) process.stdout.write(`spec-kit-contract: derivation: ${p.message}\n`);
  process.stdout.write(`derivation: ${problems.length} problem(s) over ${Object.keys(examples).length} examples\n`);
  process.exitCode = problems.length ? 1 : 0;
}
