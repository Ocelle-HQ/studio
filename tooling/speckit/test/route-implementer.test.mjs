// The one place the implementer profile is chosen (ocelle-run step 4). #52 replaces the rule with stack routing
// (rust-randy, lit-lilly, svelte-sven); until then every phase goes to implementer-ivan.
// Run: node --test tooling/speckit/test/route-implementer.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const route = (...args) => JSON.parse(execFileSync('node', [join(root, 'tooling/speckit/bin/route-implementer.mjs'), ...args], { cwd: root, encoding: 'utf8' }));

test('every phase routes to implementer-ivan for now, and the profile exists', () => {
  for (const phase of ['1', '2', '7']) {
    const r = route(phase);
    assert.equal(r.profile, 'implementer-ivan');
    assert.equal(r.phase, phase);
    assert.ok(existsSync(join(root, '.claude/agents', `${r.profile}.md`)));
  }
});

test('a phase that is not a positive integer is a usage error', () => {
  assert.throws(() => route('x'), (e) => e.status === 2);
  assert.throws(() => route(), (e) => e.status === 2);
});
