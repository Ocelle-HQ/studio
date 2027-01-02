// Red cases of research R9 and R10 for the construct check (FR-005): one failing schema per rejected construct, each
// named with its construct and JSON pointer, plus a schema that uses every allowed construct and passes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bundleConstructProblems, rustSafeProblems } from './rust-safe.mjs';

const FILE = 'contracts/spec-kit/read-model/schemas/Plant.yaml';

/** A schema that uses every allowed construct: closed objects, ranged integers, string forms, arrays, optional fields and a string-tagged union. */
function allowed() {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['schemaVersion', 'count', 'name', 'flag', 'items', 'value'],
    properties: {
      schemaVersion: { type: 'string', pattern: '^0\\.[0-9]+$' },
      count: { type: 'integer', minimum: 0, maximum: 1000000 },
      name: { type: 'string', minLength: 1, maxLength: 128 },
      kind: { type: 'string', enum: ['spec', 'plan'] },
      at: { type: 'string', format: 'date-time' },
      flag: { type: 'boolean' },
      items: { type: 'array', minItems: 1, items: { type: 'object', additionalProperties: false, required: ['line'], properties: { line: { type: 'integer', minimum: 0, maximum: 1000000 } } } },
      value: {
        oneOf: [
          { type: 'object', additionalProperties: false, required: ['state', 'value'], properties: { state: { type: 'string', const: 'known' }, value: { type: 'string', minLength: 1 } } },
          { type: 'object', additionalProperties: false, required: ['state'], properties: { state: { type: 'string', const: 'unknown' } } },
        ],
        discriminator: { propertyName: 'state' },
      },
    },
  };
}

const check = (schema) => rustSafeProblems(schema, { file: FILE });

/** The mutation reports `rule` at `pointer`, every finding has that rule, and each names the file and the pointer. */
function assertRejects(schema, rule, pointer) {
  assert.deepEqual(check(allowed()), [], 'the allowed-construct schema passes');
  const problems = check(schema);
  assert.ok(problems.length > 0, `${rule} must be rejected`);
  for (const p of problems) {
    assert.equal(p.rule, rule, `unexpected finding ${p.rule} at ${p.pointer}`);
    assert.equal(p.file, FILE);
    assert.ok(p.message.includes(rule) && p.message.includes(FILE), p.message);
  }
  const at = problems.find((p) => p.pointer === pointer);
  assert.ok(at, `a finding at ${pointer}; got ${problems.map((p) => p.pointer).join(', ')}`);
  assert.ok(at.message.includes(pointer), at.message);
}

const withProperty = (name, schema) => {
  const s = allowed();
  s.properties[name] = schema;
  return s;
};

test('the allowed-construct schema passes, and so does the same schema with anyOf in place of oneOf', () => {
  assert.deepEqual(check(allowed()), []);
  const s = allowed();
  s.properties.value.anyOf = s.properties.value.oneOf;
  delete s.properties.value.oneOf;
  assert.deepEqual(check(s), []);
  // A construct nested deep in an allowed schema is still found.
  const deep = allowed();
  deep.properties.items.items.properties.line = { type: 'integer', minimum: 0 };
  assert.ok(check(deep).some((p) => p.pointer === '/properties/items/items/properties/line'));
});

test('oneOf without a discriminator fails', () => {
  const s = allowed();
  delete s.properties.value.discriminator;
  assertRejects(s, 'oneOf-without-discriminator', '/properties/value');
});

test('anyOf without a discriminator fails', () => {
  const s = allowed();
  s.properties.value.anyOf = s.properties.value.oneOf;
  delete s.properties.value.oneOf;
  delete s.properties.value.discriminator;
  assertRejects(s, 'anyOf-without-discriminator', '/properties/value');
});

test('a discriminator property that is not required fails', () => {
  const s = allowed();
  s.properties.value.oneOf[1].required = [];
  assertRejects(s, 'discriminator-not-required', '/properties/value/oneOf/1');
});

test('a boolean const discriminator fails (Project.constitution uses a string state)', () => {
  const s = allowed();
  s.properties.value.discriminator = { propertyName: 'present' };
  s.properties.value.oneOf = [
    { type: 'object', additionalProperties: false, required: ['present', 'path'], properties: { present: { type: 'boolean', const: true }, path: { type: 'string' } } },
    { type: 'object', additionalProperties: false, required: ['present'], properties: { present: { type: 'boolean', const: false } } },
  ];
  assertRejects(s, 'discriminator-not-string-const', '/properties/value/oneOf/0');
});

test('an integer without minimum fails', () => {
  assertRejects(withProperty('count', { type: 'integer', maximum: 10 }), 'integer-without-minimum', '/properties/count');
});

test('an integer without maximum fails', () => {
  assertRejects(withProperty('count', { type: 'integer', minimum: 0 }), 'integer-without-maximum', '/properties/count');
});

test('a type array fails', () => {
  assertRejects(withProperty('name', { type: ['string', 'null'] }), 'type-array', '/properties/name');
});

test('nullable fails', () => {
  assertRejects(withProperty('name', { type: 'string', nullable: true }), 'nullable', '/properties/name');
});

test('type null fails', () => {
  assertRejects(withProperty('name', { type: 'null' }), 'null-type', '/properties/name');
});

test('an enum that holds null fails, with a type and without one (review R1-02)', () => {
  assertRejects(withProperty('kind', { enum: ['spec', null] }), 'null-enum', '/properties/kind');
  assertRejects(withProperty('kind', { type: 'string', enum: ['spec', null] }), 'null-enum', '/properties/kind');
});

test('an enum that holds null fails inside an array item and a union branch (review R1-02)', () => {
  const s = allowed();
  s.properties.items.items.properties.tag = { enum: [null] };
  assertRejects(s, 'null-enum', '/properties/items/items/properties/tag');
  const u = allowed();
  u.properties.value.oneOf[1].properties.reason = { type: 'string', enum: ['x', null] };
  assertRejects(u, 'null-enum', '/properties/value/oneOf/1/properties/reason');
});

test('additionalProperties: true fails', () => {
  const s = allowed();
  s.additionalProperties = true;
  assertRejects(s, 'additional-properties', '');
});

test('additionalProperties absent fails', () => {
  const s = allowed();
  delete s.properties.items.items.additionalProperties;
  assertRejects(s, 'additional-properties', '/properties/items/items');
});

test('additionalProperties as a schema fails', () => {
  const s = allowed();
  s.properties.value.oneOf[0].additionalProperties = { type: 'string' };
  assertRejects(s, 'additional-properties', '/properties/value/oneOf/0');
});

test('allOf fails', () => {
  assertRejects(withProperty('name', { allOf: [{ type: 'string' }] }), 'allOf', '/properties/name');
});

test('not fails', () => {
  assertRejects(withProperty('name', { type: 'string', not: { const: 'x' } }), 'not', '/properties/name');
});

test('if/then/else fails', () => {
  assertRejects(withProperty('name', { type: 'string', if: { const: 'a' }, then: { minLength: 1 }, else: { minLength: 2 } }), 'if-then-else', '/properties/name');
});

test('patternProperties fails', () => {
  assertRejects(
    withProperty('map', { type: 'object', additionalProperties: false, patternProperties: { '^x-': { type: 'string' } } }),
    'pattern-properties',
    '/properties/map',
  );
});

test('a non-integer number fails', () => {
  assertRejects(withProperty('ratio', { type: 'number', minimum: 0, maximum: 1 }), 'number', '/properties/ratio');
});

test('over a bundle, every component schema is checked and named by its pointer', () => {
  const bundle = { openapi: '3.1.0', components: { schemas: { Good: allowed(), Bad: withProperty('name', { type: ['string', 'null'] }) } } };
  const problems = bundleConstructProblems(bundle, { file: 'contracts/fixtures/spec-kit.openapi.json' });
  assert.deepEqual(
    problems.map((p) => [p.rule, p.pointer, p.file]),
    [['type-array', '/components/schemas/Bad/properties/name', 'contracts/fixtures/spec-kit.openapi.json']],
  );
});
