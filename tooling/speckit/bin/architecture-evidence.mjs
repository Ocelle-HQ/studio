#!/usr/bin/env node
// Architect Andy receipt validator (spec US1, FR-005 to FR-011; plan D1, D2, D3, D6, D11; contracts/cli.md).
//
//   architecture-evidence.mjs required          <feature>
//   architecture-evidence.mjs execution-input   <feature>     architecture-evidence.mjs execution-status <feature>
//   architecture-evidence.mjs phase-input       <feature> N   architecture-evidence.mjs phase-status     <feature> N [--head <sha>]
//   architecture-evidence.mjs landing-input     <feature>     architecture-evidence.mjs landing-status   <feature>
//
// phase-status judges the phase's latest receipt against HEAD, or against the commit --head names (7 to 64 lower-case
// hex that resolves to a commit; plan D6 amendment). It never reads the phase's review round files. --head on any
// other mode, or a value that is not a commit, is a usage error: exit 2, nothing on stdout.
//
// Prints one JSON object on stdout; errors go to stderr as "architecture-evidence: <message>". Exit 0 ok, 2 refused
// (missing, stale, invalid, blocking, usage), 3 stale partial phase round (operator recovery), 4 operator
// architecture decision required. No output ever holds the operator id. tooling/speckit/bin/architecture-check.sh is
// the entry point the flow names; it resolves <feature> from .specify/feature.json.
//
// Provenance: ported from Ocelle-HQ/ocelle-components tooling/speckit/bin/architecture-evidence.mjs at
// 53196e3f0c44a02e12defddb05e8a98fc4751522. Kept: canonical JSON (no duplicate keys), the six-topic inventory, ARCH-NNN
// finding ids, an operator route is always blocking, an unknown topic needs a blocking finding, only committed bytes
// count, gap-free receipt series, content-equal freshness outside review-only paths (and gate-row appends to approvals.md), exact landing base. "The source"
// below is that file and its feature (161 in the source repository) at 53196e3f. Adapted seams (research R-1 to R-4):
//   1. activation: architectureApplies() reads the approved triage record's class in
//      tooling/speckit/governance/classes.json (architecture_review) and the committed architecture_legacy list,
//      failing closed, instead of the source's execution-contract.json marker; it never reads a squad round;
//   2. the execution stage binds input_digest to `evidence.mjs digest tasks` (sha256:<hex>) and is validated here
//      instead of in the source's design-evidence.mjs;
//   3. receipts number per stage (per phase for phases) in their own series; a reviewer-renata round binds a phase
//      receipt by architecture_receipt, and an unbound stale phase receipt stops for the operator (exit 3);
//   4. Studio names; the schema id ocelle-architecture-review/v1 and the reviewer id architect-andy stay.
// Added for Studio: history checks (a receipt or decision record changed or deleted by a later commit, or added
// together with another file), the redaction check, the refusal of `human:` in a receipt, and the operator
// architecture decision records (plan D11). git runs from a fixed system path, as in review-plan.mjs.
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { digest as inputDigest } from '../extensions/squad/scripts/evidence.mjs';
import { classOf, frontmatter } from './review-plan.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const REDACTOR = join(here, 'redact-sandbox-paths.sh');
const SCHEMA = 'ocelle-architecture-review/v1';
const REVIEWER = 'architect-andy';
export const TOPICS = ['boundaries', 'compatibility', 'sequencing', 'graph-and-inventory', 'enforcement', 'integration'];
const FEATURE_RE = /^(specs|ops)\/[0-9]{3,}-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LEGACY_RE = /^specs\/[0-9]{3,}-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SHA_RE = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
const DIGEST_RE = /^sha256:[a-f0-9]{64}$/;
const ID_RE = /^ARCH-[0-9]+$/;
const RECEIPT_KEYS = new Set(['schema', 'reviewer', 'complete', 'stage', 'round', 'phase', 'base', 'head', 'input_digest', 'topics', 'findings']);
const TOPIC_KEYS = new Set(['id', 'assessment', 'evidence', 'finding']);
const FINDING_KEYS = new Set(['id', 'severity', 'route', 'claim', 'evidence', 'remedy']);
const DECISION_HEADER = '| At | Finding | Choice | Operator | HEAD | Note |';
const DECISION_LINE = 'Recorded by tooling/speckit/bin/record-gate.sh';
const KNOWLEDGE_RUNS = 'knowledge/speckit-flows/runs';

/** An error with an exit code (2 refused, 3 stale partial round, 4 operator required). */
class Refusal extends Error {
  constructor(message, code = 2, result = null) {
    super(message);
    this.code = code;
    this.result = result;
  }
}

const check = (condition, message) => { if (!condition) throw new Refusal(message); };
const nonempty = (v) => typeof v === 'string' && v.trim().length > 0;

/** sha256:<hex> of a receipt's committed bytes. */
export const architectureDigest = (bytes) => `sha256:${createHash('sha256').update(bytes).digest('hex')}`;

/** Parses a receipt and refuses noncanonical JSON: re-serialising must give the bytes without insignificant whitespace. */
export function architectureJson(bytes) {
  let value;
  try { value = JSON.parse(bytes); } catch { throw new Refusal('architecture receipt is not JSON'); }
  const compact = bytes.replace(/"(?:\\.|[^"\\])*"|\s+/g, (m) => (m[0] === '"' ? m : ''));
  check(compact === JSON.stringify(value), 'noncanonical architecture JSON or duplicate key');
  return value;
}

/**
 * Validates a receipt's structure against what its file says it is (stage, round, phase). Does not judge
 * freshness. Returns the parsed receipt and its findings by id.
 */
export function architectureReceipt(bytes, expected) {
  const r = architectureJson(bytes);
  check(r !== null && typeof r === 'object' && !Array.isArray(r), 'architecture receipt is not an object');
  for (const k of Object.keys(r)) check(RECEIPT_KEYS.has(k), `architecture receipt has an unknown field '${k}'`);
  check(r.schema === SCHEMA, `architecture receipt schema is not ${SCHEMA}`);
  check(r.reviewer === REVIEWER, `architecture receipt reviewer is not ${REVIEWER}`);
  check(r.complete === true, 'architecture receipt is incomplete (complete is not true)');
  check(r.stage === expected.stage, `architecture receipt stage mismatch: '${r.stage}' in a ${expected.stage} file`);
  check(Number.isSafeInteger(r.round) && r.round === expected.round, `architecture receipt round mismatch: ${r.round} in file ${expected.round}`);
  check(SHA_RE.test(r.head ?? ''), 'architecture receipt head is missing or not a full sha');
  if (r.stage === 'execution') {
    check(DIGEST_RE.test(r.input_digest ?? ''), 'architecture execution receipt input_digest is missing or not sha256:<hex>');
    check(r.phase === undefined, 'architecture execution receipt has a phase');
  } else {
    check(SHA_RE.test(r.base ?? ''), 'architecture receipt base is missing or not a full sha');
    check(r.input_digest === undefined, `architecture ${r.stage} receipt has an input_digest`);
    if (r.stage === 'phase') check(r.phase === expected.phase, `architecture receipt phase mismatch: ${r.phase} in phase ${expected.phase}`);
    else check(r.phase === undefined, 'architecture landing receipt has a phase');
  }
  check(Array.isArray(r.topics) && r.topics.length === TOPICS.length
    && r.topics.every((t) => t && typeof t === 'object' && !Array.isArray(t))
    && TOPICS.every((id) => r.topics.filter((t) => t.id === id).length === 1), 'architecture topic inventory is not the six topics, each once');
  check(Array.isArray(r.findings), 'architecture finding inventory is missing');
  const findings = new Map();
  for (const f of r.findings) {
    check(f && typeof f === 'object' && ID_RE.test(f.id ?? '') && !findings.has(f.id), 'invalid or duplicate architecture finding id');
    for (const k of Object.keys(f)) check(FINDING_KEYS.has(k), `architecture finding ${f.id} has an unknown field '${k}'`);
    check(['blocking', 'note'].includes(f.severity) && ['remediate', 'operator'].includes(f.route)
      && nonempty(f.claim) && nonempty(f.evidence) && nonempty(f.remedy), `invalid architecture finding ${f.id}`);
    check(f.route !== 'operator' || f.severity === 'blocking', `architecture finding ${f.id}: an operator route must be blocking`);
    findings.set(f.id, f);
  }
  for (const t of r.topics) {
    for (const k of Object.keys(t)) check(TOPIC_KEYS.has(k), `architecture topic ${t.id} has an unknown field '${k}'`);
    check(['checked', 'not-applicable', 'unknown'].includes(t.assessment) && nonempty(t.evidence), `invalid architecture topic ${t.id}`);
    if (t.assessment === 'unknown') check(findings.get(t.finding)?.severity === 'blocking', `unknown topic ${t.id} must name a blocking finding`);
    else check(t.finding === undefined || ID_RE.test(t.finding), `invalid finding reference in topic ${t.id}`);
  }
  return { receipt: r, findings };
}

/** True when the receipt is current for `expected` (plan D2): execution by digest, phase and landing by head and base. */
function receiptCurrent(r, expected, sameContent) {
  if (r.stage === 'execution') return { current: r.input_digest === expected.input_digest, why: 'stale architecture execution receipt: the tasks digest changed' };
  if (!sameContent(r.head, expected.head)) return { current: false, why: 'stale architecture receipt: the candidate changed outside review-only paths' };
  const baseOk = r.stage === 'landing' ? r.base === expected.base : sameContent(r.base, expected.base);
  return { current: baseOk, why: r.stage === 'landing' ? 'architecture receipt base mismatch: it is not the included origin/main' : 'architecture receipt base mismatch: not the phase base' };
}

/** Status of a receipt after the operator's decisions (plan D11). */
function judge(findings, decided = new Map()) {
  const list = [...findings.values()];
  const overruled = list.filter((f) => decided.get(f.id) === 'overrule').map((f) => f.id);
  const remediate = list.filter((f) => decided.get(f.id) === 'remediate').map((f) => f.id);
  const blocking = list.filter((f) => f.severity === 'blocking' && decided.get(f.id) !== 'overrule').length;
  const operatorRequired = list.filter((f) => f.route === 'operator' && !decided.has(f.id)).length;
  return { ready: blocking === 0, blocking, operator_required: operatorRequired, overruled, remediate };
}

/** Port of the source's architectureReview: validates a receipt and refuses it when it is not current. */
export function architectureReview(bytes, expected, sameContent = (a, b) => a === b) {
  const { receipt, findings } = architectureReceipt(bytes, expected);
  const fresh = receiptCurrent(receipt, expected, sameContent);
  check(fresh.current, fresh.why);
  return { ...judge(findings), findings: receipt.findings, digest: architectureDigest(bytes) };
}

/**
 * Same content outside the review-only paths (research R-5, superseded for the path set by spec 026 research R-1):
 * the feature's reviews/ directory, the knowledge run directory and gate rows appended to the feature's approvals.md.
 * The node counterpart of story_same_code in the story extension's common.sh; both apply the same rule (spec 026
 * FR-005). One-way: `a` is the reference commit, `b` the commit judged against it; gate rows may be added from a to b,
 * never removed. `git` returns text, `gitBytes` (same arguments) a Buffer; without `gitBytes` an approvals.md change is
 * different. Any error: false.
 */
export function sameArchitectureContent(git, feature, a, b, gitBytes) {
  if (!SHA_RE.test(a ?? '') || !SHA_RE.test(b ?? '')) return false;
  const approvals = `${feature}/approvals.md`;
  try {
    git('cat-file', '-e', `${a}^{commit}`);
    git('cat-file', '-e', `${b}^{commit}`);
    if (git('diff', '--name-only', '--no-renames', a, b, '--', '.', `:(exclude)${feature}/reviews`, `:(exclude)${KNOWLEDGE_RUNS}`, `:(exclude)${approvals}`).trim() !== '') return false;
    if (git('diff', '--name-only', '--no-renames', a, b, '--', approvals).trim() === '') return true;
    return typeof gitBytes === 'function' && gateRowsOnly(git, gitBytes, a, b, approvals);
  } catch {
    return false;
  }
}

/** A gate row as record-gate.sh writes it, matched on latin1 text (one char per byte), with an h-hex HEAD (plan D3). */
const gateRow = (h) => new RegExp('^\\| ([0-9]{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])T(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]Z) '
  + `\\| ([a-z0-9]+(?:-[a-z0-9]+)*) \\| ([a-z]+(?:-[a-z]+)*) \\| human:([A-Za-z0-9._-]{1,64}) \\| ([0-9a-f]{${h}}) \\| ([^|\\x00-\\x1f\\x7f]+) \\|$`);

/**
 * True only when `path` changed from a to b by complete gate rows appended at its end (spec 026 data-model.md,
 * Gate-only change; plan D2 steps 4 to 8): mode 100644 at both, a's bytes empty or ending in LF, b's bytes a's bytes
 * followed by a suffix that ends in LF, holds no NUL, and whose every line is a gate row with a HEAD as long as the
 * repository's object format makes it. Bytes are compared as bytes; text decoding would map invalid UTF-8 to U+FFFD.
 */
function gateRowsOnly(git, gitBytes, a, b, path) {
  for (const c of [a, b]) if (!git('ls-tree', '--full-tree', c, '--', path).startsWith('100644 blob ')) return false;
  const aBuf = gitBytes('cat-file', 'blob', `${a}:${path}`);
  const bBuf = gitBytes('cat-file', 'blob', `${b}:${path}`);
  if (!Buffer.isBuffer(aBuf) || !Buffer.isBuffer(bBuf)) return false;
  if (aBuf.length > 0 && aBuf[aBuf.length - 1] !== 0x0a) return false;
  if (bBuf.length <= aBuf.length || Buffer.compare(bBuf.subarray(0, aBuf.length), aBuf) !== 0) return false;
  const suffix = bBuf.subarray(aBuf.length);
  if (suffix[suffix.length - 1] !== 0x0a || suffix.includes(0x00)) return false;
  const format = String(git('rev-parse', '--show-object-format')).replace(/\n+$/, '');
  const h = format === 'sha1' ? 40 : format === 'sha256' ? 64 : 0;
  if (h === 0) return false;
  const re = gateRow(h);
  const lines = suffix.toString('latin1').split('\n').slice(0, -1);
  return lines.every((line) => {
    const m = re.exec(line);
    if (!m) return false;
    const [, , gate, choice, , , note] = m;
    return gate.length <= 40 && gate !== 'architecture' && choice.length <= 24 && note.length <= 1200
      && note.replace(/[\x80-\xbf]/g, '').length <= 200;
  });
}

/**
 * Does this feature have Andy (plan D1)? ops/ never; specs/ when the approved triage record's class has
 * architecture_review true and the directory is not in architecture_legacy. Throws on anything it cannot decide.
 */
export function architectureApplies(root, feature) {
  check(FEATURE_RE.test(feature ?? ''), `invalid architecture feature path '${feature}'`);
  if (feature.startsWith('ops/')) return false;
  let config;
  try {
    config = JSON.parse(readFileSync(join(root, 'tooling/speckit/governance/classes.json'), 'utf8'));
  } catch {
    throw new Refusal('tooling/speckit/governance/classes.json is missing or not JSON');
  }
  check(config && typeof config.classes === 'object' && config.classes !== null && typeof config.lenses === 'object' && config.lenses !== null,
    'tooling/speckit/governance/classes.json has no classes or lenses');
  const legacy = config.architecture_legacy;
  check(Array.isArray(legacy), 'classes.json architecture_legacy is not a list');
  const seen = new Set();
  for (const entry of legacy) {
    check(typeof entry === 'string' && LEGACY_RE.test(entry), `classes.json architecture_legacy entry '${entry}' is not specs/NNN-x`);
    check(!seen.has(entry), `classes.json architecture_legacy lists '${entry}' twice`);
    seen.add(entry);
  }
  const ref = inside(root, `${feature}/triage.ref`);
  check(ref, `${feature} has no triage.ref`);
  const triage = readFileSync(ref, 'utf8').trim();
  check(/^triage\/[0-9]{3,}-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(triage) && inside(root, triage), `${feature}/triage.ref does not name a triage record`);
  const fm = frontmatter(readFileSync(inside(root, triage), 'utf8'));
  check(fm, `${triage} has no frontmatter`);
  const c = classOf({ classes: config }, { ref: triage, fm });
  check(c.problems.length === 0, c.problems.join('; '));
  const flag = config.classes[c.cls].architecture_review;
  check(typeof flag === 'boolean', `classes.json class ${c.cls} has no boolean architecture_review`);
  return flag && !seen.has(feature);
}

function inside(root, rel) {
  const p = resolve(root, rel);
  if (!existsSync(p)) return null;
  const real = realpathSync(p);
  return real.startsWith(root + sep) ? real : null;
}

/**
 * Parses an operator architecture decision record for receipt K (plan D11) against the receipt's digest and
 * findings. Returns a Map id -> 'overrule' | 'remediate'.
 */
export function architectureDecision(text, { k, digest, findings, file }) {
  const lines = text.split(/\r?\n/);
  check(lines.includes(DECISION_LINE), `${file}: not recorded by record-gate.sh`);
  const receiptLine = lines.find((l) => l.startsWith('Receipt:')) ?? '';
  const m = /^Receipt: `?(architecture-[1-9][0-9]*\.json)`? `?(sha256:[a-f0-9]{64})`?$/.exec(receiptLine);
  check(m && m[1] === `architecture-${k}.json`, `${file}: does not name receipt architecture-${k}.json`);
  check(m[2] === digest, `${file}: binds digest ${m[2]}, not the receipt's committed digest`);
  const h = lines.indexOf(DECISION_HEADER);
  check(h >= 0 && /^\|(?:\s*:?-+:?\s*\|){6}$/.test(lines[h + 1] ?? ''), `${file}: decision table is missing`);
  const decided = new Map();
  for (let i = h + 2; i < lines.length && lines[i].startsWith('|'); i += 1) {
    const cells = lines[i].split('|').slice(1, -1).map((c) => c.trim());
    check(cells.length === 6, `${file}: malformed decision row`);
    const [, id, choice, operator] = cells;
    check(ID_RE.test(id) && !decided.has(id), `${file}: invalid or duplicate finding ${id}`);
    check(findings.get(id)?.severity === 'blocking', `${file}: ${id} is not a blocking finding of architecture-${k}.json`);
    check(choice === 'overrule' || choice === 'remediate', `${file}: choice for ${id} is not overrule or remediate`);
    check(/^human:[A-Za-z0-9._-]+$/.test(operator), `${file}: the operator cell of ${id} is not an operator`);
    decided.set(id, choice);
  }
  check(decided.size > 0, `${file}: decides no finding`);
  return decided;
}

// git from fixed system locations only, never from a PATH entry the caller controls.
const GIT = ['/usr/bin/git', '/usr/local/bin/git', '/opt/homebrew/bin/git', '/bin/git'].find((p) => existsSync(p));
// bash for the redaction check, from fixed system locations for the same reason (review phase 1 round 1, R1-04).
const BASH = ['/bin/bash', '/usr/bin/bash', '/usr/local/bin/bash', '/opt/homebrew/bin/bash'].find((p) => existsSync(p));

/** git from the fixed system locations, run in `root`; stdout as text. */
function gitIn(root) {
  check(GIT, 'git not found in /usr/bin, /usr/local/bin, /opt/homebrew/bin or /bin');
  return (...args) => execFileSync(GIT, args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
}

/** git from the fixed system locations, run in `root`; stdout as a Buffer (no text decoding; spec 026 plan D4). */
function gitBytes(root) {
  check(GIT, 'git not found in /usr/bin, /usr/local/bin, /opt/homebrew/bin or /bin');
  return (...args) => execFileSync(GIT, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
}

/**
 * The checks record-gate.sh architecture runs on receipt K before it writes a decision record (plan D11; review
 * phase 3 round 1, R1-02 and R1-08): the feature's D3 history (as every mode below runs it), then the receipt's
 * committed, redacted bytes. Same rules, same fixed git and bash. Throws a Refusal; returns the receipt's bytes.
 */
export function architectureCommittedReceipt(root, feature, file) {
  const git = gitIn(root);
  history(git, feature);
  return committedReceipt(root, git, file);
}

function cli(argv) {
  check(GIT, 'git not found in /usr/bin, /usr/local/bin, /opt/homebrew/bin or /bin');
  const modes = ['required', 'execution-input', 'execution-status', 'phase-input', 'phase-status', 'landing-input', 'landing-status'];
  const usage = `usage: architecture-evidence.mjs ${modes.join('|')} <feature> [phase] (phase-status only: [--head <sha>])`;
  const [mode, rawFeature, ...rest] = argv;
  check(modes.includes(mode), usage);
  const rawPhase = mode.startsWith('phase-') ? rest.shift() : undefined;
  // The only option is --head <sha>, and only for phase-status (contracts/cli.md); anything else is a usage error.
  let rawHead;
  if (rest.length) {
    check(mode === 'phase-status' && rest.length === 2 && rest[0] === '--head', usage);
    rawHead = rest[1];
  }
  const top = execFileSync(GIT, ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const root = realpathSync(top);
  const git = gitIn(root);
  const resolveCommit = (ref) => { try { return git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`).trim(); } catch { return ''; } };
  // The judged commit of phase-status (plan D6 amendment): checked before anything else, so a bad value never passes.
  let judged = '';
  if (rawHead !== undefined) {
    check(/^[0-9a-f]{7,64}$/.test(rawHead), `--head '${rawHead}' is not 7 to 64 lower-case hex characters`);
    judged = resolveCommit(rawHead);
    // startsWith: the value names an object by its hex, never a branch or tag that happens to look like hex.
    check(SHA_RE.test(judged) && judged.startsWith(rawHead), `--head ${rawHead} does not name a commit`);
  }
  // Trailing slashes are stripped with a linear scan (no backtracking regex).
  let feature = String(rawFeature ?? '');
  while (feature.endsWith('/')) feature = feature.slice(0, -1);
  check(FEATURE_RE.test(feature), `invalid architecture feature path '${feature}'`);
  const full = join(root, feature);
  check(existsSync(full) && realpathSync(full) === full && lstatSync(full).isDirectory(), `invalid feature directory ${feature}`);
  const applicable = architectureApplies(root, feature);
  if (mode === 'required' || !applicable) return { result: { applicable } };

  const stage = mode.split('-')[0];
  const isInput = mode.endsWith('-input');
  let phase;
  if (stage === 'phase') {
    check(/^[1-9][0-9]*$/.test(rawPhase ?? ''), 'invalid architecture phase');
    phase = Number(rawPhase);
    check(Number.isSafeInteger(phase), 'invalid architecture phase');
  }
  const stageDir = stage === 'phase' ? `phase-${phase}` : stage;
  const dir = `${feature}/reviews/${stageDir}`;

  history(git, feature);
  const folder = join(root, dir);
  if (existsSync(folder)) check(realpathSync(folder) === folder && lstatSync(folder).isDirectory(), `invalid architecture review directory ${dir}`);
  const names = existsSync(folder) ? readdirSync(folder) : [];
  const series = names.map((n) => /^architecture-([1-9][0-9]*)\.json$/.exec(n)).filter(Boolean).map((m) => Number(m[1])).sort((a, b) => a - b);
  check(series.every((n, i) => n === i + 1), `architecture receipt series of ${dir} has a gap: ${series.join(', ')}`);
  const latest = series.at(-1) ?? 0;
  const decisions = names.map((n) => /^architecture-([1-9][0-9]*)-decision\.md$/.exec(n)).filter(Boolean)
    .map((m) => Number(m[1])).sort((a, b) => a - b).map((n) => `${dir}/architecture-${n}-decision.md`);
  if (isInput) check(git('status', '--porcelain', '--untracked-files=all').trim() === '', 'architecture review needs a clean committed candidate (the tree is not clean)');

  const head = git('rev-parse', 'HEAD').trim();
  const same = (a, b) => sameArchitectureContent(git, feature, a, b, gitBytes(root));
  const expected = { stage };
  const candidate = judged || head;
  if (stage === 'execution') {
    expected.input_digest = inputDigest(full, 'tasks').digest;
  } else if (stage === 'phase') {
    expected.phase = phase;
    const raw = existsSync(join(root, dir, 'base.sha')) ? readFileSync(join(root, dir, 'base.sha'), 'utf8').trim() : '';
    check(/^[0-9a-f]{7,64}$/.test(raw), `${dir}/base.sha is missing; run base.sh ${phase} first`);
    expected.base = resolveCommit(raw);
    check(SHA_RE.test(expected.base), `${dir}/base.sha does not name a commit`);
  } else {
    expected.base = resolveCommit('refs/remotes/origin/main');
    check(SHA_RE.test(expected.base), 'origin/main is missing; fetch it first');
    let included = true;
    try { git('merge-base', '--is-ancestor', expected.base, head); } catch { included = false; }
    check(included, 'the landing candidate does not include origin/main; merge it first');
  }
  expected.head = candidate;

  const pin = (round) => ({ applicable, stage, ...(stage === 'phase' ? { phase } : {}), round,
    ...(stage === 'execution' ? { input_digest: expected.input_digest } : { base: expected.base, head }),
    file: `${dir}/architecture-${round}.json` });

  if (isInput && latest === 0) return { result: { ...pin(1), reused: false, decisions } };
  check(latest > 0, `architecture receipt missing: ${dir}/architecture-1.json`);

  const file = `${dir}/architecture-${latest}.json`;
  const bytes = committedReceipt(root, git, file);
  const { receipt, findings } = architectureReceipt(bytes, { ...expected, round: latest });
  const fresh = receiptCurrent(receipt, expected, same);
  const digest = architectureDigest(bytes);

  if (isInput) {
    if (fresh.current) return { result: { ...pin(latest), reused: true, decisions } };
    if (stage === 'phase') {
      const bound = names.map((n) => /^round-([1-9][0-9]*)\.md$/.exec(n)).filter(Boolean).some((m) => {
        const fm = frontmatter(readFileSync(join(root, dir, m[0]), 'utf8')) ?? {};
        return fm.reviewer === 'reviewer-renata' && fm.architecture_receipt === `architecture-${latest}.json`;
      });
      if (!bound) throw new Refusal(`stale partial architecture round: operator recovery (${file} is stale and no reviewer-renata round binds it)`, 3);
    }
    return { result: { ...pin(latest + 1), reused: false, decisions } };
  }

  check(fresh.current, `${fresh.why} (${file})`);
  const decisionFile = `${dir}/architecture-${latest}-decision.md`;
  let decided = new Map();
  if (existsSync(join(root, decisionFile))) {
    const text = committedText(root, git, decisionFile);
    decided = architectureDecision(text, { k: latest, digest, findings, file: decisionFile });
  }
  const status = judge(findings, decided);
  const result = { applicable, file, ...(stage === 'phase' ? { phase } : {}), round: latest,
    ...(stage === 'execution' ? {} : { base: expected.base, head: candidate }), ...status, digest };
  if (status.operator_required > 0) throw new Refusal(`operator architecture decision required: ${file}`, 4, result);
  if (!status.ready) throw new Refusal(`architecture receipt ${file} has ${status.blocking} blocking finding(s)`, 2, result);
  return { result };
}

/** Bytes of a receipt, which must equal its committed version, its redaction, and hold no operator id. */
function committedReceipt(root, git, file) {
  const bytes = committedText(root, git, file);
  check(BASH, 'bash not found in /bin, /usr/bin, /usr/local/bin or /opt/homebrew/bin');
  const p = spawnSync(BASH, [REDACTOR], { cwd: root, input: bytes, encoding: 'utf8' });
  check(p.status === 0, `the redaction script failed on ${file}`);
  check(p.stdout === bytes, `${file} differs from its redact-sandbox-paths.sh output (a machine path is not redacted)`);
  check(!bytes.includes('human:'), `${file} contains an operator id (human:); receipts never name the operator`);
  return bytes;
}

function committedText(root, git, file) {
  const f = join(root, file);
  check(realpathSync(f) === f && lstatSync(f).isFile() && lstatSync(f).size <= 16 * 1024 * 1024, `invalid architecture file ${file}`);
  const bytes = readFileSync(f, 'utf8');
  let committed;
  try { committed = git('show', `HEAD:${file}`); } catch { committed = null; }
  check(committed !== null && committed === bytes, `${file} is uncommitted or differs from its committed bytes`);
  return bytes;
}

/**
 * History of every receipt and decision record of the feature (FR-007, FR-009; plan D3, D11): none uncommitted,
 * none changed or deleted by a later commit, each added by a commit that touches only it; a decision record's
 * adding commit carries record-gate.sh's subject. A merge commit that changes or deletes one against any of its
 * parents, or adds one against its first parent, is refused. Reads the branch as it is, folded or not.
 */
function history(git, feature) {
  const specs = [
    `:(glob)${feature}/reviews/execution/architecture-*.json`,
    `:(glob)${feature}/reviews/phase-*/architecture-*.json`,
    `:(glob)${feature}/reviews/landing/architecture-*.json`,
    `:(glob)${feature}/reviews/*/architecture-*-decision.md`,
  ];
  const dirty = git('status', '--porcelain', '--untracked-files=all', '--', ...specs).trim();
  check(dirty === '', `uncommitted architecture receipt or decision record: ${dirty.split('\n')[0]}`);
  // A merge is never pruned (--full-history). Changes and deletions are judged against every parent of a merge
  // (--diff-merges=separate): a merge that keeps one parent's receipt or decision record and drops the other's shows
  // as changed or deleted against the dropped parent (review phase 1 round 2, R2-01). Additions are judged against
  // the first parent only (--diff-merges=first-parent): a merge of origin/main into the feature branch adds the
  // feature's own receipts against origin/main, which is the flow, while a file added inside the merge itself, or
  // brought in from a side branch, is added against the first parent and refused (review phase 1 round 1, R1-01).
  const log = (filter, merges) => git('log', '--full-history', `--diff-merges=${merges}`, '--no-renames', `--diff-filter=${filter}`,
    '--format=%x01%H%x02%P%x02%s', '--name-only', '--', ...specs)
    .split('\x01').filter(Boolean).map((block) => {
      const [first, ...rest] = block.split('\n');
      const [sha, parents, subject] = first.split('\x02');
      return { sha, merge: parents.trim().split(/\s+/).length > 1, subject, paths: rest.filter(Boolean) };
    });
  const noMerge = (c, verb) => check(!c.merge,
    `${c.paths[0]} was ${verb} by merge commit ${c.sha.slice(0, 12)}; receipts and decision records are committed alone, never in a merge`);
  // Any deletion or change refuses; the newest one (git log's first entry) is the one reported.
  const [deleted] = log('D', 'separate');
  if (deleted) {
    noMerge(deleted, 'deleted');
    throw new Refusal(`${deleted.paths[0]} was deleted by commit ${deleted.sha.slice(0, 12)}; receipts and decision records are append-only`);
  }
  const [changed] = log('M', 'separate');
  if (changed) {
    noMerge(changed, 'changed');
    throw new Refusal(`${changed.paths[0]} was changed by commit ${changed.sha.slice(0, 12)}; receipts and decision records are never edited`);
  }
  for (const c of log('A', 'first-parent')) {
    noMerge(c, 'added');
    const touched = git('diff-tree', '--no-commit-id', '--root', '-r', '--name-only', '--no-renames', c.sha).split('\n').filter(Boolean);
    for (const path of c.paths) {
      check(touched.length === 1 && touched[0] === path, `${path} was not added alone: commit ${c.sha.slice(0, 12)} also changed other files`);
      const m = /\/reviews\/(execution|phase-[1-9][0-9]*|landing)\/architecture-([1-9][0-9]*)-decision\.md$/.exec(path);
      if (/-decision\.md$/.test(path)) {
        check(m, `${path} is not a decision record of a known stage`);
        const subject = `docs(gate): architecture ${m[1]} ${m[2]} by the operator`;
        check(c.subject === subject, `${path} was added with subject '${c.subject}', not '${subject}'`);
      }
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { result } = cli(process.argv.slice(2));
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } catch (error) {
    if (error instanceof Refusal && error.result) process.stdout.write(`${JSON.stringify(error.result)}\n`);
    process.stderr.write(`architecture-evidence: ${error.message.split('\n')[0]}\n`);
    process.exitCode = error instanceof Refusal ? error.code : 2;
  }
}
