// pnpm contract:generate (Spec Kit part): generate the frontend types, the runtime constants and the JSON files of
// contracts/fixtures/ from the Studio-owned Spec Kit read model in contracts/spec-kit/read-model/ and the hand-authored
// model fixtures in contracts/spec-kit/fixtures/model/ (research R10, R11, R17). It never reads a raw tree.
// Exports the pure generators too: check.mjs regenerates in memory and byte-compares. This directory shares no code
// with scripts/contract/ (the vendored spec-kitty tooling, FR-008).
//   node scripts/spec-kit-contract/generate.mjs [--root <dir>]
import $RefParser from '@apidevtools/json-schema-ref-parser';
import openapiTS, { astToString } from 'openapi-typescript';
import { parse } from 'yaml';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The read model's sources, relative to the repository root. */
export const SPEC_KIT_LAYOUT = Object.freeze({
  contract: 'contracts/spec-kit/read-model',
  openapi: 'contracts/spec-kit/read-model/openapi.yaml',
  schemas: 'contracts/spec-kit/read-model/schemas',
  examples: 'contracts/spec-kit/read-model/examples',
  derivation: 'contracts/spec-kit/read-model/stage-derivation.yaml',
  changelog: 'contracts/spec-kit/read-model/CHANGELOG.md',
  changes: 'contracts/spec-kit/read-model/changes.yaml',
  fixtures: 'contracts/spec-kit/fixtures',
  model: 'contracts/spec-kit/fixtures/model',
  provenance: 'contracts/spec-kit/fixtures/PROVENANCE.md',
});

/** The fixture situations of US3 scenario 5 (FR-018, research R11): one model directory each. */
export const FIXTURE_SITUATIONS = Object.freeze(['empty-project', 'spec-only', 'tasks-in-progress', 'with-checklists', 'with-workflow-run', 'unknown-content']);

/** The directory, under a situation's model directory, of the change script's replacement documents (R11). */
export const STEPS_DIR = 'steps';

/** The generated files, relative to the repository root. */
export const SPEC_KIT_FILES = Object.freeze({
  bundle: 'contracts/fixtures/spec-kit.openapi.json',
  examples: 'contracts/fixtures/spec-kit.examples.json',
  routes: 'contracts/fixtures/spec-kit.routes.json',
  types: 'packages/mission-ui/src/contract/spec-kit.types.generated.ts',
  constants: 'packages/mission-shell/src/contract/spec-kit.generated.ts',
  fixtures: 'contracts/fixtures/spec-kit.fixtures.json',
  changes: 'contracts/fixtures/spec-kit.changes.json',
});

/** The top-level `x-` key of the bundle that carries its count of component schemas (R9 zero floor). */
export const BUNDLE_COUNT_KEY = 'x-count';

const sha256 = (text) => createHash('sha256').update(text).digest('hex');
/**
 * Orders strings by UTF-16 code unit, the order of a default sort: deterministic and locale-independent, as the
 * byte-compared generated files need. Named so that every sort states its order (SonarCloud javascript:S2871).
 */
export const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const sortedKeys = (o) => Object.keys(o).sort(byCodeUnit);

/** The examples, parsed, keyed `<Schema>.<name>` in sorted order: `{ schema, file, value }`. */
export function loadExamples(root = ROOT) {
  const dir = join(root, SPEC_KIT_LAYOUT.examples);
  if (!existsSync(dir)) return {};
  const out = {};
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.yaml')).sort(byCodeUnit)) {
    const key = name.slice(0, -'.yaml'.length);
    const file = `${SPEC_KIT_LAYOUT.examples}/${name}`;
    out[key] = { schema: key.split('.')[0], file, value: parse(readFileSync(join(dir, name), 'utf8')) };
  }
  return out;
}

const yamlFiles = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.yaml')).map((e) => e.name).sort(byCodeUnit) : []);

/**
 * The hand-authored model fixtures (research R11), parsed: `{ situations: { <name>: [{ file, op, params, document }] },
 * replacements: { <situation>/<stem>: { file, op, params, document } } }`. A situation is a directory of
 * contracts/spec-kit/fixtures/model/ and its reads are its *.yaml files; its steps/*.yaml files are the change script's
 * replacement documents. Each file is one read: `{ op, params, document }`. Nothing here reads a raw tree.
 */
export function loadModel(root = ROOT) {
  const dir = join(root, SPEC_KIT_LAYOUT.model);
  const situations = {};
  const replacements = {};
  if (!existsSync(dir)) return { situations, replacements };
  const load = (rel) => ({ file: rel, ...parse(readFileSync(join(root, rel), 'utf8')) });
  for (const name of readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort(byCodeUnit)) {
    const base = `${SPEC_KIT_LAYOUT.model}/${name}`;
    situations[name] = yamlFiles(join(root, base)).map((f) => load(`${base}/${f}`));
    for (const f of yamlFiles(join(root, base, STEPS_DIR))) replacements[`${name}/${f.slice(0, -'.yaml'.length)}`] = load(`${base}/${STEPS_DIR}/${f}`);
  }
  return { situations, replacements };
}

const readOf = ({ op, params, document }) => ({ op, params, document });

/** spec-kit.fixtures.json: `{ count, situations, replacements }`, each read `{ op, params, document }` (research R11). */
export function buildFixturesDoc(model) {
  const situations = Object.fromEntries(Object.entries(model.situations).map(([name, reads]) => [name, reads.map(readOf)]));
  const replacements = Object.fromEntries(Object.entries(model.replacements).map(([id, r]) => [id, readOf(r)]));
  const count = Object.values(situations).reduce((n, reads) => n + reads.length, 0) + Object.keys(replacements).length;
  return { count, situations, replacements };
}

/** changes.yaml, parsed, or null when it does not exist. */
export function loadChanges(root = ROOT) {
  const file = join(root, SPEC_KIT_LAYOUT.changes);
  return existsSync(file) ? parse(readFileSync(file, 'utf8')) : null;
}

/** spec-kit.changes.json: the script envelope of contracts/client-port.md, `{ count, base, steps }`. */
export function buildChangesDoc(script) {
  const steps = Array.isArray(script?.steps) ? script.steps : [];
  return { count: steps.length, base: script?.base ?? null, steps };
}

/** A digest over openapi.yaml and schemas/*.yaml: the cache key of the bundle and the types (not of the examples). */
function sourceDigest(root) {
  const dir = join(root, SPEC_KIT_LAYOUT.schemas);
  const parts = [readFileSync(join(root, SPEC_KIT_LAYOUT.openapi), 'utf8')];
  for (const name of readdirSync(dir).sort(byCodeUnit)) parts.push(`${name}\0${readFileSync(join(dir, name), 'utf8')}`);
  return sha256(parts.join('\0\0'));
}

const bundles = new Map();
const types = new Map();

/**
 * The dereferenced bundle: openapi.yaml with every `$ref` inlined, and its count of component schemas under
 * BUNDLE_COUNT_KEY. A circular reference is an error, so the document stays plain JSON. Shared between callers of one
 * process: treat it as read-only.
 */
export async function generateBundle(root = ROOT) {
  const key = `${root}\0${sourceDigest(root)}`;
  if (!bundles.has(key)) {
    bundles.set(key, (async () => {
      const doc = await new $RefParser().dereference(join(root, SPEC_KIT_LAYOUT.openapi), { dereference: { circular: false } });
      return { ...doc, [BUNDLE_COUNT_KEY]: Object.keys(doc.components?.schemas ?? {}).length };
    })());
  }
  return bundles.get(key);
}

const TYPES_HEADER = (version) => `/**
 * Generated by \`pnpm contract:generate\` (openapi-typescript 7.13.0) from
 * contracts/spec-kit/read-model/openapi.yaml (Spec Kit read model ${version}, Studio-owned).
 * Do not edit: the contract gate regenerates and byte-compares this file.
 */
`;

const infoVersion = (root) => parse(readFileSync(join(root, SPEC_KIT_LAYOUT.openapi), 'utf8'))?.info?.version;

const SIBLING_SCHEMA_REF = /^\.\/([A-Za-z0-9]+)\.yaml$/;

/**
 * The input openapi-typescript reads, as an in-memory copy (018 research R19, tasks.md T038a). openapi-typescript
 * 7.13.0 gives a union branch's tag the branch's schema name as its literal when the discriminator has no `mapping`,
 * while the wire, the bundle, ajv and the Rust structs all use the branch's `const`. So the copy gives every
 * discriminator a `mapping` from each branch's `const` to that branch; nothing on disk changes.
 * The copy is openapi.yaml with each component schema that references its own file under schemas/ replaced by that
 * file, parsed. Inside those files a reference to another component's file becomes `#/components/schemas/<Name>`, the
 * component it named before, and any other relative reference (`./_defs.yaml#/...`) is rebased onto the directory of
 * openapi.yaml, which stays the base of the remaining relative references. The component names, and so the
 * `components["schemas"]["<Name>"]` references of the generated types, stay as they were.
 */
function typesInput(root) {
  const openapi = parse(readFileSync(join(root, SPEC_KIT_LAYOUT.openapi), 'utf8'));
  const schemas = openapi.components?.schemas ?? {};
  const schemasRel = posix.relative(SPEC_KIT_LAYOUT.contract, SPEC_KIT_LAYOUT.schemas);
  const inlined = Object.keys(schemas).filter((name) => schemas[name]?.$ref === `./${schemasRel}/${name}.yaml`);
  const componentRef = (name) => `#/components/schemas/${name}`;
  const rebase = (node) => {
    if (Array.isArray(node)) return node.map(rebase);
    if (!node || typeof node !== 'object') return node;
    return Object.fromEntries(
      Object.entries(node).map(([k, v]) => {
        if (k !== '$ref' || typeof v !== 'string') return [k, rebase(v)];
        const sibling = SIBLING_SCHEMA_REF.exec(v)?.[1];
        if (sibling && inlined.includes(sibling)) return [k, componentRef(sibling)];
        return [k, v.startsWith('./') ? `./${posix.join(schemasRel, v)}` : v];
      }),
    );
  };
  const parsed = Object.fromEntries(inlined.map((name) => [name, rebase(parse(readFileSync(join(root, SPEC_KIT_LAYOUT.schemas, `${name}.yaml`), 'utf8')))]));
  for (const [name, schema] of Object.entries(parsed)) {
    const property = schema.discriminator?.propertyName;
    if (!Array.isArray(schema.oneOf) || typeof property !== 'string') continue;
    const mapping = {};
    for (const branch of schema.oneOf) {
      const target = /^#\/components\/schemas\/([A-Za-z0-9]+)$/.exec(String(branch.$ref))?.[1];
      const value = target ? parsed[target]?.properties?.[property]?.const : undefined;
      if (typeof value !== 'string') throw new Error(`${name}: the branch ${JSON.stringify(branch.$ref ?? null)} has no string const ${property}`);
      mapping[value] = componentRef(target);
    }
    schema.discriminator = { ...schema.discriminator, mapping };
  }
  return { ...openapi, components: { ...openapi.components, schemas: { ...schemas, ...parsed } } };
}

/**
 * The generated TypeScript types (openapi-typescript), from the in-memory input of typesInput. `cwd` is openapi.yaml
 * itself, so the relative references left in the input resolve from its directory, as when the file was read.
 */
export async function generateTypesSource(root = ROOT) {
  const key = sourceDigest(root);
  if (!types.has(key)) {
    types.set(
      key,
      (async () => TYPES_HEADER(infoVersion(root)) + astToString(await openapiTS(typesInput(root), { cwd: pathToFileURL(join(root, SPEC_KIT_LAYOUT.openapi)) })))(),
    );
  }
  return types.get(key);
}

/** The major.minor of a semantic version: the `schemaVersion` every document of that version carries (R2). */
export const schemaVersionOf = (version) => {
  const m = /^(\d+)\.(\d+)\.\d+/.exec(String(version));
  return m ? `${m[1]}.${m[2]}` : null;
};

/** The string const of `tag` in every branch of the union component `name`, in branch order. */
export function unionTags(bundle, name, tag) {
  const union = bundle.components?.schemas?.[name];
  if (!Array.isArray(union?.oneOf)) throw new Error(`the component ${name} is not a oneOf union`);
  return union.oneOf.map((b) => b.properties?.[tag]?.const);
}

/** The enum of `property` in the component `name`. */
function enumOf(bundle, name, property) {
  const values = bundle.components?.schemas?.[name]?.properties?.[property]?.enum;
  if (!Array.isArray(values)) throw new Error(`the component ${name} has no enum ${property}`);
  return values;
}

/** The DOCUMENT_TEXT_CAP of the bundle: DocumentContentText's `x-document-text-cap` (R7). */
export function documentTextCap(bundle) {
  const cap = bundle.components?.schemas?.DocumentContentText?.['x-document-text-cap'];
  if (!Number.isInteger(cap) || cap < 1) throw new Error('DocumentContentText has no integer x-document-text-cap');
  return cap;
}

const list = (values) => `[${values.map((v) => `'${v}'`).join(', ')}] as const`;

/** The generated runtime constants of the mission shell: the schema-derived lists only (research R17). */
export async function generateConstantsSource(root = ROOT) {
  const bundle = await generateBundle(root);
  const version = bundle.info?.version;
  return `/**
 * Generated by \`pnpm contract:generate\` from contracts/spec-kit/read-model/openapi.yaml (Spec Kit read model ${version}).
 * The schema-derived runtime constants of the Spec Kit port (research R17). The port's own lists are written by hand
 * in spec-kit-port.ts, never here. Do not edit: the contract gate regenerates and byte-compares this file.
 */

/** The \`schemaVersion\` this build supports: the major.minor of info.version, compared exactly (research R2). */
export const SPEC_KIT_SCHEMA_VERSION = '${schemaVersionOf(version)}';

/** DOCUMENT_TEXT_CAP: the most UTF-8 bytes the text of a truncated DocumentContent holds (research R7). */
export const SPEC_KIT_DOCUMENT_TEXT_CAP = ${documentTextCap(bundle)};

/** The \`kind\` of each branch of the ChangeEvent union. */
export const SPEC_KIT_SCHEMA_CHANGE_EVENT_KINDS = ${list(unionTags(bundle, 'ChangeEvent', 'kind'))};

/** The \`reason\` values of a reset ChangeEvent. */
export const SPEC_KIT_SCHEMA_RESET_REASONS = ${list(enumOf(bundle, 'ChangeEventReset', 'reason'))};

/** The \`type\` of each branch of the ResourceRef union. */
export const SPEC_KIT_SCHEMA_RESOURCE_TYPES = ${list(unionTags(bundle, 'ResourceRef', 'type'))};

/** The \`value\` of a known Stage, in flow order. */
export const SPEC_KIT_SCHEMA_STAGE_VALUES = ${list(enumOf(bundle, 'StageKnown', 'value'))};

/** The \`type\` of the NotFound refusal body. */
export const SPEC_KIT_SCHEMA_NOT_FOUND_TYPE = '${bundle.components.schemas.NotFound.properties.type.const}';
`;
}

// A byte order mark or a bidirectional control inside a string is written as an escape: an invisible character in a
// generated file reviews as nothing. Every such character sits inside a JSON string, where the escape is valid.
const INVISIBLE = new RegExp(`[${String.fromCharCode(0xfeff)}${String.fromCharCode(0x200e, 0x200f)}${String.fromCharCode(0x202a)}-${String.fromCharCode(0x202e)}${String.fromCharCode(0x2066)}-${String.fromCharCode(0x2069)}${String.fromCharCode(0x061c)}]`, 'g');

/** Formatted JSON: two-space indent, a trailing newline, invisible characters escaped. */
export const jsonText = (value) => `${JSON.stringify(value, null, 2).replace(INVISIBLE, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)}\n`;

/** spec-kit.examples.json: `{ count, examples: { <Schema>.<name>: { schema, value } } }`, keys sorted. */
export function buildExamplesDoc(examples) {
  const keys = sortedKeys(examples);
  return { count: keys.length, examples: Object.fromEntries(keys.map((k) => [k, { schema: examples[k].schema, value: examples[k].value }])) };
}

const HTTP_METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];
const componentName = (ref, where) => {
  const m = /^#\/components\/(?:schemas|responses)\/([A-Za-z0-9]+)$/.exec(String(ref ?? ''));
  if (!m) throw new Error(`${where}: not a $ref to a component (${JSON.stringify(ref ?? null)})`);
  return m[1];
};

/**
 * spec-kit.routes.json: `{ count, operationIds, routes }`, one route per operation of openapi.yaml, sorted by
 * operationId. A refusal is a numbered status other than 200 whose response is application/problem+json; refusals are
 * grouped as schema name -> statuses ascending.
 */
export function buildRoutesDoc(openapi) {
  const routes = [];
  for (const [path, item] of Object.entries(openapi.paths ?? {})) {
    for (const method of HTTP_METHODS.filter((m) => item[m])) {
      const op = item[method];
      const where = `${method.toUpperCase()} ${path}`;
      if (typeof op.operationId !== 'string') throw new Error(`${where} has no operationId`);
      const ok = op.responses?.['200']?.content ?? {};
      const kind = ok['text/event-stream'] ? 'stream' : 'read';
      const media = ok['text/event-stream'] ?? ok['application/json'];
      if (!media) throw new Error(`${op.operationId}: the 200 response is neither application/json nor text/event-stream`);
      const refusals = {};
      for (const [status, response] of Object.entries(op.responses ?? {})) {
        if (!/^\d{3}$/.test(status) || status === '200') continue;
        const resolved = response.$ref ? openapi.components?.responses?.[componentName(response.$ref, `${op.operationId} ${status}`)] : response;
        const problem = resolved?.content?.['application/problem+json'];
        if (!problem) continue;
        (refusals[componentName(problem.schema?.$ref, `${op.operationId} ${status}`)] ??= []).push(Number(status));
      }
      routes.push({
        operationId: op.operationId,
        method: method.toUpperCase(),
        path,
        kind,
        responseSchema: componentName(media.schema?.$ref, `${op.operationId} 200`),
        refusals: Object.fromEntries(sortedKeys(refusals).map((k) => [k, refusals[k].sort((a, b) => a - b)])),
      });
    }
  }
  routes.sort((a, b) => byCodeUnit(a.operationId, b.operationId));
  return { count: routes.length, operationIds: routes.map((r) => r.operationId), routes };
}

/** Every generated file, by repository-relative path, as text. check.mjs byte-compares the committed files with these. */
export async function generateSources(root = ROOT) {
  const openapi = parse(readFileSync(join(root, SPEC_KIT_LAYOUT.openapi), 'utf8'));
  return {
    [SPEC_KIT_FILES.bundle]: jsonText(await generateBundle(root)),
    [SPEC_KIT_FILES.examples]: jsonText(buildExamplesDoc(loadExamples(root))),
    [SPEC_KIT_FILES.routes]: jsonText(buildRoutesDoc(openapi)),
    [SPEC_KIT_FILES.types]: await generateTypesSource(root),
    [SPEC_KIT_FILES.constants]: await generateConstantsSource(root),
    [SPEC_KIT_FILES.fixtures]: jsonText(buildFixturesDoc(loadModel(root))),
    [SPEC_KIT_FILES.changes]: jsonText(buildChangesDoc(loadChanges(root))),
  };
}

/** Write every generated file under `root`; returns the paths written. */
export async function generateAll(root = ROOT) {
  const sources = await generateSources(root);
  for (const [rel, text] of Object.entries(sources)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  }
  return Object.keys(sources);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = process.argv.indexOf('--root');
  const root = at > 0 ? resolve(process.argv[at + 1]) : ROOT;
  const written = await generateAll(root);
  process.stdout.write(`spec-kit-contract:generate: wrote ${written.join(', ')}\n`);
}
