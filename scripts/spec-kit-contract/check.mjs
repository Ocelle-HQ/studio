// pnpm contract:check (Spec Kit part): the gate check of the Studio-owned Spec Kit read model (research R10, FR-007,
// FR-009). It regenerates every generated file in memory and byte-compares, validates every example with ajv against
// its component schema in the fresh bundle, and runs the construct (rust-safe), derivation and coherence checks
// (rule 5 per example in phase 1). It prints every problem, then `spec-kit-contract: validated <n> documents`.
// Exit 0 clean, 1 on a problem, 2 when it validated no document or could not run (fail closed).
//   node scripts/spec-kit-contract/check.mjs [--root <dir>]
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reasonProblems } from './coherence.mjs';
import { documentDerivationProblems, loadDerivationTable } from './derivation.mjs';
import {
  BUNDLE_COUNT_KEY, SPEC_KIT_FILES, SPEC_KIT_LAYOUT, documentTextCap, generateBundle, generateSources, loadExamples, schemaVersionOf,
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
