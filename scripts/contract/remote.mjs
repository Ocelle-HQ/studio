// Network side of the contract tooling: fetch a commit of the public contract repository into a temporary
// directory with `git fetch --depth 1`. Used by contract:update and contract:verify-remote only; no gate runs this.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CORE_REPO, RELEASE_TAG_PREFIX, REPO, UPSTREAM_PATHS } from './common.mjs';

const git = (cwd, args, opts = {}) => execFileSync('git', args, { cwd, encoding: opts.buffer ? 'buffer' : 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });

// CONTRACT_REMOTE_URL lets the node tests point the network path at a temporary local repository; no real network there.
export const repoUrl = () => {
  const override = process.env.CONTRACT_REMOTE_URL;
  if (!override) return `https://github.com/${REPO}.git`;
  // An overridden remote can make a main pin look verified against a repository that is not upstream: say so, loudly.
  process.stderr.write('NOTICE: CONTRACT_REMOTE_URL is set; the remote is overridden and nothing here is verified against upstream.\n');
  return override;
};

/** The producer's repository (lane weights); CONTRACT_CORE_URL overrides it the same way, for tests. */
export const coreRepoUrl = () => process.env.CONTRACT_CORE_URL || `https://github.com/${CORE_REPO}.git`;

const RELEASE = new RegExp(`^${RELEASE_TAG_PREFIX}(\\d{1,4})\\.(\\d{1,4})\\.(\\d{1,4})(?:-rc\\.(\\d{1,4}))?$`);

/**
 * Pure: a sort key of a release tag (`service-vX.Y.Z` or `service-vX.Y.Z-rc.N`), or null for any other name. A release
 * candidate sorts below its release, and rc numbers compare as numbers.
 */
export function releaseOrder(tag) {
  const m = RELEASE.exec(tag);
  if (!m) return null;
  const [major, minor, patch] = [m[1], m[2], m[3]].map(Number);
  const rc = m[4] === undefined ? 9999 : Number(m[4]);
  return ((major * 1e4 + minor) * 1e4 + patch) * 1e4 + rc;
}

/** Pure: whether a release tag is a release candidate. */
export const isReleaseCandidate = (tag) => /-rc\.\d+$/.test(tag);

/** The release tags of `url` (git ls-remote): tag name -> commit, annotated tags peeled. Throws when git fails. */
export function releaseTags({ url = repoUrl() } = {}) {
  const out = git(tmpdir(), ['ls-remote', '--tags', url, `refs/tags/${RELEASE_TAG_PREFIX}*`]);
  const direct = {};
  const peeled = {};
  for (const line of out.split('\n').filter(Boolean)) {
    const [sha, ref] = line.split('\t');
    const name = ref.replace(/^refs\/tags\//, '');
    if (name.endsWith('^{}')) peeled[name.slice(0, -3)] = sha;
    else direct[name] = sha;
  }
  return Object.fromEntries(Object.keys(direct).filter((t) => releaseOrder(t) !== null).map((t) => [t, peeled[t] ?? direct[t]]));
}

/** The commit a release tag points at upstream, or null when there is no such tag. */
export function resolveTag(tag, { url = repoUrl() } = {}) {
  return releaseTags({ url })[tag] ?? null;
}

/** The newest release tag upstream as `{ tag, commit }`, or null when there is none. */
export function latestReleaseTag({ url = repoUrl() } = {}) {
  const tags = releaseTags({ url });
  const newest = Object.keys(tags).sort((a, b) => releaseOrder(b) - releaseOrder(a))[0];
  return newest ? { tag: newest, commit: tags[newest] } : null;
}

const stripPrefix = (n) => n.slice('contracts/'.length);

/**
 * Pure of the working tree: every file below `paths` at `sha` of the git directory `repoPath`, read with
 * `git ls-tree -r` and `git cat-file blob` only. Returns full path -> Buffer. Fails closed (the messages never
 * contain `repoPath`) on an unknown sha or when one of `paths` is absent from that commit's tree.
 */
export function readTreeFromRepo(repoPath, sha, paths = UPSTREAM_PATHS) {
  const run = (args, buffer = false) => {
    try {
      return git(repoPath, args, { buffer });
    } catch {
      throw new Error(`git ${args[0]} failed for the given repository and sha`);
    }
  };
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('the sha must be 40 lowercase hex characters');
  try {
    git(repoPath, ['cat-file', '-e', `${sha}^{commit}`]);
  } catch {
    throw new Error(`commit ${sha} does not exist in the given repository`);
  }
  const names = run(['ls-tree', '-r', '--name-only', sha, '--', ...paths]).split('\n').filter(Boolean);
  for (const p of paths) {
    if (!names.some((n) => n.startsWith(`${p}/`))) throw new Error(`commit ${sha} has no files below ${p}`);
  }
  return Object.fromEntries(names.map((n) => [n, run(['cat-file', 'blob', `${sha}:${n}`], true)]));
}

/** The same shape as fetchRef for a commit of a local git directory: nothing is fetched and nothing is written. */
export function readCommitFromRepo(repoPath, sha) {
  const files = readTreeFromRepo(repoPath, sha);
  return {
    commit: sha,
    committerDate: git(repoPath, ['show', '-s', '--format=%cI', sha]).trim(),
    /** Name of a local branch whose history contains `sha`, as a human label (never a path). */
    branchLabel() {
      const out = git(repoPath, ['name-rev', '--name-only', '--no-undefined', '--refs=refs/heads/*', sha]).trim();
      return out.replace(/[~^].*$/, '');
    },
    contractFiles: () => Object.fromEntries(Object.entries(files).map(([n, b]) => [stripPrefix(n), b])),
    cleanup: () => {},
  };
}

/**
 * Whether `sha` is an ancestor of `ref` in the git directory `dir`; fails closed: an unknown commit, an unknown ref
 * or any git error is "not an ancestor".
 */
export function isAncestor(dir, sha, ref) {
  try {
    git(dir, ['merge-base', '--is-ancestor', sha, ref]);
    return true;
  } catch {
    return false;
  }
}

/** Fetch the commit history of upstream `main` (no blobs) into a temporary repository and test the ancestry of `sha`. */
export function isOnUpstreamMain(sha, { url = repoUrl() } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'contract-main-'));
  try {
    git(dir, ['init', '-q']);
    git(dir, ['fetch', '-q', '--filter=blob:none', '--no-tags', url, 'main']);
    return isAncestor(dir, sha, 'FETCH_HEAD');
  } catch {
    return false;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Fetch `ref` (a sha, HEAD or refs/tags/<tag>) at depth 1 into a fresh temporary repository; returns helpers and a
 * cleanup function. An annotated tag is peeled to its commit. When any git step after the directory exists fails, the
 * directory is removed and the original error is rethrown (a failed removal never replaces it). `rm` and `run` are
 * seams for the tests: the directory removal and the git runner (the module's `git(cwd, args, opts)` signature); every
 * git call here, including those of the returned helpers, goes through `run`.
 */
export function fetchRef(ref, { url = repoUrl(), rm = rmSync, run = git } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'contract-remote-'));
  let commit;
  let committerDate;
  try {
    run(dir, ['init', '-q']);
    run(dir, ['fetch', '-q', '--depth', '1', url, ref]);
    commit = run(dir, ['rev-parse', 'FETCH_HEAD^{commit}']).trim();
    committerDate = run(dir, ['show', '-s', '--format=%cI', commit]).trim();
  } catch (err) {
    try {
      rm(dir, { recursive: true, force: true });
    } catch {
      // The original git error is the one the caller needs; a failed removal must not replace it.
    }
    throw err;
  }
  return {
    dir,
    commit,
    committerDate,
    /** Every file below the vendored upstream paths: relative-to-`contracts/` path -> Buffer. */
    contractFiles() {
      const names = run(dir, ['ls-tree', '-r', '--name-only', commit, '--', ...UPSTREAM_PATHS]).split('\n').filter(Boolean);
      return Object.fromEntries(names.map((n) => [n.slice('contracts/'.length), run(dir, ['cat-file', 'blob', `${commit}:${n}`], { buffer: true })]));
    },
    treeIds: () => Object.fromEntries(UPSTREAM_PATHS.map((p) => [p, run(dir, ['rev-parse', `${commit}:${p}`]).trim()])),
    file: (path) => run(dir, ['show', `${commit}:${path}`]),
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}
