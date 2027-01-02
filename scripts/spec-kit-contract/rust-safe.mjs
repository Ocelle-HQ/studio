// The construct check (research R9, FR-005): the schema may use only what the Rust structs of studio_core::spec_kit
// express without custom code. It fails on a oneOf or anyOf without a discriminator whose property is required and a
// string const in every branch, an integer without both minimum and maximum, a type array, nullable, type null, a
// null const or an enum that holds null, additionalProperties other than false on an object, allOf, not,
// if/then/else, patternProperties and a non-integer number. Each finding names the construct (its rule) and the JSON
// pointer of the schema that holds it.
import { fileURLToPath } from 'node:url';

const escape = (key) => String(key).replace(/~/g, '~0').replace(/\//g, '~1');

/** The keywords whose value is one subschema, and those whose value is a list or a map of subschemas. */
const ONE = ['items', 'not', 'if', 'then', 'else', 'additionalProperties', 'contains', 'propertyNames', 'unevaluatedProperties', 'unevaluatedItems'];
const LIST = ['oneOf', 'anyOf', 'allOf', 'prefixItems'];
const MAP = ['properties', 'patternProperties', '$defs', 'definitions', 'dependentSchemas'];

const isObjectSchema = (s) => s.type === 'object' || Object.hasOwn(s, 'properties') || Object.hasOwn(s, 'patternProperties');

function ownProblems(s, pointer, report) {
  if (Array.isArray(s.type)) report('type-array', pointer, `type is the array ${JSON.stringify(s.type)}; one primitive type per field`);
  if (Object.hasOwn(s, 'nullable')) report('nullable', pointer, 'nullable is not allowed; optional means "may be absent", never null');
  if (s.type === 'null' || s.const === null) report('null-type', pointer, 'null is not allowed; optional means "may be absent", never null');
  if (Array.isArray(s.enum) && s.enum.includes(null)) report('null-enum', pointer, 'an enum that holds null is not allowed; optional means "may be absent", never null');
  if (s.type === 'number') report('number', pointer, 'a number that is not an integer is not allowed');
  if (s.type === 'integer') {
    if (!Object.hasOwn(s, 'minimum')) report('integer-without-minimum', pointer, 'an integer needs a minimum');
    if (!Object.hasOwn(s, 'maximum')) report('integer-without-maximum', pointer, 'an integer needs a maximum');
  }
  if (isObjectSchema(s) && s.additionalProperties !== false) {
    const found = Object.hasOwn(s, 'additionalProperties') ? JSON.stringify(s.additionalProperties) : 'absent';
    report('additional-properties', pointer, `an object needs additionalProperties: false (found ${found})`);
  }
  if (Object.hasOwn(s, 'allOf')) report('allOf', pointer, 'allOf is not allowed');
  if (Object.hasOwn(s, 'not')) report('not', pointer, 'not is not allowed');
  if (Object.hasOwn(s, 'if') || Object.hasOwn(s, 'then') || Object.hasOwn(s, 'else')) report('if-then-else', pointer, 'if/then/else is not allowed');
  if (Object.hasOwn(s, 'patternProperties')) report('pattern-properties', pointer, 'patternProperties is not allowed');
  for (const key of ['oneOf', 'anyOf']) {
    if (!Array.isArray(s[key])) continue;
    const tag = s.discriminator?.propertyName;
    if (typeof tag !== 'string') {
      report(`${key}-without-discriminator`, pointer, `${key} needs a discriminator`);
      continue;
    }
    s[key].forEach((branch, i) => {
      const at = `${pointer}/${key}/${i}`;
      if (!branch || typeof branch !== 'object') return;
      if (!(branch.required ?? []).includes(tag)) report('discriminator-not-required', at, `the discriminator ${tag} is not required in this branch`);
      const constant = branch.properties?.[tag]?.const;
      if (typeof constant !== 'string') report('discriminator-not-string-const', at, `the discriminator ${tag} is not a string const in this branch (found ${JSON.stringify(constant ?? null)})`);
    });
  }
}

/** The construct problems of one JSON schema: `{ check, rule, file, pointer, message }[]`. */
export function rustSafeProblems(schema, { file = '', pointer = '', seen = new Set() } = {}) {
  const out = [];
  const report = (rule, at, text) => out.push({ check: 'rust-safe', rule, file, pointer: at, message: `${file}: ${at || '/'}: ${rule}: ${text}` });
  const walk = (s, at) => {
    if (!s || typeof s !== 'object' || Array.isArray(s) || seen.has(s)) return;
    // A dereferenced document shares one object for every use of a schema: each is checked once, at its first pointer.
    seen.add(s);
    ownProblems(s, at, report);
    for (const key of ONE) if (s[key] && typeof s[key] === 'object') walk(s[key], `${at}/${key}`);
    for (const key of LIST) if (Array.isArray(s[key])) s[key].forEach((sub, i) => walk(sub, `${at}/${key}/${i}`));
    for (const key of MAP) {
      if (s[key] && typeof s[key] === 'object') for (const [name, sub] of Object.entries(s[key])) walk(sub, `${at}/${key}/${escape(name)}`);
    }
  };
  walk(schema, pointer);
  return out;
}

/** The construct problems of a dereferenced OpenAPI bundle (every component schema). */
export function bundleConstructProblems(bundle, { file = '' } = {}) {
  // One `seen` set across the components: a schema object the bundle shares is reported once.
  const seen = new Set();
  return Object.entries(bundle?.components?.schemas ?? {}).flatMap(([name, schema]) =>
    rustSafeProblems(schema, { file, pointer: `/components/schemas/${escape(name)}`, seen }),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { SPEC_KIT_FILES, generateBundle } = await import('./generate.mjs');
  const problems = bundleConstructProblems(await generateBundle(), { file: SPEC_KIT_FILES.bundle });
  for (const p of problems) process.stdout.write(`spec-kit-contract: rust-safe: ${p.message}\n`);
  process.stdout.write(`rust-safe: ${problems.length} problem(s)\n`);
  process.exitCode = problems.length ? 1 : 0;
}
