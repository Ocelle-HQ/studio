// The generated union tags equal the wire `const` (018 research R19, tasks.md T038a; FR-007, FR-010). openapi-typescript
// gives a union branch's tag the branch's schema name as its literal when the discriminator has no `mapping`; the wire,
// the bundle, ajv and the Rust structs all use the branch's `const`. This test reads every union and every expected
// literal from the YAML sources (none is written here), and checks the tag of each branch in two types texts: the
// in-memory output of the generator and the committed file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import * as generate from './generate.mjs';

const { ROOT, SPEC_KIT_LAYOUT, SPEC_KIT_FILES } = generate;

/** The unions of the read model, the floor this test holds: adding a union or a branch is a reviewed change here. */
const EXPECTED_UNIONS = ['ChangeEvent', 'Constitution', 'DocumentContent', 'Evidence', 'ResourceRef', 'Stage', 'StringValue', 'Tasks'];
const EXPECTED_BRANCHES = 25;

const schemasDir = join(ROOT, SPEC_KIT_LAYOUT.schemas);
const readSchema = (stem) => parse(readFileSync(join(schemasDir, `${stem}.yaml`), 'utf8'));
const stemOf = (ref) => {
  const m = /^\.\/([A-Za-z0-9]+)\.yaml$/.exec(String(ref));
  if (!m) throw new Error(`not a sibling schema file reference: ${JSON.stringify(ref)}`);
  return m[1];
};

/**
 * Every union of the YAML sources: a schema with `oneOf` and a `discriminator.propertyName`. A branch's name is the file
 * stem of its `$ref` (its component name in openapi.yaml); its literal is the branch's `properties.<propertyName>.const`.
 */
function loadUnions() {
  const unions = [];
  for (const file of readdirSync(schemasDir).filter((n) => n.endsWith('.yaml')).sort(generate.byCodeUnit)) {
    const schema = parse(readFileSync(join(schemasDir, file), 'utf8'));
    const property = schema?.discriminator?.propertyName;
    if (!Array.isArray(schema?.oneOf) || typeof property !== 'string') continue;
    const branches = schema.oneOf.map((b) => {
      const name = stemOf(b.$ref);
      return { name, literal: readSchema(name)?.properties?.[property]?.const };
    });
    unions.push({ name: file.slice(0, -'.yaml'.length), property, branches });
  }
  return unions;
}

/** The text of `components.schemas` in a types text: from `    schemas: {` of `export interface components` to its close. */
function schemasBlock(text) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l === 'export interface components {');
  if (start < 0) return null;
  const open = lines.findIndex((l, i) => i > start && l === '    schemas: {');
  if (open < 0) return null;
  const close = lines.findIndex((l, i) => i > open && l === '    };');
  return lines.slice(open + 1, close < 0 ? undefined : close);
}

/** The type text of `property` at the top level of the `branch` object in a schemas block, or null when absent. */
function tagType(block, branch, property) {
  const head = block.findIndex((l) => new RegExp(`^(\\s*)${branch}: \\{$`).test(l));
  if (head < 0) return { found: false };
  const indent = /^(\s*)/.exec(block[head])[1];
  const inner = `${indent}    `;
  for (let i = head + 1; i < block.length && block[i] !== `${indent}};`; i += 1) {
    const m = new RegExp(`^${inner}${property}\\??: (.+);$`).exec(block[i]);
    if (m) return { found: true, type: m[1] };
  }
  return { found: true, type: null };
}

/**
 * One message per branch whose tag in `text` is not exactly the one string literal `"<const>"`: it names the union,
 * the branch, the property, the expected literal and the found type.
 */
function tagMismatches(text, unions) {
  const block = schemasBlock(text);
  if (!block) return ['the types text has no components.schemas block'];
  const problems = [];
  for (const union of unions) {
    for (const branch of union.branches) {
      const expected = JSON.stringify(branch.literal);
      const at = tagType(block, branch.name, union.property);
      const where = `${union.name} branch ${branch.name} property ${union.property}`;
      if (!at.found) problems.push(`${where}: expected ${expected}, found no ${branch.name} object`);
      else if (at.type === null) problems.push(`${where}: expected ${expected}, found no ${union.property} property`);
      else if (!/^"[^"\\]*"$/.test(at.type) || at.type !== expected) problems.push(`${where}: expected ${expected}, found ${at.type}`);
    }
  }
  return problems;
}

/** A small types text in the generator's layout, one object per branch with the given tag literal. */
function typesText(union, literalOf) {
  const objects = union.branches.map((b) => [`        ${b.name}: {`, `            ${union.property}: ${JSON.stringify(literalOf(b))};`, '        };']);
  return ['export interface components {', '    schemas: {', ...objects.flat(), '    };', '}', ''].join('\n');
}

test('the read model has exactly the 8 unions and 25 branches this test knows, each branch with a string const tag', () => {
  const unions = loadUnions();
  assert.deepEqual(unions.map((u) => u.name), EXPECTED_UNIONS);
  assert.equal(unions.reduce((n, u) => n + u.branches.length, 0), EXPECTED_BRANCHES);
  const untagged = unions.flatMap((u) => u.branches.filter((b) => typeof b.literal !== 'string').map((b) => `${u.name} branch ${b.name}`));
  assert.deepEqual(untagged, []);
});

test('the generated types (in memory) give every union branch its wire const as its tag literal', async () => {
  const problems = tagMismatches(await generate.generateTypesSource(), loadUnions());
  assert.deepEqual(problems, [], problems.join('\n'));
});

test('the committed types file gives every union branch its wire const as its tag literal', () => {
  const problems = tagMismatches(readFileSync(join(ROOT, SPEC_KIT_FILES.types), 'utf8'), loadUnions());
  assert.deepEqual(problems, [], problems.join('\n'));
});

test('the comparison reports exactly the branch whose tag is its schema name, and nothing for a correct text', () => {
  const [union] = loadUnions();
  assert.ok(union && union.branches.length > 1, 'a union with at least two branches');
  const [wrong] = union.branches;
  assert.deepEqual(tagMismatches(typesText(union, (b) => b.literal), [union]), []);
  assert.deepEqual(tagMismatches(typesText(union, (b) => (b === wrong ? b.name : b.literal)), [union]), [
    `${union.name} branch ${wrong.name} property ${union.property}: expected ${JSON.stringify(wrong.literal)}, found ${JSON.stringify(wrong.name)}`,
  ]);
});
