#!/usr/bin/env node
// The implementer profile scorecard (contracts/scorecard-cli.md, FR-016..FR-021, FR-029, FR-030). Works on the
// repository of its working directory; its tests run it only on temporary fixture repositories, and no gate runs it
// on this repository's records (FR-024).
//
//   profile-scorecard.mjs measure    JSON of every phase measurement (data-model "Phase measurement") on stdout
//   profile-scorecard.mjs generate   writes docs/governance/profile-scorecard.md
//   profile-scorecard.mjs check      exit 1 when that file differs from what generate writes
//   profile-scorecard.mjs refresh    writes docs/governance/remote-signals.json from read-only `gh api` GET calls
//
// measure, generate and check read only the checked-out content (specs/*/ and ops/*/ records: route.json, round-k.md
// frontmatter and findings tables, operator-accepted.md, reviews/landing.json, reviews/history-map.txt), classes.json,
// the remote-signal snapshot, the commit messages of HEAD's history (reverts) and the first-parent history of HEAD's
// .claude/agents/<profile>.md (amendment windows, FR-026). No other ref, no network, no clock.
// Exit 0 ok, 1 invalid input or a check mismatch, 2 usage.
//
// Amendment windows (research R11): a window of a profile opens at each first-parent commit of HEAD that changes the
// hash of its stack section (implementer-ivan: general notes section), computed by lib/profile-section.mjs like the
// router's; "before-first" is the window before the section existed (hash null). A phase is in the latest window
// whose hash equals the profile_section of its route.json, or "unknown" when none does. Amendment candidates
// (FR-022): a (profile, category) seen in findings of two or more phases of the profile's latest window; a report
// only, which changes nothing.
//
// Binaries: the repository lookup, the amendment windows and the revert scan run the first of route-implementer.mjs's
// GIT_LOCATIONS that exists, and refresh runs the first of GH_LOCATIONS that exists (/usr/bin/gh for distribution
// packages and the GitHub Actions runners, /usr/local/bin/gh for the upstream installer and Homebrew on Intel macOS,
// /opt/homebrew/bin/gh for Homebrew on Apple silicon); neither is ever found on PATH. A missing git is a refusal; a
// missing gh reads no source, so every queried SHA is {"read": false}.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sectionHash } from './lib/profile-section.mjs';
import { GIT_LOCATIONS } from './route-implementer.mjs';

const IVAN = 'implementer-ivan';
const SCORECARD = 'docs/governance/profile-scorecard.md';
const SNAPSHOT = 'docs/governance/remote-signals.json';
const CLASSES = 'tooling/speckit/governance/classes.json';
const SHA_RE = /^[0-9a-f]{40}$/;
const UNKNOWN = 'unknown';
const BEFORE_FIRST = 'before-first';
const UNCATEGORIZED = 'uncategorized';
const HASH_RE = /^sha256:[0-9a-f]{64}$/;
const SIGNALS = ['routing', 'reverts', 'follow_ups', 'reruns', 'flaky'];
const USAGE = 'usage: profile-scorecard.mjs measure | generate | check | refresh';
export const GH_LOCATIONS = ['/usr/bin/gh', '/usr/local/bin/gh', '/opt/homebrew/bin/gh'];
const firstExisting = (locations) => locations.find((loc) => existsSync(loc)) ?? null;
// The git and gh of this run: cli() sets them, from the fixed locations unless a test passes them (null: none found).
const bins = { gh: null, git: null };

class Refusal extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}

const isDir = (p) => existsSync(p) && statSync(p).isDirectory();
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const byProfile = (a, b) => (a === b ? 0 : a === IVAN ? -1 : b === IVAN ? 1 : byText(a, b));

function sorted(v) {
  if (Array.isArray(v)) return v.map(sorted);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort(byText).map((k) => [k, sorted(v[k])]));
  return v;
}
const toJson = (v) => `${JSON.stringify(sorted(v), null, 2)}\n`;

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    throw new Refusal(`${file} is not valid JSON`);
  }
}

// ---------- inputs ----------

function loadClasses() {
  const c = existsSync(CLASSES) ? readJson(CLASSES) : {};
  const categories = Array.isArray(c.finding_categories) ? c.finding_categories.filter((x) => typeof x === 'string') : [];
  const minSample = Number.isInteger(c.scorecard?.min_sample) && c.scorecard.min_sample >= 0 ? c.scorecard.min_sample : 5;
  return { categories, minSample, repository: c.scorecard?.repository };
}

// specs/NNN-x and ops/NNN-x, by number, then by path.
function features() {
  const out = [];
  for (const kind of ['specs', 'ops']) {
    if (!isDir(kind)) continue;
    for (const name of readdirSync(kind)) {
      if (/^[0-9]{3,}-[a-z0-9-]+$/.test(name) && isDir(join(kind, name))) out.push({ path: `${kind}/${name}`, name, number: Number(name.split('-')[0]) });
    }
  }
  return out.sort((a, b) => a.number - b.number || byText(a.path, b.path));
}

// key: value. The value is what follows the blanks after the colon and holds no line terminator; it starts with a
// non-space, so no two quantifiers overlap and the match cannot backtrack. An empty value is group 2 = "".
export const FRONTMATTER_LINE = /^([a-z_]+):\s*((?:\S[^\n\r\u2028\u2029]*)?)$/;

function frontmatter(text) {
  const lines = text.split('\n');
  const fm = {};
  if (lines[0] !== '---') return fm;
  for (let i = 1; i < lines.length && lines[i] !== '---'; i++) {
    const m = FRONTMATTER_LINE.exec(lines[i]);
    if (m) fm[m[1]] = m[2].trim().replace(/^"(.*)"$/, '$1');
  }
  return fm;
}

const cells = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

// The rows of the first table under "## Findings", each as { header: cell }.
function findingsTable(text) {
  const lines = text.split('\n');
  const at = lines.findIndex((l) => /^## Findings\s*$/.test(l));
  if (at < 0) return { headers: [], rows: [] };
  let i = at + 1;
  while (i < lines.length && !lines[i].startsWith('|') && !lines[i].startsWith('## ')) i++;
  if (i >= lines.length || !lines[i].startsWith('|')) return { headers: [], rows: [] };
  const headers = cells(lines[i]);
  const rows = [];
  for (i += 1; i < lines.length && lines[i].startsWith('|'); i++) {
    if (/^\|[\s:|-]+\|$/.test(lines[i].trim())) continue;
    const c = cells(lines[i]);
    rows.push(Object.fromEntries(headers.map((h, k) => [h, c[k] ?? ''])));
  }
  return { headers, rows };
}

function landingRecord(fd) {
  const file = join(fd, 'reviews', 'landing.json');
  if (!existsSync(file)) return null;
  const r = readJson(file);
  const shaList = (x) => Array.isArray(x) && x.every((s) => typeof s === 'string');
  const okBucket = (b) => b && typeof b === 'object' && shaList(b.commits) && Number.isInteger(b.count);
  const okSha = (s) => s === null || s === undefined || typeof s === 'string';
  if (!r || typeof r !== 'object' || Array.isArray(r) || !r.phases || typeof r.phases !== 'object' || !Object.values(r.phases).every(okBucket)
    || !okBucket(r.landing) || !shaList(r.followed_up ?? []) || !okSha(r.squash) || !okSha(r.head)) {
    throw new Refusal(`${file} is not a landing record`);
  }
  return { ...r, followed_up: r.followed_up ?? [], squash: r.squash ?? null, head: r.head ?? null };
}

// reviews/history-map.txt: old -> new, resolved through later folds.
function historyMap(fd) {
  const file = join(fd, 'reviews', 'history-map.txt');
  const map = new Map();
  if (!existsSync(file)) return map;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = /^([0-9a-f]{40}) ([0-9a-f]{40})$/.exec(line.trim());
    if (m) map.set(m[1], m[2]);
  }
  return map;
}
function resolveMapped(map, sha) {
  let s = sha;
  for (let i = 0; i < 100 && map.has(s); i++) s = map.get(s);
  return s;
}

function readPhase(fd, n, categories, uncategorized) {
  const dir = join(fd, 'reviews', `phase-${n}`);
  let profile = 'unattributed';
  let section; // the recorded profile_section; undefined when there is no routing record or it records none
  if (existsSync(join(dir, 'route.json'))) {
    const r = readJson(join(dir, 'route.json'));
    if (!r || typeof r.profile !== 'string' || !/^[a-z0-9-]+$/.test(r.profile)) throw new Refusal(`${dir}/route.json has no valid profile`);
    profile = r.profile;
    if (Object.hasOwn(r, 'profile_section')) {
      if (r.profile_section !== null && !(typeof r.profile_section === 'string' && HASH_RE.test(r.profile_section))) {
        throw new Refusal(`${dir}/route.json has a profile_section that is neither null nor sha256:<hex>`);
      }
      section = r.profile_section;
    }
  }
  const rounds = readdirSync(dir)
    .map((f) => /^round-([0-9]+)\.md$/.exec(f))
    .filter(Boolean)
    .map((m) => Number(m[1]))
    .sort((a, b) => a - b);
  let approved = null;
  let red = false;
  const findings = [];
  for (const k of rounds) {
    const text = readFileSync(join(dir, `round-${k}.md`), 'utf8');
    const fm = frontmatter(text);
    if (approved === null && fm.verdict === 'approved') approved = k;
    if (fm.tdd_check === 'fail' || fm.tdd_check === 'unavailable') red = true;
    const { headers, rows } = findingsTable(text);
    for (const row of rows) {
      const id = row.ID ?? '';
      if (!id) continue;
      let category = UNCATEGORIZED;
      if (headers.includes('Category')) {
        if (categories.includes(row.Category)) category = row.Category;
        else uncategorized.push({ feature: fd, phase: String(n), id, value: row.Category || '-' });
      }
      const lens = headers.includes('Lens') && row.Lens && row.Lens !== '-' ? row.Lens : 'unattributed';
      findings.push({ category, id, lens, severity: (row.Severity ?? '').toLowerCase(), text: row.Finding ?? '' });
    }
  }
  const roundsValue = approved ?? (existsSync(join(dir, 'operator-accepted.md')) ? 'accepted' : UNKNOWN);
  return { profile, section, rounds: roundsValue, red_first_failed: red, findings };
}

// The amendment windows of a profile, oldest first: [{ id: "before-first" | commit, hash: "sha256:..." | null }].
function amendmentWindows(profile) {
  const file = `.claude/agents/${profile}.md`;
  const log = spawnSync(bins.git, ['log', '--first-parent', '--reverse', '--format=%H', 'HEAD', '--', file], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (log.status !== 0) throw new Refusal(`git log of ${file} failed`);
  const windows = [{ hash: null, id: BEFORE_FIRST }];
  for (const commit of log.stdout.split('\n').filter(Boolean)) {
    const shown = spawnSync(bins.git, ['show', `${commit}:${file}`], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const hash = shown.status === 0 ? sectionHash(shown.stdout) : null;
    if (hash !== windows.at(-1).hash) windows.push({ hash, id: commit });
  }
  return windows;
}

// The latest window whose hash equals the recorded one; "unknown" when none does or nothing was recorded.
function windowOf(windows, section) {
  if (section === undefined) return UNKNOWN;
  return windows.findLast((w) => w.hash === section)?.id ?? UNKNOWN;
}

function revertedShas() {
  const r = spawnSync(bins.git, ['log', '--format=%B%x1e', 'HEAD'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Refusal('git log of HEAD failed');
  const out = [];
  for (const m of r.stdout.matchAll(/This reverts commit ([0-9a-f]{40})/g)) out.push(m[1]);
  return out;
}

// ---------- measurement ----------

function collect() {
  const { categories, minSample } = loadClasses();
  const uncategorized = [];
  const feats = features().map((f) => ({ ...f, landing: landingRecord(f.path), map: historyMap(f.path) }));
  const phases = [];
  for (const f of feats) {
    const reviews = join(f.path, 'reviews');
    if (!isDir(reviews)) continue;
    const ns = readdirSync(reviews)
      .map((d) => /^phase-([0-9]+)$/.exec(d))
      .filter((m) => m && isDir(join(reviews, m[0])))
      .map((m) => Number(m[1]))
      .sort((a, b) => a - b);
    for (const n of ns) phases.push({ f, n, ...readPhase(f.path, n, categories, uncategorized) });
  }
  const unattributed = [];
  const key = (fpath, n) => `${fpath}#${n}`;
  const windows = Object.fromEntries([...new Set([IVAN, ...phases.map((ph) => ph.profile).filter((x) => x !== 'unattributed')])].map((pr) => [pr, amendmentWindows(pr)]));
  const sections = new Map(phases.map((ph) => [key(ph.f.path, ph.n), ph.section]));

  // Recorded commits: phase commits, landing-bucket commits and merged heads of every landing record.
  const phaseOf = new Map();
  const featureOf = new Map();
  for (const f of feats) {
    if (!f.landing) continue;
    for (const [n, b] of Object.entries(f.landing.phases)) for (const c of b.commits) phaseOf.set(c, key(f.path, Number(n)));
    for (const c of f.landing.landing.commits) featureOf.set(c, f.path);
    if (f.landing.head) featureOf.set(f.landing.head, f.path);
  }

  // Reverts (FR-018): a recorded phase commit counts for its phase; a squash SHA for every phase of its feature.
  const reverts = new Map();
  const featureLevel = new Map(); // phase key -> reverts of its feature's squash SHA (shown as feature-level)
  const squashOf = new Map(feats.filter((f) => f.landing?.squash).map((f) => [f.landing.squash, f]));
  for (const sha of revertedShas()) {
    if (phaseOf.has(sha)) reverts.set(phaseOf.get(sha), (reverts.get(phaseOf.get(sha)) ?? 0) + 1);
    else if (squashOf.has(sha)) {
      for (const ph of phases.filter((x) => x.f === squashOf.get(sha))) {
        const k = key(ph.f.path, ph.n);
        reverts.set(k, (reverts.get(k) ?? 0) + 1);
        featureLevel.set(k, (featureLevel.get(k) ?? 0) + 1);
      }
    } else unattributed.push(['reverts', '-', sha, 1]);
  }

  // Follow-ups (FR-028): every landing record's followed_up entries.
  const followUps = new Map();
  for (const f of feats) {
    for (const v of f.landing?.followed_up ?? []) {
      const m = /^([0-9]{3,}-[a-z0-9-]+)\/phase-([0-9]+)$/.exec(v);
      const target = m && phases.find((ph) => ph.f.name === m[1] && ph.n === Number(m[2]));
      if (target) followUps.set(key(target.f.path, target.n), (followUps.get(key(target.f.path, target.n)) ?? 0) + 1);
      else unattributed.push(['follow_ups', f.path, v, 1]);
    }
  }

  // CI signals from the committed snapshot; a SHA maps to a phase directly or through its feature's history map.
  const snapshot = existsSync(SNAPSHOT) ? readJson(SNAPSHOT) : null;
  if (snapshot && (typeof snapshot.sources !== 'object' || snapshot.sources === null || Array.isArray(snapshot.sources))) throw new Refusal(`${SNAPSHOT} has no sources object`);
  const sources = snapshot?.sources ?? null;
  const headsOf = new Map(); // phase key -> SHAs whose CI events belong to it
  for (const [c, k] of phaseOf) headsOf.set(k, [...(headsOf.get(k) ?? []), c]);
  const attribute = (sha) => {
    if (phaseOf.has(sha)) return { phase: phaseOf.get(sha) };
    for (const f of feats) {
      if (!f.map.has(sha)) continue;
      const t = resolveMapped(f.map, sha);
      return phaseOf.has(t) ? { phase: phaseOf.get(t) } : { feature: f.path };
    }
    return { feature: featureOf.get(sha) ?? '-' };
  };
  if (sources) {
    for (const f of feats) {
      for (const old of f.map.keys()) {
        const t = resolveMapped(f.map, old);
        if (phaseOf.has(t)) headsOf.set(phaseOf.get(t), [...headsOf.get(phaseOf.get(t)), old]);
      }
    }
    for (const sha of Object.keys(sources).sort(byText)) {
      const s = sources[sha];
      if (!s || s.read !== true) continue;
      const a = attribute(sha);
      if (a.phase) continue;
      for (const sig of ['reruns', 'flaky']) if (Number.isInteger(s[sig]) && s[sig] > 0) unattributed.push([sig, a.feature, sha, s[sig]]);
    }
  }
  const ci = (k, sig) => {
    if (!sources) return UNKNOWN;
    let sum = 0;
    for (const sha of headsOf.get(k) ?? []) {
      const s = sources[sha];
      if (!s || s.read !== true || !Number.isInteger(s[sig])) return UNKNOWN;
      sum += s[sig];
    }
    return sum;
  };

  const measurements = phases.map((ph) => {
    const k = key(ph.f.path, ph.n);
    const landed = ph.f.landing;
    const entry = landed?.phases[String(ph.n)];
    if (ph.profile === 'unattributed') unattributed.push(['routing', ph.f.path, `phase-${ph.n}`, 1]);
    return {
      commits: entry ? entry.count : UNKNOWN,
      feature: ph.f.path,
      findings: ph.findings,
      phase: String(ph.n),
      profile: ph.profile,
      red_first_failed: ph.red_first_failed,
      rounds: ph.rounds,
      signals: {
        flaky: landed ? ci(k, 'flaky') : UNKNOWN,
        follow_ups: landed ? (followUps.get(k) ?? 0) : UNKNOWN,
        reruns: landed ? ci(k, 'reruns') : UNKNOWN,
        revert_scope: featureLevel.has(k) ? 'feature' : 'phase',
        reverts: landed?.squash ? (reverts.get(k) ?? 0) : UNKNOWN,
      },
      window: ph.profile === 'unattributed' ? UNKNOWN : windowOf(windows[ph.profile], ph.section),
    };
  });
  unattributed.sort((a, b) => SIGNALS.indexOf(a[0]) - SIGNALS.indexOf(b[0]) || byText(a[1], b[1]) || byText(a[2], b[2]));
  // Not part of the measurement JSON: how many of each phase's counted reverts are feature-level (FR-018).
  const featureReverts = new Map(measurements.map((m) => [key(m.feature, Number(m.phase)), isNum(m.signals.reverts) ? (featureLevel.get(key(m.feature, Number(m.phase))) ?? 0) : UNKNOWN]));
  return { measurements, unattributed, uncategorized, minSample, featureReverts, windows, sections };
}

// ---------- rendering ----------

const isNum = (v) => typeof v === 'number';
function mean(values) {
  const xs = values.filter(isNum);
  return { n: xs.length, text: xs.length ? `${(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2)} (n=${xs.length})` : `${UNKNOWN} (n=0)` };
}
const count = (k, n) => ({ n, text: `${k} (n=${n})` });
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
function signal(values, extra = '') {
  const xs = values.filter(isNum);
  return { n: xs.length, text: `${sum(xs)} (n=${xs.length}, unknown=${values.length - xs.length}${extra})` };
}

function aggregates(list, featureReverts) {
  const blocking = list.map((m) => m.findings.filter((f) => f.severity === 'blocking').length);
  const notes = list.map((m) => m.findings.filter((f) => f.severity === 'note').length);
  return {
    phases: list.length,
    rounds: mean(list.map((m) => m.rounds)),
    accepted: count(list.filter((m) => m.rounds === 'accepted').length, list.length),
    blocking: mean(blocking),
    notes: mean(notes),
    red: count(list.filter((m) => m.red_first_failed).length, list.length),
    commits: mean(list.map((m) => m.commits)),
    reverts: signal(list.map((m) => m.signals.reverts), `, feature-level=${sum(list.map((m) => featureReverts.get(`${m.feature}#${m.phase}`)).filter(isNum))}`),
    followUps: signal(list.map((m) => m.signals.follow_ups)),
    reruns: signal(list.map((m) => m.signals.reruns)),
    flaky: signal(list.map((m) => m.signals.flaky)),
  };
}

const row = (cols) => `| ${cols.map((c) => String(c).replace(/\|/g, '\\|')).join(' | ')} |`;
const sep = (n) => `|${'---|'.repeat(n)}`;

// Every per-profile aggregate (FR-020, SC-005); "Phases (n)" is the sample size each cell already shows.
const COMPARED = [
  ['Rounds to approval (mean)', 'rounds'],
  ['Accepted without approval', 'accepted'],
  ['Blocking per phase (mean)', 'blocking'],
  ['Notes per phase (mean)', 'notes'],
  ['Red-first failures', 'red'],
  ['Commits per phase, fold-dependent (mean)', 'commits'],
  ['Reverts', 'reverts'],
  ['Follow-ups', 'followUps'],
  ['CI reruns', 'reruns'],
  ['Flaky', 'flaky'],
];

function render({ measurements, unattributed, uncategorized, minSample, featureReverts, windows, sections }) {
  const attributed = measurements.filter((m) => m.profile !== 'unattributed');
  const profiles = [...new Set([IVAN, ...attributed.map((m) => m.profile)])].sort(byProfile);
  const agg = Object.fromEntries(profiles.map((p) => [p, aggregates(attributed.filter((m) => m.profile === p), featureReverts)]));
  const out = [];
  out.push('<!-- Generated by tooling/speckit/bin/profile-scorecard.mjs generate. Do not edit by hand. -->');
  out.push('# Implementer profile scorecard', '');
  out.push('Generated from committed records only. It is a report for the operator: no gate, lens, bound, class or verdict reads it.', '');

  out.push('## Per profile', '');
  const head = ['Profile', 'Phases (n)', 'Rounds to approval (mean, n)', 'Accepted without approval (n)', 'Blocking per phase (mean, n)', 'Notes per phase (mean, n)', 'Red-first failures (n)', 'Commits per phase, fold-dependent (mean, n)', 'Reverts (n, unknown)', 'Follow-ups (n)', 'CI reruns (n, unknown)', 'Flaky (n, unknown)'];
  out.push(row(head), sep(head.length));
  for (const p of profiles) {
    const a = agg[p];
    out.push(row([p, a.phases, a.rounds.text, a.accepted.text, a.blocking.text, a.notes.text, a.red.text, a.commits.text, a.reverts.text, a.followUps.text, a.reruns.text, a.flaky.text]));
  }
  out.push('', 'Commits per phase count the commits left after any history fold; a folded phase shows fewer commits than an unfolded', 'one for the same work.', '');
  out.push("Reverts: feature-level=k: k of the counted reverts come from one revert of a feature's squash-merge commit, which counts once against every phase of that pull request.", '');

  out.push('## Findings by lens and category', '');
  out.push(row(['Profile', 'Lens', 'Category', 'Blocking (n)', 'Notes (n)']), sep(5));
  const cellsBy = new Map();
  for (const m of attributed) {
    for (const f of m.findings) {
      const k = JSON.stringify([m.profile, f.lens, f.category]);
      const c = cellsBy.get(k) ?? { blocking: 0, notes: 0 };
      if (f.severity === 'blocking') c.blocking += 1;
      else if (f.severity === 'note') c.notes += 1;
      cellsBy.set(k, c);
    }
  }
  const keys = [...cellsBy.keys()].map((k) => JSON.parse(k)).sort((a, b) => byProfile(a[0], b[0]) || byText(a[1], b[1]) || byText(a[2], b[2]));
  for (const k of keys) {
    const c = cellsBy.get(JSON.stringify(k));
    out.push(row([...k, c.blocking, c.notes]));
  }
  out.push('');

  out.push(`## Compared with ${IVAN}`, '');
  const specialists = profiles.filter((p) => p !== IVAN);
  if (specialists.length === 0) out.push('No specialist has phases yet.', '');
  for (const s of specialists) {
    out.push(`### ${s}`, '', row(['Aggregate', `${s} (n)`, `${IVAN} (n)`]), sep(3));
    for (const [label, k] of COMPARED) {
      const mine = agg[s][k];
      const base = agg[IVAN][k];
      out.push(row([label, mine.n < minSample || base.n < minSample ? 'insufficient data' : mine.text, base.text]));
    }
    out.push('');
  }
  out.push(`A comparison needs at least ${minSample} phases (scorecard.min_sample) on both sides; otherwise it says insufficient data.`, '');

  const phaseList = (list) => (list.length ? list.map((m) => `${m.feature}#${m.phase}`).join(', ') : '-');
  const blockingMean = (list) => mean(list.map((m) => m.findings.filter((f) => f.severity === 'blocking').length)).text;
  out.push('## Amendment windows', '');
  out.push("A window starts at the commit that changed the profile's stack section (implementer-ivan: its general notes section);", 'before-first is the profile before that section existed. A phase is in the window whose section hash equals the', "profile_section of its routing record, so it stays in the window it was implemented with, whenever its feature landed.", 'A recorded hash that matches no window is listed as window unknown and counts toward no candidate.', '');
  out.push(row(['Profile', 'Window', 'Section hash', 'Phases (n)', 'Blocking per phase (mean, n)', 'Phases']), sep(6));
  for (const pr of profiles) {
    const mine = attributed.filter((m) => m.profile === pr);
    for (const w of windows[pr]) {
      const list = mine.filter((m) => m.window === w.id);
      out.push(row([pr, w.id, w.hash ?? 'none', list.length, blockingMean(list), phaseList(list)]));
    }
    const lost = mine.filter((m) => m.window === UNKNOWN);
    const recorded = (m) => sections.get(`${m.feature}#${m.phase}`) ?? 'none recorded';
    for (const h of [...new Set(lost.map(recorded))].sort(byText)) {
      const list = lost.filter((m) => recorded(m) === h);
      out.push(row([pr, 'window unknown', h, list.length, blockingMean(list), phaseList(list)]));
    }
  }
  out.push('');

  out.push('## Amendment candidates', '');
  out.push("A candidate is a (profile, category) seen in findings of two or more phases routed to that profile, counting only the", "phases in the window of the profile's latest amendment. It is a report only: it leads to a new governance change (an", "issue, then triage) that amends only that profile's stack section, or for implementer-ivan only its general notes section,", 'never the shared contract; that change is reviewed like any change and never self-approved. Nothing is changed automatically.', '');
  out.push(row(['Profile', 'Category', 'Feature', 'Phase', 'Finding', 'Lens', 'Severity', 'Quote']), sep(8));
  for (const pr of profiles) {
    const latest = windows[pr].at(-1).id;
    const byCategory = new Map();
    for (const m of attributed.filter((x) => x.profile === pr && x.window === latest)) {
      for (const f of m.findings) {
        if (f.category === UNCATEGORIZED) continue;
        const c = byCategory.get(f.category) ?? { phases: new Set(), quotes: [] };
        c.phases.add(`${m.feature}#${m.phase}`);
        c.quotes.push([pr, f.category, m.feature, m.phase, f.id, f.lens, f.severity, f.text]);
        byCategory.set(f.category, c);
      }
    }
    for (const cat of [...byCategory.keys()].sort(byText)) {
      const c = byCategory.get(cat);
      if (c.phases.size >= 2) for (const q of c.quotes) out.push(row(q));
    }
  }
  out.push('');

  out.push('## Unattributed', '');
  out.push(row(['Signal', 'Feature', 'Phase or source', 'Count']), sep(4));
  for (const u of unattributed) out.push(row(u));
  out.push('');

  out.push('## Uncategorized categories', '');
  out.push(row(['Feature', 'Phase', 'Finding', 'Category']), sep(4));
  for (const u of uncategorized) out.push(row([u.feature, u.phase, u.id, u.value]));
  return `${out.join('\n')}\n`;
}

// ---------- refresh ----------

function checkRuns(slug, sha) {
  if (!bins.gh) return null;
  const runs = [];
  for (let page = 1; page <= 50; page++) {
    let body;
    try {
      const text = execFileSync(bins.gh, ['api', '--method', 'GET', `repos/${slug}/commits/${sha}/check-runs?filter=all&per_page=100&page=${page}`], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
      body = JSON.parse(text);
    } catch {
      return null;
    }
    if (!body || !Array.isArray(body.check_runs)) return null;
    runs.push(...body.check_runs);
    if (body.check_runs.length < 100) return runs;
  }
  return null;
}

function signalsOf(runs) {
  const byName = new Map();
  for (const r of [...runs].sort((a, b) => (a.id ?? 0) - (b.id ?? 0))) byName.set(r.name, [...(byName.get(r.name) ?? []), r.conclusion]);
  let reruns = 0;
  let flaky = 0;
  for (const cs of byName.values()) {
    reruns += cs.length - 1;
    const failed = cs.findIndex((c) => c === 'failure' || c === 'timed_out');
    if (failed >= 0 && cs.slice(failed + 1).includes('success')) flaky += 1;
  }
  return { flaky, read: true, reruns };
}

function refresh() {
  const { repository } = loadClasses();
  if (typeof repository !== 'string' || !/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(repository)) throw new Refusal(`${CLASSES} scorecard.repository is not <owner>/<repo>`);
  const shas = new Set();
  for (const f of features()) {
    const rec = landingRecord(f.path);
    if (!rec || !Number.isInteger(rec.pr) || rec.pr < 1) continue;
    const recorded = new Set([...Object.values(rec.phases).flatMap((b) => b.commits), ...rec.landing.commits]);
    for (const s of recorded) shas.add(s);
    if (rec.head) shas.add(rec.head);
    const map = historyMap(f.path);
    for (const old of map.keys()) if (recorded.has(resolveMapped(map, old))) shas.add(old);
  }
  const bad = [...shas].filter((s) => !SHA_RE.test(s));
  if (bad.length) throw new Refusal(`recorded SHAs are not 40 hex digits: ${bad.map((s) => JSON.stringify(s)).join(', ')}`);
  const sources = {};
  for (const sha of [...shas].sort(byText)) {
    const runs = checkRuns(repository, sha);
    sources[sha] = runs ? signalsOf(runs) : { read: false };
  }
  mkdirSync('docs/governance', { recursive: true });
  writeFileSync(SNAPSHOT, toJson({ sources }));
  return { snapshot: SNAPSHOT, sources: Object.keys(sources).length, unread: Object.values(sources).filter((s) => !s.read).length };
}

// ---------- main ----------

function main(argv) {
  if (argv.length !== 1) throw new Refusal(USAGE, 2);
  const mode = argv[0];
  if (mode === 'measure') return process.stdout.write(toJson(collect().measurements));
  if (mode === 'generate') {
    mkdirSync('docs/governance', { recursive: true });
    writeFileSync(SCORECARD, render(collect()));
    return process.stdout.write(`${JSON.stringify({ written: SCORECARD })}\n`);
  }
  if (mode === 'check') {
    const want = render(collect());
    const have = existsSync(SCORECARD) ? readFileSync(SCORECARD, 'utf8') : null;
    if (have !== want) throw new Refusal(`${SCORECARD} differs from what generate writes; regenerate it`);
    return process.stdout.write(`${JSON.stringify({ ok: true })}\n`);
  }
  if (mode === 'refresh') return process.stdout.write(`${JSON.stringify(refresh())}\n`);
  throw new Refusal(USAGE, 2);
}

/**
 * Runs one command line. Exported for the tests, which pass the git and gh to run.
 * @param {string[]} argv
 * @param {{ gitBin?: string | null, ghBin?: string | null }} [opts]  null = none found in the fixed locations
 */
export function cli(argv, { gitBin = firstExisting(GIT_LOCATIONS), ghBin = firstExisting(GH_LOCATIONS) } = {}) {
  bins.git = gitBin;
  bins.gh = ghBin;
  try {
    if (!bins.git) throw new Refusal(`git not found in ${GIT_LOCATIONS.map((p) => dirname(p)).join(', ')}`);
    const top = spawnSync(bins.git, ['rev-parse', '--show-toplevel'], { encoding: 'utf8' });
    if (top.status !== 0) throw new Refusal('not inside a git repository', 2);
    process.chdir(top.stdout.trim());
    main(argv);
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    process.stderr.write(`profile-scorecard: ${e.message}\n`);
    process.exit(e.code);
  }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) cli(process.argv.slice(2));
