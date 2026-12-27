// The vendored ocelle-components packages (#8) must be byte-for-byte what VENDOR.json records: any hand edit, any extra
// file and any missing file is a `vendor-integrity` finding, and so is a malformed provenance file. These tests build a
// throwaway vendor tree, so they need no install and never touch the real vendor/ocelle.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { VENDOR_DIR, VENDOR_FILE, checkVendor, hashTree } from './integrity.mjs';

const sha256 = (s) => createHash('sha256').update(s).digest('hex');

const TREE = {
  'tokens/package.json': '{"name":"@ocelle/tokens","version":"0.0.0"}\n',
  'tokens/dist/tokens.css': ':root { --x: 1px; }\n',
  'elements/package.json': '{"name":"@ocelle/elements","version":"0.0.0","peerDependencies":{"@ocelle/tokens":"0.0.0"}}\n',
  'elements/dist/index.js': 'export {};\n',
};

function provenance(tree = TREE) {
  return {
    schema: 1,
    source: { repository: 'https://github.com/Ocelle-HQ/ocelle-components', commit: 'ca11119496b44d252a480d4ce4416746692b18ce', licence: 'Apache-2.0' },
    toolchain: { node: { version: '26.13.0' }, pnpm: { version: '12.16.1' } },
    packages: {
      tokens: { name: '@ocelle/tokens', version: '0.0.0', tarball: { sha512: 'x' }, rewrites: [] },
      elements: {
        name: '@ocelle/elements', version: '0.0.0', tarball: { sha512: 'y' },
        rewrites: [{ field: 'peerDependencies.@ocelle/tokens', from: 'workspace:0.0.0', to: '0.0.0', by: 'pnpm pack' }],
      },
    },
    files: Object.fromEntries(Object.entries(tree).map(([p, c]) => [p, sha256(c)]).sort(([a], [b]) => (a < b ? -1 : 1))),
  };
}

function fixture({ tree = TREE, manifest = provenance(), extra = {} } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'vendor-integrity-'));
  for (const [p, c] of Object.entries({ ...tree, ...extra })) {
    const abs = join(root, VENDOR_DIR, p);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, c);
  }
  if (manifest !== null) {
    mkdirSync(join(root, VENDOR_DIR), { recursive: true });
    writeFileSync(join(root, VENDOR_FILE), typeof manifest === 'string' ? manifest : `${JSON.stringify(manifest, null, 2)}\n`);
  }
  const files = [...Object.keys({ ...tree, ...extra }).map((p) => `${VENDOR_DIR}/${p}`), ...(manifest === null ? [] : [VENDOR_FILE])];
  return { root, files, done: () => rmSync(root, { recursive: true, force: true }) };
}

const rules = (findings) => findings.map((f) => f.rule);
const messages = (findings) => findings.map((f) => f.message).join('\n');

test('vendor integrity: a tree that matches VENDOR.json is clean', () => {
  const fx = fixture();
  try {
    assert.deepEqual(checkVendor(fx.root, fx.files), []);
  } finally {
    fx.done();
  }
});

test('vendor integrity: a hand edit to a vendored file is reported with its path', () => {
  const fx = fixture({ tree: { ...TREE, 'tokens/dist/tokens.css': ':root { --x: 2px; }\n' }, manifest: provenance() });
  try {
    const f = checkVendor(fx.root, fx.files);
    assert.deepEqual(rules(f), ['vendor-integrity']);
    assert.equal(f[0].file, `${VENDOR_DIR}/tokens/dist/tokens.css`);
    assert.match(f[0].message, /sha256 differs/);
  } finally {
    fx.done();
  }
});

test('vendor integrity: an extra file is reported, untracked or not', () => {
  const fx = fixture({ extra: { 'elements/dist/added.js': 'export const added = 1;\n' } });
  try {
    const f = checkVendor(fx.root, fx.files);
    assert.deepEqual(rules(f), ['vendor-integrity']);
    assert.equal(f[0].file, `${VENDOR_DIR}/elements/dist/added.js`);
    assert.match(f[0].message, /not recorded/);
  } finally {
    fx.done();
  }
});

test('vendor integrity: a missing file is reported', () => {
  const tree = { ...TREE };
  delete tree['elements/dist/index.js'];
  const fx = fixture({ tree, manifest: provenance(TREE) });
  try {
    const f = checkVendor(fx.root, fx.files);
    assert.deepEqual(rules(f), ['vendor-integrity']);
    assert.equal(f[0].file, `${VENDOR_DIR}/elements/dist/index.js`);
    assert.match(f[0].message, /missing/);
  } finally {
    fx.done();
  }
});

test('vendor integrity: a file listed by git but deleted from disk is missing, not clean', () => {
  const fx = fixture();
  try {
    rmSync(join(fx.root, VENDOR_DIR, 'tokens/dist/tokens.css'));
    const f = checkVendor(fx.root, fx.files);
    assert.deepEqual(rules(f), ['vendor-integrity']);
    assert.match(messages(f), /missing/);
  } finally {
    fx.done();
  }
});

test('vendor integrity: a recorded hash that does not match the file is reported', () => {
  // A hand edit of both a file and its recorded hash passes this offline check by construction; the reproducible
  // `pnpm vendor:ocelle --check` rebuild catches that (docs/ci.md, "Vendored packages").
  const m = provenance();
  m.files['tokens/package.json'] = sha256('something else');
  const fx = fixture({ manifest: m });
  try {
    assert.deepEqual(rules(checkVendor(fx.root, fx.files)), ['vendor-integrity']);
  } finally {
    fx.done();
  }
});

test('vendor integrity: a missing or malformed VENDOR.json fails closed', () => {
  for (const manifest of [null, '{ not json', JSON.stringify({ schema: 1 }), JSON.stringify({ ...provenance(), source: { repository: 'x', commit: 'abc' } })]) {
    const fx = fixture({ manifest });
    try {
      const f = checkVendor(fx.root, fx.files);
      assert.ok(f.length > 0, `manifest ${String(manifest).slice(0, 40)} must fail`);
      assert.ok(rules(f).every((r) => r === 'vendor-integrity'));
    } finally {
      fx.done();
    }
  }
});

test('vendor integrity: an unsafe recorded path fails closed', () => {
  for (const bad of ['../outside.txt', '/etc/passwd', 'tokens/../../x', 'stray.txt']) {
    const m = provenance();
    m.files[bad] = sha256('x');
    const fx = fixture({ manifest: m });
    try {
      assert.match(messages(checkVendor(fx.root, fx.files)), /unsafe|not inside a vendored package/, bad);
    } finally {
      fx.done();
    }
  }
});

test('vendor integrity: a symlink in the vendor tree is rejected', () => {
  const fx = fixture();
  try {
    symlinkSync('index.js', join(fx.root, VENDOR_DIR, 'elements/dist/link.js'));
    const f = checkVendor(fx.root, [...fx.files, `${VENDOR_DIR}/elements/dist/link.js`]);
    assert.match(messages(f), /not recorded|regular file/);
  } finally {
    fx.done();
  }
});

test('vendor integrity: hashTree records every regular file, sorted, with POSIX paths', () => {
  const fx = fixture();
  try {
    assert.deepEqual(hashTree(join(fx.root, VENDOR_DIR), ['tokens', 'elements']), provenance().files);
  } finally {
    fx.done();
  }
});
