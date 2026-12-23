#!/usr/bin/env node
// Locked fetch of a few PUBLIC root devDependencies, for CI jobs that must run without the private registry
// credential (class A in docs/ci.md). Node built-ins only.
//
//   node .github/scripts/locked-fetch.mjs <name>... [--root <dir>] [--now <iso>]
//
// For each named root devDependency it takes the exact version from pnpm-lock.yaml, walks that version's dependency
// closure from the lockfile `snapshots`, and for every package in the closure:
//   - refuses anything that is not a plain registry.npmjs.org package (any explicit tarball, any @spec-kitty/* scope),
//   - refuses a closure that needs two versions of one name (it installs flat),
//   - reads the registry metadata and refuses a version younger than pnpm-workspace.yaml `minimumReleaseAge` (the same
//     age policy pnpm enforces; 14 days) unless .github/security-age-exceptions.json (under --root) has a valid,
//     unexpired npm entry for that exact name and version (scripts/supply-chain/exceptions.mjs, the same offline rule
//     the hygiene gate runs; an invalid file or entry grants nothing), or one whose published integrity differs from
//     the lockfile,
//   - downloads the tarball, checks its bytes against the lockfile sha512 integrity, and extracts it to
//     node_modules/<name>.
// Nothing is resolved: what runs is exactly what the lockfile pins, with the same integrity and age checks pnpm makes.
// It never runs lifecycle scripts. It is not a substitute for `pnpm install`: jobs that install never call it.
//
// Exit codes: 0 installed, 1 refused (policy or integrity), 2 usage, an existing pnpm node_modules, or a network error.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { validateEntries } from '../../scripts/supply-chain/exceptions.mjs';

const REGISTRY = 'https://registry.npmjs.org';
const EXCEPTIONS = '.github/security-age-exceptions.json';
const DAY_MINUTES = 24 * 60;

export class Refusal extends Error {}
export class UsageError extends Error {}

/** Strip the peer suffix pnpm appends to a resolved version: `16.0.3(@types/x@1.0.0)` -> `16.0.3`. */
export const bareVersion = (v) => String(v).replace(/\(.*$/, '').trim();

const unquote = (s) => s.trim().replace(/^'(.*)'$/, '$1').replace(/^"(.*)"$/, '$1');

/**
 * Minimal pnpm-lock.yaml v9 reader for the three sections this script needs. pnpm writes the file in one fixed shape
 * (two-space indent, one key per line), so a line reader is enough and no YAML package is needed.
 * `rootDev` keeps the full snapshot version (with any peer suffix); `packages` keys use the bare version.
 * @returns {{rootDev: Map<string,string>, packages: Map<string,{integrity?: string, tarball?: string}>,
 *            snapshots: Map<string, Map<string,string>>}}
 */
export function parseLockfile(text) {
  if (!/^lockfileVersion: '9\.\d+'/m.test(text)) throw new Refusal('pnpm-lock.yaml is not lockfile version 9');
  const rootDev = new Map();
  const packages = new Map();
  const snapshots = new Map();
  let section = '';
  let importer = '';
  let group = '';
  let pending = '';
  let key = '';
  let sub = '';
  for (const line of text.split('\n')) {
    if (/^\S/.test(line)) {
      section = line.replace(/:.*$/, '');
      continue;
    }
    if (section === 'importers') {
      let m;
      if ((m = /^ {2}(\S.*):$/.exec(line))) importer = unquote(m[1]);
      else if ((m = /^ {4}(\w+):$/.exec(line))) group = m[1];
      else if (importer === '.' && group === 'devDependencies') {
        if ((m = /^ {6}(\S.*):$/.exec(line))) pending = unquote(m[1]);
        else if ((m = /^ {8}version: (.+)$/.exec(line)) && pending) rootDev.set(pending, unquote(m[1]));
      }
    } else if (section === 'packages') {
      let m;
      if ((m = /^ {2}(\S.*):$/.exec(line))) key = unquote(m[1]);
      else if ((m = /^ {4}resolution: \{(.*)\}$/.exec(line)) && key) {
        const fields = Object.fromEntries(m[1].split(/,\s*/).map((f) => {
          const at = f.indexOf(':');
          return [f.slice(0, at).trim(), unquote(f.slice(at + 1))];
        }));
        packages.set(key, { integrity: fields.integrity, tarball: fields.tarball });
      }
    } else if (section === 'snapshots') {
      let m;
      if ((m = /^ {2}(\S.*?):( \{\})?$/.exec(line))) {
        key = unquote(m[1]);
        snapshots.set(key, new Map());
        sub = '';
      } else if ((m = /^ {4}(\w+):$/.exec(line))) sub = m[1];
      else if ((m = /^ {6}(\S.*): (.+)$/.exec(line)) && sub === 'dependencies' && key) {
        snapshots.get(key).set(unquote(m[1]), unquote(m[2]));
      }
    }
  }
  return { rootDev, packages, snapshots };
}

const splitKey = (key) => {
  const at = key.lastIndexOf('@');
  return { name: key.slice(0, at), version: key.slice(at + 1) };
};

/** The flat closure {name -> version} of the named root devDependencies. Throws Refusal on any policy breach. */
export function closure(lock, names) {
  const out = new Map();
  const queue = names.map((n) => {
    if (!lock.rootDev.has(n)) throw new Refusal(`${n} is not a root devDependency in pnpm-lock.yaml`);
    return `${n}@${lock.rootDev.get(n)}`;
  });
  const seen = new Set();
  while (queue.length) {
    const snapKey = queue.shift();
    if (seen.has(snapKey)) continue;
    seen.add(snapKey);
    const { name, version: full } = splitKey(snapKey.replace(/\(.*$/, ''));
    const version = bareVersion(full);
    if (name.startsWith('@spec-kitty/')) throw new Refusal(`${name} is on the private registry; it cannot be fetched here`);
    if (out.has(name) && out.get(name) !== version) {
      throw new Refusal(`${name} is needed at ${out.get(name)} and ${version}; a flat install cannot hold both`);
    }
    const pkg = lock.packages.get(`${name}@${version}`);
    if (!pkg?.integrity?.startsWith('sha512-')) throw new Refusal(`${name}@${version} has no sha512 integrity in pnpm-lock.yaml`);
    if (pkg.tarball) throw new Refusal(`${name}@${version} resolves to an explicit tarball, not the public registry`);
    out.set(name, version);
    const snap = lock.snapshots.get(snapKey);
    if (!snap) throw new Refusal(`${snapKey} has no snapshots entry in pnpm-lock.yaml`);
    for (const [dep, v] of snap) queue.push(`${dep}@${v}`);
  }
  return out;
}

/** pnpm-workspace.yaml `minimumReleaseAge` in minutes; the policy is mandatory here, so a missing value refuses. */
export function minimumReleaseAge(workspaceText) {
  const m = /^minimumReleaseAge:\s*(\d+)\s*$/m.exec(workspaceText);
  if (!m) throw new Refusal('pnpm-workspace.yaml sets no minimumReleaseAge; refusing to fetch without the age policy');
  return Number(m[1]);
}

/**
 * Age and integrity policy against one registry packument. Returns the tarball URL. `excepted` is the set of
 * `name@version` (registry name, bare version) that valid, unexpired security age exceptions allow to be younger.
 */
export function checkPackument(name, version, packument, lockIntegrity, minMinutes, now, excepted = new Set()) {
  const meta = packument?.versions?.[version];
  if (!meta) throw new Refusal(`${name}@${version} is not on ${REGISTRY}`);
  if (meta.dist?.integrity !== lockIntegrity) throw new Refusal(`${name}@${version}: registry integrity differs from pnpm-lock.yaml`);
  const published = Date.parse(packument.time?.[version] ?? '');
  if (!Number.isFinite(published)) throw new Refusal(`${name}@${version}: registry gives no publish time`);
  const ageMinutes = (now - published) / 60000;
  if (ageMinutes < minMinutes && !excepted.has(`${name}@${version}`)) {
    throw new Refusal(`${name}@${version} is ${(ageMinutes / DAY_MINUTES).toFixed(1)} days old; minimumReleaseAge is ${minMinutes / DAY_MINUTES} days`);
  }
  if (!String(meta.dist?.tarball ?? '').startsWith(`${REGISTRY}/`)) throw new Refusal(`${name}@${version}: tarball is not on ${REGISTRY}`);
  return meta.dist.tarball;
}

export const sri = (buf) => `sha512-${createHash('sha512').update(buf).digest('base64')}`;

async function get(url, as) {
  const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`GET ${url}: HTTP ${res.status}`);
  return as === 'json' ? res.json() : Buffer.from(await res.arrayBuffer());
}

/**
 * The security age exceptions under `root` (research R-07): the `name@version` of every npm entry that passes
 * `validateEntries` at `now`, and why each other npm entry, or the file itself, grants nothing.
 */
export function readExceptions(root, now) {
  const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null);
  const file = read(EXCEPTIONS);
  const result = validateEntries(file, { pnpmLock: read('pnpm-lock.yaml'), cargoLock: read('Cargo.lock') }, now);
  const excepted = new Set(result.valid.filter((e) => e.ecosystem === 'npm').map((e) => `${e.package}@${e.version}`));
  const problems = new Map();
  for (const f of result.findings) {
    if (f.entry === null) {
      if (file !== null) problems.set('*', `${EXCEPTIONS} grants nothing: ${f.message}`);
    } else if (f.entry.startsWith('npm:')) {
      const key = f.entry.slice(4);
      problems.set(key, `${problems.has(key) ? `${problems.get(key)}; ` : `its security age exception is not valid: `}${f.message.slice(f.entry.length + 2)}`);
    }
  }
  return { excepted, problems };
}

async function install(root, name, version, integrity, minMinutes, now, exceptions) {
  const { excepted, problems } = exceptions;
  let tarball;
  try {
    tarball = checkPackument(name, version, await get(`${REGISTRY}/${name.replace('/', '%2f')}`, 'json'), integrity, minMinutes, now, excepted);
  } catch (err) {
    const why = problems.get(`${name}@${version}`) ?? problems.get('*');
    if (err instanceof Refusal && why && / days old; /.test(err.message)) throw new Refusal(`${err.message} (${why})`);
    throw err;
  }
  const bytes = await get(tarball, 'buffer');
  if (sri(bytes) !== integrity) throw new Refusal(`${name}@${version}: downloaded bytes do not match the lockfile integrity`);
  const dir = join(root, 'node_modules', name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const r = spawnSync('tar', ['-xzf', '-', '--strip-components=1', '--no-same-owner', '-C', dir], { input: bytes });
  if (r.status !== 0) throw new Error(`${name}@${version}: tar exited ${r.status}: ${String(r.stderr).trim()}`);
}

/** Command line. Fails closed: an unknown option, a missing value or an unparseable --now is a UsageError. */
export function parseArgs(argv) {
  const opts = { names: [], root: process.cwd(), now: Date.now() };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const value = () => {
      const v = argv[(i += 1)];
      if (v === undefined || v.startsWith('--')) throw new UsageError(`${a} needs a value`);
      return v;
    };
    if (a === '--root') opts.root = resolve(value());
    else if (a === '--now') {
      const raw = value();
      opts.now = Date.parse(raw);
      if (!Number.isFinite(opts.now)) throw new UsageError(`--now ${JSON.stringify(raw)} is not a date`);
    } else if (a.startsWith('--')) throw new UsageError(`unknown option ${a}`);
    else opts.names.push(a);
  }
  if (opts.names.length === 0) throw new UsageError('no package named');
  return opts;
}

async function main(argv) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    process.stderr.write(`locked-fetch: ${err.message}\nusage: locked-fetch.mjs <name>... [--root <dir>] [--now <iso date>]\n`);
    return 2;
  }
  const { names, root, now } = opts;
  // A pnpm-installed tree is never taken as verified and never mixed with fetched packages: refuse.
  if (existsSync(join(root, 'node_modules', '.modules.yaml'))) {
    process.stderr.write('locked-fetch: refuses to write into a node_modules made by pnpm install; remove it, or use that install instead of this script\n');
    return 2;
  }
  try {
    const lock = parseLockfile(readFileSync(join(root, 'pnpm-lock.yaml'), 'utf8'));
    const minMinutes = minimumReleaseAge(readFileSync(join(root, 'pnpm-workspace.yaml'), 'utf8'));
    const set = closure(lock, names);
    const exceptions = readExceptions(root, now);
    await Promise.all([...set].map(([name, version]) =>
      install(root, name, version, lock.packages.get(`${name}@${version}`).integrity, minMinutes, now, exceptions)));
    // Name every exception the closure used; an excepted version that is old enough anyway needs none, but is named
    // too, since its entry is in force.
    const used = [...set].map(([n, v]) => `${n}@${v}`).filter((id) => exceptions.excepted.has(id));
    const note = used.length ? `; security age exception${used.length > 1 ? 's' : ''} for ${used.join(', ')}` : '';
    process.stdout.write(`locked-fetch: ${[...set].map(([n, v]) => `${n}@${v}`).join(', ')} (integrity and ${minMinutes / DAY_MINUTES}-day age verified${note})\n`);
    return 0;
  } catch (err) {
    process.stderr.write(`locked-fetch: ${err instanceof Refusal ? 'refused' : 'error'}: ${err.message}\n`);
    return err instanceof Refusal ? 1 : 2;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) process.exitCode = await main(process.argv.slice(2));
