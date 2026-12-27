// Unit tests for the pure parts of `pnpm vendor:ocelle` (scripts/vendor/ocelle.mjs). The full clone-build-pack run
// needs the network and upstream's toolchain; it is exercised by `pnpm vendor:ocelle --commit <sha> --check`.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { commitFor, compareManifests, integrity, parseArgs, readPackageTarball, requireAge, resolveWorkspaceRanges, shasumFor } from './ocelle.mjs';

const REPO = resolve('/repo-root-for-tests');

function tarEntry(name, body = '', type = '0') {
  const header = Buffer.alloc(512);
  header.write(name, 0, 'utf8');
  header.write('0000644\0', 100);
  header.write(`${Buffer.byteLength(body).toString(8).padStart(11, '0')}\0`, 124);
  header.write(type, 156);
  header.write('ustar\0', 257);
  const data = Buffer.alloc(Math.ceil(Buffer.byteLength(body) / 512) * 512);
  data.write(body);
  return Buffer.concat([header, data]);
}
const tarball = (...entries) => gzipSync(Buffer.concat([...entries, Buffer.alloc(1024)]));

test('vendor:ocelle args: a commit is required and the work directory must be outside the repository', () => {
  assert.throws(() => parseArgs([], REPO), /--commit/);
  assert.throws(() => parseArgs(['--commit', 'not-hex'], REPO), /--commit/);
  assert.throws(() => parseArgs(['--commit', 'ca11119', '--work', `${REPO}/scratch`], REPO), /outside the repository/);
  assert.throws(() => parseArgs(['--commit', 'ca11119', '--work', REPO], REPO), /outside the repository/);
  assert.throws(() => parseArgs(['--commit', 'ca11119', '--repo', 'git@example.invalid:x'], REPO), /https/);
  const o = parseArgs(['--', '--commit', 'ca11119', '--check', '--work', resolve(REPO, '..', 'elsewhere')], REPO);
  assert.equal(o.commit, 'ca11119');
  assert.equal(o.check, true);
});

test('vendor:ocelle args: --check without --commit rebuilds the commit VENDOR.json records', () => {
  const o = parseArgs(['--check'], REPO);
  assert.equal(o.check, true);
  assert.equal(o.commit, null);
  assert.throws(() => parseArgs([], REPO), /--commit/);
  assert.equal(commitFor({ commit: null, check: true }, { source: { commit: 'c'.repeat(40) } }), 'c'.repeat(40));
  assert.equal(commitFor({ commit: 'ca11119', check: true }, { source: { commit: 'c'.repeat(40) } }), 'ca11119');
  assert.throws(() => commitFor({ commit: null, check: true }, { source: {} }), /VENDOR.json records no commit/);
});

test('vendor:ocelle toolchain: a release younger than 14 days is refused', () => {
  const now = Date.parse('2026-12-21T00:00:00Z');
  assert.doesNotThrow(() => requireAge('Node 26.13.0', '2026-10-28', now));
  assert.throws(() => requireAge('pnpm 99.0.0', '2026-12-10T00:00:00Z', now), /minimum release age is 14 days/);
});

test('vendor:ocelle toolchain: SHASUMS256 lookup is exact', () => {
  const body = `${'a'.repeat(64)}  node-v1.0.0-linux-x64.tar.gz\n${'b'.repeat(64)}  node-v1.0.0-linux-x64.tar.xz\n`;
  assert.equal(shasumFor(body, 'node-v1.0.0-linux-x64.tar.gz'), 'a'.repeat(64));
  assert.throws(() => shasumFor(body, 'node-v1.0.0-linux-arm64.tar.gz'), /not listed/);
});

test('vendor:ocelle tarball: regular files under package/ are read', () => {
  const files = readPackageTarball(tarball(tarEntry('package/package.json', '{}'), tarEntry('package/dist/a.js', 'x')));
  assert.deepEqual(Object.keys(files).sort(), ['dist/a.js', 'package.json']);
  assert.equal(files['dist/a.js'].toString(), 'x');
});

test('vendor:ocelle tarball: links, traversal and stray roots are refused', () => {
  assert.throws(() => readPackageTarball(tarball(tarEntry('package/package.json', '{}'), tarEntry('package/l', '', '2'))), /not a regular file/);
  assert.throws(() => readPackageTarball(tarball(tarEntry('package/package.json', '{}'), tarEntry('package/../x', 'x'))), /outside package/);
  assert.throws(() => readPackageTarball(tarball(tarEntry('package/package.json', '{}'), tarEntry('other/x', 'x'))), /outside package/);
  assert.throws(() => readPackageTarball(tarball(tarEntry('package/a.js', 'x'))), /no package\/package.json/);
});

const VERSIONS = { '@ocelle/tokens': '0.0.0', '@ocelle/styles': '0.0.0' };

test('vendor:ocelle rewrites: a range pnpm pack already rewrote is recorded as such, bytes unchanged', () => {
  const packed = '{\n  "name": "@ocelle/styles",\n  "peerDependencies": {\n    "@ocelle/tokens": "0.0.0"\n  }\n}\n';
  const r = resolveWorkspaceRanges({ peerDependencies: { '@ocelle/tokens': 'workspace:0.0.0' } }, packed, VERSIONS);
  assert.equal(r.text, packed);
  assert.deepEqual(r.rewrites, [{ field: 'peerDependencies.@ocelle/tokens', from: 'workspace:0.0.0', to: '0.0.0', by: 'pnpm pack' }]);
});

test('vendor:ocelle rewrites: a range left as workspace: is rewritten to the vendored version and recorded', () => {
  const packed = '{\n  "peerDependencies": {\n    "@ocelle/tokens": "workspace:0.0.0"\n  }\n}\n';
  const r = resolveWorkspaceRanges({ peerDependencies: { '@ocelle/tokens': 'workspace:0.0.0' } }, packed, VERSIONS);
  assert.equal(r.text, packed.replace('workspace:0.0.0', '0.0.0'));
  assert.equal(r.rewrites[0].by, 'vendor:ocelle');
});

test('vendor:ocelle rewrites: anything but a workspace range that differs is refused', () => {
  assert.throws(() => resolveWorkspaceRanges({ dependencies: { lit: '3.3.3' } }, '{"dependencies":{"lit":"3.3.4"}}', VERSIONS), /differs from source/);
  assert.throws(() => resolveWorkspaceRanges({ peerDependencies: { '@ocelle/x': 'workspace:*' } }, '{"peerDependencies":{"@ocelle/x":"1.0.0"}}', VERSIONS), /not vendored/);
  assert.throws(() => resolveWorkspaceRanges({ peerDependencies: { '@ocelle/tokens': 'workspace:0.0.0' } }, '{"peerDependencies":{"@ocelle/tokens":"^0.0.0"}}', VERSIONS), /neither/);
});

test('vendor:ocelle check: identical manifests compare clean, a changed file or tarball does not', () => {
  const m = {
    source: { commit: 'c'.repeat(40) },
    packages: { tokens: { tarball: { sha512: integrity(Buffer.from('t')) }, rewrites: [] } },
    files: { 'tokens/package.json': 'a'.repeat(64) },
  };
  assert.deepEqual(compareManifests(m, structuredClone(m)), []);
  const edited = structuredClone(m);
  edited.files['tokens/package.json'] = 'b'.repeat(64);
  edited.packages.tokens.tarball.sha512 = 'sha512-other';
  assert.equal(compareManifests(m, edited).length, 2);
});
