// Integrity of the vendored ocelle-components packages (#8, until #50 swaps them for the npm packages).
//
// vendor/ocelle/VENDOR.json records the upstream repository and commit, the build toolchain, each package's `pnpm pack`
// tarball sha512 and the sha256 of every vendored file. checkVendor() compares the tree with that record: a hand edit
// (hash differs), an extra file (not recorded) and a missing file (recorded, absent) are each a `vendor-integrity`
// finding. It needs only node built-ins, so the hygiene gate runs it with no install.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';

export const VENDOR_DIR = 'vendor/ocelle';
export const VENDOR_FILE = `${VENDOR_DIR}/VENDOR.json`;
const RULE = 'vendor-integrity';
const SHA = /^[0-9a-f]{40}$/;
const HEX64 = /^[0-9a-f]{64}$/;
const PKG_DIR = /^[a-z][a-z0-9-]*$/;

const finding = (file, message) => ({ rule: RULE, file, line: 0, message });

export function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

/** Every regular file below `dir`/<pkg> for each pkg, as { 'pkg/rel/path': sha256 }, sorted by path. */
export function hashTree(dir, packages) {
  const out = {};
  const walk = (abs, rel) => {
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      const a = join(abs, entry.name);
      const r = posix.join(rel, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules') walk(a, r);
      } else if (entry.isFile()) out[r] = sha256(readFileSync(a));
      else throw new Error(`${r}: not a regular file`);
    }
  };
  for (const p of packages) walk(join(dir, p), p);
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

function readManifest(root) {
  const abs = join(root, VENDOR_FILE);
  if (!existsSync(abs)) return { error: 'VENDOR.json is missing' };
  let m;
  try {
    m = JSON.parse(readFileSync(abs, 'utf8'));
  } catch {
    return { error: 'VENDOR.json is not valid JSON' };
  }
  const problems = [];
  if (m?.schema !== 1) problems.push('schema must be 1');
  if (typeof m?.source?.repository !== 'string' || !m.source.repository.startsWith('https://')) problems.push('source.repository must be an https URL');
  if (typeof m?.source?.commit !== 'string' || !SHA.test(m.source.commit)) problems.push('source.commit must be a full 40-hex commit');
  if (typeof m?.toolchain?.node?.version !== 'string' || typeof m?.toolchain?.pnpm?.version !== 'string') problems.push('toolchain.node and toolchain.pnpm versions are required');
  const pkgs = m?.packages && typeof m.packages === 'object' ? Object.keys(m.packages) : [];
  if (pkgs.length === 0) problems.push('packages must name at least one package');
  for (const p of pkgs) {
    if (!PKG_DIR.test(p)) problems.push(`package directory ${p} is not a plain name`);
    const e = m.packages[p];
    if (typeof e?.name !== 'string' || typeof e?.version !== 'string' || typeof e?.tarball?.sha512 !== 'string' || !Array.isArray(e?.rewrites)) {
      problems.push(`packages.${p} needs name, version, tarball.sha512 and rewrites`);
    }
  }
  if (!m?.files || typeof m.files !== 'object' || Object.keys(m.files).length === 0) problems.push('files must record at least one file');
  if (problems.length > 0) return { error: `VENDOR.json is malformed: ${problems.join('; ')}` };
  return { manifest: m, packages: pkgs };
}

function safeRecordedPath(p, packages) {
  if (p.startsWith('/') || p.includes('\\') || p.split('/').some((s) => s === '' || s === '.' || s === '..')) return 'unsafe path';
  if (!packages.includes(p.split('/')[0]) || !p.includes('/')) return 'not inside a vendored package';
  return null;
}

/**
 * Compare the vendor tree with VENDOR.json. `files` is the repository's file list (tracked plus untracked, not
 * ignored), as the hygiene scan lists it, so a new untracked file counts as extra and ignored node_modules do not.
 */
export function checkVendor(root, files) {
  const vendored = files.filter((f) => f.startsWith(`${VENDOR_DIR}/`) && f !== VENDOR_FILE);
  const read = readManifest(root);
  if (read.error) return [finding(VENDOR_FILE, `vendor-integrity: ${read.error}`)];
  const { manifest, packages } = read;
  const out = [];
  const recorded = new Map();
  for (const [p, hash] of Object.entries(manifest.files)) {
    const unsafe = safeRecordedPath(p, packages);
    if (unsafe) {
      out.push(finding(VENDOR_FILE, `vendor-integrity: recorded path ${JSON.stringify(p)} is ${unsafe}`));
      continue;
    }
    if (typeof hash !== 'string' || !HEX64.test(hash)) {
      out.push(finding(VENDOR_FILE, `vendor-integrity: recorded hash of ${p} is not a sha256`));
      continue;
    }
    recorded.set(`${VENDOR_DIR}/${p}`, hash);
  }
  for (const f of vendored) {
    if (!recorded.has(f)) out.push(finding(f, 'vendor-integrity: file is not recorded in VENDOR.json (extra file)'));
  }
  const listed = new Set(vendored);
  for (const [f, hash] of recorded) {
    const abs = join(root, f);
    let st = null;
    try {
      st = lstatSync(abs);
    } catch {
      st = null;
    }
    if (!listed.has(f) || st === null) {
      out.push(finding(f, 'vendor-integrity: recorded file is missing'));
    } else if (!st.isFile()) {
      out.push(finding(f, 'vendor-integrity: not a regular file'));
    } else if (sha256(readFileSync(abs)) !== hash) {
      out.push(finding(f, 'vendor-integrity: sha256 differs from VENDOR.json (hand edit?)'));
    }
  }
  // A symlink or other non-regular entry that git lists but VENDOR.json does not record is already "extra"; one that
  // VENDOR.json does record is caught above. Nothing else is read.
  return out;
}
