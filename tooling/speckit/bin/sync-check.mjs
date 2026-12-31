#!/usr/bin/env node
// Checks that the installed Spec Kit copies match their canonical sources, so a hand edit of a generated copy (or a
// forgotten reinstall after editing tooling/speckit/) cannot drift silently.
//
//   node tooling/speckit/bin/sync-check.mjs [--json]
//
// Canonical sources: tooling/speckit/{VERSION,COMMIT,constraints.txt,extensions/<id>/,workflows/<id>/,governance/bounds.json}.
// Installed copies:  .specify/ and .claude/skills/speckit-* (written by tooling/speckit/install.sh).
// Checks:
//   1. VERSION equals the installed Spec Kit version (init-options.json and both integration manifests); COMMIT is a
//      full commit sha and constraints.txt pins every dependency to name==version.
//   2. Every file of each canonical extension is byte-identical (and has the same executable bit) in
//      .specify/extensions/<id>/; the installed copy has no extra files except Spec Kit's renders (.specify-dev/).
//   3. Each command of each extension has a render whose frontmatter names it, points at its source and carries
//      the extension version, and whose body equals the source body (Spec Kit rewrites some relative paths while
//      rendering; a rewritten body is reported so the source can avoid the rewritten form).
//   4. .claude/skills/speckit-<ext>-<cmd>/SKILL.md is a relative symlink that resolves to that render.
//   5. The extension registry lists exactly the canonical extensions, with their versions and the sha256 of their
//      extension.yml (installed_at timestamps are ignored), and extensions.yml installs the same set.
//   6. Each canonical workflow is byte-identical in .specify/workflows/<id>/ and registered with its version and
//      source; no other workflow is installed.
//   7. The core speckit-* skills and scripts match the sha256 recorded in the integration manifests, and no other
//      speckit-* skill exists.
//   8. Every loop bound in the workflows equals governance/bounds.json, so the bounds come from one file.
//   9. The flow's own skills, /ocelle-run and /ocelle-land, exist under .claude/skills/ (studio-run and studio-land
//      are retired); every studio-* workflow id they name is installed, and every profile they name
//      (<role>-<name>, role from PROFILE_ROLES, or an implementer profile name such as rust-randy) has its
//      .claude/agents/<profile>.md.
//  10. Implementer profiles (the fixed set IMPLEMENTER_PROFILES united with governance/routing.json's implementers and
//      specialists): each existing .claude/agents/<p>.md has exactly one <!-- shared-contract:begin --> and one
//      <!-- shared-contract:end --> line, begin first, and the block they enclose is byte-identical to
//      implementer-ivan's; its frontmatter keys and tools equal implementer-ivan's; it has exactly one stack section
//      ("## Stack: <name>"; implementer-ivan: "## General notes") outside the block, and it comes before the block;
//      apart from that section (its own sub-headings included) it has the same "## " headings in the same order and
//      the same headings of every other level (implementer-ivan has none outside the block); after the end marker it
//      has the same text as implementer-ivan (today none); and its frontmatter name is its file name. The intro
//      paragraph before the stack section names the profile, so its wording is a review matter, not compared here.
//      A specialist's agent file and its implementers and specialists entries in routing.json exist together or not
//      at all, and a routing.json name that is not <role>-<name> is reported and never read as a path.
// Exit codes: 0 in sync, 1 drift found, 2 usage or unreadable canonical sources.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync, readlinkSync, realpathSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Which workflow loop is bounded by which key of governance/bounds.json.
export const LOOP_BOUNDS = {
  'studio-spec-check': { checks: 'spec_checks' },
  'studio-plan-squad': {
    'squad-rounds': 'squad_rounds',
    forks: 'fork_prompts',
    batches: 'squad_batches',
    passes: 'fix_verify_passes',
  },
  'studio-story': { rounds: 'review_rounds_per_batch', batches: 'review_batches' },
};

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const isExec = (p) => (statSync(p).mode & 0o111) !== 0;

function walk(dir, base = dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, base, out);
    else out.push(relative(base, p).split(sep).join('/'));
  }
  return out.sort(byCodeUnit);
}

function readJson(p, problems, what) {
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch (err) {
    problems.push(`${what}: cannot read ${p.replace(/^.*?(\.specify|\.claude|tooling)\//, '$1/')} (${err.code ?? err.message})`);
    return null;
  }
}

// Splits "---\n<frontmatter>\n---\n<body>". Returns {fm: {key: scalar}, nested: {key: {k: v}}, body}.
export function splitFrontmatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
  if (!m) return { fm: {}, nested: {}, body: text };
  const fm = {};
  const nested = {};
  let parent = null;
  for (const line of m[1].split('\n')) {
    const top = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    const sub = /^\s{2}([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (top) {
      parent = top[2] === '' ? top[1] : null;
      fm[top[1]] = unquote(top[2]);
      if (parent) nested[parent] = {};
    } else if (sub && parent) nested[parent][sub[1]] = unquote(sub[2]);
  }
  return { fm, nested, body: m[2] };
}

function unquote(v) {
  const t = v.trim();
  if (/^'.*'$/.test(t)) return t.slice(1, -1).replace(/''/g, "'");
  if (/^".*"$/.test(t)) return t.slice(1, -1).replace(/\\"/g, '"');
  return t;
}

// The package.json scripts that run the tooling tests: CI runs test:scripts, the story flow runs test:story-flow (the
// real-tool suites, docs/ci.md). Given tracked test files and package.json's scripts, returns the files named in
// neither, in input order; such a file never runs. Pure: sync-check.test.mjs applies it to the repository.
export const TEST_LISTS = ['test:scripts', 'test:story-flow'];
export function unlistedTests(files, scripts) {
  const named = new Set(TEST_LISTS.flatMap((s) => (scripts?.[s] ?? '').split(/\s+/)));
  return files.filter((f) => !named.has(f));
}

// The flow's skills (operator decision, PR #47: the same /ocelle-run and /ocelle-land as the other Ocelle repositories).
const FLOW_SKILLS = ['ocelle-run', 'ocelle-land'];
const RETIRED_SKILLS = ['studio-run', 'studio-land'];
// Agent profiles are named <role>-<name>; a stack-specialist role (#52) is added here with its profile.
const PROFILE_ROLES = ['triage', 'analyst', 'planner', 'lens', 'refuter', 'verifier', 'implementer', 'reviewer', 'architect'];
// The implementer profiles (#52): implementer-ivan and the stack specialists, which keep their plain names (FR-010).
// Check 10 also takes every name routing.json lists; this fixed set catches a specialist file committed without its
// routing entry.
export const IMPLEMENTER_PROFILES = ['implementer-ivan', 'rust-randy', 'lit-lilly', 'svelte-sven'];
const IVAN = 'implementer-ivan';
const CONTRACT_BEGIN = '<!-- shared-contract:begin -->';
const CONTRACT_END = '<!-- shared-contract:end -->';

const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// The lines under a top-level `key:` up to the next top-level line (YAML block, read without a YAML dependency).
export function sectionLines(text, key) {
  const lines = text.split('\n');
  const start = lines.indexOf(`${key}:`);
  if (start < 0) return [];
  const out = [];
  for (const l of lines.slice(start + 1)) {
    if (l !== '' && !/^[\s-]/.test(l)) break;
    out.push(l);
  }
  return out;
}

// The scalar value of `field:` inside the top-level block `key:`, unquoted.
export function sectionField(text, key, field) {
  for (const l of sectionLines(text, key)) {
    const t = l.trimStart();
    if (t.startsWith(`${field}:`)) return unquote(t.slice(field.length + 1));
  }
  return undefined;
}

// Reads the fields the check needs from an extension.yml without a YAML dependency.
export function parseExtension(text) {
  const id = sectionField(text, 'extension', 'id');
  const version = sectionField(text, 'extension', 'version');
  const commands = [];
  const re = /-\s+name:\s*"?(speckit\.[a-z0-9.-]+)"?\s*\n\s+file:\s*"?([^"\n]+)"?/g;
  for (let m; (m = re.exec(text)); ) commands.push({ name: m[1], file: m[2].trim() });
  return { id, version, commands };
}

// Finds `- id: X` steps with a max_iterations literal in a workflow file.
export function loopBounds(text) {
  const out = {};
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const id = /^\s*-\s+id:\s*"?([a-z0-9-]+)"?\s*$/.exec(lines[i])?.[1];
    if (!id) continue;
    for (let j = i + 1; j < Math.min(lines.length, i + 6); j++) {
      if (/^\s*-\s+id:/.test(lines[j])) break;
      const n = /^\s*max_iterations:\s*(\S+)\s*$/.exec(lines[j])?.[1];
      if (n !== undefined) {
        out[id] = n;
        break;
      }
    }
  }
  return out;
}

// The parts of an agent profile check 10 compares: the shared-contract block (marker lines included), frontmatter,
// the "## " headings (all, and outside the block), the headings of every other level outside the block with the line
// of each, the line of each "## " heading outside the block, and the text after the end marker.
export function profileParts(text) {
  const lines = text.split('\n');
  const begins = lines.flatMap((l, i) => (l === CONTRACT_BEGIN ? [i] : []));
  const ends = lines.flatMap((l, i) => (l === CONTRACT_END ? [i] : []));
  const one = begins.length === 1 && ends.length === 1;
  const ordered = one && begins[0] < ends[0];
  const block = ordered ? lines.slice(begins[0], ends[0] + 1).join('\n') : null;
  const tail = ordered ? lines.slice(ends[0] + 1).join('\n').trim() : null;
  const headings = [];
  const outside = [];
  const other = [];
  lines.forEach((l, i) => {
    // Linear form of /^(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/ (same matches and groups): blank runs are taken whole.
    const m = /^(#{1,6})(?:[ \t]+(?![ \t])((?:[ \t]*[^ \t\n\r\u2028\u2029])*)[ \t]*)?$/.exec(l);
    if (!m) return;
    const inBlock = ordered && i > begins[0] && i < ends[0];
    const h = (m[2] ?? '').trim();
    if (m[1] === '##') {
      headings.push(h);
      if (!inBlock) outside.push({ h, i });
    } else if (!inBlock) other.push({ h: `${m[1]} ${h}`.trim(), i });
  });
  const { fm } = splitFrontmatter(text);
  return { begins: begins.length, ends: ends.length, ordered, block, tail, fm, headings, outside, other, begin: begins[0] };
}

const isSection = (name) => (h) => (name === IVAN ? h === 'General notes' : h.startsWith('Stack: '));

// The headings of levels other than "## " outside the block, minus those inside the profile's stack section (from its
// heading to the next "# "/"## " heading or the begin marker), which may carry its own sub-headings.
function otherHeadings(x, name) {
  const stack = x.outside.find(({ h }) => isSection(name)(h));
  if (!stack) return x.other.map(({ h }) => h);
  const next = [...x.outside.map(({ i }) => i), ...x.other.filter(({ h }) => /^# /.test(h) || h === '#').map(({ i }) => i), x.ordered ? x.begin : Infinity]
    .filter((i) => i > stack.i)
    .reduce((a, b) => Math.min(a, b), Infinity);
  return x.other.filter(({ i }) => i < stack.i || i >= next).map(({ h }) => h);
}

// Check 10: implementer profiles against implementer-ivan's, and specialist files against routing.json.
function checkProfiles(agentsDir, routing, problems) {
  const implementers = Array.isArray(routing?.implementers) ? routing.implementers.filter((x) => typeof x === 'string') : [];
  const specialists = Array.isArray(routing?.specialists) ? routing.specialists.map((x) => x?.profile).filter((x) => typeof x === 'string') : [];
  const valid = (x) => /^[a-z]+-[a-z]+$/.test(x);
  for (const x of new Set([...implementers, ...specialists])) if (!valid(x)) problems.push(`profiles: routing.json names ${JSON.stringify(x)}, which is not a profile name (<role>-<name>)`);
  const names = [...new Set([...IMPLEMENTER_PROFILES, ...implementers, ...specialists])].filter(valid);
  const parts = {};
  for (const p of names) {
    const file = join(agentsDir, `${p}.md`);
    const exists = existsSync(file);
    if (p === IVAN) {
      if (!exists) problems.push(`profiles: .claude/agents/${IVAN}.md is missing`);
    } else if (exists) {
      if (!implementers.includes(p)) problems.push(`profiles: .claude/agents/${p}.md exists but routing.json implementers has no ${p}`);
      if (!specialists.includes(p)) problems.push(`profiles: .claude/agents/${p}.md exists but routing.json specialists has no ${p}`);
    } else {
      if (implementers.includes(p)) problems.push(`profiles: routing.json implementers names ${p}, which has no .claude/agents/${p}.md`);
      if (specialists.includes(p)) problems.push(`profiles: routing.json specialists names ${p}, which has no .claude/agents/${p}.md`);
    }
    if (exists) parts[p] = profileParts(readFileSync(file, 'utf8'));
  }
  const ivan = parts[IVAN];
  for (const [p, x] of Object.entries(parts)) {
    if (x.begins !== 1 || x.ends !== 1) {
      problems.push(`profiles: ${p}: expected one shared-contract begin and one end marker line, found ${x.begins} and ${x.ends}`);
    } else if (!x.ordered) problems.push(`profiles: ${p}: the shared-contract end marker comes before the begin marker`);
    const label = p === IVAN ? '"## General notes"' : '"## Stack: <name>"';
    const sections = x.outside.filter(({ h }) => isSection(p)(h));
    if (sections.length !== 1) problems.push(`profiles: ${p}: needs exactly one ${label} section outside the shared contract`);
    else if (x.ordered && sections[0].i > x.begin) problems.push(`profiles: ${p}: the ${label} section must come before the shared contract`);
    if (x.fm.name !== p) problems.push(`profiles: ${p}: frontmatter name is ${x.fm.name}, expected ${p}`);
    if (p === IVAN || !ivan) continue;
    if (x.block !== null && ivan.block !== null && x.block !== ivan.block) {
      const a = x.block.split('\n');
      const b = ivan.block.split('\n');
      const at = a.findIndex((l, i) => l !== b[i]);
      problems.push(`profiles: ${p}: shared contract differs from ${IVAN}'s at contract line ${(at < 0 ? a.length : at) + 1}`);
    }
    const keys = Object.keys(x.fm).sort(byCodeUnit);
    const ivanKeys = Object.keys(ivan.fm).sort(byCodeUnit);
    if (keys.join() !== ivanKeys.join()) problems.push(`profiles: ${p}: frontmatter keys [${keys.join(', ')}] differ from ${IVAN}'s [${ivanKeys.join(', ')}]`);
    if ('tools' in x.fm && 'tools' in ivan.fm && x.fm.tools !== ivan.fm.tools) problems.push(`profiles: ${p}: tools "${x.fm.tools}" differ from ${IVAN}'s "${ivan.fm.tools}"`);
    const own = x.headings.filter((h) => !isSection(p)(h));
    const ref = ivan.headings.filter((h) => !isSection(IVAN)(h));
    if (own.join('\n') !== ref.join('\n')) problems.push(`profiles: ${p}: top-level headings [${own.join(', ')}] differ from ${IVAN}'s [${ref.join(', ')}] (stack section excluded)`);
    const ownOther = otherHeadings(x, p);
    const refOther = otherHeadings(ivan, IVAN);
    if (ownOther.join('\n') !== refOther.join('\n')) problems.push(`profiles: ${p}: headings other than "## " [${ownOther.join(', ')}] differ from ${IVAN}'s [${refOther.join(', ')}] outside the shared contract (stack section excluded)`);
    if (x.tail !== null && ivan.tail !== null && x.tail !== ivan.tail) problems.push(`profiles: ${p}: text after the shared-contract end marker differs from ${IVAN}'s`);
  }
}

export function check(root) {
  const problems = [];
  const canon = join(root, 'tooling/speckit');
  const spec = join(root, '.specify');
  const skills = join(root, '.claude/skills');
  if (!existsSync(join(canon, 'VERSION')) || !existsSync(join(canon, 'extensions')) || !existsSync(join(canon, 'workflows'))) {
    return { usage: 'tooling/speckit/{VERSION,extensions,workflows} not found', problems };
  }

  // 1. Version.
  const version = readFileSync(join(canon, 'VERSION'), 'utf8').trim();
  const init = readJson(join(spec, 'init-options.json'), problems, 'version');
  if (init && init.speckit_version !== version) problems.push(`version: installed Spec Kit is ${init.speckit_version}, tooling/speckit/VERSION is ${version}`);
  // The source is a commit, not the mutable tag, and the Python dependencies are exact (install.sh).
  const commit = existsSync(join(canon, 'COMMIT')) ? readFileSync(join(canon, 'COMMIT'), 'utf8').trim() : '';
  if (!/^[0-9a-f]{40}$/.test(commit)) problems.push('pin: tooling/speckit/COMMIT must be a full 40-character commit sha');
  if (!existsSync(join(canon, 'constraints.txt'))) problems.push('pin: tooling/speckit/constraints.txt is missing');
  else {
    for (const line of readFileSync(join(canon, 'constraints.txt'), 'utf8').split('\n').map((l) => l.trim())) {
      if (line && !line.startsWith('#') && !/^[A-Za-z0-9][A-Za-z0-9._-]*==[A-Za-z0-9.+!-]+$/.test(line)) {
        problems.push(`pin: constraints.txt line '${line}' is not name==version`);
      }
    }
  }
  const manifests = {};
  for (const m of ['claude', 'speckit']) {
    manifests[m] = readJson(join(spec, `integrations/${m}.manifest.json`), problems, 'version');
    if (manifests[m] && manifests[m].version !== version) problems.push(`version: integrations/${m}.manifest.json is ${manifests[m].version}, expected ${version}`);
  }

  // 2-4. Extensions.
  const extIds = readdirSync(join(canon, 'extensions'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort(byCodeUnit);
  const expectedSkills = new Set();
  const extMeta = {};
  for (const ext of extIds) {
    const src = join(canon, 'extensions', ext);
    const dst = join(spec, 'extensions', ext);
    const yml = readFileSync(join(src, 'extension.yml'), 'utf8');
    const meta = parseExtension(yml);
    extMeta[ext] = { ...meta, hash: sha256(Buffer.from(yml)) };
    if (meta.id !== ext) problems.push(`extension ${ext}: extension.yml id is ${meta.id}`);
    if (!existsSync(dst)) {
      problems.push(`extension ${ext}: not installed in .specify/extensions/${ext}`);
      continue;
    }
    const srcFiles = walk(src);
    const dstFiles = walk(dst).filter((f) => !f.startsWith('.specify-dev/') && f !== 'local-config.yml');
    for (const f of srcFiles) {
      if (!existsSync(join(dst, f))) problems.push(`extension ${ext}: ${f} is missing from the installed copy`);
      else if (!readFileSync(join(src, f)).equals(readFileSync(join(dst, f)))) problems.push(`extension ${ext}: ${f} differs from tooling/speckit/extensions/${ext}/${f}`);
      else if (isExec(join(src, f)) !== isExec(join(dst, f))) problems.push(`extension ${ext}: ${f} has a different executable bit`);
    }
    for (const f of dstFiles) if (!srcFiles.includes(f)) problems.push(`extension ${ext}: installed copy has extra file ${f}`);

    for (const { name, file } of meta.commands) {
      const skill = name.replace(/\./g, '-');
      expectedSkills.add(skill);
      const renderRel = `.specify/extensions/${ext}/.specify-dev/agent-commands/claude/${skill}/SKILL.md`;
      const render = join(root, renderRel);
      if (!existsSync(render)) {
        problems.push(`render ${skill}: ${renderRel} is missing`);
      } else if (existsSync(join(src, file))) {
        const r = splitFrontmatter(readFileSync(render, 'utf8'));
        const s = splitFrontmatter(readFileSync(join(src, file), 'utf8'));
        if (r.fm.name !== skill) problems.push(`render ${skill}: frontmatter name is ${r.fm.name}`);
        if (r.nested.metadata?.source !== `${ext}:${file}`) problems.push(`render ${skill}: metadata.source is ${r.nested.metadata?.source}, expected ${ext}:${file}`);
        if (r.nested.metadata?.version !== meta.version) problems.push(`render ${skill}: metadata.version is ${r.nested.metadata?.version}, expected ${meta.version}`);
        if (s.fm.description && r.fm.description !== s.fm.description) problems.push(`render ${skill}: description differs from the source`);
        if (r.body.trimEnd() !== s.body.trimEnd()) {
          const rl = r.body.split('\n');
          const sl = s.body.split('\n');
          const at = sl.findIndex((l, i) => l !== rl[i]);
          problems.push(`render ${skill}: body differs from ${file} at body line ${at + 1} (Spec Kit rewrites bare scripts/, templates/ and memory/ paths; write them as .specify/... or reinstall)`);
        }
      } else problems.push(`extension ${ext}: command file ${file} does not exist`);

      const link = join(skills, skill, 'SKILL.md');
      let st = null;
      try {
        st = lstatSync(link);
      } catch {
        problems.push(`skill ${skill}: .claude/skills/${skill}/SKILL.md is missing`);
      }
      if (st && !st.isSymbolicLink()) problems.push(`skill ${skill}: .claude/skills/${skill}/SKILL.md is a file, not a symlink to its render`);
      else if (st) {
        const target = readlinkSync(link);
        if (target.startsWith('/')) problems.push(`skill ${skill}: symlink is absolute (${target}); it must be relative`);
        else if (!existsSync(link) || realpathSync(link) !== realpathSync(render)) problems.push(`skill ${skill}: symlink does not resolve to ${renderRel}`);
      }
    }
  }
  if (existsSync(join(spec, 'extensions'))) {
    for (const e of readdirSync(join(spec, 'extensions'), { withFileTypes: true })) {
      if (e.isDirectory() && !extIds.includes(e.name)) problems.push(`extension ${e.name}: installed but has no canonical source in tooling/speckit/extensions/`);
    }
  }

  // 5. Registry and extensions.yml.
  const reg = readJson(join(spec, 'extensions/.registry'), problems, 'registry');
  if (reg) {
    const names = Object.keys(reg.extensions ?? {}).sort(byCodeUnit);
    if (names.join() !== extIds.join()) problems.push(`registry: lists [${names}] but tooling/speckit/extensions has [${extIds}]`);
    for (const ext of extIds) {
      const r = reg.extensions?.[ext];
      if (!r) continue;
      if (r.version !== extMeta[ext].version) problems.push(`registry: ${ext} is version ${r.version}, extension.yml says ${extMeta[ext].version}`);
      if (r.manifest_hash !== `sha256:${extMeta[ext].hash}`) problems.push(`registry: ${ext} manifest_hash does not match tooling/speckit/extensions/${ext}/extension.yml (reinstall)`);
      if (r.enabled !== true) problems.push(`registry: ${ext} is disabled`);
      const cmds = [...(r.registered_commands?.claude ?? [])].sort(byCodeUnit).join();
      const want = extMeta[ext].commands.map((c) => c.name).sort(byCodeUnit).join();
      if (cmds !== want) problems.push(`registry: ${ext} registers [${cmds}], extension.yml provides [${want}]`);
    }
  }
  try {
    const yml = readFileSync(join(spec, 'extensions.yml'), 'utf8');
    const inst = sectionLines(yml, 'installed').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim()).sort(byCodeUnit);
    if (inst.join() !== extIds.join()) problems.push(`extensions.yml: installed [${inst}], expected [${extIds}]`);
  } catch {
    problems.push('extensions.yml: missing');
  }

  // 6. Workflows.
  const wfIds = readdirSync(join(canon, 'workflows'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort(byCodeUnit);
  const wreg = readJson(join(spec, 'workflows/workflow-registry.json'), problems, 'workflows');
  for (const wf of wfIds) {
    const src = join(canon, 'workflows', wf, 'workflow.yml');
    const dst = join(spec, 'workflows', wf, 'workflow.yml');
    if (!existsSync(src)) {
      problems.push(`workflow ${wf}: tooling/speckit/workflows/${wf}/workflow.yml is missing`);
      continue;
    }
    const text = readFileSync(src, 'utf8');
    if (!existsSync(dst)) problems.push(`workflow ${wf}: not installed in .specify/workflows/${wf}`);
    else if (!readFileSync(src).equals(readFileSync(dst))) problems.push(`workflow ${wf}: installed copy differs from tooling/speckit/workflows/${wf}/workflow.yml`);
    const r = wreg?.workflows?.[wf];
    const ver = sectionField(text, 'workflow', 'version');
    if (wreg && !r) problems.push(`workflow ${wf}: not in workflow-registry.json`);
    else if (r) {
      if (r.version !== ver) problems.push(`workflow ${wf}: registry version ${r.version}, workflow.yml says ${ver}`);
      if (r.source !== `tooling/speckit/workflows/${wf}`) problems.push(`workflow ${wf}: registry source is ${r.source}`);
    }
  }
  if (wreg) for (const w of Object.keys(wreg.workflows ?? {})) if (!wfIds.includes(w)) problems.push(`workflow ${w}: registered but has no canonical source`);
  if (existsSync(join(spec, 'workflows'))) {
    for (const e of readdirSync(join(spec, 'workflows'), { withFileTypes: true })) {
      if (e.isDirectory() && e.name !== 'runs' && !wfIds.includes(e.name)) problems.push(`workflow ${e.name}: installed but has no canonical source`);
    }
  }

  // 7. Core files recorded by the integration manifests.
  for (const m of Object.values(manifests)) {
    for (const [file, hash] of Object.entries(m?.files ?? {})) {
      const p = join(root, file);
      if (!existsSync(p)) problems.push(`core: ${file} is missing`);
      else if (sha256(readFileSync(p)) !== hash) problems.push(`core: ${file} was edited after install (sha256 differs from its integration manifest)`);
      const skill = /^\.claude\/skills\/(speckit-[a-z0-9-]+)\/SKILL\.md$/.exec(file)?.[1];
      if (skill) expectedSkills.add(skill);
    }
  }
  if (existsSync(skills)) {
    for (const e of readdirSync(skills)) if (e.startsWith('speckit-') && !expectedSkills.has(e)) problems.push(`skill ${e}: not generated by Spec Kit or an installed extension`);
  }

  // 8. Loop bounds.
  const bounds = readJson(join(canon, 'governance/bounds.json'), problems, 'bounds');
  if (bounds) {
    for (const [wf, loops] of Object.entries(LOOP_BOUNDS)) {
      const p = join(canon, 'workflows', wf, 'workflow.yml');
      if (!existsSync(p)) continue;
      const found = loopBounds(readFileSync(p, 'utf8'));
      for (const [step, key] of Object.entries(loops)) {
        if (!(key in bounds)) problems.push(`bounds: ${key} is missing from governance/bounds.json`);
        else if (found[step] === undefined) problems.push(`bounds: ${wf} has no loop step ${step} with max_iterations`);
        else if (String(bounds[key]) !== found[step]) problems.push(`bounds: ${wf} step ${step} has max_iterations ${found[step]}, governance/bounds.json ${key} is ${bounds[key]}`);
      }
      for (const step of Object.keys(found)) if (!(step in loops)) problems.push(`bounds: ${wf} step ${step} has a max_iterations that no bounds.json key governs`);
    }
  }

  // 9. Flow skills.
  const skillsDir = join(root, '.claude/skills');
  const agentsDir = join(root, '.claude/agents');
  const routing = readJson(join(canon, 'governance/routing.json'), problems, 'profiles');
  const implementerNames = [...new Set([...IMPLEMENTER_PROFILES, ...(Array.isArray(routing?.implementers) ? routing.implementers : [])])].filter(
    (x) => typeof x === 'string' && /^[a-z]+-[a-z]+$/.test(x),
  );
  for (const old of RETIRED_SKILLS) {
    if (existsSync(join(skillsDir, old))) problems.push(`skills: .claude/skills/${old} is retired; the flow runs through /ocelle-run and /ocelle-land`);
  }
  for (const name of FLOW_SKILLS) {
    const file = join(skillsDir, name, 'SKILL.md');
    if (!existsSync(file)) {
      problems.push(`skills: .claude/skills/${name}/SKILL.md is missing`);
      continue;
    }
    const text = readFileSync(file, 'utf8');
    if (splitFrontmatter(text).fm.name !== name) problems.push(`skills: .claude/skills/${name}/SKILL.md frontmatter name is not ${name}`);
    for (const wf of new Set(text.match(/\bstudio-[a-z0-9]+(?:-[a-z0-9]+)*\b/g) ?? [])) {
      if (!existsSync(join(spec, 'workflows', wf, 'workflow.yml')) && !existsSync(join(skillsDir, wf, 'SKILL.md'))) {
        problems.push(`skills: ${name} names workflow ${wf}, which is not installed`);
      }
    }
    const roles = PROFILE_ROLES.join('|');
    const named = new Set(text.match(new RegExp(`\\b(?:${roles})-[a-z]+\\b`, 'g')) ?? []);
    for (const prof of implementerNames) if (new RegExp(`\\b${prof}\\b`).test(text)) named.add(prof);
    for (const prof of named) {
      if (!existsSync(join(agentsDir, `${prof}.md`))) problems.push(`skills: ${name} names profile ${prof}, which has no .claude/agents/${prof}.md`);
    }
  }

  // 10. Implementer profiles.
  checkProfiles(agentsDir, routing, problems);
  return { problems };
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.some((a) => a !== '--json')) {
    console.error('usage: node tooling/speckit/bin/sync-check.mjs [--json]');
    process.exit(2);
  }
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
  const { usage, problems } = check(root);
  if (usage) {
    console.error(`sync-check: ${usage}`);
    process.exit(2);
  }
  if (args.includes('--json')) console.log(JSON.stringify({ ok: problems.length === 0, problems }));
  else if (problems.length === 0) console.log('sync-check: tooling/speckit and the installed .specify/ and .claude/skills copies are in sync');
  else {
    console.error(`sync-check: ${problems.length} problem(s); fix the canonical source and run bash tooling/speckit/install.sh`);
    for (const p of problems) console.error(`  - ${p}`);
  }
  process.exit(problems.length === 0 ? 0 : 1);
}
