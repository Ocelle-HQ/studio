// The coherence check (data-model.md § Coherence): the documents of one view describe one project. A view is
// `{ file, reads: [{ op, params, document }] }`: the documents a stub serves at one moment. Rules 1 to 4 and 6 hold
// across the reads of a view; rule 5 holds per document. In phase 1 the contract check applies rule 5 to the examples;
// the fixtures and the change script's views join in phase 3. Pure functions; no I/O.
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { loadExamples } = await import('./generate.mjs');
  const examples = loadExamples();
  const problems = Object.values(examples).flatMap(({ file, value }) => reasonProblems(value, { file }));
  for (const p of problems) process.stdout.write(`spec-kit-contract: coherence: ${p.message}\n`);
  process.stdout.write(`coherence: ${problems.length} problem(s) over ${Object.keys(examples).length} examples (rule 5)\n`);
  process.exitCode = problems.length ? 1 : 0;
}
