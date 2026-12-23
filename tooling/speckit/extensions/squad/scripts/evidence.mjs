#!/usr/bin/env node
// Fail-closed evidence checks for the squad extension (spec check, plan squad, analysis after tasks).
//
//   evidence.mjs digest spec|design|tasks     the input digest of the current feature's artifacts
//   evidence.mjs spec-status [--final]        latest spec check
//   evidence.mjs squad-status [--final]       latest plan squad round
//   evidence.mjs analysis-status [--final]    analysis-report.md
//
// Every report binds to an input digest: sha256 over the feature's own input artifacts (path and bytes), never the
// whole tree or a remote ref, so an unrelated commit or a fetch does not stale a review but an edit to the spec or
// plan does. A status prints one JSON object with "ok". Missing, malformed or inconsistent evidence is ok:false with
// the problems listed and exit 1: absent evidence never reads as "no findings". A stale report (its digest differs
// from the artifacts now) is ok:true with "fresh":false in a loop, and exit 1 with --final.
//
// It takes no path from its arguments and starts no process. The feature directory comes from
// SPECIFY_FEATURE_DIRECTORY or .specify/feature.json (Spec Kit's own order) and must be specs/NNN-x or ops/NNN-x
// inside the repository; the repository root is the nearest parent holding .specify/.
//
// Architect Andy (plan D1, D4): squad-status asks architectureApplies() of the repository's
// tooling/speckit/bin/architecture-evidence.mjs (loaded by path from the root, so the installed copy of this file
// finds it too) whether the feature has Andy, and judges the latest round against it. With Andy, the round's
// input.json must carry "architecture_review": true and list the architecture lens, and lens-architecture.json must
// carry "reviewer": "architect-andy". Without Andy, the key, if present, must be false and architecture must not be
// listed. Earlier rounds are not judged. An undecidable feature (unreadable classes.json, malformed legacy list) is a
// problem, never "no Andy".
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';

// The default string order (UTF-16 code units), written out: digests depend on it.
const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
import { dirname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const FEATURE_RE = /^(specs|ops)\/[0-9]{3,}-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ID_RE = /^(PLAN|SPEC)-[A-Z0-9-]+$/;
const DESIGN = ['spec.md', 'plan.md', 'research.md', 'data-model.md', 'quickstart.md', 'contracts'];
const INPUTS = {
  spec: ['spec.md', 'checklists/requirements.md'],
  design: DESIGN,
  tasks: [...DESIGN, 'tasks.md'],
};

export function repoRoot(start = process.cwd()) {
  let d = realpathSync(start);
  for (;;) {
    if (existsSync(join(d, '.specify')) && existsSync(join(d, '.git'))) return d;
    const up = dirname(d);
    if (up === d) throw new Error('not inside a Spec Kit repository (no .specify/ and .git/ above the working directory)');
    d = up;
  }
}

export function featureDir(root, env = process.env) {
  let fd = env.SPECIFY_FEATURE_DIRECTORY ?? '';
  if (!fd) {
    try {
      fd = String(JSON.parse(readFileSync(join(root, '.specify', 'feature.json'), 'utf8')).feature_directory ?? '');
    } catch {
      throw new Error('no current feature: SPECIFY_FEATURE_DIRECTORY is unset and .specify/feature.json is missing or not JSON');
    }
  }
  fd = fd.replace(/\/+$/, '');
  if (fd.startsWith(`${root}/`)) fd = fd.slice(root.length + 1);
  if (!FEATURE_RE.test(fd)) throw new Error(`feature directory '${fd}' is not specs/NNN-x or ops/NNN-x`);
  const abs = join(root, fd);
  if (!existsSync(abs)) throw new Error(`feature directory ${fd} does not exist`);
  const real = realpathSync(abs);
  if (!real.startsWith(root + sep)) throw new Error(`feature directory ${fd} resolves outside the repository`);
  return { rel: fd, abs: real };
}

function filesUnder(abs, rel) {
  const p = join(abs, rel);
  if (!existsSync(p)) return [];
  if (statSync(p).isFile()) return [rel];
  return readdirSync(p, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? filesUnder(abs, join(rel, e.name)) : e.isFile() ? [join(rel, e.name)] : []));
}

/** sha256 over the sorted (path, bytes) pairs of the named inputs of a feature directory. */
export function digest(abs, kind) {
  const names = INPUTS[kind];
  if (!names) throw new Error(`unknown digest kind '${kind}'`);
  const files = [...new Set(names.flatMap((n) => filesUnder(abs, n)))].sort(byCodeUnit);
  const h = createHash('sha256');
  for (const f of files) {
    h.update(f.split(sep).join('/'));
    h.update('\0');
    h.update(readFileSync(join(abs, f)));
    h.update('\0');
  }
  return { digest: `sha256:${h.digest('hex')}`, files: files.map((f) => f.split(sep).join('/')) };
}

export function frontmatter(text) {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== '---') return null;
  const out = {};
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === '---') return out;
    const m = /^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/.exec(lines[i]);
    if (m) out[m[1]] = m[2].trim().replace(/^"(.*)"$/, '$1');
  }
  return null;
}

/** Rows of markdown tables whose first cell is a finding id, as arrays of trimmed, lower-cased cells after the id. */
export function rows(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    if (!/^\|/.test(line)) continue;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length && ID_RE.test(cells[0])) out.push({ id: cells[0], cells: cells.slice(1).map((c) => c.toLowerCase()), raw: cells.slice(1) });
  }
  return out;
}

export function latest(dir, prefix, suffix) {
  if (!existsSync(dir)) return 0;
  let max = 0;
  for (const name of readdirSync(dir)) {
    if (!name.startsWith(prefix) || !name.endsWith(suffix)) continue;
    const n = name.slice(prefix.length, name.length - suffix.length);
    if (/^[0-9]+$/.test(n)) max = Math.max(max, Number(n));
  }
  return max;
}

function bounds(root) {
  for (const p of [join(root, 'tooling', 'speckit', 'governance', 'bounds.json')]) {
    if (existsSync(p)) return JSON.parse(readFileSync(p, 'utf8'));
  }
  throw new Error('tooling/speckit/governance/bounds.json is missing');
}

/** Latest spec check: reviews/spec/check-K.md. */
export function specStatus(root, fd, { final = false } = {}) {
  const dir = join(fd.abs, 'reviews', 'spec');
  const k = latest(dir, 'check-', '.md');
  const cap = bounds(root).spec_checks;
  const file = `${fd.rel}/reviews/spec/check-${k}.md`;
  const problems = [];
  const base = { check: k, cap, file };
  if (k === 0) return { ok: false, ...base, verdict: 'missing', fresh: false, blocking: 0, operator_questions: 0, fix_allowed: false, problems: ['no spec check report (reviews/spec/check-K.md)'] };
  const text = readFileSync(join(dir, `check-${k}.md`), 'utf8');
  const fm = frontmatter(text);
  if (!fm) problems.push(`${file} has no frontmatter`);
  const verdict = fm?.verdict;
  if (!['clean', 'issues'].includes(verdict)) problems.push(`${file}: verdict '${verdict ?? ''}' is not clean or issues`);
  if (fm && String(fm.check) !== String(k)) problems.push(`${file}: frontmatter check ${fm.check} differs from its file number ${k}`);
  const r = rows(text);
  const sev = (s) => r.filter((x) => x.cells[0] === s).length;
  const bad = r.filter((x) => !['blocking', 'operator', 'note'].includes(x.cells[0]));
  for (const b of bad) problems.push(`${file}: ${b.id} has severity '${b.cells[0]}'`);
  const blocking = sev('blocking');
  const questions = sev('operator');
  if (verdict === 'clean' && blocking + questions > 0) problems.push(`${file}: verdict clean with ${blocking} blocking and ${questions} operator rows`);
  if (verdict === 'issues' && blocking + questions === 0) problems.push(`${file}: verdict issues with no blocking or operator row`);
  const now = digest(fd.abs, 'spec').digest;
  if (!/^sha256:[0-9a-f]{64}$/.test(fm?.input_digest ?? '')) problems.push(`${file}: input_digest is missing (write the value of 'evidence.mjs digest spec')`);
  const fresh = fm?.input_digest === now;
  if (final && !fresh && !problems.length) problems.push(`${file} is stale: spec.md changed after the check (fresh check needed; no stale approval)`);
  return { ok: problems.length === 0, ...base, verdict: problems.length ? 'invalid' : verdict, fresh, blocking, operator_questions: questions, fix_allowed: blocking > 0 && k < cap, problems };
}

/**
 * Whether the feature has Architect Andy, from architectureApplies() in the repository's architecture-evidence.mjs:
 * { applies: boolean } or { error: string }. Never throws.
 */
export async function architectureFor(root, fd) {
  try {
    const mod = await import(pathToFileURL(join(root, 'tooling', 'speckit', 'bin', 'architecture-evidence.mjs')).href);
    const applies = mod.architectureApplies(root, fd.rel);
    if (typeof applies !== 'boolean') return { error: 'architectureApplies gave no boolean' };
    return { applies };
  } catch (err) {
    return { error: String(err?.message ?? err).split('\n')[0] };
  }
}

/**
 * Latest plan squad round: reviews/plan/round-R/{input.json, lens-*.json, refute.md, verify-K.md}. `architecture` is
 * the result of architectureFor(); without it the round cannot be judged and is refused.
 */
export function squadStatus(root, fd, { final = false, architecture } = {}) {
  const base = join(fd.abs, 'reviews', 'plan');
  const r = latest(base, 'round-', '');
  const b = bounds(root);
  const dirRel = `${fd.rel}/reviews/plan/round-${r}`;
  const problems = [];
  const res = { round: r, round_cap: b.squad_rounds, lens_files: 0, confirmed: 0, fixes: 0, forks: 0, undecided: 0, verify: 0, unresolved: 0, accepted: false, fresh: true, dir: dirRel };
  if (r === 0) return { ok: false, ...res, problems: ['no squad round (round.sh opens one)'] };
  const dir = join(base, `round-${r}`);
  let input;
  try {
    input = JSON.parse(readFileSync(join(dir, 'input.json'), 'utf8'));
  } catch {
    return { ok: false, ...res, problems: [`${dirRel}/input.json is missing or not JSON (round.sh writes it)`] };
  }
  if (!Array.isArray(input.lenses) || !input.lenses.length) problems.push(`${dirRel}/input.json lists no lenses`);
  const lensList = Array.isArray(input.lenses) ? input.lenses : [];
  if (typeof architecture?.applies !== 'boolean') {
    problems.push(`cannot decide whether ${fd.rel} has Architect Andy: ${architecture?.error ?? 'applicability was not checked'}`);
  } else if (architecture.applies) {
    if (input.architecture_review !== true) problems.push(`${dirRel}/input.json: architecture_review is ${JSON.stringify(input.architecture_review)}, not true; this feature has Architect Andy (open a new round with round.sh)`);
    if (!lensList.includes('architecture')) problems.push(`${dirRel}/input.json does not list the architecture lens; this feature has Architect Andy`);
  } else {
    if ('architecture_review' in input && input.architecture_review !== false) problems.push(`${dirRel}/input.json: architecture_review is ${JSON.stringify(input.architecture_review)}, but this feature has no Architect Andy`);
    if (lensList.includes('architecture')) problems.push(`${dirRel}/input.json lists the architecture lens, but this feature has no Architect Andy`);
  }
  const ids = new Map();
  for (const lens of input.lenses ?? []) {
    const f = `lens-${lens}.json`;
    let doc;
    try {
      doc = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    } catch {
      problems.push(`${dirRel}/${f} is missing or not JSON`);
      continue;
    }
    res.lens_files += 1;
    if (doc.complete !== true) problems.push(`${f}: complete is not true`);
    if (doc.round !== r) problems.push(`${f}: round ${doc.round} is not ${r}`);
    if (doc.lens !== lens) problems.push(`${f}: lens '${doc.lens}' is not '${lens}'`);
    if (doc.input_digest !== input.input_digest) problems.push(`${f}: input_digest differs from the round's (${input.input_digest}); the lens read other artifacts`);
    if (lens === 'architecture' && doc.reviewer !== 'architect-andy') problems.push(`${f}: reviewer ${JSON.stringify(doc.reviewer)} is not architect-andy`);
    if (!Array.isArray(doc.findings)) problems.push(`${f}: findings is not a list`);
    for (const fi of doc.findings ?? []) {
      if (!ID_RE.test(fi?.id ?? '')) problems.push(`${f}: finding id '${fi?.id}' is not PLAN-...`);
      else if (ids.has(fi.id)) problems.push(`${f}: duplicate finding id ${fi.id}`);
      else ids.set(fi.id, lens);
      if (!Array.isArray(fi?.remedies) || !fi.remedies.length) problems.push(`${f}: ${fi?.id} has no remedy`);
    }
  }
  const refutePath = join(dir, 'refute.md');
  if (!existsSync(refutePath)) {
    problems.push(`${dirRel}/refute.md is missing`);
    return { ok: false, ...res, problems };
  }
  const refute = rows(readFileSync(refutePath, 'utf8'));
  const seen = new Set();
  const confirmed = [];
  for (const row of refute) {
    const [verdict, kind, decision] = row.cells;
    if (seen.has(row.id)) problems.push(`refute.md: ${row.id} has more than one row`);
    seen.add(row.id);
    if (!ids.has(row.id)) problems.push(`refute.md: ${row.id} is not a finding of any lens file of round ${r}`);
    if (!['confirmed', 'refuted', 'duplicate'].includes(verdict)) problems.push(`refute.md: ${row.id} verdict '${verdict}'`);
    if (verdict === 'confirmed') {
      if (!['fix', 'fork'].includes(kind)) problems.push(`refute.md: confirmed ${row.id} has kind '${kind}', not fix or fork`);
      confirmed.push(row.id);
      if (kind === 'fix') res.fixes += 1;
      if (kind === 'fork') {
        res.forks += 1;
        if (!/^[a-z]$/.test(decision ?? '')) res.undecided += 1;
      }
    }
  }
  for (const id of ids.keys()) if (!seen.has(id)) problems.push(`refute.md: finding ${id} has no row`);
  res.confirmed = confirmed.length;
  const k = latest(dir, 'verify-', '.md');
  res.verify = k;
  if (k === 0) {
    res.unresolved = confirmed.length;
  } else {
    const vtext = readFileSync(join(dir, `verify-${k}.md`), 'utf8');
    const vfm = frontmatter(vtext);
    const vrows = rows(vtext);
    const status = new Map(vrows.map((x) => [x.id, x.cells[0]]));
    for (const x of vrows) if (!['resolved', 'unresolved'].includes(x.cells[0])) problems.push(`verify-${k}.md: ${x.id} status '${x.cells[0]}'`);
    for (const id of confirmed) if (!status.has(id)) problems.push(`verify-${k}.md: confirmed finding ${id} has no row`);
    res.unresolved = confirmed.filter((id) => status.get(id) !== 'resolved').length;
    const now = digest(fd.abs, 'design').digest;
    if (!/^sha256:[0-9a-f]{64}$/.test(vfm?.input_digest ?? '')) problems.push(`verify-${k}.md: input_digest is missing`);
    else if (vfm.input_digest !== now) {
      res.fresh = false;
      // Artifacts changed after the verify: whatever it called resolved is no longer evidence.
      res.unresolved = confirmed.length;
    }
  }
  const acc = join(dir, 'operator-accepted.md');
  if (existsSync(acc)) {
    const afm = frontmatter(readFileSync(acc, 'utf8')) ?? {};
    res.accepted = String(afm.accepted_verify) === String(k) && /^"?human:[A-Za-z0-9._-]+"?$/.test(afm.accepted_by ?? '');
    if (!res.accepted) problems.push(`operator-accepted.md does not accept verify-${k} by a human operator`);
  }
  if (final) {
    if (res.undecided) problems.push(`${res.undecided} forks are undecided`);
    if (res.unresolved && !res.accepted) problems.push(`${res.unresolved} confirmed findings are unresolved and the operator has not accepted them`);
    if (!res.fresh && !res.accepted) problems.push(`verify-${k}.md is stale: the design artifacts changed after it`);
  }
  return { ok: problems.length === 0, ...res, problems };
}

/** analysis-report.md: frontmatter counts must equal the table rows and the input digest must be current. */
export function analysisStatus(root, fd, { final = false } = {}) {
  const file = `${fd.rel}/analysis-report.md`;
  const p = join(fd.abs, 'analysis-report.md');
  const res = { present: false, fresh: false, critical: 0, high: 0, medium: 0, low: 0, coverage: 0, file };
  if (!existsSync(p)) return { ok: false, ...res, problems: [`${file} is missing`] };
  res.present = true;
  const text = readFileSync(p, 'utf8');
  const fm = frontmatter(text);
  const problems = [];
  if (!fm) return { ok: false, ...res, problems: [`${file} has no frontmatter`] };
  for (const s of ['critical', 'high', 'medium', 'low']) {
    if (!/^[0-9]+$/.test(fm[s] ?? '')) problems.push(`${file}: ${s} '${fm[s] ?? ''}' is not a count`);
    else res[s] = Number(fm[s]);
    // /speckit-analyze writes severities in capitals in the findings table (CRITICAL, HIGH, MEDIUM, LOW).
    const n = text.split(/\r?\n/).filter((l) => /^\|/.test(l) && l.split('|').slice(1, -1).some((c) => c.trim() === s.toUpperCase())).length;
    if (/^[0-9]+$/.test(fm[s] ?? '') && n !== Number(fm[s])) problems.push(`${file}: frontmatter ${s} ${fm[s]} but ${n} table rows are ${s.toUpperCase()}`);
  }
  if (!/^[0-9]+(\.[0-9]+)?$/.test(fm.coverage ?? '')) problems.push(`${file}: coverage '${fm.coverage ?? ''}' is not a number`);
  else res.coverage = Number(fm.coverage);
  const now = digest(fd.abs, 'tasks').digest;
  if (!/^sha256:[0-9a-f]{64}$/.test(fm.input_digest ?? '')) problems.push(`${file}: input_digest is missing`);
  res.fresh = fm.input_digest === now;
  if (final && !res.fresh) problems.push(`${file} is stale: spec, plan, design or tasks changed after the analysis`);
  return { ok: problems.length === 0, ...res, problems };
}

async function main(argv) {
  const [cmd, arg] = argv;
  const final = argv.includes('--final');
  let root;
  let fd;
  try {
    root = repoRoot();
    fd = featureDir(root);
  } catch (err) {
    process.stdout.write(`${JSON.stringify({ ok: false, problems: [err.message] })}\n`);
    return 1;
  }
  let res;
  switch (cmd) {
    case 'digest':
      if (!INPUTS[arg]) break;
      process.stdout.write(`${JSON.stringify({ ok: true, kind: arg, feature: fd.rel, ...digest(fd.abs, arg) })}\n`);
      return 0;
    case 'spec-status': res = specStatus(root, fd, { final }); break;
    case 'squad-status': res = squadStatus(root, fd, { final, architecture: await architectureFor(root, fd) }); break;
    case 'analysis-status': res = analysisStatus(root, fd, { final }); break;
    default: break;
  }
  if (!res) {
    process.stderr.write('usage: evidence.mjs digest spec|design|tasks | spec-status [--final] | squad-status [--final] | analysis-status [--final]\n');
    return 2;
  }
  process.stdout.write(`${JSON.stringify(res)}\n`);
  return res.ok ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  // A throw inside a status is not a judged "not ok" (exit 1): it fails closed with exit 2 and a one-line error.
  main(process.argv.slice(2)).then(
    (code) => { process.exitCode = code; },
    (error) => {
      process.stderr.write(`evidence: ${String(error?.message ?? error).split('\n')[0]}\n`);
      process.exitCode = 2;
    },
  );
}
