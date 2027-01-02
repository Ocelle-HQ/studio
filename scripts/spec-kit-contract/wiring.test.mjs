// The Spec Kit scripts are chained into the contract npm scripts in the order research R10 gives (FR-007 to FR-009), so
// CI's contract job (`pnpm contract:check && pnpm test:contract`) runs them with no workflow change. The full R10 form:
// contract:check runs the Spec Kit check, then no-copy, then no-parse (analysis I4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './check.mjs';

const scripts = () => JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts;
const steps = (value) => value.split('&&').map((s) => s.trim());

test('contract:generate runs the vendored generator, then the Spec Kit generator', () => {
  assert.deepEqual(steps(scripts()['contract:generate']), ['node scripts/contract/generate.mjs', 'node scripts/spec-kit-contract/generate.mjs']);
});

test('contract:check runs the vendored check, then the Spec Kit check, no-copy and no-parse', () => {
  assert.deepEqual(steps(scripts()['contract:check']), [
    'node scripts/contract/check.mjs',
    'node scripts/spec-kit-contract/check.mjs',
    'node scripts/spec-kit-contract/no-copy.mjs',
    'node scripts/spec-kit-contract/no-parse.mjs',
  ]);
});

test('test:contract runs the vendored tests and the Spec Kit tests', () => {
  assert.equal(scripts()['test:contract'], 'node --test scripts/contract/*.test.mjs scripts/spec-kit-contract/*.test.mjs');
});
