#!/usr/bin/env node
// The supply-chain gate and the exception helpers (specs/003-security-age-exceptions, contracts/cli.md § check.mjs,
// research R-04 to R-08, R-11, R-12, R-14, R-15). Node built-ins only: it runs before any install.
//
//   node scripts/supply-chain/check.mjs [--now <RFC 3339>]           validateEntries only (no network)
//   node scripts/supply-chain/check.mjs --online [--now <RFC 3339>]  the supply-chain gate
//   node scripts/supply-chain/check.mjs add <npm|cargo> <package> <version> <advisory> --reason <text> [--now ...]
//   node scripts/supply-chain/check.mjs add-linked <npm|cargo> <package> <version> --parent <package>@<version> --reason <text> [--now ...]
//   node scripts/supply-chain/check.mjs prune [--now ...]
//
// --online: (1) lists every entry in $GITHUB_STEP_SUMMARY and as one ::warning each, before any check (R-15); (2)
// validateEntries, as the offline form (the workspace checks belong to the hygiene gate); (3) with zero entries no OSV
// or npm registry call ("0 entries (no advisory lookup)"), otherwise per entry the live OSV record, the registry
// publish time and the necessity rule at the entry's `added` date (R-04, R-11, R-12); differences of the live record
// that still support the entry are printed, not failed (spec gate, "Q6 Pass, show the change"); (4) the Cargo age
// check of every registry crate in Cargo.lock, in every state (R-05). Every check runs and every result is printed.
//
// Exit codes: 0 pass; 1 a rule refused; 2 could not verify (network or service error, malformed answer, the 90 s
// deadline), usage error or unexpected error. When both happen, 2: the run could not verify everything.
// The helpers write pnpm-workspace.yaml only through editExclusions (R-08) and write nothing when they refuse.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  compareSemver, effectiveExpiry, exclusionItems, isExactVersion, lockfileClosure, parseSemver, patchedDefect, rangeIntervals,
  satisfies, validateEntries,
} from './exceptions.mjs';
import {
  DEADLINE_MESSAGE, Unverifiable, createPool, fetchAdvisory, fetchIndex, fetchPackument, queryAdvisories,
} from './osv.mjs';
import { EditRefusal, editExclusions } from './workspace.mjs';

const EXCEPTIONS = '.github/security-age-exceptions.json';
const WORKSPACE = 'pnpm-workspace.yaml';
const DAY_MS = 24 * 60 * 60 * 1000;
const AGE_MS = 14 * DAY_MS;
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const UTC_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const OSV_ECOSYSTEM = { npm: 'npm', cargo: 'crates.io' };
const CRATES_IO_SOURCES = new Set(['registry+https://github.com/rust-lang/crates.io-index', 'sparse+https://index.crates.io/']);

class UsageError extends Error {}
/** A helper refused (exit 1). */
class Refusal extends Error {}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isString = (v) => typeof v === 'string';
const utc = (ms) => new Date(ms).toISOString().replace(/\.000Z$/, 'Z');
const utcDate = (ms) => new Date(ms).toISOString().slice(0, 10);
const idOf = (e) => `${e.ecosystem}:${e.package}@${e.version}`;

// ---------------------------------------------------------------------------------------------------------------
// Command line

const COMMANDS = new Set(['add', 'add-linked', 'prune']);

function parseArgs(argv) {
  const rest = [...argv];
  const opts = { command: COMMANDS.has(rest[0]) ? rest.shift() : 'check', online: false, now: null, reason: null, parent: null, positional: [] };
  const value = (flag) => {
    const v = rest.shift();
    if (v === undefined || v.startsWith('--')) throw new UsageError(`${flag} needs a value`);
    return v;
  };
  while (rest.length) {
    const a = rest.shift();
    if (a === '--online' && opts.command === 'check') opts.online = true;
    else if (a === '--now') {
      const v = value(a);
      if (!RFC3339.test(v) || !Number.isFinite(Date.parse(v))) throw new UsageError(`--now ${JSON.stringify(v)} is not an RFC 3339 timestamp`);
      opts.now = Date.parse(v);
    } else if (a === '--reason' && opts.command.startsWith('add')) opts.reason = value(a);
    else if (a === '--parent' && opts.command === 'add-linked') opts.parent = value(a);
    else if (a.startsWith('--')) throw new UsageError(`unknown option ${a}`);
    else opts.positional.push(a);
  }
  const want = { check: 0, prune: 0, add: 4, 'add-linked': 3 }[opts.command];
  if (opts.positional.length !== want) throw new UsageError(`${opts.command} takes ${want} argument(s), got ${opts.positional.length}`);
  if (opts.command.startsWith('add')) {
    const [eco, pkg, version] = opts.positional;
    if (!Object.hasOwn(OSV_ECOSYSTEM, eco)) throw new UsageError(`ecosystem ${JSON.stringify(eco)} is not npm or cargo`);
    if (!isExactVersion(version)) throw new UsageError(`${pkg}@${version}: not one exact semver version`);
    if (!isString(opts.reason) || opts.reason.length < 20) throw new UsageError('--reason needs at least 20 characters');
    if (opts.command === 'add-linked') {
      const at = isString(opts.parent) ? opts.parent.indexOf('@', 1) : -1;
      if (at < 0 || !isExactVersion(opts.parent.slice(at + 1))) throw new UsageError('--parent must be <package>@<exact version>');
    }
  }
  return opts;
}

function readText(root, rel) {
  const p = join(root, rel);
  return existsSync(p) ? readFileSync(p, 'utf8') : null;
}

const lockfilesOf = (root) => ({ pnpmLock: readText(root, 'pnpm-lock.yaml'), cargoLock: readText(root, 'Cargo.lock') });

// ---------------------------------------------------------------------------------------------------------------
// Registry data: one shape for npm packuments and crates index files

/**
 * {found, versions: [{version, time, published (ms), yanked, deps: [[name, requirement]]}]}, read once per run per
 * package through `cache`.
 */
function registry(ctx, ecosystem, name) {
  const key = `${ecosystem}:${name}`;
  if (!ctx.cache.has(key)) {
    const load = async () => {
      if (ecosystem === 'npm') {
        const p = await fetchPackument(ctx.pool, name);
        if (p === null) return { found: false, versions: [] };
        return {
          found: true,
          versions: Object.entries(p.versions).map(([version, manifest]) => ({
            version,
            time: p.time[version],
            published: Date.parse(p.time[version]),
            yanked: false,
            deps: ['peerDependencies', 'optionalDependencies', 'dependencies']
              .flatMap((k) => (isObject(manifest?.[k]) ? Object.entries(manifest[k]) : [])),
          })),
        };
      }
      const lines = await fetchIndex(ctx.pool, name);
      if (lines === null) return { found: false, versions: [] };
      return {
        found: true,
        versions: lines.map((l) => ({
          version: l.vers,
          time: l.pubtime,
          published: isString(l.pubtime) ? Date.parse(l.pubtime) : Number.NaN,
          yanked: l.yanked === true,
          deps: (Array.isArray(l.deps) ? l.deps : []).filter((d) => isObject(d) && d.kind !== 'dev')
            .map((d) => [isString(d.package) ? d.package : d.name, d.req]),
        })),
      };
    };
    ctx.cache.set(key, load());
  }
  return ctx.cache.get(key);
}

const isRelease = (v) => {
  const p = parseSemver(v);
  return p !== null && p.prerelease.length === 0;
};

/** Same compatible line (research R-11): same major for 1.x and up, same major and minor for 0.x. */
function sameLine(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return false;
  return pb.major >= 1 ? pa.major === pb.major : pa.major === 0 && pa.minor === pb.minor;
}

/** Versions that were releases, not yanked, and at least 14 days old at `added` (00:00 UTC). */
const oldAt = (versions, added) => {
  const cutoff = Date.parse(`${added}T00:00:00Z`) - AGE_MS;
  return versions.filter((v) => isRelease(v.version) && !v.yanked && Number.isFinite(v.published) && v.published <= cutoff);
};

/** "fix available" (research R-11): a patched release at least 14 days old at `added` on the same line, or null. */
function fixAvailable(entryVersion, added, versions, affected) {
  for (const v of oldAt(versions, added)) {
    if (!sameLine(v.version, entryVersion) || compareSemver(v.version, entryVersion) === 0) continue;
    if (patchedDefect(v.version, affected) === null) return `${v.version} (published ${v.time}) is a patched version at least 14 days old at the added date ${added}, on the same line`;
  }
  return null;
}

/** "not required" (research R-12): null when the linked entry is necessary, else the reason. */
function notRequired(entry, parentInfo, childVersions, ecosystem) {
  const parentVersion = parentInfo.versions.find((v) => v.version === entry.parent.version);
  const parentId = `${entry.parent.package}@${entry.parent.version}`;
  if (!parentVersion) return `the registry has no ${parentId}`;
  const reqs = parentVersion.deps.filter(([name]) => name === entry.package).map(([, req]) => req);
  if (reqs.length === 0) return `not a direct dependency of ${parentId}`;
  for (const req of reqs) {
    for (const v of oldAt(childVersions, entry.added)) {
      let ok;
      try {
        ok = satisfies(v.version, req, ecosystem);
      } catch {
        return `unsupported requirement ${JSON.stringify(req)} in ${parentId}`;
      }
      if (ok) return `${v.version} (published ${v.time}) satisfied ${parentId}'s requirement ${JSON.stringify(req)} and was at least 14 days old at the added date ${entry.added}`;
    }
    try {
      satisfies(entry.version, req, ecosystem);
    } catch {
      return `unsupported requirement ${JSON.stringify(req)} in ${parentId}`;
    }
  }
  return null;
}

/** The OSV affected blocks of one package, in the evidence form. */
const blocksFor = (record, ecosystem, name) => (Array.isArray(record?.affected) ? record.affected : [])
  .filter((b) => b.package.ecosystem === OSV_ECOSYSTEM[ecosystem] && b.package.name === name)
  .map((b) => ({
    package: { ecosystem: b.package.ecosystem, name: b.package.name },
    ranges: (b.ranges ?? []).map((r) => ({ type: r.type, events: r.events })),
    ...(Array.isArray(b.versions) ? { versions: b.versions } : {}),
  }));

function patchedOver(version, affected) {
  try {
    return patchedDefect(version, affected);
  } catch {
    return 'unsupported range';
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The gate: listing, offline validation, online checks, Cargo age check

const escapeData = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const cell = (s) => String(s).replace(/[|\r\n]/g, ' ');

/** Research R-15: the summary table and one ::warning per entry, when the file parses. */
function listEntries(file, summaryPath, out) {
  let doc;
  try {
    doc = JSON.parse(file ?? '');
  } catch {
    return;
  }
  if (!isObject(doc) || !Array.isArray(doc.entries)) return;
  const entries = doc.entries;
  const rows = entries.map((e) => {
    const o = isObject(e) ? e : {};
    const expiry = isObject(e) ? effectiveExpiry(e, entries) : Number.NaN;
    return [String(o.kind ?? '?'), `${o.ecosystem ?? '?'}:${o.package ?? '?'}@${o.version ?? '?'}`, String(o.advisory ?? '?'), Number.isFinite(expiry) ? utc(expiry) : 'unknown'];
  });
  for (const [kind, id, adv, expiry] of rows) {
    out(`::warning title=security age exception::${escapeData(kind)} ${escapeData(id)} ${escapeData(adv)} expires ${expiry}`);
  }
  if (summaryPath) {
    const body = rows.length
      ? ['| Kind | Entry | Advisory | Effective expiry |', '|---|---|---|---|', ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n')
      : '0 entries';
    appendFileSync(summaryPath, `### Security age exceptions\n\n${body}\n\n`);
  }
}

/** The result collector of one run: refusals (exit 1) and checks that could not run (exit 2). */
function results(out) {
  let code = 0;
  let deadline = false;
  return {
    refuse(message) {
      out(`supply-chain: ${message}`);
      code = Math.max(code, 1);
    },
    info(message) {
      out(`supply-chain: ${message}`);
    },
    unverifiable(subject, err) {
      if (!(err instanceof Unverifiable)) throw err;
      code = 2;
      if (err.message === DEADLINE_MESSAGE) {
        if (!deadline) out(DEADLINE_MESSAGE);
        deadline = true;
      } else out(`supply-chain: ${subject}: could not verify: ${err.message}`);
    },
    get code() {
      return code;
    },
  };
}

/** Run `fn` and record an Unverifiable error against `subject`; every check is independent (no short-circuit). */
async function guarded(r, subject, fn) {
  try {
    await fn();
  } catch (err) {
    r.unverifiable(subject, err);
  }
}

async function checkPublishTime(ctx, r, e) {
  const info = await registry(ctx, e.ecosystem, e.package);
  const v = info.versions.find((x) => x.version === e.version);
  if (!v || !Number.isFinite(v.published)) r.refuse(`${idOf(e)}: publish time mismatch: the registry has no publish time for ${e.version}`);
  else if (v.published !== Date.parse(e.published)) r.refuse(`${idOf(e)}: publish time mismatch: the registry says ${v.time}, the entry ${e.published}`);
}

/** The live OSV record of `osvId`, read once per run through `cache` ({defect, record} as fetchAdvisory). */
function liveAdvisory(ctx, osvId) {
  const key = `osv:${osvId}`;
  if (!ctx.cache.has(key)) ctx.cache.set(key, fetchAdvisory(ctx.pool, osvId));
  return ctx.cache.get(key);
}

async function checkLiveRecord(ctx, r, e) {
  const id = idOf(e);
  const ev = e.evidence;
  const { defect, record } = await liveAdvisory(ctx, ev.osv_id);
  if (defect) {
    const detail = { 'advisory not found': `api.osv.dev has no ${ev.osv_id}`, withdrawn: `${ev.osv_id} was withdrawn ${record?.withdrawn}`,
      'osv id mismatch': `the live id is ${record?.id}, the entry records ${ev.osv_id}` }[defect];
    r.refuse(`${id}: ${defect}: ${detail}`);
    return;
  }
  const live = blocksFor(record, e.ecosystem, e.package);
  const aliases = record.aliases ?? [];
  let supported = true;
  if (live.length === 0) {
    r.refuse(`${id}: not affected: the live record ${record.id} no longer lists ${OSV_ECOSYSTEM[e.ecosystem]} ${e.package}`);
    supported = false;
  } else {
    const patched = patchedOver(e.version, live);
    if (patched) {
      r.refuse(`${id}: ${patched}: the live record ${record.id} does not show ${e.version} as a patched version`);
      supported = false;
    }
  }
  if (e.advisory !== record.id && !aliases.includes(e.advisory)) {
    r.refuse(`${id}: advisory mismatch: ${e.advisory} is neither the live id ${record.id} nor one of its aliases`);
    supported = false;
  }
  // The default sort order (UTF-16 code units of each element as a string), written out (SonarCloud S2871).
  const byString = (x, y) => {
    const a = String(x);
    const b = String(y);
    if (a < b) return -1;
    return a > b ? 1 : 0;
  };
  const sorted = (a) => JSON.stringify([...a].sort(byString));
  const recorded = blocksFor({ affected: ev.affected }, e.ecosystem, e.package);
  const differs = [
    sorted(aliases) !== sorted(ev.aliases) && 'aliases',
    record.modified !== ev.modified && 'modified',
    JSON.stringify(live) !== JSON.stringify(recorded) && 'affected',
  ].filter(Boolean);
  if (differs.length) {
    r.info(`${id}: the live record ${record.id} differs from the recorded evidence in ${differs.join(', ')}${supported ? ' (it still supports the entry: printed, not failed)' : ''}`);
  }
}

/**
 * "fix available" (research R-11) on the recorded evidence and on the live record: either one showing a patched
 * release at least 14 days old at `added`, on the same line, refuses the entry (review R2-05, operator decision (a)).
 * A source under which the entry is not itself a patched version is skipped here: the offline rule reports the
 * recorded evidence, checkLiveRecord the live record. checkLiveRecord also reports a live record that is withdrawn,
 * missing or could not be read (it awaits the same cached read), so this check does not report those again.
 */
async function checkFixAvailable(ctx, r, e) {
  const recorded = blocksFor({ affected: e.evidence.affected }, e.ecosystem, e.package);
  let live = null;
  try {
    const { defect, record } = await liveAdvisory(ctx, e.evidence.osv_id);
    if (!defect) live = { id: record.id, affected: blocksFor(record, e.ecosystem, e.package) };
  } catch (err) {
    if (!(err instanceof Unverifiable)) throw err;
  }
  const sources = [[recorded, '']];
  if (live && live.affected.length > 0) sources.push([live.affected, ` (by the live record ${live.id}; the recorded evidence does not show it)`]);
  const usable = sources.filter(([affected]) => !patchedOver(e.version, affected));
  if (usable.length === 0) return;
  const info = await registry(ctx, e.ecosystem, e.package);
  for (const [affected, by] of usable) {
    const found = fixAvailable(e.version, e.added, info.versions, affected);
    if (found) {
      r.refuse(`${idOf(e)}: fix available: ${found}${by}`);
      return;
    }
  }
}

async function checkNotRequired(ctx, r, e, entries) {
  const parent = entries.find((a) => isObject(a) && a.kind === 'advisory' && a.ecosystem === e.ecosystem
    && a.package === e.parent.package && a.version === e.parent.version);
  if (!parent) return; // "no parent" is the offline rule's finding
  const [parentInfo, childInfo] = await Promise.all([registry(ctx, e.ecosystem, e.parent.package), registry(ctx, e.ecosystem, e.package)]);
  const why = notRequired(e, parentInfo, childInfo.versions, e.ecosystem);
  if (why) r.refuse(`${idOf(e)}: not required: ${why}`);
}

/** Cargo.lock packages with their source. */
function cargoPackages(text) {
  const out = [];
  let cur = null;
  for (const line of text.split('\n')) {
    let m;
    if (/^\[\[package\]\]\s*$/.test(line)) {
      cur = { name: '', version: '', source: null };
      out.push(cur);
    } else if (/^\[/.test(line)) cur = null;
    else if (!cur) continue;
    else if ((m = /^name = "([^"]+)"/.exec(line))) cur.name = m[1];
    else if ((m = /^version = "([^"]+)"/.exec(line))) cur.version = m[1];
    else if ((m = /^source = "([^"]+)"/.exec(line))) cur.source = m[1];
  }
  return out;
}

/** Research R-05: every registry crate at least 14 days old by its index `pubtime`, or a valid cargo entry. */
async function cargoAgeCheck(ctx, r, cargoLock, valid, now) {
  if (cargoLock === null) {
    r.info('cargo: no Cargo.lock, no crate to check');
    return;
  }
  const excepted = new Set(valid.filter((e) => e.ecosystem === 'cargo').map((e) => `${e.package}@${e.version}`));
  const crates = cargoPackages(cargoLock).filter((p) => p.source !== null && /^(registry|sparse)\+/.test(p.source));
  let failed = 0;
  let unverified = 0;
  let exceptions = 0;
  await Promise.all(crates.map((c) => guarded(r, `cargo:${c.name}@${c.version}`, async () => {
    const id = `cargo:${c.name}@${c.version}`;
    // The source check comes first: a crate from another registry is refused without sending its name to crates.io.
    if (!CRATES_IO_SOURCES.has(c.source)) {
      failed += 1;
      r.refuse(`${id}: not in index: source ${c.source} is not crates.io`);
      return;
    }
    const info = await registry(ctx, 'cargo', c.name).catch((err) => {
      if (err instanceof Unverifiable) unverified += 1;
      throw err;
    });
    const v = info.versions.find((x) => x.version === c.version);
    if (!v || !Number.isFinite(v.published)) {
      failed += 1;
      r.refuse(`${id}: not in index: index.crates.io has no ${v ? 'pubtime for' : 'version'} ${c.version}`);
    } else if (now - v.published < AGE_MS) {
      if (excepted.has(`${c.name}@${c.version}`)) exceptions += 1;
      else {
        failed += 1;
        r.refuse(`${id}: too young: published ${v.time}, less than 14 days ago; it needs a valid cargo entry in ${EXCEPTIONS}`);
      }
    }
  })));
  if (failed === 0 && unverified === 0) r.info(`cargo: ${crates.length} crates at least 14 days old${exceptions ? ` or excepted (${exceptions} by a valid entry)` : ''}`);
  else r.info(`cargo: ${crates.length} crates checked, ${failed} refused${unverified ? `, ${unverified} could not be verified` : ''}`);
}

async function runCheck(opts, ctx) {
  const { root, out, now } = ctx;
  const file = readText(root, EXCEPTIONS);
  const locks = lockfilesOf(root);
  const r = results(out);
  if (opts.online) listEntries(file, ctx.summaryPath, out);
  const v = validateEntries(file, locks, now);
  for (const f of v.findings) r.refuse(f.message);
  const fileDefect = v.findings.some((f) => f.entry === null);
  if (!opts.online) {
    if (!v.findings.length) r.info(`${v.entries.length} entries, no offline defect`);
    return r.code;
  }
  if (!fileDefect && v.entries.length === 0) r.info('0 entries (no advisory lookup)');
  const checks = [];
  const unusable = new Set(v.findings.filter((f) => f.code === 'malformed' || f.code === 'version').map((f) => f.entry));
  for (const e of v.entries) {
    // An entry without a readable identity, or with a malformed or inexact one, has its offline finding only.
    if (!isObject(e) || !isString(e.ecosystem) || !isString(e.package) || !isString(e.version) || unusable.has(idOf(e))) continue;
    const id = idOf(e);
    checks.push(guarded(r, id, () => checkPublishTime(ctx, r, e)));
    if (e.kind === 'advisory') {
      checks.push(guarded(r, id, () => checkLiveRecord(ctx, r, e)));
      checks.push(guarded(r, id, () => checkFixAvailable(ctx, r, e)));
    } else {
      checks.push(guarded(r, id, () => checkNotRequired(ctx, r, e, v.entries)));
    }
  }
  checks.push(cargoAgeCheck(ctx, r, locks.cargoLock, v.valid, now));
  await Promise.all(checks);
  if (r.code === 0) r.info(`pass (${v.entries.length} entries)`);
  return r.code;
}

// ---------------------------------------------------------------------------------------------------------------
// Helpers: add, add-linked, prune (research R-08, R-14)

function readDoc(root) {
  const text = readText(root, EXCEPTIONS);
  if (text === null) throw new Refusal(`malformed: ${EXCEPTIONS} is missing`);
  let doc;
  try {
    doc = JSON.parse(text);
  } catch {
    throw new Refusal(`malformed: ${EXCEPTIONS} is not JSON`);
  }
  if (!isObject(doc) || doc.version !== 1 || !Array.isArray(doc.entries)) throw new Refusal(`malformed: ${EXCEPTIONS} is not {"version": 1, "entries": [...]}`);
  return doc;
}

const order = (a, b) => (a.ecosystem < b.ecosystem ? -1 : a.ecosystem > b.ecosystem ? 1 : 0)
  || (a.package < b.package ? -1 : a.package > b.package ? 1 : 0)
  || (isExactVersion(a.version) && isExactVersion(b.version) ? compareSemver(a.version, b.version) : 0);

/**
 * Write the entries (sorted, two-space JSON) and, when the npm entries changed, the exclusion items. The workspace
 * text is computed first: a refusal of editExclusions leaves both files untouched.
 */
function writeEntries(root, entries, npmChanged, out) {
  let workspace = null;
  if (npmChanged) {
    const text = readText(root, WORKSPACE);
    if (text === null) throw new Refusal(`${WORKSPACE} is missing`);
    try {
      workspace = editExclusions(text, exclusionItems(entries));
    } catch (err) {
      if (err instanceof EditRefusal) throw new Refusal(err.message);
      throw err;
    }
  }
  const sorted = [...entries].sort(order);
  writeFileSync(join(root, EXCEPTIONS), `${JSON.stringify({ version: 1, entries: sorted }, null, 2)}\n`);
  if (workspace !== null) {
    writeFileSync(join(root, WORKSPACE), workspace);
    out(`supply-chain: ${WORKSPACE}: minimumReleaseAgeExclude is now ${JSON.stringify(exclusionItems(entries))}`);
  }
}

const sameIdentity = (e, eco, pkg, version) => isObject(e) && e.ecosystem === eco && e.package === pkg && e.version === version;
const timeOf = (v) => (UTC_TIME.test(v.time) ? v.time : utc(v.published));

/** The registry version of a new entry: it must exist and be younger than 14 days. */
async function youngVersion(ctx, eco, pkg, version) {
  const info = await registry(ctx, eco, pkg);
  const v = info.versions.find((x) => x.version === version);
  const id = `${eco}:${pkg}@${version}`;
  if (!v || !Number.isFinite(v.published)) throw new Refusal(`${id}: the registry has no publish time for ${version}`);
  if (ctx.now - v.published >= AGE_MS) throw new Refusal(`${id}: already 14 days old (published ${v.time}): no entry needed`);
  return { info, v };
}

/** The interval of `affected` that makes `version` patched, the closest below it (research R-03). */
function fixesFor(version, affected) {
  let best = null;
  for (const block of affected) {
    for (const range of block.ranges) {
      for (const i of rangeIntervals(range.events)) {
        const bound = i.fixed ?? i.last_affected;
        if (bound === undefined) continue;
        const below = i.fixed !== undefined ? compareSemver(i.fixed, version) <= 0 : compareSemver(i.last_affected, version) < 0;
        if (below && (!best || compareSemver(bound, best.fixed ?? best.last_affected) > 0)) best = i;
      }
    }
  }
  return best;
}

async function add(opts, ctx) {
  const [eco, pkg, version, advisoryId] = opts.positional;
  const id = `${eco}:${pkg}@${version}`;
  const doc = readDoc(ctx.root);
  if (doc.entries.some((e) => sameIdentity(e, eco, pkg, version))) throw new Refusal(`${id}: duplicate: the file already has this entry`);

  const lists = (rec) => rec && blocksFor(rec, eco, pkg).length > 0 && (rec.id === advisoryId || (rec.aliases ?? []).includes(advisoryId));
  const direct = await fetchAdvisory(ctx.pool, advisoryId);
  let record = lists(direct.record) ? direct.record : null;
  if (!record) {
    const found = (await queryAdvisories(ctx.pool, eco, pkg)).filter(lists);
    if (found.length === 0) throw new Refusal(`${id}: not affected: no OSV record for ${advisoryId} lists ${OSV_ECOSYSTEM[eco]} ${pkg}`);
    record = found[0];
  }
  if (record.withdrawn) throw new Refusal(`${id}: withdrawn: ${record.id} was withdrawn ${record.withdrawn}`);
  const affected = blocksFor(record, eco, pkg);
  const patched = patchedOver(version, affected);
  if (patched) throw new Refusal(`${id}: ${patched}: ${version} is not a patched version for ${record.id}`);

  const { info, v } = await youngVersion(ctx, eco, pkg, version);
  const added = utcDate(ctx.now);
  const found = fixAvailable(version, added, info.versions, affected);
  if (found) throw new Refusal(`${id}: fix available: ${found}`);
  const entry = {
    kind: 'advisory', ecosystem: eco, package: pkg, version, advisory: advisoryId, reason: opts.reason, added,
    published: timeOf(v), expires: utc(v.published + AGE_MS),
    fixes: fixesFor(version, affected),
    evidence: { osv_id: record.id, aliases: record.aliases ?? [], modified: record.modified, withdrawn: null, affected },
  };
  writeEntries(ctx.root, [...doc.entries, entry], eco === 'npm', ctx.out);
  ctx.out(`supply-chain: added advisory ${id} (${advisoryId}, OSV ${record.id}), expires ${entry.expires}`);
  return 0;
}

async function addLinked(opts, ctx) {
  const [eco, pkg, version] = opts.positional;
  const at = opts.parent.indexOf('@', 1);
  const parentRef = { package: opts.parent.slice(0, at), version: opts.parent.slice(at + 1) };
  const id = `${eco}:${pkg}@${version}`;
  const doc = readDoc(ctx.root);
  if (doc.entries.some((e) => sameIdentity(e, eco, pkg, version))) throw new Refusal(`${id}: duplicate: the file already has this entry`);
  const parent = doc.entries.find((e) => sameIdentity(e, eco, parentRef.package, parentRef.version) && e.kind === 'advisory');
  if (!parent) throw new Refusal(`${id}: no parent: no advisory entry ${eco}:${opts.parent}`);
  if (!lockfileClosure(lockfilesOf(ctx.root), eco, parentRef.package, parentRef.version).has(`${pkg}@${version}`)) {
    throw new Refusal(`${id}: not in closure: not in the lockfile closure of ${opts.parent}`);
  }
  const { info, v } = await youngVersion(ctx, eco, pkg, version);
  const added = utcDate(ctx.now);
  const entry = {
    kind: 'linked', ecosystem: eco, package: pkg, version, advisory: parent.advisory, reason: opts.reason, added,
    published: timeOf(v), expires: utc(v.published + AGE_MS), parent: parentRef,
  };
  const why = notRequired(entry, await registry(ctx, eco, parentRef.package), info.versions, eco);
  if (why) throw new Refusal(`${id}: not required: ${why}`);
  writeEntries(ctx.root, [...doc.entries, entry], eco === 'npm', ctx.out);
  ctx.out(`supply-chain: added linked ${id} (parent ${opts.parent}, ${parent.advisory}), expires ${entry.expires}`);
  return 0;
}

function prune(ctx) {
  const doc = readDoc(ctx.root);
  const entries = doc.entries;
  const gone = entries.filter((e) => isObject(e) && ctx.now >= effectiveExpiry(e, entries));
  if (gone.length === 0) {
    ctx.out('supply-chain: prune: no entry past its effective expiry');
    return 0;
  }
  const keep = entries.filter((e) => !gone.includes(e));
  writeEntries(ctx.root, keep, gone.some((e) => e.ecosystem === 'npm'), ctx.out);
  for (const e of gone) ctx.out(`supply-chain: prune: removed ${e.kind} ${idOf(e)} (effective expiry ${utc(effectiveExpiry(e, entries))})`);
  return 0;
}

// ---------------------------------------------------------------------------------------------------------------

/**
 * One printed line (review R2-07). Messages embed strings from OSV, the registries and the entries file; a CR or LF
 * in one would start a new line, and a line starting with `::` is a GitHub Actions workflow command (`::error`,
 * `::stop-commands::`). Every line this script prints starts with its own prefix (`supply-chain:` or the listing's
 * `::warning title=security age exception::`), so writing each line with CR and LF shown as the visible `\r` and
 * `\n` leaves no foreign text at a line start. The listing's `::warning` data is already escaped (escapeData).
 */
const oneLine = (s) => String(s).replace(/\r/g, '\\r').replace(/\n/g, '\\n');

/**
 * Run the command `argv`; resolves to the exit code (0 pass, 1 refused, 2 could not verify or usage).
 * deps: {root, fetch, now, stdout, stderr, summaryPath, timers, requestTimeoutMs, deadlineMs}, all optional.
 */
export async function main(argv, deps = {}) {
  const stdout = deps.stdout ?? process.stdout;
  const stderr = deps.stderr ?? process.stderr;
  const out = (line) => stdout.write(`${oneLine(line)}\n`);
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    if (!(err instanceof UsageError)) throw err;
    stderr.write(`supply-chain: usage: ${oneLine(err.message)}\n`);
    return 2;
  }
  const ctx = {
    root: deps.root ?? process.cwd(),
    now: opts.now ?? (deps.now ?? Date.now)(),
    out,
    summaryPath: 'summaryPath' in deps ? deps.summaryPath : process.env.GITHUB_STEP_SUMMARY,
    cache: new Map(),
    pool: null,
  };
  const needsNetwork = opts.online || opts.command === 'add' || opts.command === 'add-linked';
  if (needsNetwork) {
    ctx.pool = createPool({
      fetch: deps.fetch ?? globalThis.fetch,
      ...(deps.timers ? { timers: deps.timers } : {}),
      ...(deps.requestTimeoutMs ? { requestTimeoutMs: deps.requestTimeoutMs } : {}),
      ...(deps.deadlineMs ? { deadlineMs: deps.deadlineMs } : {}),
    });
  }
  try {
    if (opts.command === 'check') return await runCheck(opts, ctx);
    if (opts.command === 'add') return await add(opts, ctx);
    if (opts.command === 'add-linked') return await addLinked(opts, ctx);
    return prune(ctx);
  } catch (err) {
    if (err instanceof Refusal) {
      out(`supply-chain: refused: ${err.message}`);
      return 1;
    }
    if (err instanceof Unverifiable) {
      out(err.message === DEADLINE_MESSAGE ? DEADLINE_MESSAGE : `supply-chain: could not verify: ${err.message}`);
      return 2;
    }
    stderr.write(`supply-chain: unexpected error: ${err?.stack ?? err}\n`);
    return 2;
  } finally {
    ctx.pool?.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
