// The coherence check (data-model.md § Coherence): the documents of one view describe one project. A view is
// `{ file, reads: [{ op, params, document }] }`: the documents a stub serves at one moment. Rules 1 to 4 and 6 hold
// across the reads of a view; rule 5 holds per document. The contract check applies rule 5 to the examples, all six
// rules to every situation of the model fixtures, and, for the change script (contracts/client-port.md § Scripted
// sequence), the step coverage and rules 1 to 4, 6 and the derivation invariants to the view after every step. Pure
// functions; no I/O.
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { derivationProblems } from './derivation.mjs';

/** The `UnknownValue` reasons each field allows (data-model.md § Project, research R6). */
export const UNKNOWN_REASONS = Object.freeze({
  specKitVersion: Object.freeze(['no-marker', 'unreadable']),
  integration: Object.freeze(['not-recorded', 'unreadable']),
  title: Object.freeze(['not-recorded', 'unreadable']),
});

/** The FeatureSummary fields a FeatureDetail repeats (rule 1). */
const SUMMARY_FIELDS = ['id', 'title', 'path', 'stage', 'documentCount', 'taskCount'];
const PER_FEATURE = ['getFeature', 'listDocuments', 'getTasks'];

function problem(rule, file, featureId, text) {
  const where = featureId === null || featureId === undefined ? '' : ` feature ${featureId}:`;
  return { check: 'coherence', rule: `rule ${rule}`, file, featureId: featureId ?? null, message: `${file}: rule ${rule}:${where} ${text}` };
}

/** `{ featureId, path }` of a read's params, flat or in the generated `{ path: { featureId }, query: { path } }` form. */
export function paramsOf(params = {}) {
  const featureId = params.featureId ?? params.path?.featureId;
  const path = typeof params.path === 'string' ? params.path : params.query?.path;
  return { featureId, path };
}

/** Rule 5 over one document: every UnknownValue reason is in its field's set. */
export function reasonProblems(document, context = {}) {
  const file = context.file ?? '';
  const out = [];
  const walk = (node, key, featureId) => {
    if (Array.isArray(node)) {
      for (const item of node) walk(item, null, featureId);
      return;
    }
    if (!node || typeof node !== 'object') return;
    if (key && Object.hasOwn(UNKNOWN_REASONS, key) && node.state === 'unknown' && !UNKNOWN_REASONS[key].includes(node.reason)) {
      out.push(problem(5, file, featureId, `${key} carries the reason ${node.reason}; it allows ${UNKNOWN_REASONS[key].join(' or ')}`));
    }
    const own = typeof node.id === 'string' && Object.hasOwn(node, 'stage') ? node.id : featureId;
    for (const [k, v] of Object.entries(node)) walk(v, k, own);
  };
  walk(document, null, context.featureId ?? null);
  return out;
}

const describeRead = (op, params) => {
  const { featureId, path } = paramsOf(params);
  return [op, featureId, path].filter((x) => x !== undefined).join(' ');
};

/** The reads of a view, indexed by operation and parameters. */
function index(view) {
  const single = {};
  const perFeature = { getFeature: new Map(), listDocuments: new Map(), getTasks: new Map() };
  const contents = new Map();
  for (const read of view.reads ?? []) {
    const { featureId, path } = paramsOf(read.params);
    if (Object.hasOwn(perFeature, read.op)) perFeature[read.op].set(featureId, read.document);
    else if (read.op === 'getDocumentContent') contents.set(`${featureId}\0${path}`, { featureId, path, document: read.document });
    else single[read.op] = read.document;
  }
  return { single, perFeature, contents };
}

/** The task totals of a getTasks document: all and checked over its groups. */
function recount(tasks) {
  if (tasks?.state !== 'present') return { total: 0, checked: 0 };
  const all = (tasks.groups ?? []).flatMap((g) => g.tasks ?? []);
  return { total: all.length, checked: all.filter((t) => t.checked === true).length };
}

function rule1(ix, file) {
  const out = [];
  for (const summary of ix.single.listFeatures?.features ?? []) {
    const detail = ix.perFeature.getFeature.get(summary.id);
    if (!detail) continue;
    for (const field of SUMMARY_FIELDS) {
      if (!isDeepStrictEqual(summary[field], detail[field])) out.push(problem(1, file, summary.id, `listFeatures and getFeature differ in ${field}`));
    }
  }
  return out;
}

function rule2(ix, file) {
  const project = ix.single.getProject;
  const list = ix.single.listFeatures;
  if (!project || !list) return [];
  const n = (list.features ?? []).length;
  return project.featureCount === n ? [] : [problem(2, file, null, `getProject featureCount is ${project.featureCount}, listFeatures has ${n} features`)];
}

function rule3(ix, file) {
  const out = [];
  for (const [id, detail] of ix.perFeature.getFeature) {
    const documents = detail?.documents ?? [];
    if (detail?.documentCount !== documents.length) out.push(problem(3, file, id, `getFeature documentCount is ${detail?.documentCount}, its documents list has ${documents.length}`));
    const listed = ix.perFeature.listDocuments.get(id);
    if (listed && !isDeepStrictEqual(listed.documents, documents)) out.push(problem(3, file, id, 'listDocuments differs from the getFeature documents'));
  }
  return out;
}

function rule4(ix, file) {
  const out = [];
  for (const [id, detail] of ix.perFeature.getFeature) {
    const taskCount = detail?.taskCount ?? {};
    const items = (detail?.stage?.evidence ?? []).filter((e) => e?.kind === 'task-count');
    const tasks = ix.perFeature.getTasks.get(id);
    for (const item of items) {
      if (item.total !== taskCount.total || item.checked !== taskCount.checked) {
        out.push(problem(4, file, id, `getFeature taskCount (${taskCount.total}, ${taskCount.checked}) differs from its task-count evidence (${item.total}, ${item.checked})`));
      }
    }
    if (!tasks) continue;
    const counted = recount(tasks);
    if (counted.total !== taskCount.total || counted.checked !== taskCount.checked) {
      out.push(problem(4, file, id, `getFeature taskCount (${taskCount.total}, ${taskCount.checked}) differs from the getTasks recount (${counted.total}, ${counted.checked})`));
    }
    if (tasks.state === 'absent' && items.length > 0) out.push(problem(4, file, id, 'getTasks is absent but getFeature lists a task-count item'));
  }
  return out;
}

function rule5(view) {
  return (view.reads ?? []).flatMap((r) => reasonProblems(r.document, { file: view.file ?? '', featureId: paramsOf(r.params).featureId ?? null }));
}

function rule6(ix, file) {
  const out = [];
  const listed = new Set((ix.single.listFeatures?.features ?? []).map((f) => f.id));
  for (const id of listed) {
    for (const op of PER_FEATURE) if (!ix.perFeature[op].has(id)) out.push(problem(6, file, id, `the read ${op} ${id} is missing`));
    for (const doc of ix.perFeature.listDocuments.get(id)?.documents ?? []) {
      if (!ix.contents.has(`${id}\0${doc.path}`)) out.push(problem(6, file, id, `the read getDocumentContent ${id} ${doc.path} is missing`));
    }
  }
  for (const op of PER_FEATURE) {
    for (const id of ix.perFeature[op].keys()) if (!listed.has(id)) out.push(problem(6, file, id, `the read ${describeRead(op, { featureId: id })} is extra: listFeatures does not list ${id}`));
  }
  for (const { featureId, path } of ix.contents.values()) {
    const paths = (ix.perFeature.listDocuments.get(featureId)?.documents ?? []).map((d) => d.path);
    if (!listed.has(featureId) || !paths.includes(path)) {
      out.push(problem(6, file, featureId, `the read getDocumentContent ${featureId} ${path} is extra: the feature does not list ${path}`));
    }
  }
  return out;
}

/** Rules 1 to 6 (or the ones named in `rules`) over a view `{ file, reads: [{ op, params, document }] }`. */
export function coherenceProblems(view, options = {}) {
  const rules = new Set(options.rules ?? [1, 2, 3, 4, 5, 6]);
  const file = view.file ?? '';
  const ix = index(view);
  const out = [];
  if (rules.has(1)) out.push(...rule1(ix, file));
  if (rules.has(2)) out.push(...rule2(ix, file));
  if (rules.has(3)) out.push(...rule3(ix, file));
  if (rules.has(4)) out.push(...rule4(ix, file));
  if (rules.has(5)) out.push(...rule5(view));
  if (rules.has(6)) out.push(...rule6(ix, file));
  return out;
}

// ---- situations and the change script ----------------------------------------------------------------------------
const readKey = (op, params) => {
  const { featureId, path } = paramsOf(params);
  return [op, featureId ?? '', path ?? ''].join('\0');
};

/**
 * Every situation of a fixtures document `{ situations: { <name>: [read] } }` as a view: rules 1 to 6, and no read
 * served twice. A situation's file is `<dir>/<name>`.
 */
export function situationProblems(fixtures, { dir = '' } = {}) {
  const out = [];
  for (const [name, reads] of Object.entries(fixtures?.situations ?? {})) {
    const file = dir ? `${dir}/${name}` : name;
    const seen = new Set();
    for (const r of reads ?? []) {
      const key = readKey(r.op, r.params);
      if (seen.has(key)) out.push({ check: 'coherence', rule: 'duplicate-read', file, featureId: paramsOf(r.params).featureId ?? null, message: `${file}: the read ${describeRead(r.op, r.params)} is served twice` });
      seen.add(key);
    }
    out.push(...coherenceProblems({ file, reads: reads ?? [] }));
  }
  return out;
}

/** The derivation invariants over every getFeature document (1 to 8) and listFeatures summary (1 to 3, 7) of a view. */
export function viewDerivationProblems(view, context = {}) {
  const file = view.file ?? '';
  const out = [];
  for (const r of view.reads ?? []) {
    if (r.op === 'getFeature') out.push(...derivationProblems(r.document, { ...context, file }));
    if (r.op === 'listFeatures') for (const f of r.document?.features ?? []) out.push(...derivationProblems(f, { ...context, file, summary: true }));
  }
  return out;
}

/** The feature ids of a view's listFeatures, and its listDocuments paths per feature. */
function listing(reads) {
  const features = new Set();
  const documents = new Map();
  for (const r of reads) {
    if (r.op === 'listFeatures') for (const f of r.document?.features ?? []) features.add(f.id);
    if (r.op === 'listDocuments') documents.set(paramsOf(r.params).featureId, new Set((r.document?.documents ?? []).map((d) => d.path)));
  }
  return { features, documents };
}

const symmetricDifference = (a = new Set(), b = new Set()) => new Set([...a, ...b].filter((x) => a.has(x) !== b.has(x)));

/** The features a workflow-runs change names: those of every run added, removed or changed between two views. */
function changedRunFeatures(before, after) {
  const runs = (reads) => new Map((reads.find((r) => r.op === 'listWorkflowRuns')?.document?.runs ?? []).map((run) => [run.id, run]));
  const a = runs(before);
  const b = runs(after);
  const out = new Set();
  for (const id of new Set([...a.keys(), ...b.keys()])) {
    if (isDeepStrictEqual(a.get(id), b.get(id))) continue;
    for (const run of [a.get(id), b.get(id)]) if (run?.featureId) out.add(run.featureId);
  }
  return out;
}

/**
 * Whether a `changed` event covers a read (data-model.md § Change stream, Reads a change covers), given the views
 * before and after the step: an added or removed feature or document is read from their difference.
 */
function covers(event, read, before, after) {
  const { featureId, path } = paramsOf(read.params);
  const resource = event.resource ?? {};
  const F = resource.featureId;
  const was = listing(before);
  const now = listing(after);
  const documentsCover = (id) =>
    (read.op === 'listDocuments' && featureId === id) ||
    (read.op === 'getFeature' && featureId === id) ||
    read.op === 'listFeatures' ||
    (read.op === 'getDocumentContent' && featureId === id && symmetricDifference(was.documents.get(id), now.documents.get(id)).has(path));
  const tasksCover = (id) => (read.op === 'getTasks' && featureId === id) || (read.op === 'getFeature' && featureId === id) || read.op === 'listFeatures';
  switch (resource.type) {
    case 'project':
      return read.op === 'getProject';
    case 'feature-list':
      return read.op === 'listFeatures' || read.op === 'getProject' || (featureId !== undefined && symmetricDifference(was.features, now.features).has(featureId));
    case 'feature':
      return (read.op === 'getFeature' && featureId === F) || read.op === 'listFeatures';
    case 'documents':
      return documentsCover(F);
    case 'document':
      return (read.op === 'getDocumentContent' && featureId === F && path === resource.path) || documentsCover(F) || tasksCover(F);
    case 'tasks':
      return tasksCover(F);
    case 'workflow-runs': {
      const named = changedRunFeatures(before, after);
      return read.op === 'listWorkflowRuns' || ((read.op === 'getFeature' || read.op === 'listFeatures') && (read.op === 'listFeatures' ? named.size > 0 : named.has(featureId)));
    }
    default:
      return false;
  }
}

const describeEvent = (event) => (event?.kind === 'reset' ? `reset ${event.reason}` : `changed ${event?.resource?.type}${event?.resource?.featureId ? ` ${event.resource.featureId}` : ''}`);

/** The reads of `reads` with each replacement read put in place of the read it replaces, or added. */
export function applyReplacements(reads, replacements) {
  const out = [...reads];
  for (const rep of replacements) {
    const key = readKey(rep.op, rep.params);
    const at = out.findIndex((r) => readKey(r.op, r.params) === key);
    const read = { op: rep.op, params: rep.params, document: rep.document };
    if (at >= 0) out[at] = read;
    else out.push(read);
  }
  return out;
}

/**
 * The change script's checks (data-model.md § Coherence, The change script's steps): `script` is `{ base, steps:
 * [{ event, replace }] }`, `fixtures` is `{ situations, replacements }`. The base and every replacement id must exist;
 * every replacement's read must be one its step's event covers (a reset carries none); and the view after every step
 * (the base situation with the replacements of every step so far) must satisfy rules 1 to 4, rule 6 and the derivation
 * invariants. Each problem of a step carries its `seq` and names it.
 */
export function scriptProblems(script, fixtures, { file = '', table } = {}) {
  const out = [];
  const base = script?.base;
  const reads = fixtures?.situations?.[base];
  if (!Array.isArray(reads)) {
    out.push({ check: 'coherence', rule: 'script-reference', file, featureId: null, message: `${file}: the base situation ${base} is not a situation of the fixtures` });
    return out;
  }
  let view = reads;
  for (const step of script.steps ?? []) {
    const event = step?.event ?? {};
    const seq = event.seq;
    const where = `${file}: step seq ${seq}`;
    const stepProblem = (rule, featureId, text) => ({ check: 'coherence', rule, file, seq, featureId: featureId ?? null, message: `${where}: ${text}` });
    const replacements = [];
    for (const id of step?.replace ?? []) {
      const rep = fixtures?.replacements?.[id];
      if (!rep) out.push(stepProblem('script-reference', null, `the replacement ${id} is not a replacement of the fixtures`));
      else replacements.push({ id, ...rep });
    }
    const after = applyReplacements(view, replacements);
    for (const rep of replacements) {
      const covered = event.kind === 'changed' && covers(event, rep, view, after);
      if (!covered) {
        out.push(stepProblem('coverage', paramsOf(rep.params).featureId, `the replacement ${rep.id} (${describeRead(rep.op, rep.params)}) is a read the event ${describeEvent(event)} does not cover`));
      }
    }
    view = after;
    const viewFile = `${file}: base ${base}, step seq ${seq}`;
    const inView = [...coherenceProblems({ file: viewFile, reads: view }, { rules: [1, 2, 3, 4, 6] }), ...viewDerivationProblems({ file: viewFile, reads: view }, { table })];
    for (const p of inView) out.push({ ...p, file, seq });
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { loadExamples } = await import('./generate.mjs');
  const examples = loadExamples();
  const problems = Object.values(examples).flatMap(({ file, value }) => reasonProblems(value, { file }));
  for (const p of problems) process.stdout.write(`spec-kit-contract: coherence: ${p.message}\n`);
  process.stdout.write(`coherence: ${problems.length} problem(s) over ${Object.keys(examples).length} examples (rule 5)\n`);
  process.exitCode = problems.length ? 1 : 0;
}
