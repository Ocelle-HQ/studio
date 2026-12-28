#!/usr/bin/env node
// Repository hygiene gate. Zero dependencies except `yaml`, loaded for the workflows and the lockfile.
// Usage: check-hygiene.mjs [--root dir] [--list-allowed] [--storybook-static [dir]] [--scan-dir dir]
//        [--record path]... [--stories-index file]
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { userInfo } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALLOW_LIST, checkBaselines, checkCompositeAction, readDormant, checkGateJobNames, checkGateScripts, gateShellScripts, GOVERNANCE_EVIDENCE_SCRIPTS, checkLockfile, checkNpmrc, checkSymlinks, checkPackageJson, checkPlantFiles,
  checkDependabotPlaywrightIgnore, checkPlaywrightTag, checkPng, checkTypecheckScripts, checkVitestFamily, checkWorkflow, checkWorkflowSecurity,
  checkWorkflowTriggers, forbiddenNames, privateRepoNames, RULE_EXCEPTIONS, scanText,
} from './hygiene/rules.mjs';
import { checkCargoPins } from './hygiene/cargo-pins.mjs';
import { crateNameFindings } from './hygiene/crate-names.mjs';
import { checkLicences } from './hygiene/licence.mjs';
import { checkRustToolchainPin } from './hygiene/rust-toolchain.mjs';
import { validateEntries } from './supply-chain/exceptions.mjs';
import { checkAgeOverrides, checkPnpmfiles, checkWorkspaceAgreement, checkWorkspaceHookKeys } from './supply-chain/workspace.mjs';
import { checkVendor } from './vendor/integrity.mjs';

const SNAPSHOTS = 'apps/storybook/tests/visual/__snapshots__';
const EXCEPTIONS = '.github/security-age-exceptions.json';
const DEFAULT_STATIC = 'apps/storybook/storybook-static';

function parseArgs(argv) {
  const opts = { root: resolve(dirname(fileURLToPath(import.meta.url)), '..'), records: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const next = () => argv[(i += 1)];
    const optional = () => (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[(i += 1)] : null);
    if (a === '--root') opts.root = resolve(next());
    else if (a === '--list-allowed') opts.listAllowed = true;
    else if (a === '--storybook-static') opts.staticDir = optional() ?? DEFAULT_STATIC;
    else if (a === '--scan-dir') opts.staticDir = next();
    else if (a === '--record') opts.records.push(next());
    else if (a === '--stories-index') opts.storiesIndex = next();
    else throw new Error(`unknown argument ${a}`);
  }
  return opts;
}

// Every git call in this script goes through here.
function git(root, args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }); // NOSONAR S4036: git is resolved from PATH, the same trust boundary as the node binary that runs this script, locally and in CI
}

function listFiles(root) {
  const out = git(root, ['ls-files', '-co', '--exclude-standard', '-z']);
  return out.split('\0').filter(Boolean);
}

// The username rule: the OS username of the account running the gate, plus HYGIENE_FORBIDDEN_NAMES (comma separated,
// for example from a CI secret, since a CI runner's own account name is not the one that leaks).
function currentNames() {
  let name;
  try {
    name = userInfo().username;
  } catch {
    name = '';
  }
  return forbiddenNames(name, process.env.HYGIENE_FORBIDDEN_NAMES ?? '');
}

function readText(path) {
  try {
    return readFileSync(path).toString('latin1');
  } catch (err) {
    // A missing file, or a symlink to a directory: the symlink rule reports every committed link (#54), and the
    // vendor-integrity rule also reports one under vendor/ocelle as an extra file.
    if (err.code === 'ENOENT' || err.code === 'EISDIR') return null;
    throw err;
  }
}

// Committed links from the git index (mode 120000), with the link text from the index blob and the realpath of the
// link in the working tree (null when it does not resolve). checkSymlinks decides which ones are allowed.
function symlinkFindings(root) {
  const out = git(root, ['ls-files', '-s', '-z']);
  const tracked = new Map();
  const links = [];
  for (const rec of out.split('\0').filter(Boolean)) {
    const m = /^(\d{6}) ([0-9a-f]+) \d\t(.*)$/s.exec(rec);
    if (!m) continue;
    tracked.set(m[3], m[1]);
    if (m[1] === '120000') links.push({ path: m[3], blob: m[2] });
  }
  // Directories of tracked files, so a link to a directory is seen as one (not a regular file).
  for (const p of [...tracked.keys()]) {
    for (let d = dirname(p); d !== '.' && !tracked.has(d); d = dirname(d)) tracked.set(d, '040000');
  }
  const realRoot = realpathSync(root);
  const resolved = links.map(({ path, blob }) => {
    const target = git(root, ['cat-file', 'blob', blob]);
    let real;
    try {
      real = relative(realRoot, realpathSync(join(root, path))).split(sep).join('/');
    } catch {
      real = null;
    }
    return { path, target, real };
  });
  return checkSymlinks(resolved, tracked);
}

function walkDir(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkDir(p));
    else out.push(p);
  }
  return out;
}

function scanFiles(paths, display, options = {}) {
  const findings = [];
  for (const p of paths) {
    const text = readText(p);
    if (text !== null) findings.push(...scanText(display(p), text, options));
  }
  return findings;
}

function readJson(path, findings) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    findings.push({ rule: 'unreadable', file: path, line: 0, message: 'cannot parse JSON' });
    return null;
  }
}

async function workflowFindings(root, files) {
  const findings = [];
  const wfFiles = files.filter((f) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(f));
  const ci = '.github/workflows/ci.yml';
  if (!wfFiles.includes(ci)) findings.push({ rule: 'workflow-missing', file: ci, line: 0, message: 'ci.yml missing' });
  const actionFiles = files.filter((f) => /^\.github\/actions\/[^/]+\/action\.ya?ml$/.test(f));
  if (wfFiles.length === 0 && actionFiles.length === 0) return findings;
  const { parse, YAMLParseError } = await import('yaml');
  // A workflow or action the YAML parser rejects is the security-age-exception rule's "not YAML" finding
  // (specs/022-pnpmfile-age-override, contracts/hygiene-findings.md "Decoded YAML"), so these rules skip it instead
  // of failing closed before that finding is printed. Any other error still fails closed.
  const parsed = (f) => {
    try {
      return parse(readFileSync(join(root, f), 'utf8'));
    } catch (err) {
      if (err instanceof YAMLParseError) return undefined;
      throw err;
    }
  };
  for (const f of actionFiles) {
    const doc = parsed(f);
    if (doc !== undefined) findings.push(...checkCompositeAction(f, doc));
  }
  for (const f of wfFiles) {
    const doc = parsed(f);
    if (doc === undefined) continue;
    findings.push(...checkWorkflowTriggers(f, doc));
    if (f === ci) {
      const plantRoot = join(root, 'gates/plants');
      const plantDirs = existsSync(plantRoot)
        ? readdirSync(plantRoot, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
        : [];
      // Dormant gates (gates/dormant.json) keep their plants as reference but are not part of the gate set.
      const dormantFile = 'gates/dormant.json';
      const listed = existsSync(join(root, dormantFile))
        ? readDormant(dormantFile, readJson(join(root, dormantFile), findings), plantDirs)
        : { dormant: [], findings: [] };
      findings.push(...listed.findings);
      findings.push(...checkWorkflow(f, doc, plantDirs.filter((d) => !listed.dormant.includes(d))));
    } else {
      // Every other workflow gets the security rules (F-27); the gate structure and the main-only trigger rule stay
      // ci.yml's (A10), so a scheduled workflow is never judged by them.
      findings.push(...checkWorkflowSecurity(f, doc), ...checkGateJobNames(f, doc));
    }
  }
  return findings;
}

function pngFindings(root, files, storiesIndex) {
  const findings = [];
  const pngs = files.filter((f) => f.startsWith(`${SNAPSHOTS}/`) && f.endsWith('.png'));
  for (const f of pngs) {
    try {
      findings.push(...checkPng(f, readFileSync(join(root, f))));
    } catch {
      findings.push({ rule: 'unreadable', file: f, line: 0, message: 'cannot read PNG' });
    }
  }
  if (storiesIndex) {
    const index = readJson(resolve(storiesIndex), findings);
    const ids = index ? Object.values(index.entries ?? {}).filter((e) => e.type === 'story').map((e) => e.id) : [];
    findings.push(...checkBaselines(pngs.map((f) => f.split('/').pop()), index ? ids : null));
  }
  return findings;
}

function configFindings(root, files, yaml) {
  const findings = [];
  const manifests = [];
  const wsDirs = ['packages', 'apps'];
  for (const f of files.filter((p) => p === 'package.json' || /(^|\/)package\.json$/.test(p))) {
    if (f.includes('node_modules/')) continue;
    const json = readJson(join(root, f), findings);
    if (!json) continue;
    const isWorkspace = wsDirs.some((d) => f.startsWith(`${d}/`)) && f.split('/').length === 3;
    manifests.push({ file: f, json, isWorkspace });
    findings.push(...checkPackageJson(f, json), ...checkGateScripts(f, json.scripts ?? {}));
  }
  findings.push(...checkVitestFamily(manifests), ...checkTypecheckScripts(manifests));
  const rootPkg = manifests.find((m) => m.file === 'package.json');
  const pw = rootPkg?.json.devDependencies?.['@playwright/test'];
  if (pw) {
    const sources = ['scripts/visual.sh', '.github/workflows/ci.yml']
      .filter((f) => existsSync(join(root, f))).map((f) => ({ file: f, text: readFileSync(join(root, f), 'utf8') }));
    findings.push(...checkPlaywrightTag(pw, sources));
    // The guard goes with playwright-tag: Dependabot cannot move the scripts/visual.sh image, so the npm entry must
    // ignore @playwright/test while that rule exists. Removing playwright-tag removes this guard too.
    const dependabotPath = join(root, '.github/dependabot.yml');
    let dependabot = null;
    if (existsSync(dependabotPath)) {
      try { dependabot = yaml.parse(readFileSync(dependabotPath, 'utf8')); } catch { dependabot = ''; }
    }
    findings.push(...checkDependabotPlaywrightIgnore(dependabot));
  }
  findings.push(...checkNpmrc(readText(join(root, '.npmrc'))));
  findings.push(...checkLockfile(readText(join(root, 'pnpm-lock.yaml')), yaml));
  // The vendored ocelle-components packages are byte-for-byte what vendor/ocelle/VENDOR.json records (#8).
  findings.push(...checkVendor(root, files));
  // Every first-party manifest (outside vendor/ocelle/) declares exactly Apache-2.0 (specs/010, FR-001); `files` is
  // the tracked and untracked list, so an untracked plant is seen and ignored build output is not.
  findings.push(...checkLicences(root, files));
  // Gate commands: package.json scripts, workflow and composite-action files, and the shell scripts not on the
  // governance evidence list. A listed script one of them names is checked like any other.
  const gateTexts = [
    ...manifests.flatMap(({ json }) => Object.values(json.scripts ?? {}).filter((v) => typeof v === 'string')),
    ...files.filter((p) => /^\.github\/(?:workflows|actions)\/.*\.ya?ml$/.test(p) || (p.endsWith('.sh') && !GOVERNANCE_EVIDENCE_SCRIPTS.includes(p)))
      .map((p) => readText(join(root, p)) ?? ''),
  ];
  for (const f of gateShellScripts(files, gateTexts)) {
    const text = readText(join(root, f));
    if (text !== null) findings.push(...checkGateScripts(f, { [f]: text }));
  }
  findings.push(...checkPlantFiles(files));
  // Cargo requirements are exact `=x.y.z` (F-09, NFR-003); parse-only, nothing is built.
  if (existsSync(join(root, 'Cargo.toml'))) findings.push(...checkCargoPins(root));
  // The toolchain is an exact x.y.z release, never a floating channel (NFR-003, CODE-TEST-005).
  findings.push(...checkRustToolchainPin(root));
  findings.push(...securityAgeExceptionFindings(root, files, yaml));
  return findings;
}

// Security age exceptions (specs/003-security-age-exceptions, contracts/cli.md § check-hygiene): the offline rule over
// .github/security-age-exceptions.json, then its agreement with pnpm-workspace.yaml (parsed here with `yaml`, the
// module configFindings receives; the library never imports it), then age settings anywhere else. The workspace is
// parsed as checkLockfile parses pnpm-lock.yaml: parseDocument with `<<` merge keys resolved as pnpm's reader resolves
// them, so a value behind a merge key is checked like a written one, and a document with errors is not YAML. The clock
// is read once per run. Pnpmfile hook routes (specs/022-pnpmfile-age-override): tracked pnpmfiles from the file list,
// the hook keys of the root and of every other listed pnpm-workspace.yaml (parsed the same way), and the hook and
// config-location routes in the places checkAgeOverrides scans. No allowance exists for any of them.
function securityAgeExceptionFindings(root, files, yaml) {
  const now = Date.now();
  const rule = 'security-age-exception';
  const findings = [];
  const result = validateEntries(readOptional(join(root, EXCEPTIONS)), {
    pnpmLock: readOptional(join(root, 'pnpm-lock.yaml')),
    cargoLock: readOptional(join(root, 'Cargo.lock')),
  }, now);
  for (const f of result.findings) findings.push({ rule, file: EXCEPTIONS, line: 0, message: f.message });
  const wsText = readOptional(join(root, 'pnpm-workspace.yaml'));
  // `parsed` is false only when parsing failed (reported here). A missing file and a valid document that is null (empty
  // or comments only) are both checked: either one removes minimumReleaseAge (review round 5, R5-02).
  let workspace = null;
  let parsed = true;
  try {
    if (wsText !== null) {
      const doc = yaml.parseDocument(wsText, { merge: true });
      if (doc.errors.length > 0) throw doc.errors[0];
      workspace = doc.toJS();
    }
  } catch {
    parsed = false;
    findings.push({ rule, file: 'pnpm-workspace.yaml', line: 0, message: 'age override: pnpm-workspace.yaml is not YAML, so minimumReleaseAge cannot be read' });
  }
  const add = (list) => { for (const f of list) findings.push({ rule, file: f.file, line: f.line, message: f.message }); };
  if (parsed) {
    add(checkWorkspaceAgreement(workspace, result.entries));
    add(checkWorkspaceHookKeys(workspace, 'pnpm-workspace.yaml'));
  }
  // Nested workspace files (research R-03): pnpm uses the nearest one, so each is checked for the hook keys; one that is
  // not YAML is a finding (fail closed). The root one is handled above and reported once.
  for (const file of files.filter((f) => f !== 'pnpm-workspace.yaml' && /(^|\/)pnpm-workspace\.yaml$/.test(f) && !f.split('/').includes('node_modules'))) {
    const text = readOptional(join(root, file));
    if (text === null) continue;
    let nested;
    try {
      const doc = yaml.parseDocument(text, { merge: true });
      if (doc.errors.length > 0) throw doc.errors[0];
      nested = doc.toJS();
    } catch {
      findings.push({ rule, file, line: 0, message: `age override: ${file} is not YAML, so its hook keys cannot be read` });
      continue;
    }
    add(checkWorkspaceHookKeys(nested, file));
  }
  add(checkPnpmfiles(files));
  const scanned = files.filter((f) => !f.includes('node_modules/') && (/^\.github\/(workflows|actions)\//.test(f)
    || /(^|\/)package\.json$/.test(f) || /(^|\/)\.npmrc$/.test(f)));
  const texts = scanned.map((file) => ({ file, text: readOptional(join(root, file)) })).filter((f) => f.text !== null);
  add(checkAgeOverrides(texts, yaml));
  return findings;
}

function oldCrateNameFindings(root, files) {
  const findings = [];
  for (const f of files) {
    const text = readText(join(root, f));
    if (text !== null) findings.push(...crateNameFindings(f, text));
  }
  return findings;
}

function readOptional(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'EISDIR') return null;
    throw err;
  }
}

function print(findings) {
  for (const f of findings) {
    const where = f.line ? `${f.file}:${f.line}` : f.file;
    console.log(`FINDING [${f.rule}] ${where}: ${f.message}`);
  }
  console.log(`hygiene: ${findings.length} finding(s)`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.listAllowed) {
    for (const e of ALLOW_LIST) console.log(`${e.file ?? e.filePattern.source}  ${(e.linePattern ?? e.stripPattern).source}  (${e.reason})`);
    for (const e of RULE_EXCEPTIONS) console.log(`${e.rule}  ${e.filePatterns.map((re) => re.source).join(' | ')}  ${e.scope}  (${e.reason})`);
    return 0;
  }
  const { root } = opts;
  const names = currentNames();
  // Former private repository names: the built-in list plus HYGIENE_PRIVATE_REPOS (comma separated, e.g. a CI secret).
  const privateRepos = privateRepoNames(process.env.HYGIENE_PRIVATE_REPOS ?? '');
  const findings = [];
  const staticPaths = (dir) => (existsSync(dir) ? walkDir(dir) : []);
  if (opts.staticDir) {
    const dir = resolve(root, opts.staticDir);
    if (!existsSync(dir) || !statSync(dir).isDirectory()) {
      findings.push({ rule: 'unreadable', file: opts.staticDir, line: 0, message: 'scan directory not found' });
    }
    const built = staticPaths(dir);
    // Storybook writes a project.json with a per-machine `userSince` fingerprint into every build; it must not ship.
    for (const p of built.filter((f) => f.split(/[\\/]/).pop() === 'project.json')) {
      findings.push({ rule: 'storybook-project-json', file: relative(root, p), line: 0, message: 'build metadata with a machine fingerprint (userSince) must not be published; delete it after the build' });
    }
    findings.push(...scanFiles(built, (p) => relative(root, p), { strictCi: true, names, privateRepos }));
  } else {
    const files = listFiles(root);
    findings.push(...symlinkFindings(root));
    // Only this scan, over the paths git lists, applies the operator-id rule exception (specs/011): never the
    // built output below, --scan-dir or --record.
    findings.push(...scanFiles(files.map((f) => join(root, f)), (p) => relative(root, p), { names, privateRepos, operatorRecords: true }));
    findings.push(...scanFiles(staticPaths(join(root, DEFAULT_STATIC)), (p) => relative(root, p), { names, privateRepos }));
    const yaml = await import('yaml');
    findings.push(...configFindings(root, files, yaml), ...pngFindings(root, files, opts.storiesIndex));
    // The old crate-owned names (specs/005-rust-crate-rename, FR-012): over the listed files of this default scan
    // only, never the built output, --scan-dir or the --record files (research R5).
    findings.push(...oldCrateNameFindings(root, files));
    findings.push(...await workflowFindings(root, files));
  }
  for (const rec of opts.records) {
    const text = readText(resolve(root, rec));
    if (text === null) findings.push({ rule: 'unreadable', file: rec, line: 0, message: 'record not found' });
    else findings.push(...scanText(rec, text, { strictCi: Boolean(opts.staticDir), names, privateRepos }));
  }
  print(findings);
  return findings.length === 0 ? 0 : 1;
}

main().then((code) => { process.exitCode = code; }, (err) => {
  console.error(`hygiene: fail closed: ${err.message}`);
  process.exitCode = 2;
});
