#!/usr/bin/env node
// Vendor the BUILT @ocelle/tokens, @ocelle/styles and @ocelle/elements packages from ocelle-components (#8; #50 swaps
// them for the npm packages once they are published). Exactly what npm would ship: each package's `pnpm pack` tarball,
// unpacked into vendor/ocelle/<dir>/ with the published layout.
//
//   pnpm vendor:ocelle --commit <sha>            clone, build with upstream's own toolchain, pack, unpack, record
//   pnpm vendor:ocelle --commit <sha> --check    the same rebuild, compared with vendor/ocelle; writes nothing
//   pnpm vendor:check                            --check of the commit VENDOR.json records (the `vendor` gate)
//   options: --repo <https url> (default upstream), --work <dir> (scratch, outside the repository), --keep
//
// The toolchain is upstream's own: Node and pnpm at the exact versions in its package.json `engines`. Node comes from
// nodejs.org and must match SHASUMS256.txt; pnpm is its registry executable package (@pnpm/exe.<platform>), checked
// against the registry's sha512 and run with no install script. Both must be at least 14 days old (pnpm-workspace.yaml minimumReleaseAge).
// Upstream's install runs with `--frozen-lockfile` under its own pnpm-workspace.yaml policy, never relaxed. The only
// change to a packed file is a `workspace:` range, rewritten to the vendored version and recorded in VENDOR.json
// (`pnpm pack` normally does it already; the record says who did).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { VENDOR_DIR, VENDOR_FILE, hashTree } from './integrity.mjs';

export const DEFAULT_REPO = 'https://github.com/Ocelle-HQ/ocelle-components';
/** Upstream directory under packages/ → vendored directory name, in build (dependency) order. */
export const PACKAGES = [
  { dir: 'tokens', name: '@ocelle/tokens' },
  { dir: 'styles', name: '@ocelle/styles' },
  { dir: 'elements', name: '@ocelle/elements' },
];
const MIN_AGE_DAYS = 14;
const DEP_SECTIONS = ['dependencies', 'peerDependencies', 'optionalDependencies', 'devDependencies'];
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function parseArgs(argv, repoRoot = ROOT) {
  const opts = { repo: DEFAULT_REPO, check: false, keep: false, commit: null, work: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const next = () => {
      const v = argv[(i += 1)];
      if (v === undefined || v.startsWith('--')) throw new Error(`${a} needs a value`);
      return v;
    };
    if (a === '--commit') opts.commit = next();
    else if (a === '--repo') opts.repo = next();
    else if (a === '--work') opts.work = resolve(next());
    else if (a === '--check') opts.check = true;
    else if (a === '--keep') opts.keep = true;
    else if (a === '--') continue;
    else throw new Error(`unknown argument ${a}`);
  }
  if (opts.commit === null && !opts.check) throw new Error('--commit <hex sha> is required (only --check may omit it)');
  if (opts.commit !== null && !/^[0-9a-f]{7,40}$/.test(opts.commit)) throw new Error('--commit must be a hex sha');
  if (!/^https:\/\/[^\s]+$/.test(opts.repo)) throw new Error('--repo must be an https URL');
  if (opts.work) {
    const rel = relative(repoRoot, opts.work);
    if (rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))) throw new Error('--work must be outside the repository');
  }
  return opts;
}

/** The commit to build: --commit, or for --check without it, the commit VENDOR.json records. */
export function commitFor(opts, committed) {
  if (opts.commit) return opts.commit;
  const c = committed?.source?.commit;
  if (typeof c !== 'string' || !/^[0-9a-f]{40}$/.test(c)) throw new Error('VENDOR.json records no commit');
  return c;
}

/** Days between an ISO date and `now`. */
export function ageDays(iso, now = Date.now()) {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) throw new Error(`not a date: ${iso}`);
  return (now - t) / 86_400_000;
}

export function requireAge(what, iso, now = Date.now()) {
  const days = ageDays(iso, now);
  if (days < MIN_AGE_DAYS) throw new Error(`${what} was released ${days.toFixed(1)} days ago; the minimum release age is ${MIN_AGE_DAYS} days`);
}

/** The sha256 line for `file` in a SHASUMS256.txt body. */
export function shasumFor(shasums, file) {
  for (const line of shasums.split('\n')) {
    const m = /^([0-9a-f]{64})\s+(\S+)$/.exec(line.trim());
    if (m && m[2] === file) return m[1];
  }
  throw new Error(`${file} is not listed in SHASUMS256.txt`);
}

export const integrity = (buf) => `sha512-${createHash('sha512').update(buf).digest('base64')}`;
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/**
 * Read an npm package tarball (gzip + ustar, as `pnpm pack` writes it). Returns { 'rel/path': Buffer } for the files
 * under `package/`. Anything else (a link, a device, a path outside `package/`, `..`) throws.
 */
export function readPackageTarball(gz) {
  const buf = gunzipSync(gz);
  const files = {};
  let paxPath = null;
  const str = (b) => b.toString('utf8').replace(/\0.*$/s, '');
  for (let off = 0; off + 512 <= buf.length;) {
    const header = buf.subarray(off, off + 512);
    if (header.every((b) => b === 0)) break;
    const size = parseInt(str(header.subarray(124, 136)).trim() || '0', 8);
    const type = String.fromCharCode(header[156] || 48);
    const prefix = str(header.subarray(345, 500));
    let name = str(header.subarray(0, 100));
    if (prefix) name = `${prefix}/${name}`;
    const body = buf.subarray(off + 512, off + 512 + size);
    off += 512 + Math.ceil(size / 512) * 512;
    if (type === 'x') {
      const m = /\d+ path=([^\n]*)\n/.exec(body.toString('utf8'));
      paxPath = m ? m[1] : null;
      continue;
    }
    if (paxPath) {
      name = paxPath;
      paxPath = null;
    }
    if (type === '5') continue;
    if (type !== '0') throw new Error(`tarball entry ${name} is not a regular file (type ${type})`);
    const parts = name.split('/');
    if (parts[0] !== 'package' || parts.length < 2 || parts.some((p) => p === '' || p === '.' || p === '..')) {
      throw new Error(`tarball entry ${name} is outside package/`);
    }
    const rel = parts.slice(1).join('/');
    if (files[rel]) throw new Error(`tarball entry ${name} appears twice`);
    files[rel] = Buffer.from(body);
  }
  if (!files['package.json']) throw new Error('tarball has no package/package.json');
  return files;
}

/**
 * Compare a package's source manifest with its packed manifest. Only `workspace:` ranges may differ, and each must end
 * up as the vendored version of the package it names. Returns { text, rewrites }: `text` is the packed package.json
 * with any remaining `workspace:` range rewritten (byte-identical when `pnpm pack` already did it).
 */
export function resolveWorkspaceRanges(sourceJson, packedText, versions) {
  const packed = JSON.parse(packedText);
  let text = packedText;
  const rewrites = [];
  for (const section of DEP_SECTIONS) {
    const src = sourceJson[section] ?? {};
    const out = packed[section] ?? {};
    const names = new Set([...Object.keys(src), ...Object.keys(out)]);
    for (const dep of [...names].sort()) {
      const from = src[dep];
      const got = out[dep];
      if (typeof from === 'string' && from.startsWith('workspace:')) {
        if (!(dep in versions)) throw new Error(`${section}.${dep}: ${from} names a package that is not vendored`);
        const to = versions[dep];
        if (got === to) {
          rewrites.push({ field: `${section}.${dep}`, from, to, by: 'pnpm pack' });
        } else if (got === from) {
          const needle = `${JSON.stringify(dep)}: ${JSON.stringify(from)}`;
          if (text.split(needle).length !== 2) throw new Error(`${section}.${dep}: cannot locate ${from} exactly once`);
          text = text.replace(needle, `${JSON.stringify(dep)}: ${JSON.stringify(to)}`);
          rewrites.push({ field: `${section}.${dep}`, from, to, by: 'vendor:ocelle' });
        } else {
          throw new Error(`${section}.${dep}: packed ${got} is neither ${from} nor the vendored version ${to}`);
        }
      } else if (from !== got && section !== 'devDependencies') {
        throw new Error(`${section}.${dep}: packed ${got} differs from source ${from}`);
      }
    }
  }
  if (/"workspace:/.test(text)) throw new Error('a workspace: range is left in the packed package.json');
  return { text, rewrites };
}

function run(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
}

async function fetchBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GET ${url}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

function nodePlatform() {
  const os = { linux: 'linux', darwin: 'darwin' }[process.platform];
  const arch = { x64: 'x64', arm64: 'arm64' }[process.arch];
  if (!os || !arch) throw new Error(`unsupported platform ${process.platform}-${process.arch}`);
  return `${os}-${arch}`;
}

async function setupNode(version, work) {
  const index = JSON.parse((await fetchBuffer('https://nodejs.org/dist/index.json')).toString('utf8'));
  const rel = index.find((r) => r.version === `v${version}`);
  if (!rel) throw new Error(`Node ${version} is not a nodejs.org release`);
  requireAge(`Node ${version}`, rel.date);
  const base = `https://nodejs.org/dist/v${version}`;
  const shasums = await fetchBuffer(`${base}/SHASUMS256.txt`);
  const file = `node-v${version}-${nodePlatform()}.tar.gz`;
  const tarball = await fetchBuffer(`${base}/${file}`);
  const expected = shasumFor(shasums.toString('utf8'), file);
  if (sha256(tarball) !== expected) throw new Error(`${file}: sha256 does not match SHASUMS256.txt`);
  const dir = join(work, 'node');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(work, file), tarball);
  run('tar', ['xzf', join(work, file), '-C', dir, '--strip-components=1']);
  const bin = join(dir, 'bin');
  const got = run(join(bin, 'node'), ['-v']).trim();
  if (got !== `v${version}`) throw new Error(`node reports ${got}, expected v${version}`);
  return { bin, record: { version, released: rel.date, shasums256: sha256(shasums), source: `${base}/SHASUMS256.txt` } };
}

async function registryVersion(name, version) {
  const meta = JSON.parse((await fetchBuffer(`https://registry.npmjs.org/${name.replace('/', '%2f')}`)).toString('utf8'));
  const v = meta.versions?.[version];
  if (!v) throw new Error(`${name}@${version} is not on the registry`);
  requireAge(`${name}@${version}`, meta.time?.[version]);
  const tgz = await fetchBuffer(v.dist.tarball);
  if (integrity(tgz) !== v.dist.integrity) throw new Error(`${name}@${version}: tarball sha512 does not match the registry`);
  return { tgz, record: { name, version, released: meta.time[version], integrity: v.dist.integrity } };
}

// pnpm 12 is a native executable: the `pnpm` package only wraps the `@pnpm/exe.<target>` package that carries it, and
// its install script (which we never run) would link that binary. So both are fetched and checked, and the binary from
// the exe package runs directly.
async function setupPnpm(version, work) {
  const wrapper = await registryVersion('pnpm', version);
  const exe = await registryVersion(`@pnpm/exe.${nodePlatform()}`, version);
  const dir = join(work, 'pnpm-exe');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(work, 'pnpm-exe.tgz'), exe.tgz);
  run('tar', ['xzf', join(work, 'pnpm-exe.tgz'), '-C', dir, '--strip-components=1']);
  const shimDir = join(work, 'bin');
  mkdirSync(shimDir, { recursive: true });
  writeFileSync(join(shimDir, 'pnpm'), `#!/bin/sh\nexec "${join(dir, 'pnpm')}" "$@"\n`, { mode: 0o755 });
  return { bin: shimDir, record: { version, released: wrapper.record.released, integrity: wrapper.record.integrity, executable: exe.record } };
}

async function build(opts) {
  const work = opts.work ?? mkdtempSync(join(tmpdir(), 'vendor-ocelle-'));
  mkdirSync(work, { recursive: true });
  const src = join(work, 'src');
  try {
    if (existsSync(src)) rmSync(src, { recursive: true, force: true });
    run('git', ['clone', '--quiet', '--no-checkout', opts.repo, src]);
    run('git', ['-c', 'advice.detachedHead=false', 'checkout', '--quiet', opts.commit], { cwd: src });
    const commit = run('git', ['rev-parse', 'HEAD'], { cwd: src }).trim();
    const committed = run('git', ['show', '-s', '--format=%cI', 'HEAD'], { cwd: src }).trim();
    const upstream = JSON.parse(readFileSync(join(src, 'package.json'), 'utf8'));
    const nodeVersion = upstream.engines?.node;
    const pnpmVersion = upstream.engines?.pnpm;
    if (!/^\d+\.\d+\.\d+$/.test(nodeVersion ?? '') || !/^\d+\.\d+\.\d+$/.test(pnpmVersion ?? '')) {
      throw new Error('upstream package.json engines.node and engines.pnpm must be exact versions');
    }
    const node = await setupNode(nodeVersion, work);
    const pnpm = await setupPnpm(pnpmVersion, work);
    const env = { ...process.env, PATH: `${pnpm.bin}:${node.bin}:${process.env.PATH}`, CI: 'true' };
    for (const k of Object.keys(env)) if (/^(npm|pnpm)_config_/i.test(k)) delete env[k];
    const pnpmRun = (args, cwd = src) => run('pnpm', args, { cwd, env, stdio: ['ignore', 'inherit', 'inherit'] });
    const reported = run('pnpm', ['-v'], { cwd: src, env }).trim();
    if (reported !== pnpmVersion) throw new Error(`pnpm reports ${reported}, expected ${pnpmVersion}`);
    pnpmRun(['install', '--frozen-lockfile']);
    const versions = {};
    for (const p of PACKAGES) {
      const json = JSON.parse(readFileSync(join(src, 'packages', p.dir, 'package.json'), 'utf8'));
      if (json.name !== p.name) throw new Error(`packages/${p.dir} is ${json.name}, expected ${p.name}`);
      versions[p.name] = json.version;
    }
    const tarballs = join(work, 'tarballs');
    rmSync(tarballs, { recursive: true, force: true });
    mkdirSync(tarballs, { recursive: true });
    const staged = join(work, 'staged');
    rmSync(staged, { recursive: true, force: true });
    const packages = {};
    for (const p of PACKAGES) {
      const pkgDir = join(src, 'packages', p.dir);
      pnpmRun(['run', 'build'], pkgDir);
    }
    for (const p of PACKAGES) {
      const pkgDir = join(src, 'packages', p.dir);
      pnpmRun(['pack', '--pack-destination', tarballs], pkgDir);
      const file = `${p.name.replace(/^@/, '').replace('/', '-')}-${versions[p.name]}.tgz`;
      const tgz = readFileSync(join(tarballs, file));
      const entries = readPackageTarball(tgz);
      const source = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
      const { text, rewrites } = resolveWorkspaceRanges(source, entries['package.json'].toString('utf8'), versions);
      entries['package.json'] = Buffer.from(text, 'utf8');
      for (const [rel, body] of Object.entries(entries)) {
        const abs = join(staged, p.dir, rel);
        mkdirSync(dirname(abs), { recursive: true });
        writeFileSync(abs, body);
      }
      packages[p.dir] = {
        name: p.name,
        version: versions[p.name],
        tarball: { file, sha512: integrity(tgz) },
        rewrites,
      };
    }
    const files = hashTree(staged, PACKAGES.map((p) => p.dir));
    const manifest = {
      schema: 1,
      note: 'Generated by `pnpm vendor:ocelle`; do not edit. The vendored files must match these hashes (hygiene gate, rule vendor-integrity). See docs/ci.md, "Vendored packages".',
      source: { repository: opts.repo, commit, committed, licence: 'Apache-2.0' },
      toolchain: {
        node: node.record,
        pnpm: pnpm.record,
        commands: ['pnpm install --frozen-lockfile', ...PACKAGES.map((p) => `pnpm run build (packages/${p.dir})`), ...PACKAGES.map((p) => `pnpm pack (packages/${p.dir})`)],
      },
      packages,
      files,
    };
    return { work, staged, manifest };
  } catch (err) {
    if (!opts.keep && !opts.work) rmSync(work, { recursive: true, force: true });
    throw err;
  }
}

/** Differences between a rebuilt manifest and the committed one, ignoring toolchain fields that depend on the host. */
export function compareManifests(rebuilt, committed) {
  const diffs = [];
  if (rebuilt.source.commit !== committed?.source?.commit) diffs.push(`commit ${committed?.source?.commit} → ${rebuilt.source.commit}`);
  for (const [dir, p] of Object.entries(rebuilt.packages)) {
    const c = committed?.packages?.[dir];
    if (!c) diffs.push(`package ${dir} is not vendored`);
    else if (c.tarball?.sha512 !== p.tarball.sha512) diffs.push(`${dir}: tarball sha512 differs`);
    else if (JSON.stringify(c.rewrites) !== JSON.stringify(p.rewrites)) diffs.push(`${dir}: rewrites differ`);
  }
  const a = rebuilt.files;
  const b = committed?.files ?? {};
  for (const f of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[f] !== b[f]) diffs.push(`${f}: ${b[f] ? (a[f] ? 'differs' : 'not in the rebuild') : 'not vendored'}`);
  }
  return diffs;
}

async function main(argv) {
  const opts = parseArgs(argv);
  const committed = opts.check ? JSON.parse(readFileSync(join(ROOT, VENDOR_FILE), 'utf8')) : null;
  if (opts.check) opts.commit = commitFor(opts, committed);
  const { work, staged, manifest } = await build(opts);
  try {
    if (opts.check) {
      const diffs = compareManifests(manifest, committed);
      const tree = hashTree(join(ROOT, VENDOR_DIR), PACKAGES.map((p) => p.dir));
      if (JSON.stringify(tree) !== JSON.stringify(manifest.files)) diffs.push('vendor/ocelle differs from the rebuild');
      for (const d of diffs) console.log(`vendor:ocelle: ${d}`);
      console.log(diffs.length === 0 ? 'vendor:ocelle: the rebuild matches vendor/ocelle' : `vendor:ocelle: ${diffs.length} difference(s)`);
      return diffs.length === 0 ? 0 : 1;
    }
    mkdirSync(join(ROOT, VENDOR_DIR), { recursive: true });
    for (const p of PACKAGES) {
      rmSync(join(ROOT, VENDOR_DIR, p.dir), { recursive: true, force: true });
      cpSync(join(staged, p.dir), join(ROOT, VENDOR_DIR, p.dir), { recursive: true });
    }
    writeFileSync(join(ROOT, VENDOR_FILE), `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`vendor:ocelle: vendored ${PACKAGES.map((p) => p.name).join(', ')} at ${manifest.source.commit}`);
    for (const [dir, p] of Object.entries(manifest.packages)) {
      for (const r of p.rewrites) console.log(`vendor:ocelle: ${dir}: ${r.field} ${r.from} → ${r.to} (${r.by})`);
    }
    return 0;
  } finally {
    if (!opts.keep && !opts.work) rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (err) => {
    console.error(`vendor:ocelle: ${err.message}`);
    process.exitCode = 2;
  });
}
