// Security age exceptions: the offline policy (specs/003-security-age-exceptions, data-model.md).
// Node built-ins only; nothing here imports `yaml`, so the locked fetch and the supply-chain gate can run it before any
// install. `validateEntries` reports every offline defect code of data-model.md § Defects marked V; the workspace
// checks (`exclusion`, `age override`) are in workspace.mjs.

const DAY_MS = 24 * 60 * 60 * 1000;
const EXPIRY_MS = 14 * DAY_MS;

// ---------------------------------------------------------------------------------------------------------------
// Semver (SemVer 2.0 precedence; research R-09)

const NUM = '0|[1-9]\\d*';
const PRE_ID = `(?:${NUM}|\\d*[A-Za-z-][0-9A-Za-z-]*)`;
const EXACT = new RegExp(`^(${NUM})\\.(${NUM})\\.(${NUM})(?:-(${PRE_ID}(?:\\.${PRE_ID})*))?(?:\\+([0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*))?$`);

/** SemVer 2.0 parts of an exact version, or null. */
export function parseSemver(version) {
  if (typeof version !== 'string') return null;
  const m = EXACT.exec(version);
  if (!m) return null;
  return {
    major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]),
    prerelease: m[4] === undefined ? [] : m[4].split('.'),
    build: m[5] === undefined ? [] : m[5].split('.'),
  };
}

/** True for one exact semver version (no range, tag, `||` or `v` prefix). */
export function isExactVersion(version) {
  return parseSemver(version) !== null;
}

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function comparePre(a, b) {
  if (a.length === 0 || b.length === 0) return cmp(b.length, a.length); // a release ranks above its pre-releases
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if (a[i] === undefined) return -1;
    if (b[i] === undefined) return 1;
    const an = /^\d+$/.test(a[i]);
    const bn = /^\d+$/.test(b[i]);
    if (an && bn) {
      const c = cmp(Number(a[i]), Number(b[i]));
      if (c) return c;
    } else if (an !== bn) return an ? -1 : 1;
    else {
      const c = cmp(a[i], b[i]);
      if (c) return c;
    }
  }
  return 0;
}

function compareParsed(a, b) {
  return cmp(a.major, b.major) || cmp(a.minor, b.minor) || cmp(a.patch, b.patch) || comparePre(a.prerelease, b.prerelease);
}

/** SemVer 2.0 precedence: -1, 0 or 1. Build metadata is ignored. Throws on a version that is not exact. */
export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) throw new Error(`not a semver version: ${JSON.stringify(pa ? b : a)}`);
  return compareParsed(pa, pb);
}

// ---------------------------------------------------------------------------------------------------------------
// OSV events and the patched-version rule (spec Context "Patched version", research R-02, R-03)

const EVENT_KINDS = ['introduced', 'fixed', 'last_affected', 'limit'];
const eventKind = (e) => EVENT_KINDS.find((k) => e && typeof e === 'object' && k in e);
const eventVersion = (e) => e[eventKind(e)];
const ZERO = { major: 0, minor: 0, patch: 0, prerelease: [], build: [] };
// `introduced: "0"` is the lowest version; any other event version must be exact semver.
const eventParsed = (e) => (eventKind(e) === 'introduced' && eventVersion(e) === '0' ? ZERO : parseSemver(eventVersion(e)));
const ORDER = { introduced: 0, fixed: 1, last_affected: 1, limit: 2 };

/** OSV range events sorted in semver order (`introduced: "0"` lowest; at one version, `introduced` first). */
export function sortEvents(events) {
  return [...events].sort((a, b) => {
    const pa = eventParsed(a);
    const pb = eventParsed(b);
    if (!pa || !pb) throw new Error('unsupported range: an event version is not semver');
    return compareParsed(pa, pb) || cmp(ORDER[eventKind(a)], ORDER[eventKind(b)]);
  });
}

/** The affected intervals of one range, built from its sorted events. */
export function rangeIntervals(events) {
  const out = [];
  let open = null;
  for (const e of sortEvents(events)) {
    const kind = eventKind(e);
    if (kind === 'introduced') {
      if (!open) open = { introduced: e.introduced };
    } else if ((kind === 'fixed' || kind === 'last_affected') && open) {
      out.push({ ...open, [kind]: e[kind] });
      open = null;
    }
  }
  if (open) out.push(open);
  return out;
}

const atLeast = (v, bound) => bound === '0' || compareSemver(v, bound) >= 0;

function inInterval(version, interval) {
  if (!atLeast(version, interval.introduced)) return false;
  if (interval.fixed !== undefined) return compareSemver(version, interval.fixed) < 0;
  if (interval.last_affected !== undefined) return compareSemver(version, interval.last_affected) <= 0;
  return true;
}

const SUPPORTED_RANGE = new Set(['SEMVER', 'ECOSYSTEM']);

function rangesOf(affected) {
  return affected.flatMap((block) => (Array.isArray(block?.ranges) ? block.ranges : []));
}

function unsupported(affected) {
  return rangesOf(affected).some((r) => !SUPPORTED_RANGE.has(r?.type) || !Array.isArray(r.events)
    || r.events.some((e) => eventKind(e) === undefined || eventKind(e) === 'limit' || !eventParsed(e)));
}

/** null when `version` is a patched version over `affected`, else 'not a fix' or 'unsupported range'. */
export function patchedDefect(version, affected) {
  if (unsupported(affected)) return 'unsupported range';
  const ranges = rangesOf(affected);
  const listed = affected.some((b) => Array.isArray(b?.versions) && b.versions.some((v) => isExactVersion(v) && compareSemver(v, version) === 0));
  if (listed) return 'not a fix';
  if (ranges.some((r) => rangeIntervals(r.events).some((i) => inInterval(version, i)))) return 'not a fix';
  const fixedBehind = ranges.some((r) => r.events.some((e) => (eventKind(e) === 'fixed' && compareSemver(e.fixed, version) <= 0)
    || (eventKind(e) === 'last_affected' && compareSemver(e.last_affected, version) < 0)));
  return fixedBehind ? null : 'not a fix';
}

/** null when `fixes` is an interval of `affected` that patches `version`, else 'fixes mismatch'. */
export function fixesDefect(fixes, version, affected) {
  if (unsupported(affected)) return 'fixes mismatch';
  const same = (i) => i.introduced === fixes.introduced && i.fixed === fixes.fixed && i.last_affected === fixes.last_affected;
  const found = rangesOf(affected).some((r) => rangeIntervals(r.events).some(same));
  if (!found) return 'fixes mismatch';
  if (fixes.fixed !== undefined) return compareSemver(fixes.fixed, version) <= 0 ? null : 'fixes mismatch';
  if (fixes.last_affected !== undefined) return compareSemver(fixes.last_affected, version) < 0 ? null : 'fixes mismatch';
  return 'fixes mismatch';
}

// ---------------------------------------------------------------------------------------------------------------
// Requirement matcher: npm ranges and Cargo requirements (research R-12)

const unsupportedRequirement = (req) => new Error(`unsupported requirement: ${JSON.stringify(req)}`);
const PARTIAL = /^v?(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

/** A partial version: {major, minor, patch} with null for missing or wildcard parts, and its pre-release. */
function partial(text, req) {
  const m = PARTIAL.exec(text);
  if (!m) throw unsupportedRequirement(req);
  const part = (s) => (s === undefined || /^[xX*]$/.test(s) ? null : Number(s));
  const p = { major: part(m[1]), minor: part(m[2]), patch: part(m[3]), pre: m[4] === undefined ? [] : m[4].split('.') };
  if (p.major === null) p.minor = null;
  if (p.minor === null) p.patch = null;
  return p;
}

const ver = (major, minor, patch, prerelease = []) => ({ major, minor, patch, prerelease, build: [] });
const lowerOf = (p) => ver(p.major ?? 0, p.minor ?? 0, p.patch ?? 0, p.patch === null ? [] : p.pre);
// The first version above a partial: 1 -> 2.0.0-0, 1.2 -> 1.3.0-0. Exclusive bounds use the `-0` pre-release.
const nextOf = (p) => (p.minor === null ? ver(p.major + 1, 0, 0, ['0']) : ver(p.major, p.minor + 1, 0, ['0']));

/** Comparators [{op, v}] of one simple requirement: `^1.2`, `~1`, `>=1.0`, `=1.2.3`, `1.x`, `1.2.3`. */
function comparators(token, req, caretDefault) {
  // `\s*(\S.*|<one blank>)$` matches what `\s*(.+)$` matched, without trying every split of the blanks (S8786).
  const m = /^(\^|~>?|>=|<=|>|<|=)?\s*(\S.*|[^\S\n\r\u2028\u2029])$/.exec(token);
  if (!m) throw unsupportedRequirement(req);
  const op = m[1] ?? (caretDefault ? '^' : '');
  const p = partial(m[2], req);
  if (p.major === null) return op === '<' || op === '>' ? [{ op: '<', v: ver(0, 0, 0, ['0']) }] : [];
  const lo = lowerOf(p);
  switch (op) {
    case '':
    case '=':
      return p.patch === null ? [{ op: '>=', v: lo }, { op: '<', v: nextOf(p) }] : [{ op: '=', v: lo }];
    case '>=': return [{ op: '>=', v: lo }];
    case '<': return [{ op: '<', v: p.patch === null ? ver(lo.major, lo.minor, 0, ['0']) : lo }];
    case '>': return p.patch === null ? [{ op: '>=', v: nextOf(p) }] : [{ op: '>', v: lo }];
    case '<=': return p.patch === null ? [{ op: '<', v: nextOf(p) }] : [{ op: '<=', v: lo }];
    case '~':
    case '~>':
      return [{ op: '>=', v: lo }, { op: '<', v: p.minor === null ? ver(p.major + 1, 0, 0, ['0']) : ver(p.major, p.minor + 1, 0, ['0']) }];
    case '^': {
      let upper;
      if (p.major > 0 || p.minor === null) upper = ver(p.major + 1, 0, 0, ['0']);
      else if (p.minor > 0 || p.patch === null) upper = ver(0, p.minor + 1, 0, ['0']);
      else upper = ver(0, 0, p.patch + 1, ['0']);
      return [{ op: '>=', v: lo }, { op: '<', v: upper }];
    }
    default: throw unsupportedRequirement(req);
  }
}

function test1(v, c) {
  const r = compareParsed(v, c.v);
  switch (c.op) {
    case '=': return r === 0;
    case '>': return r > 0;
    case '>=': return r >= 0;
    case '<': return r < 0;
    case '<=': return r <= 0;
    default: return false;
  }
}

/** npm: a pre-release version satisfies a set only when one of its comparators has a pre-release on its tuple. */
function setSatisfied(v, set, npmPre) {
  if (!set.every((c) => test1(v, c))) return false;
  if (!npmPre || v.prerelease.length === 0) return true;
  return set.some((c) => c.v.prerelease.length > 0 && c.v.prerelease[0] !== '0'
    && c.v.major === v.major && c.v.minor === v.minor && c.v.patch === v.patch);
}

function npmSets(req) {
  if (/^[a-z+]+:|:\/\/|^[^\s<>=~^*xX\d|.-]|\//i.test(req.trim()) && !/^[xX*]$/.test(req.trim())) throw unsupportedRequirement(req);
  return req.split('||').map((alt) => {
    const text = alt.trim();
    const hyphen = /^(\S+)\s+-\s+(\S+)$/.exec(text);
    if (hyphen) {
      const lo = partial(hyphen[1], req);
      const hi = partial(hyphen[2], req);
      const set = lo.major === null ? [] : [{ op: '>=', v: lowerOf(lo) }];
      if (hi.major !== null) set.push(hi.patch === null ? { op: '<', v: nextOf(hi) } : { op: '<=', v: lowerOf(hi) });
      return set;
    }
    if (text === '') return [];
    const tokens = text.replace(/(\^|~>?|>=|<=|>|<|=)\s+/g, '$1').split(/\s+/);
    return tokens.flatMap((t) => comparators(t, req, false));
  });
}

function cargoSets(req) {
  if (req.includes('||')) throw unsupportedRequirement(req);
  const parts = req.split(',').map((s) => s.trim());
  if (parts.some((p) => p === '' || /\s/.test(p.replace(/^(\^|~|>=|<=|>|<|=)\s+/, '$1')))) throw unsupportedRequirement(req);
  return [parts.flatMap((p) => comparators(p.replace(/^(\^|~|>=|<=|>|<|=)\s+/, '$1'), req, true))];
}

/** Whether `version` satisfies an npm range or a Cargo requirement; throws "unsupported requirement". */
export function satisfies(version, requirement, ecosystem) {
  if (typeof requirement !== 'string') throw unsupportedRequirement(requirement);
  const v = parseSemver(version);
  if (!v) throw new Error(`not a semver version: ${JSON.stringify(version)}`);
  if (ecosystem === 'npm') return npmSets(requirement).some((set) => setSatisfied(v, set, true));
  if (ecosystem === 'cargo') return cargoSets(requirement).some((set) => setSatisfied(v, set, true));
  throw new Error(`unknown ecosystem ${JSON.stringify(ecosystem)}`);
}

// ---------------------------------------------------------------------------------------------------------------
// Lockfile readers (no YAML or TOML package: both files have one fixed shape)

const unquote = (s) => s.trim().replace(/^'(.*)'$/, '$1').replace(/^"(.*)"$/, '$1');
// `s` cut before its first `at` that has no line terminator after it (`.` stops at \n, \r, U+2028, U+2029): what
// `s.replace(/<at>.*$/, '')` gives, in linear time, since that regex backtracks from every `at` (R5-01, S8786).
function cutBefore(s, at) {
  const last = Math.max(s.lastIndexOf('\n'), s.lastIndexOf('\r'), s.lastIndexOf('\u2028'), s.lastIndexOf('\u2029'));
  const i = s.indexOf(at, last + 1);
  return i < 0 ? s : s.slice(0, i);
}
const bare = (v) => cutBefore(String(v), '(').trim();
const splitKey = (key) => {
  const at = key.indexOf('@', 1);
  return at < 0 ? null : { name: key.slice(0, at), version: key.slice(at + 1) };
};

/** pnpm-lock.yaml v9: the bare `name@version` package keys and the snapshot dependency edges. */
function readPnpmLock(text) {
  const packages = new Set();
  const snapshots = new Map();
  let section = '';
  let key = '';
  let sub = '';
  for (const line of text.split('\n')) {
    if (/^\S/.test(line)) {
      section = cutBefore(line, ':');
      continue;
    }
    let m;
    if (section === 'packages' && (m = /^ {2}(\S.*?):( \{\})?$/.exec(line))) packages.add(unquote(m[1]));
    else if (section === 'snapshots') {
      if ((m = /^ {2}(\S.*?):( \{\})?$/.exec(line))) {
        key = unquote(m[1]);
        snapshots.set(key, []);
        sub = '';
      } else if ((m = /^ {4}(\w+):$/.exec(line))) sub = m[1];
      else if ((m = /^ {6}(\S.*?): (.+)$/.exec(line)) && key && (sub === 'dependencies' || sub === 'optionalDependencies')) {
        snapshots.get(key).push(`${unquote(m[1])}@${unquote(m[2])}`);
      }
    }
  }
  return { packages, snapshots };
}

/** Cargo.lock: packages {name, version, deps (raw strings)}. */
function readCargoLock(text) {
  const out = [];
  let cur = null;
  let inDeps = false;
  for (const line of text.split('\n')) {
    let m;
    if (/^\[\[package\]\]\s*$/.test(line)) {
      cur = { name: '', version: '', deps: [] };
      out.push(cur);
      inDeps = false;
    } else if (/^\[/.test(line)) {
      cur = null;
    } else if (!cur) continue;
    else if (inDeps) {
      if (/^\s*\]/.test(line)) inDeps = false;
      else if ((m = /^\s*"([^"]+)",?\s*$/.exec(line))) cur.deps.push(m[1]);
    } else if ((m = /^name = "([^"]+)"/.exec(line))) cur.name = m[1];
    else if ((m = /^version = "([^"]+)"/.exec(line))) cur.version = m[1];
    else if ((m = /^dependencies = \[(.*)$/.exec(line))) {
      const rest = m[1];
      if (/\]\s*$/.test(rest)) {
        for (const d of rest.matchAll(/"([^"]+)"/g)) cur.deps.push(d[1]);
      } else inDeps = true;
    }
  }
  return out;
}

function npmClosure(lock, parentPkg, parentVersion) {
  const seen = new Set();
  const found = new Set();
  const queue = [...lock.snapshots.keys()].filter((k) => {
    const s = splitKey(bare(k));
    return s && s.name === parentPkg && s.version === parentVersion;
  });
  while (queue.length) {
    const k = queue.shift();
    if (seen.has(k)) continue;
    seen.add(k);
    const s = splitKey(bare(k));
    if (s) found.add(`${s.name}@${s.version}`);
    for (const dep of lock.snapshots.get(k) ?? []) {
      if (lock.snapshots.has(dep)) queue.push(dep);
      else {
        const d = splitKey(bare(dep));
        if (d) found.add(`${d.name}@${d.version}`);
      }
    }
  }
  return found;
}

function cargoClosure(pkgs, parentPkg, parentVersion) {
  const resolve = (dep) => {
    const [name, version] = dep.split(' ');
    const matches = pkgs.filter((p) => p.name === name && (version === undefined || p.version === version));
    return matches.length === 1 ? matches[0] : null;
  };
  const start = pkgs.find((p) => p.name === parentPkg && p.version === parentVersion);
  const found = new Set();
  const queue = start ? [start] : [];
  while (queue.length) {
    const p = queue.shift();
    const id = `${p.name}@${p.version}`;
    if (found.has(id)) continue;
    found.add(id);
    for (const d of p.deps) {
      const r = resolve(d);
      if (r) queue.push(r);
    }
  }
  return found;
}

/** The lockfile closure (`name@version` set) of `pkg@version`: `pnpm-lock.yaml` snapshots (npm) or `Cargo.lock` (cargo). */
export function lockfileClosure(lockfiles, ecosystem, pkg, version) {
  if (ecosystem === 'npm') return typeof lockfiles?.pnpmLock === 'string' ? npmClosure(readPnpmLock(lockfiles.pnpmLock), pkg, version) : new Set();
  if (ecosystem === 'cargo') return typeof lockfiles?.cargoLock === 'string' ? cargoClosure(readCargoLock(lockfiles.cargoLock), pkg, version) : new Set();
  return new Set();
}

// ---------------------------------------------------------------------------------------------------------------
// The file: shape (contracts/security-age-exceptions.schema.json, checked with built-ins) and meaning

const PACKAGE = /^(@[a-z0-9][a-z0-9._~-]*\/)?[a-zA-Z0-9][a-zA-Z0-9._~-]*$/;
const ADVISORY = /^(GHSA(-[23456789cfghjmpqrvwx]{4}){3}|CVE-\d{4}-\d{4,}|RUSTSEC-\d{4}-\d{4})$/;
const OSV_ID = /^[A-Z][A-Z0-9]*-[A-Za-z0-9._-]+$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const UTC_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const COMMON = ['kind', 'ecosystem', 'package', 'version', 'advisory', 'reason', 'added', 'published', 'expires'];
const KEYS = { advisory: [...COMMON, 'fixes', 'evidence'], linked: [...COMMON, 'parent'] };
const OSV_ECOSYSTEM = { npm: 'npm', cargo: 'crates.io' };

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isString = (v) => typeof v === 'string';
const realDate = (s) => {
  const m = DATE.exec(s ?? '');
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toISOString().slice(0, 10) === s;
};
const utcTime = (s) => isString(s) && UTC_TIME.test(s) && Number.isFinite(Date.parse(s));
const timestamp = (s) => isString(s) && RFC3339.test(s) && Number.isFinite(Date.parse(s));
const utcDate = (ms) => new Date(ms).toISOString().slice(0, 10);

/** `ecosystem:package@version` for messages; falls back to the entry's index when the identity is not readable. */
function entryId(e, i) {
  if (isObject(e) && isString(e.ecosystem) && isString(e.package) && isString(e.version)) return `${e.ecosystem}:${e.package}@${e.version}`;
  return `entries[${i}]`;
}

/** Shape problems of one entry (`malformed`); identity fields with their own codes are left to them. */
function shapeProblems(e) {
  if (!isObject(e)) return ['not an object'];
  const problems = [];
  if (e.kind !== 'advisory' && e.kind !== 'linked') return [`kind ${JSON.stringify(e.kind)} is not advisory or linked`];
  for (const k of Object.keys(e)) if (!KEYS[e.kind].includes(k)) problems.push(`unknown field ${k}`);
  for (const k of KEYS[e.kind]) if (!(k in e) && k !== 'advisory') problems.push(`missing field ${k}`);
  if ('ecosystem' in e && !(isString(e.ecosystem) && Object.hasOwn(OSV_ECOSYSTEM, e.ecosystem))) problems.push(`ecosystem ${JSON.stringify(e.ecosystem)} is not npm or cargo`);
  if ('package' in e && (!isString(e.package) || (!e.package.includes('*') && !PACKAGE.test(e.package)))) problems.push('package is not a package name');
  if ('version' in e && !isString(e.version)) problems.push('version is not a string');
  if ('reason' in e && (!isString(e.reason) || e.reason.length < 20)) problems.push('reason is shorter than 20 characters');
  if ('added' in e && !realDate(e.added)) problems.push('added is not a YYYY-MM-DD date');
  if ('published' in e && !utcTime(e.published)) problems.push('published is not an RFC 3339 UTC timestamp');
  if ('expires' in e && !utcTime(e.expires)) problems.push('expires is not an RFC 3339 UTC timestamp');
  if (e.kind === 'advisory') {
    if ('fixes' in e) {
      const f = e.fixes;
      const ok = isObject(f) && isString(f.introduced) && Object.keys(f).every((k) => ['introduced', 'fixed', 'last_affected'].includes(k))
        && (isString(f.fixed) !== isString(f.last_affected)) && (f.fixed === undefined || isString(f.fixed))
        && (f.last_affected === undefined || isString(f.last_affected));
      if (!ok) problems.push('fixes is not {introduced, fixed} or {introduced, last_affected}');
    }
    if ('evidence' in e) problems.push(...evidenceProblems(e.evidence));
  } else if ('parent' in e) {
    const p = e.parent;
    if (!isObject(p) || !isString(p.package) || !isString(p.version) || Object.keys(p).some((k) => k !== 'package' && k !== 'version')) {
      problems.push('parent is not {package, version}');
    }
  }
  return problems;
}

function evidenceProblems(ev) {
  if (!isObject(ev)) return ['evidence is not an object'];
  const problems = [];
  const keys = ['osv_id', 'aliases', 'modified', 'withdrawn', 'affected'];
  for (const k of Object.keys(ev)) if (!keys.includes(k)) problems.push(`unknown field evidence.${k}`);
  for (const k of keys) if (!(k in ev)) problems.push(`missing field evidence.${k}`);
  if ('osv_id' in ev && !(isString(ev.osv_id) && OSV_ID.test(ev.osv_id))) problems.push('evidence.osv_id is not an OSV id');
  if ('aliases' in ev && !(Array.isArray(ev.aliases) && ev.aliases.every(isString))) problems.push('evidence.aliases is not a list of strings');
  if ('modified' in ev && !timestamp(ev.modified)) problems.push('evidence.modified is not an RFC 3339 timestamp');
  if ('withdrawn' in ev && !(ev.withdrawn === null || isString(ev.withdrawn))) problems.push('evidence.withdrawn is not a timestamp or null');
  if ('affected' in ev) {
    const blockOk = (b) => isObject(b) && isObject(b.package) && isString(b.package.ecosystem) && isString(b.package.name)
      && Array.isArray(b.ranges) && b.ranges.every((r) => isObject(r) && isString(r.type) && Array.isArray(r.events) && r.events.length > 0)
      && (b.versions === undefined || (Array.isArray(b.versions) && b.versions.every(isString)));
    if (!(Array.isArray(ev.affected) && ev.affected.every(blockOk))) problems.push('evidence.affected is not a list of OSV affected blocks');
  }
  return problems;
}

/** Effective expiry (ms) of an entry among `entries` (research R-14). */
export function effectiveExpiry(entry, entries) {
  const own = Date.parse(entry.expires);
  if (entry.kind !== 'advisory') return own;
  const children = entries.filter((c) => isObject(c) && c.kind === 'linked' && c.ecosystem === entry.ecosystem
    && isObject(c.parent) && c.parent.package === entry.package && c.parent.version === entry.version);
  return Math.max(own, ...children.map((c) => Date.parse(c.expires)).filter(Number.isFinite));
}

/** The derived pnpm `minimumReleaseAgeExclude` items of the npm entries (data-model § Derived). */
export function exclusionItems(entries) {
  const byName = new Map();
  for (const e of entries) {
    if (!isObject(e) || e.ecosystem !== 'npm' || !isString(e.package) || !isExactVersion(e.version)) continue;
    if (!byName.has(e.package)) byName.set(e.package, new Set());
    byName.get(e.package).add(e.version);
  }
  return [...byName].map(([name, versions]) => `${name}@${[...versions].sort(compareSemver).join('||')}`);
}

const ADVISORY_DETAIL = 'is not a GHSA-xxxx-xxxx-xxxx, CVE-YYYY-NNNN+ or RUSTSEC-YYYY-NNNN id';

/**
 * Offline validation of the exceptions file (data-model.md § Defects, marked V).
 * @param {string|null} file the file's text, or null when it is missing
 * @param {{pnpmLock?: string|null, cargoLock?: string|null}} lockfiles the lockfile texts (null when missing)
 * @param {number} now the clock, in ms
 * @returns {{entries: object[], findings: {code: string, entry: string|null, message: string}[], valid: object[]}}
 *   `valid` holds the entries with no defect; a file-level defect leaves it empty.
 */
export function validateEntries(file, lockfiles, now) {
  const findings = [];
  const fileDefect = (detail) => {
    findings.push({ code: 'malformed', entry: null, message: `malformed: ${detail}` });
    return { entries: [], findings, valid: [] };
  };
  if (file === null) return fileDefect('the exceptions file is missing');
  let doc;
  try {
    doc = JSON.parse(file);
  } catch {
    return fileDefect('the exceptions file is not JSON');
  }
  if (!isObject(doc)) return fileDefect('the exceptions file is not an object');
  const unknown = Object.keys(doc).filter((k) => k !== 'version' && k !== 'entries');
  if (doc.version !== 1) return fileDefect(`version is ${JSON.stringify(doc.version)}, not 1`);
  if (unknown.length) return fileDefect(`unknown field ${unknown.join(', ')}`);
  if (!Array.isArray(doc.entries)) return fileDefect('entries is not a list');

  const entries = doc.entries;
  const pnpm = isString(lockfiles?.pnpmLock) ? readPnpmLock(lockfiles.pnpmLock) : null;
  const cargo = isString(lockfiles?.cargoLock) ? readCargoLock(lockfiles.cargoLock) : null;
  const today = utcDate(now);
  const bad = new Set();
  const report = (i, code, detail) => {
    const id = entryId(entries[i], i);
    bad.add(i);
    findings.push({ code, entry: id, message: `${id}: ${code}${detail ? `: ${detail}` : ''}` });
  };

  // Identity and duplicates.
  const seen = new Map();
  entries.forEach((e, i) => {
    if (!isObject(e) || !isString(e.ecosystem) || !isString(e.package) || !isString(e.version)) return;
    const id = entryId(e, i);
    if (seen.has(id)) {
      report(i, 'duplicate', `entries[${seen.get(id)}] has the same ecosystem, package and version`);
      bad.add(seen.get(id)); // neither copy is granted
    } else seen.set(id, i);
  });

  const advisories = entries.filter((e) => isObject(e) && e.kind === 'advisory');
  entries.forEach((e, i) => {
    const shape = shapeProblems(e);
    if (shape.length) report(i, 'malformed', shape.join('; '));
    if (!isObject(e)) return;
    if (!isString(e.advisory) || !ADVISORY.test(e.advisory)) {
      report(i, 'advisory', `${e.advisory === undefined ? 'missing' : JSON.stringify(e.advisory)} ${ADVISORY_DETAIL}`);
    }
    if (isString(e.version) && !isExactVersion(e.version)) report(i, 'version', `${JSON.stringify(e.version)} is not one exact semver version`);
    if (isString(e.package) && e.package.includes('*')) report(i, 'version', 'the package name has a wildcard');
    if (shape.length) return; // the rest needs a well-formed entry

    const exact = isExactVersion(e.version);
    if (e.kind === 'advisory') {
      const ev = e.evidence;
      const eco = OSV_ECOSYSTEM[e.ecosystem];
      const forPackage = ev.affected.filter((b) => b.package.ecosystem === eco && b.package.name === e.package);
      const others = ev.affected.length - forPackage.length;
      if (forPackage.length === 0 || others > 0) {
        report(i, 'not affected', forPackage.length === 0 ? `the evidence does not list ${eco} ${e.package}` : 'the evidence lists another package');
      }
      if (e.advisory !== ev.osv_id && !ev.aliases.includes(e.advisory)) report(i, 'advisory mismatch', `${e.advisory} is neither ${ev.osv_id} nor one of its aliases`);
      if (ev.withdrawn !== null) report(i, 'withdrawn', `the advisory was withdrawn ${ev.withdrawn}`);
      if (forPackage.length && exact) {
        const patched = patchedDefect(e.version, forPackage);
        if (patched === 'unsupported range') report(i, 'unsupported range', 'a range is not SEMVER/ECOSYSTEM or has a limit event');
        else {
          if (patched) report(i, 'not a fix', `${e.version} is not a patched version for the recorded evidence`);
          if (fixesDefect(e.fixes, e.version, forPackage)) report(i, 'fixes mismatch', 'fixes is not an evidence interval that patches the version');
        }
      }
    }

    const published = Date.parse(e.published);
    const expires = Date.parse(e.expires);
    if (expires !== published + EXPIRY_MS) report(i, 'expiry', 'expires is not published + 14 days');
    if (e.added > today) report(i, 'added date', `added ${e.added} is after today (${today})`);
    if (e.added < utcDate(published)) report(i, 'added date', `added ${e.added} is before the publish date ${utcDate(published)}`);

    let parent = null;
    if (e.kind === 'linked') {
      parent = advisories.find((a) => a.ecosystem === e.ecosystem && a.package === e.parent.package && a.version === e.parent.version) ?? null;
      if (!parent) report(i, 'no parent', `no advisory entry ${e.ecosystem}:${e.parent.package}@${e.parent.version}`);
      else if (parent.advisory !== e.advisory) report(i, 'no parent', `advisory ${e.advisory} differs from the parent's ${parent.advisory}`);
      if (parent && isString(parent.added) && e.added < parent.added) report(i, 'added date', `added ${e.added} is before the parent's ${parent.added}`);
      const inClosure = e.ecosystem === 'npm'
        ? pnpm !== null && npmClosure(pnpm, e.parent.package, e.parent.version).has(`${e.package}@${e.version}`)
        : cargo !== null && cargoClosure(cargo, e.parent.package, e.parent.version).has(`${e.package}@${e.version}`);
      if (!inClosure) report(i, 'not in closure', `not in the lockfile closure of ${e.parent.package}@${e.parent.version}`);
    }

    if (now >= effectiveExpiry(e, entries)) report(i, 'expired', 'remove the entry');

    const locked = e.ecosystem === 'npm'
      ? pnpm !== null && pnpm.packages.has(`${e.package}@${e.version}`)
      : cargo !== null && cargo.some((p) => p.name === e.package && p.version === e.version);
    if (!locked) report(i, 'unused entry', `remove it (not in ${e.ecosystem === 'npm' ? 'pnpm-lock.yaml' : 'Cargo.lock'})`);
  });

  // A linked entry is granted only with a granted parent.
  const valid = entries.filter((e, i) => {
    if (bad.has(i)) return false;
    if (e.kind !== 'linked') return true;
    const pi = entries.findIndex((a) => isObject(a) && a.kind === 'advisory' && a.ecosystem === e.ecosystem
      && a.package === e.parent.package && a.version === e.parent.version);
    return pi >= 0 && !bad.has(pi);
  });
  return { entries, findings, valid };
}
