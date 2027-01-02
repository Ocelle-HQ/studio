// pnpm contract:check (Spec Kit part): the gate check of the Studio-owned Spec Kit read model (research R10, FR-007,
// FR-009). It regenerates every generated file in memory and byte-compares, validates every example with ajv against
// its component schema in the fresh bundle, and runs the construct (rust-safe), derivation and coherence checks. The
// hand-authored model fixtures (research R11) are validated against the response schema of their operation, checked
// per situation (coherence rules 1 to 6) and against the PROVENANCE.md mapping table (FR-015a, FR-018); the change
// script (changes.yaml, contracts/client-port.md) is checked for its envelope, its events and their seq (R5), and the
// view after every step (data-model.md § Coherence). It prints every problem, then
// `spec-kit-contract: validated <n> documents`. Exit 0 clean, 1 on a problem, 2 when it validated no document or could
// not run (fail closed). It never reads a raw Spec Kit tree: PROVENANCE.md is a Studio file, read as Markdown.
//   node scripts/spec-kit-contract/check.mjs [--root <dir>]
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { reasonProblems, scriptProblems, situationProblems } from './coherence.mjs';
import { documentDerivationProblems, loadDerivationTable } from './derivation.mjs';
import {
  BUNDLE_COUNT_KEY, FIXTURE_SITUATIONS, SPEC_KIT_FILES, SPEC_KIT_LAYOUT, buildRoutesDoc, documentTextCap, generateBundle, generateSources,
  byCodeUnit, loadChanges, loadExamples, loadModel, schemaVersionOf,
} from './generate.mjs';
import { bundleConstructProblems } from './rust-safe.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** How each check is printed: `spec-kit-contract: <title>: <message>`. */
const TITLES = { stale: 'stale generated file' };

const problem = (check, rule, file, message) => ({ check, rule, file, message });

/** The resource types a NotFound body may name (data-model.md § Errors). */
const NOT_FOUND_RESOURCES = ['feature', 'document'];

// ---- byte comparison --------------------------------------------------------------------------------------------
async function staleProblems(root) {
  const fresh = await generateSources(root);
  const out = [];
  for (const [rel, text] of Object.entries(fresh)) {
    const file = join(root, rel);
    const committed = existsSync(file) ? readFileSync(file, 'utf8') : null;
    if (committed !== text) {
      const why = committed === null ? 'is missing' : 'differs from a fresh generation';
      out.push(problem('stale', 'stale generated file', rel, `${rel} ${why}; run pnpm contract:generate`));
    }
  }
  return out;
}

// ---- ajv ----------------------------------------------------------------------------------------------------------
const validators = new WeakMap();
function validatorFor(bundle, name) {
  if (!validators.has(bundle)) {
    const ajv = new Ajv2020({ strict: false, allErrors: true, discriminator: true });
    addFormats(ajv);
    validators.set(bundle, { ajv, compiled: new Map() });
  }
  const { ajv, compiled } = validators.get(bundle);
  if (!compiled.has(name)) compiled.set(name, ajv.compile(bundle.components.schemas[name]));
  return compiled.get(name);
}

function schemaProblems(bundle, schema, file, value) {
  if (!Object.hasOwn(bundle.components?.schemas ?? {}, schema)) {
    return [problem('schema', 'unknown-schema', file, `${file}: the example names the schema ${schema}, which the contract does not define`)];
  }
  const validate = validatorFor(bundle, schema);
  if (validate(value)) return [];
  return validate.errors.map((e) => {
    const missing = e.keyword === 'required' ? ` (${e.params.missingProperty})` : '';
    return problem('schema', e.keyword, file, `${file}: violates ${schema} at ${e.instancePath || '/'}: ${e.keyword}${missing}: ${e.message}`);
  });
}

// ---- rules ajv cannot state ---------------------------------------------------------------------------------------
/** DocumentContent text rule (data-model.md: DocumentContent.size, DocumentContent.truncated; R7, analysis C6). */
export function documentSizeProblems(value, file, cap) {
  if (value?.encoding !== 'utf-8' || typeof value.text !== 'string') return [];
  const bytes = Buffer.byteLength(value.text, 'utf8');
  if (value.truncated === true && bytes > cap) {
    return [problem('document-size', 'document-size', file, `${file}: truncated text holds ${bytes} UTF-8 bytes, more than DOCUMENT_TEXT_CAP (${cap})`)];
  }
  if (value.truncated === false && value.size !== bytes) {
    return [problem('document-size', 'document-size', file, `${file}: size is ${value.size}, the UTF-8 byte length of the untruncated text is ${bytes}`)];
  }
  return [];
}

/** A NotFound body names a feature or a document resource, nothing else (data-model.md § Errors). */
export function notFoundProblems(value, file) {
  const type = value?.resource?.type;
  if (NOT_FOUND_RESOURCES.includes(type)) return [];
  return [problem('not-found', 'not-found-resource', file, `${file}: a NotFound resource is ${NOT_FOUND_RESOURCES.join(' or ')}, not ${type}`)];
}

function versionProblems(value, file, expected) {
  if (!value || typeof value !== 'object' || !Object.hasOwn(value, 'schemaVersion') || value.schemaVersion === expected) return [];
  return [problem('schema', 'schema-version', file, `${file}: schemaVersion is ${JSON.stringify(value.schemaVersion)}, the contract is ${expected}`)];
}

function changelogProblems(root, version) {
  const file = SPEC_KIT_LAYOUT.changelog;
  const text = existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : '';
  const top = /^## (\d+\.\d+\.\d+\S*)\s*$/m.exec(text)?.[1] ?? null;
  return top === version ? [] : [problem('changelog', 'changelog', file, `${file}: the newest version is ${top}, info.version is ${version}`)];
}

function coverageProblems(bundle, examples) {
  const covered = new Set(Object.values(examples).map((e) => e.schema));
  return Object.keys(bundle.components.schemas)
    .filter((name) => !covered.has(name))
    .map((name) => problem('schema', 'no-example', `${SPEC_KIT_LAYOUT.schemas}/${name}.yaml`, `${SPEC_KIT_LAYOUT.schemas}/${name}.yaml: the component ${name} has no example`));
}

// ---- model fixtures (research R11, FR-015a, FR-018) ----------------------------------------------------------------
const READ_KEYS = ['document', 'op', 'params'];

/** The shape and parameters of one model file `{ op, params, document }`, against the routes. */
function readShapeProblems(read, responseSchema) {
  const { file } = read;
  const keys = Object.keys(read).filter((k) => k !== 'file').sort(byCodeUnit);
  if (JSON.stringify(keys) !== JSON.stringify(READ_KEYS)) {
    return [problem('fixtures', 'read-shape', file, `${file}: a model file holds exactly op, params and document (found ${keys.join(', ')})`)];
  }
  const out = [];
  const schema = responseSchema.get(read.op);
  if (!schema || read.op === 'streamChanges') out.push(problem('fixtures', 'read-op', file, `${file}: ${read.op} is not a read operation of the contract`));
  if (!read.params || typeof read.params !== 'object' || Array.isArray(read.params)) out.push(problem('fixtures', 'read-params', file, `${file}: params is not an object`));
  const { featureId, path } = read.params ?? {};
  if (read.op === 'getFeature' && read.document?.id !== featureId) {
    out.push(problem('fixtures', 'read-params', file, `${file}: getFeature ${featureId} serves the feature ${read.document?.id}`));
  }
  if (read.op === 'getDocumentContent' && read.document?.path !== path) {
    out.push(problem('fixtures', 'read-params', file, `${file}: getDocumentContent ${featureId} ${path} serves the path ${read.document?.path}`));
  }
  return out;
}

/** Each model file validated like an example, against the response schema of its operation. */
function modelDocumentProblems(bundle, reads, { responseSchema, expected, cap, table }) {
  const out = [];
  for (const read of reads) {
    const shape = readShapeProblems(read, responseSchema);
    out.push(...shape);
    if (shape.length) continue;
    const schema = responseSchema.get(read.op);
    const { file, document } = read;
    const invalid = schemaProblems(bundle, schema, file, document);
    out.push(...invalid, ...versionProblems(document, file, expected), ...reasonProblems(document, { file }));
    if (invalid.length) continue;
    if (schema === 'DocumentContent') out.push(...documentSizeProblems(document, file, cap));
    out.push(...documentDerivationProblems(schema, document, { file, table }));
  }
  return out;
}

/** The `model/...` paths of the PROVENANCE.md mapping table: the first cell of each row of § Model-to-raw mapping. */
export function mappingRows(text) {
  const start = text.search(/^## Model-to-raw mapping\s*$/m);
  if (start < 0) return [];
  const rest = text.slice(start).split('\n').slice(1);
  const end = rest.findIndex((l) => /^## /.test(l));
  const rows = [];
  for (const line of end < 0 ? rest : rest.slice(0, end)) {
    if (!line.startsWith('|')) continue;
    const m = /^`([^`]+)`$/.exec(line.split('|')[1]?.trim() ?? '');
    if (m) rows.push(m[1]);
  }
  return rows;
}

function provenanceProblems(root, files) {
  const file = SPEC_KIT_LAYOUT.provenance;
  const abs = join(root, file);
  if (!existsSync(abs)) return [problem('provenance', 'missing', file, `${file} is missing; it maps every model file to its raw tree (FR-015a)`)];
  const rows = mappingRows(readFileSync(abs, 'utf8'));
  const prefix = `${SPEC_KIT_LAYOUT.fixtures}/`;
  const models = new Set(files.map((f) => f.slice(prefix.length)));
  const mapped = new Set(rows);
  const out = [];
  for (const m of [...models].sort(byCodeUnit)) {
    if (!mapped.has(m)) out.push(problem('provenance', 'unmapped-model-file', file, `${file}: the model file ${m} has no row in the model-to-raw mapping table`));
  }
  for (const r of rows) {
    if (!models.has(r)) out.push(problem('provenance', 'mapping-without-model-file', file, `${file}: the mapping row ${r} names no model file`));
  }
  return out;
}

// ---- the change script (changes.yaml) -----------------------------------------------------------------------------
function changesProblems(bundle, script, expected) {
  const file = SPEC_KIT_LAYOUT.changes;
  if (script === null) return { problems: [problem('changes', 'missing', file, `${file} is missing`)], events: 0 };
  const out = [];
  const envelope = (text) => out.push(problem('changes', 'envelope', file, `${file}: ${text}`));
  if (!script || typeof script !== 'object' || Array.isArray(script)) {
    envelope('the script is not an object with base and steps');
    return { problems: out, events: 0 };
  }
  const keys = Object.keys(script).sort(byCodeUnit).join(', ');
  if (keys !== 'base, steps') envelope(`the script holds exactly base and steps (found ${keys})`);
  if (typeof script.base !== 'string') envelope('base is not a situation name');
  const steps = Array.isArray(script.steps) ? script.steps : [];
  if (steps.length === 0) envelope('the script has no step');
  let previous = null;
  steps.forEach((step, i) => {
    const event = step?.event;
    const where = `${file}: step ${i + 1} (seq ${event?.seq})`;
    const stepKeys = step && typeof step === 'object' ? Object.keys(step).sort(byCodeUnit).join(', ') : '';
    if (stepKeys !== 'event, replace') envelope(`step ${i + 1} holds exactly event and replace (found ${stepKeys})`);
    if (!Array.isArray(step?.replace) || step.replace.some((r) => typeof r !== 'string')) envelope(`step ${i + 1}: replace is not a list of replacement ids`);
    out.push(...schemaProblems(bundle, 'ChangeEvent', file, event).map((p) => ({ ...p, message: p.message.replace(`${file}:`, `${where}:`) })));
    out.push(...versionProblems(event, file, expected));
    if (i === 0 && !(event?.kind === 'reset' && event?.reason === 'opened' && event?.seq === 1)) {
      out.push(problem('changes', 'change-seq', file, `${where}: the script opens with a reset, reason opened, at seq 1 (ChangeEvent.seq, R5)`));
    }
    if (previous !== null && event?.seq !== previous + 1) {
      out.push(problem('changes', 'change-seq', file, `${where}: seq ${event?.seq} does not follow seq ${previous} (ChangeEvent.seq: previous + 1 within the subscription)`));
    }
    previous = Number.isInteger(event?.seq) ? event.seq : previous;
  });
  return { problems: out, events: steps.length };
}

// ---- driver -------------------------------------------------------------------------------------------------------
/** Run every check over `root`: `{ problems, count }`, `count` being the number of documents validated. */
export async function runChecks({ root = ROOT } = {}) {
  const problems = [];
  problems.push(...(await staleProblems(root)));
  const bundle = await generateBundle(root);
  const version = bundle.info?.version;
  const expected = schemaVersionOf(version);
  const table = loadDerivationTable(root);
  const cap = documentTextCap(bundle);
  problems.push(...changelogProblems(root, version));
  if (!(bundle[BUNDLE_COUNT_KEY] >= 1)) problems.push(problem('schema', 'no-component', SPEC_KIT_FILES.bundle, `${SPEC_KIT_FILES.bundle}: the bundle has no component schema`));
  problems.push(...bundleConstructProblems(bundle, { file: SPEC_KIT_FILES.bundle }));

  const examples = loadExamples(root);
  let count = 0;
  for (const { schema, file, value } of Object.values(examples)) {
    count += 1;
    const invalid = schemaProblems(bundle, schema, file, value);
    problems.push(...invalid, ...versionProblems(value, file, expected), ...reasonProblems(value, { file }));
    if (invalid.length) continue;
    if (schema.startsWith('DocumentContent')) problems.push(...documentSizeProblems(value, file, cap));
    if (schema === 'NotFound') problems.push(...notFoundProblems(value, file));
    problems.push(...documentDerivationProblems(schema, value, { file, table }));
  }
  problems.push(...coverageProblems(bundle, examples));

  // The model fixtures and the change script.
  const responseSchema = new Map(buildRoutesDoc(parse(readFileSync(join(root, SPEC_KIT_LAYOUT.openapi), 'utf8'))).routes.map((r) => [r.operationId, r.responseSchema]));
  const model = loadModel(root);
  const reads = [...Object.values(model.situations).flat(), ...Object.values(model.replacements)];
  count += reads.length;
  if (reads.length === 0) problems.push(problem('fixtures', 'no-fixture', SPEC_KIT_LAYOUT.model, `${SPEC_KIT_LAYOUT.model}: no model fixture was found (FR-015a)`));
  for (const situation of FIXTURE_SITUATIONS) {
    if (!(model.situations[situation]?.length > 0)) {
      problems.push(problem('fixtures', 'situation-missing', `${SPEC_KIT_LAYOUT.model}/${situation}`, `${SPEC_KIT_LAYOUT.model}/${situation}: the situation ${situation} of US3 scenario 5 has no model fixture (FR-018)`));
    }
  }
  problems.push(...modelDocumentProblems(bundle, reads, { responseSchema, expected, cap, table }));
  problems.push(...situationProblems(model, { dir: SPEC_KIT_LAYOUT.model }));
  problems.push(...provenanceProblems(root, reads.map((r) => r.file)));
  const changes = changesProblems(bundle, loadChanges(root), expected);
  count += changes.events;
  problems.push(...changes.problems);
  const script = loadChanges(root);
  if (script && Array.isArray(script.steps)) problems.push(...scriptProblems(script, model, { file: SPEC_KIT_LAYOUT.changes, table }));
  return { problems, count };
}

const rootArg = (argv) => {
  const at = argv.indexOf('--root');
  return at >= 0 ? resolve(argv[at + 1]) : ROOT;
};

/** The CLI: prints the problems and the count; returns the exit code. */
export async function main(argv = process.argv.slice(2), out = process.stdout) {
  try {
    const { problems, count } = await runChecks({ root: rootArg(argv) });
    for (const p of problems) out.write(`spec-kit-contract: ${TITLES[p.check] ?? p.check}: ${p.message}\n`);
    out.write(`spec-kit-contract: validated ${count} documents\n`);
    if (count === 0) {
      out.write('spec-kit-contract: fail closed: no document was validated\n');
      return 2;
    }
    if (problems.length) {
      out.write(`spec-kit-contract: ${problems.length} problem(s)\n`);
      return 1;
    }
    return 0;
  } catch (err) {
    out.write(`spec-kit-contract: fail closed: ${err.message}\n`);
    return 2;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main();
