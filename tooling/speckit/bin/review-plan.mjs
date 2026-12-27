#!/usr/bin/env node
// Review depth of the Studio flow, from governance/classes.json and governance/bounds.json.
//
//   review-plan.mjs plan <class> [--areas a,b]   steps, agents and lenses for a class, with the minimum agent calls
//   review-plan.mjs current                      class and areas of the current feature (from its triage record)
//   review-plan.mjs lenses <round>               squad lenses of round <round> for the current feature
//
// Architect Andy (plan D1): a class with "architecture_review": true gets the architecture lens in every squad round,
// the three architect-andy steps (post-task, per phase, landing), the keys architecture_review and
// landing_architecture_review, and their costs. `plan <class>` is class-only. `current` and `lenses` decide per
// feature with architectureApplies() of architecture-evidence.mjs, the rule every gate uses: a feature listed in
// classes.json architecture_legacy gets its class's plan without Andy, byte for byte as before; a list that cannot be
// read fails closed (exit 1). Classes without Andy (the op classes) print exactly what they printed before.
//   review-plan.mjs areas <base-sha>             areas suggested by the paths changed in <base-sha>..HEAD
//   review-plan.mjs phase <N>                    review lenses of phase N of the current feature (FR-013): the class's
//                                                review_lenses, the approved areas (required ones included) that have
//                                                no area_paths or whose area_paths match a phase path, and every
//                                                stack lens (stack_lenses) whose area_paths match a phase path. The
//                                                phase paths are the tasks paths of phase N (lib/phase-paths.mjs) and
//                                                the files changed in <base.sha>..HEAD, both without specs/ and ops/.
//   review-plan.mjs bounds                       the loop bounds
//
// Prints one JSON object. Exit 0 ok, 1 when the records are missing or invalid (fail closed), 2 on a usage error.
// It takes no path from its arguments: the feature comes from .specify/feature.json and is checked against
// specs/NNN-x or ops/NNN-x, the triage record against triage/NNN-x.md, both inside the repository root.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PhasePathError, loadRootFiles, matchesPattern, phasePaths, topLevelDirs } from './lib/phase-paths.mjs';
import { architectureApplies } from './architecture-evidence.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const governance = resolve(here, '..', 'governance');
const FEATURE_RE = /^(specs|ops)\/[0-9]{3,}-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TRIAGE_RE = /^triage\/[0-9]{3,}-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const SHA_RE = /^[0-9a-f]{7,64}$/;
const FEATURE_RECORDS = ['specs/', 'ops/'];

export function loadGovernance(dir = governance) {
  return {
    classes: JSON.parse(readFileSync(join(dir, 'classes.json'), 'utf8')),
    bounds: JSON.parse(readFileSync(join(dir, 'bounds.json'), 'utf8')),
  };
}

/** Frontmatter of a markdown record: `key: value` lines between the first two `---` lines. Lists in [a, b] form. */
export function frontmatter(text) {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== '---') return null;
  const out = {};
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === '---') return out;
    const m = /^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/.exec(lines[i]);
    if (!m) continue;
    let v = m[2].trim();
    if (/^\[.*\]$/.test(v)) {
      v = v.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    } else {
      v = v.replace(/^"(.*)"$/, '$1');
    }
    out[m[1]] = v;
  }
  return null;
}

/**
 * Steps, agents and lenses for a class and its approved areas. Throws on an unknown class or area, or a class without
 * a boolean architecture_review. `andy` defaults to the class's architecture_review; `current` and `lenses` pass the
 * feature's architectureApplies() result, which is false for a listed legacy feature.
 */
export function plan(gov, cls, areas = [], { andy } = {}) {
  const c = gov.classes.classes[cls];
  if (!c) throw new Error(`unknown class '${cls}'; one of: ${Object.keys(gov.classes.classes).join(', ')}`);
  if (typeof c.architecture_review !== 'boolean') throw new Error(`class '${cls}' has no boolean architecture_review in classes.json`);
  const arch = (andy ?? c.architecture_review) && c.architecture_review;
  const lensNames = Object.keys(gov.classes.lenses);
  for (const a of areas) if (!lensNames.includes(a)) throw new Error(`unknown area '${a}'`);
  // A nested array is an any-of group: satisfied by any one member among the areas, and only the members held are
  // added; an unmet group is reported as missing and adds none (FR-012, research R5).
  const required = c.required_areas ?? [];
  const missing = required.filter((r) => (Array.isArray(r) ? !r.some((m) => areas.includes(m)) : !areas.includes(r)));
  const held = required.flatMap((r) => (Array.isArray(r) ? r.filter((m) => areas.includes(m)) : [r]));
  const allAreas = [...new Set([...areas, ...held])];
  const squad = c.squad_lenses.length ? [...new Set([...c.squad_lenses, ...allAreas, ...(arch ? ['architecture'] : [])])] : [];
  const review = [...new Set([...c.review_lenses, ...allAreas])];
  const cost = gov.classes.agent_cost;
  const steps = [];
  let agents = 0;
  const add = (step, who, n = 1) => { steps.push({ step, agent: who, calls: n }); agents += who ? n : 0; };
  add('triage', 'triage-tara', cost.triage);
  add('operator gate: triage', null, 0);
  if (c.route === 'op') {
    if (c.op_setup === 'agent') add('op setup', 'planner-pim', cost.op_setup_agent);
    else add('op scaffold (op-new.sh --scaffold)', null, 0);
    add('operator gate: op', null, 0);
  } else {
    add('specify (orchestrator)', null, 0);
    if (c.spec_check) add('spec check', 'analyst-anouk', cost.spec_check);
    add('operator gate: spec', null, 0);
    add('plan (orchestrator)', null, 0);
    if (squad.length) {
      add(`squad round 1 lenses: ${squad.join(', ')}`, 'lens-lotte', squad.length * cost.squad_lens);
      add('refute', 'refuter-rik', cost.refute);
    }
    add('operator gate: plan', null, 0);
    add('tasks (orchestrator)', null, 0);
    if (c.analyze) add('analysis after tasks', 'analyst-anouk', cost.analyze);
    if (arch) add('architecture post-task review', 'architect-andy', cost.architecture_review);
    add('operator gate: tasks', null, 0);
  }
  add('implement phase (per phase)', 'implementer-ivan', cost.implement);
  add('tdd-check.sh (script)', null, 0);
  if (arch) add('architecture phase review (per phase)', 'architect-andy', cost.architecture_review);
  if (c.phase_review) add(`phase review (per phase; lenses: ${review.join(', ') || 'none'})`, 'reviewer-renata', cost.phase_review);
  add('operator gate: feature', null, 0);
  if (c.landing_review) add('landing review', 'reviewer-renata', cost.landing_review);
  if (arch) add('architecture landing review', 'architect-andy', cost.architecture_review);
  const andyKeys = arch ? { architecture_review: true, landing_architecture_review: true } : {};
  const andyCalls = arch ? cost.architecture_review : 0;
  return {
    class: cls,
    route: c.route,
    summary: c.summary,
    tdd: c.tdd,
    areas: allAreas,
    missing_required_areas: missing,
    squad_lenses_round1: squad,
    squad_lenses_later: squad.length ? ['fresh', ...(arch ? ['architecture'] : [])] : [],
    review_lenses: review,
    landing_review: c.landing_review,
    ...andyKeys,
    steps,
    agents_min_one_phase: agents,
    agents_per_extra_phase: cost.implement + (c.phase_review ? cost.phase_review : 0) + andyCalls,
    agents_per_review_fix_round: cost.implement + cost.phase_review + andyCalls,
    agents_per_squad_fix_pass: squad.length ? 2 : 0,
    agents_per_later_squad_round: squad.length ? 2 + andyCalls : 0,
    bounds: gov.bounds,
  };
}

// git from fixed system locations only, never from a PATH entry the caller controls.
const GIT = ['/usr/bin/git', '/usr/local/bin/git', '/opt/homebrew/bin/git', '/bin/git'].find((p) => existsSync(p));

function git(root, args) {
  if (!GIT) throw new Error('git not found in /usr/bin, /usr/local/bin, /opt/homebrew/bin or /bin');
  return execFileSync(GIT, args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function inside(root, rel) {
  const p = resolve(root, rel);
  if (!existsSync(p)) return null;
  const real = realpathSync(p);
  return real === root || real.startsWith(root + sep) ? real : null;
}

/** Feature dir, triage record path and its frontmatter for the current feature, or { problems }. */
export function currentFeature(root) {
  const problems = [];
  let fd = null;
  try {
    const fj = JSON.parse(readFileSync(join(root, '.specify', 'feature.json'), 'utf8'));
    fd = String(fj.feature_directory ?? '').replace(/\/+$/, '');
    if (fd.startsWith(root + '/')) fd = fd.slice(root.length + 1);
  } catch {
    return { problems: ['no current feature: .specify/feature.json is missing or not JSON'] };
  }
  if (!FEATURE_RE.test(fd) || !inside(root, fd)) return { problems: [`feature directory '${fd}' is not specs/NNN-x or ops/NNN-x inside the repository`] };
  let ref = '';
  const tref = inside(root, join(fd, 'triage.ref'));
  const opmd = inside(root, join(fd, 'op.md'));
  if (tref) ref = readFileSync(tref, 'utf8').trim();
  else if (opmd) ref = String(frontmatter(readFileSync(opmd, 'utf8'))?.triage ?? '');
  if (!TRIAGE_RE.test(ref) || !inside(root, ref)) {
    problems.push(`${fd} is not linked to a triage record (triage.ref or op.md triage: field), got '${ref}'`);
    return { fd, problems };
  }
  const fm = frontmatter(readFileSync(inside(root, ref), 'utf8'));
  if (!fm) problems.push(`${ref} has no frontmatter`);
  return { fd, ref, fm: fm ?? {}, problems };
}

export function classOf(gov, rec) {
  const problems = [];
  const cls = rec.fm?.class;
  const areas = Array.isArray(rec.fm?.areas) ? rec.fm.areas : (rec.fm?.areas ? [rec.fm.areas] : []);
  if (!cls || !gov.classes.classes[cls]) problems.push(`${rec.ref}: class '${cls ?? ''}' is not one of ${Object.keys(gov.classes.classes).join(', ')}`);
  for (const a of areas) if (!gov.classes.lenses[a]) problems.push(`${rec.ref}: area '${a}' is not a known lens`);
  if (rec.fm?.status !== 'approved') problems.push(`${rec.ref}: status is '${rec.fm?.status ?? ''}', not approved`);
  return { cls, areas, problems };
}

/** A required area as text: a name, or "one of a, b, c" for an any-of group. */
export function areaText(r) {
  return Array.isArray(r) ? `one of ${r.join(', ')}` : r;
}

/**
 * True when a path matches area path patterns: a positive pattern matches the path or its file name (so a root-file
 * pattern such as eslint*.mjs also matches a nested file of that name), and no "!" pattern matches the path (R2).
 */
export function areaMatches(patterns, path) {
  const name = path.split('/').pop();
  const fileName = name && !name.includes('*') && name !== path ? name : null;
  const positive = patterns.filter((p) => !p.startsWith('!'));
  const excluded = patterns.filter((p) => p.startsWith('!')).map((p) => p.slice(1));
  return positive.some((p) => matchesPattern(p, path) || (fileName !== null && matchesPattern(p, fileName)))
    && !excluded.some((p) => matchesPattern(p, path));
}

const areaPatterns = (gov, area) => gov.classes.area_paths.find((e) => e.area === area)?.patterns ?? null;

export function suggestAreas(gov, paths) {
  const found = new Set();
  for (const { area, patterns } of gov.classes.area_paths) {
    if (paths.some((p) => areaMatches(patterns, p))) found.add(area);
  }
  return [...found];
}

/**
 * Review lenses of a phase from its path set (FR-013, research R5): the class's review_lenses always; each approved
 * area (pl.areas, the class's required areas included) without area_paths or whose area_paths match a path; each
 * stack lens whose area_paths match a path. `pl` is plan() of the feature's class and areas.
 */
export function phaseLenses(gov, cls, pl, paths) {
  const matches = (area) => paths.some((p) => areaMatches(areaPatterns(gov, area), p));
  const kept = pl.areas.filter((a) => areaPatterns(gov, a) === null || matches(a));
  const stack = (gov.classes.stack_lenses ?? []).filter((l) => areaPatterns(gov, l) !== null && matches(l));
  const lenses = [...new Set([...gov.classes.classes[cls].review_lenses, ...kept, ...stack])];
  return { lenses, stack_lenses: stack, dropped_areas: pl.areas.filter((a) => !lenses.includes(a)) };
}

/** Phase N's path set: its tasks paths and the files changed since its base.sha, feature records dropped; or { problems }. */
function phasePathSet(root, fd, phase) {
  const tasksFile = inside(root, join(fd, 'tasks.md'));
  if (!tasksFile) return { problems: [`${fd}/tasks.md is missing`] };
  let tasksPaths;
  try {
    const rootFiles = loadRootFiles(join(governance, 'root-files.json'));
    tasksPaths = phasePaths(readFileSync(tasksFile, 'utf8'), phase, { rootFiles, topLevelDirs: topLevelDirs(root, GIT) });
  } catch (err) {
    return { problems: [err instanceof PhasePathError ? `phase ${phase}: ${err.message}` : err.message] };
  }
  if (tasksPaths === null) return { problems: [`${fd}/tasks.md has no "## Phase ${phase}:" section`] };
  const baseRel = join(fd, 'reviews', `phase-${phase}`, 'base.sha');
  const baseFile = inside(root, baseRel);
  const base = baseFile ? readFileSync(baseFile, 'utf8').trim() : '';
  if (!SHA_RE.test(base)) return { problems: [`${baseRel} is missing or not a commit id: the phase was not started through the story workflow`] };
  let changed;
  try {
    git(root, ['cat-file', '-e', `${base}^{commit}`]);
    changed = git(root, ['diff', '--name-only', '--no-renames', `${base}..HEAD`, '--']).split('\n').filter(Boolean);
  } catch {
    return { problems: [`${baseRel}: ${base} is not a commit in this repository`] };
  }
  const diffPaths = changed.filter((p) => !FEATURE_RECORDS.some((r) => p.startsWith(r)));
  return { base, paths: [...new Set([...tasksPaths, ...diffPaths])].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)), problems: [] };
}

function out(obj, code = 0) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
  process.exit(code);
}

function main(argv) {
  const gov = loadGovernance();
  const [cmd, ...rest] = argv;
  let root;
  try {
    root = realpathSync(git(process.cwd(), ['rev-parse', '--show-toplevel']).trim());
  } catch {
    root = null;
  }
  switch (cmd) {
    case 'bounds':
      return out(gov.bounds);
    case 'plan': {
      const cls = rest[0];
      const i = rest.indexOf('--areas');
      const areas = i >= 0 ? String(rest[i + 1] ?? '').split(',').map((s) => s.trim()).filter(Boolean) : [];
      try {
        return out(plan(gov, cls, areas));
      } catch (err) {
        process.stderr.write(`review-plan: ${err.message}\n`);
        return process.exit(2);
      }
    }
    case 'current':
    case 'lenses':
    case 'phase': {
      const phase = rest[0];
      if (cmd === 'phase' && !/^[1-9][0-9]*$/.test(phase ?? '')) { process.stderr.write('review-plan: phase <N>\n'); return process.exit(2); }
      if (!root) return out({ ok: false, problems: ['not inside a git repository'] }, 1);
      const rec = currentFeature(root);
      if (rec.problems.length) return out({ ok: false, problems: rec.problems }, 1);
      const c = classOf(gov, rec);
      if (c.problems.length) return out({ ok: false, record: rec.ref, problems: c.problems }, 1);
      let andy;
      try {
        andy = architectureApplies(root, rec.fd);
      } catch (err) {
        return out({ ok: false, record: rec.ref, problems: [`architecture applicability: ${err.message}`] }, 1);
      }
      const p = plan(gov, c.cls, c.areas, { andy });
      if (p.missing_required_areas.length) {
        return out({ ok: false, record: rec.ref, problems: [`class ${c.cls} requires areas ${p.missing_required_areas.map(areaText).join('; ')} in the triage record`] }, 1);
      }
      if (cmd === 'phase') {
        const set = phasePathSet(root, rec.fd, phase);
        if (set.problems.length) return out({ ok: false, phase, problems: set.problems }, 1);
        const l = phaseLenses(gov, c.cls, p, set.paths);
        return out({ ok: true, phase, feature: rec.fd, class: c.cls, base: set.base, paths: set.paths, areas: p.areas, dropped_areas: l.dropped_areas, stack_lenses: l.stack_lenses, lenses: l.lenses });
      }
      if (cmd === 'current') {
        const andyKeys = andy ? { architecture_review: p.architecture_review, landing_architecture_review: p.landing_architecture_review } : {};
        return out({ ok: true, feature: rec.fd, record: rec.ref, class: c.cls, areas: p.areas, route: p.route, tdd: p.tdd, review_lenses: p.review_lenses, landing_review: p.landing_review, agents_min_one_phase: p.agents_min_one_phase, ...andyKeys });
      }
      const r = rest[0];
      if (!/^[1-9][0-9]*$/.test(r ?? '')) { process.stderr.write('review-plan: lenses <round>\n'); return process.exit(2); }
      const lenses = Number(r) === 1 ? p.squad_lenses_round1 : p.squad_lenses_later;
      return out({ ok: true, round: Number(r), class: c.cls, lenses });
    }
    case 'areas': {
      const base = rest[0] ?? '';
      if (!SHA_RE.test(base)) { process.stderr.write('review-plan: areas <base-sha>\n'); return process.exit(2); }
      if (!root) return out({ ok: false, problems: ['not inside a git repository'] }, 1);
      const paths = git(root, ['diff', '--name-only', '--no-renames', `${base}..HEAD`, '--']).split('\n').filter(Boolean);
      return out({ ok: true, base, files: paths.length, areas: suggestAreas(gov, paths) });
    }
    default:
      process.stderr.write('usage: review-plan.mjs plan <class> [--areas a,b] | current | lenses <round> | areas <base-sha> | phase <N> | bounds\n');
      return process.exit(2);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
// Exported for tests.
export const _internal = { FEATURE_RE, TRIAGE_RE, relative };
