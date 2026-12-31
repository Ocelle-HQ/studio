// pnpm contract:update --sha <sha> (needs the network), or --from-repo <git dir> --sha <sha> (a local commit): read that
// commit's contract, replace the vendored copy, regenerate types and fixtures, rewrite PIN.json, run the contract gate
// checks and print the diff summary.
//
// --from-repo reads git objects only (`git ls-tree -r` and `git cat-file blob`, never a working tree) and the path is
// an argument only: it is not written to PIN.json, a generated header, a fixture or any output of this command.
// A network pin (`provenance: main`) requires the sha to be an ancestor of upstream `main`; a pin read from a local
// repository is `provenance: branch` with a branch label and a reason, which `check.mjs --require-main` refuses.
//
// Every pin records `coreSha`, the Spec Kitty core commit the producer lane weights were compared at (research R4).
// The network path reads core HEAD (or --core-sha) from the core remote and requires it to be an ancestor of core
// `main`; --from-repo takes --core-from-repo <dir> --core-sha <sha> and reads core from that checkout, offline, with no
// ancestry check (plan.md Decisions, Q1 (a)). A core commit off core `main`, a core `main` that cannot be fetched or
// lane weights that differ from PRODUCER_LANE_WEIGHTS refuse the update before anything is written.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAYOUT, ROOT, buildPin, stringifyPin } from './common.mjs';
import { generateAll } from './generate.mjs';
import { runChecks } from './check.mjs';
import { differingLanes, extractLaneWeights, PROGRESS_PY } from './lane-weights.mjs';
import { ancestryOnMain, coreRepoUrl, fetchRef, isOnUpstreamMain, readCommitFromRepo, readCoreFromRepo, repoUrl, resolveTag } from './remote.mjs';

const utc = (iso) => new Date(iso).toISOString().replace('.000Z', 'Z');

const USAGE = 'usage: contract:update [--tag <release tag>] --sha <40-hex commit sha> [--core-sha <40-hex core commit sha>] | contract:update --from-repo <git directory> --sha <40-hex commit sha> --core-from-repo <core git directory> --core-sha <40-hex core commit sha> [--branch <label>] [--reason <text>]';
const HEX40 = /^[0-9a-f]{40}$/;
export const DEFAULT_BRANCH_REASON = 'the pinned commit is not on main at vendoring time; re-pin before the pull request';

/**
 * Pure: the update arguments. `--from-repo` requires `--sha`, `--core-from-repo` and `--core-sha`; `--sha` alone is the
 * network path, where `--core-sha` is optional and `--core-from-repo` is refused.
 */
export function parseUpdateArgs(argv) {
  const value = (flag) => {
    const i = argv.indexOf(flag);
    if (i < 0) return undefined;
    const v = argv[i + 1];
    if (v === undefined || v.startsWith('--')) throw new Error(`${flag} needs a value; ${USAGE}`);
    return v;
  };
  const sha = value('--sha');
  const fromRepo = value('--from-repo');
  if (!HEX40.test(sha ?? '')) throw new Error(USAGE);
  const coreSha = value('--core-sha');
  const coreFromRepo = value('--core-from-repo');
  if (coreSha !== undefined && !HEX40.test(coreSha)) throw new Error(`--core-sha must be 40 lowercase hex; ${USAGE}`);
  if (coreFromRepo !== undefined && fromRepo === undefined) throw new Error(`--core-from-repo belongs to --from-repo; ${USAGE}`);
  if (fromRepo !== undefined) {
    const missing = [...(coreFromRepo === undefined ? ['--core-from-repo <dir>'] : []), ...(coreSha === undefined ? ['--core-sha <sha>'] : [])];
    if (missing.length) throw new Error(`--from-repo needs ${missing.join(' and ')}; ${USAGE}`);
  }
  return { sha, fromRepo, branch: value('--branch'), reason: value('--reason'), tag: value('--tag'), coreSha, coreFromRepo };
}

/**
 * The update flow. `deps` lets the node tests inject the network fetch, the local read, the ancestry decisions and the
 * core read (no real network in any test) and capture the output. `readCore({ sha, fromRepo })` returns a core handle
 * `{ commit, file(path), cleanup }`; `ancestryOnMain(sha, { url, name })` answers for core, `isOnUpstreamMain` for the
 * contract.
 */
export async function runUpdate({ argv, root = ROOT, deps = {}, write = (t) => process.stdout.write(t) }) {
  const opts = parseUpdateArgs(argv);
  const fetch = deps.fetchRef ?? fetchRef;
  const read = deps.readCommitFromRepo ?? readCommitFromRepo;
  const onMain = deps.isOnUpstreamMain ?? isOnUpstreamMain;
  const tagCommit = deps.resolveTag ?? resolveTag;
  const coreOnMain = deps.ancestryOnMain ?? ancestryOnMain;
  let coreUrl;
  const coreUrlOnce = () => (coreUrl ??= coreRepoUrl());
  // the default core read: a local checkout by git objects only, or the core remote at depth 1. A failed remote fetch
  // is reported without its git message, which names the remote (a path in the tests).
  const readCore = deps.readCore ?? (({ sha, fromRepo }) => {
    if (fromRepo !== undefined) return readCoreFromRepo(fromRepo, sha);
    const ref = sha ?? 'HEAD';
    try {
      return fetchRef(ref, { url: coreUrlOnce() });
    } catch (cause) {
      throw new Error(`cannot fetch Spec Kitty core ${ref}`, { cause });
    }
  });
  let at;
  let pinOptions;
  if (opts.tag && (opts.fromRepo || opts.branch || opts.reason)) throw new Error('--tag belongs to the network path, without --from-repo, --branch or --reason');
  if (opts.tag) {
    // a release tag pin: the tag must name exactly this commit upstream; no main ancestry is asked
    const resolved = tagCommit(opts.tag);
    if (resolved !== opts.sha) throw new Error(`${opts.tag} resolves to ${resolved ?? 'nothing'}, not ${opts.sha}`);
    at = fetch(opts.sha);
    pinOptions = { provenance: 'tag', tag: opts.tag };
  } else if (opts.fromRepo) {
    at = read(opts.fromRepo, opts.sha);
    const branch = opts.branch ?? at.branchLabel?.();
    if (!branch) throw new Error('no branch label: pass --branch <label>');
    pinOptions = { provenance: 'branch', branch, reason: opts.reason ?? DEFAULT_BRANCH_REASON };
  } else {
    if (opts.branch || opts.reason) throw new Error('--branch and --reason belong to --from-repo');
    at = fetch(opts.sha);
    pinOptions = { provenance: 'main' };
  }
  try {
    if (at.commit !== opts.sha) throw new Error(`fetched ${at.commit}, expected ${opts.sha}`);
    if (pinOptions.provenance === 'main' && !onMain(opts.sha, { url: repoUrl() })) {
      throw new Error(`${opts.sha} is not an ancestor of upstream main; a main pin needs a commit that is on main`);
    }
    // the core commit: read, on core main (network path only), and the lane weights equal there; nothing is written yet
    const core = readCore({ sha: opts.coreSha, fromRepo: opts.coreFromRepo });
    try {
      if (opts.coreSha !== undefined && core.commit !== opts.coreSha) throw new Error(`fetched core ${core.commit}, expected ${opts.coreSha}`);
      if (opts.fromRepo === undefined && !coreOnMain(core.commit, { url: coreUrlOnce(), name: 'Spec Kitty core' })) {
        throw new Error(`core ${core.commit} is not an ancestor of Spec Kitty core main`);
      }
      const differ = differingLanes(extractLaneWeights(core.file(PROGRESS_PY)));
      if (differ.length) {
        throw new Error(`lane weights at core ${core.commit} differ from PRODUCER_LANE_WEIGHTS: ${differ.map(({ lane, ours, theirs }) => `${lane} ${ours} vs ${theirs}`).join(', ')}`);
      }
      pinOptions.coreSha = core.commit;
    } finally {
      core.cleanup();
    }
    const vendor = join(root, LAYOUT.vendor);
    // files that disappeared upstream disappear here: the two vendored directories are replaced as a whole
    rmSync(join(vendor, 'mission-status'), { recursive: true, force: true });
    rmSync(join(vendor, '_shared'), { recursive: true, force: true });
    mkdirSync(vendor, { recursive: true });
    for (const [rel, bytes] of Object.entries(at.contractFiles())) {
      const dest = join(vendor, rel);
      mkdirSync(join(dest, '..'), { recursive: true });
      writeFileSync(dest, bytes);
    }
    writeFileSync(join(root, LAYOUT.pin), stringifyPin(buildPin({ root, sha: opts.sha, committerDate: utc(at.committerDate), retrievedAt: new Date().toISOString(), ...pinOptions })));
  } finally {
    at.cleanup();
  }
  await generateAll(root);
  const { problems } = await runChecks({ root });
  for (const p of problems) write(`contract: ${p.token}: ${p.message}\n`);
  write(execFileSync('git', ['status', '--short', '--', LAYOUT.vendor, LAYOUT.typesDir], { cwd: root, encoding: 'utf8' }));
  write(problems.length ? `contract:update: ${problems.length} problem(s) after the update\n` : 'contract:update: done; read the diff (vendored files, types, fixtures) before committing\n');
  return problems.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await runUpdate({ argv: process.argv.slice(2) }).catch((err) => {
    process.stdout.write(`contract:update: fail closed: ${err.message}\n`);
    return 2;
  });
}
