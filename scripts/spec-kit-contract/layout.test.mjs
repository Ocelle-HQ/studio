// The Spec Kit read model stays out of the vendored spec-kitty tooling (FR-008, research R10 "Layout test"): no path the
// pin, drift or verify-remote code resolves lies under contracts/spec-kit/, the vendored scripts never name it, and the
// Spec Kit generator's own sources and outputs are separate from the vendored ones. LAYOUT.typesDir is shared, as R10
// records: the only use of it in scripts/contract/ is update.mjs's `git status` listing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { LAYOUT, ROOT, UPSTREAM_PATHS } from '../contract/common.mjs';
import { SPEC_KIT_FILES, SPEC_KIT_LAYOUT } from './generate.mjs';

// The trailing `/` matters: `contracts/spec-kit` is a string prefix of `contracts/spec-kitty`.
const SPEC_KIT = 'contracts/spec-kit/';
const under = (path, dir) => `${path.replace(/\/$/, '')}/`.startsWith(dir.endsWith('/') ? dir : `${dir}/`);
const vendoredScripts = () =>
  readdirSync(join(ROOT, 'scripts/contract'))
    .filter((f) => f.endsWith('.mjs') && !f.endsWith('.test.mjs'))
    .map((f) => ({ f, text: readFileSync(join(ROOT, 'scripts/contract', f), 'utf8') }));

// One test: the vendored side is checked first (it holds before this mission too), then the Spec Kit side.
test('the vendored tooling never resolves contracts/spec-kit/, and the Spec Kit sources and outputs stay apart from it', () => {
  // No LAYOUT value and no UPSTREAM_PATHS entry lies under contracts/spec-kit/.
  assert.ok(Object.values(LAYOUT).length > 0 && UPSTREAM_PATHS.length > 0);
  for (const [key, path] of Object.entries(LAYOUT)) assert.ok(!under(path, SPEC_KIT), `LAYOUT.${key} = ${path}`);
  for (const path of UPSTREAM_PATHS) assert.ok(!under(path, SPEC_KIT) && !under(`contracts/${path}`, SPEC_KIT), path);
  // The prefix trap the trailing slash avoids.
  assert.ok(under(LAYOUT.vendor, 'contracts/spec-kitty/') && !under(LAYOUT.vendor, SPEC_KIT));
  // The vendored scripts never name contracts/spec-kit/, and use LAYOUT.typesDir only in update.mjs.
  const scripts = vendoredScripts();
  assert.ok(scripts.length > 0);
  for (const { f, text } of scripts) assert.ok(!text.includes(SPEC_KIT), `scripts/contract/${f} names ${SPEC_KIT}`);
  const users = scripts.filter(({ text }) => text.includes('LAYOUT.typesDir')).map(({ f }) => f);
  assert.deepEqual(users, ['update.mjs']);
  // The Spec Kit sources lie under contracts/spec-kit/ and its outputs are not vendored files.
  assert.deepEqual(Object.keys(SPEC_KIT_LAYOUT).sort(), ['changelog', 'changes', 'contract', 'derivation', 'examples', 'fixtures', 'model', 'openapi', 'provenance', 'schemas']);
  for (const [key, path] of Object.entries(SPEC_KIT_LAYOUT)) assert.ok(under(path, SPEC_KIT), `${key}: ${path}`);
  assert.deepEqual(Object.keys(SPEC_KIT_FILES).sort(), ['bundle', 'changes', 'constants', 'examples', 'fixtures', 'routes', 'types']);
  const vendored = new Set(Object.values(LAYOUT));
  for (const [key, path] of Object.entries(SPEC_KIT_FILES)) {
    assert.ok(!vendored.has(path), `${key}: ${path} is a LAYOUT path`);
    assert.ok(!under(path, LAYOUT.vendor), `${key}: ${path} lies in the vendored tree`);
  }
  // The one accepted overlap (R10): the generated types share LAYOUT.typesDir, under their own file name.
  assert.equal(SPEC_KIT_FILES.types, `${LAYOUT.typesDir}/spec-kit.types.generated.ts`);
});
