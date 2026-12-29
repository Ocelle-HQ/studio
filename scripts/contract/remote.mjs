// Network side of the contract tooling: fetch a commit of the public contract repository into a temporary
// directory with `git fetch --depth 1`. Used by contract:update and contract:verify-remote only; no gate runs this.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CORE_REPO, RELEASE_TAG_PREFIX, REPO, UPSTREAM_PATHS, releaseOrder } from './common.mjs';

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
export const coreRepoUrl = () => {
  const override = process.env.CONTRACT_CORE_URL;
  if (!override) return `https://github.com/${CORE_REPO}.git`;
  // update writes the core commit it read from this remote into PIN.json: an override is said as loudly as repoUrl's.
  process.stderr.write('NOTICE: CONTRACT_CORE_URL is set; the core remote is overridden and nothing here is verified against upstream.\n');
  return override;
};

// The release pattern lives in common.mjs (one definition, shared with gate C8); releaseOrder stays importable here.
export { releaseOrder };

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
 * The core handle (`{ commit, file(path), cleanup }`, the shape fetchRef returns) for a commit of a local Spec Kitty core
 * checkout: the commit is checked with `git cat-file -e` and each file is read with `git cat-file blob`, so neither the
 * working tree nor the contract paths are read, and nothing is written. Fails closed on an unknown sha or a missing
 * file; the messages never contain `repoPath`.
 */
export function readCoreFromRepo(repoPath, sha) {
  if (!/^[0-9a-f]{40}$/.test(sha ?? '')) throw new Error('the core sha must be 40 lowercase hex characters');
  try {
    git(repoPath, ['cat-file', '-e', `${sha}^{commit}`]);
  } catch {
    throw new Error(`core commit ${sha} does not exist in the given core repository`);
  }
  return {
    commit: sha,
    file(path) {
      try {
        return git(repoPath, ['cat-file', 'blob', `${sha}:${path}`]);
      } catch {
        throw new Error(`core commit ${sha} has no file ${path}`);
      }
    },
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

/**
 * Fetch the commit history of `main` of `url` (no blobs) into a fresh contract-main-* directory and test the ancestry
 * of `sha`: true, or false when `sha` is not in main's history (also a sha the repository does not know). When `main`
 * cannot be fetched it throws `cannot fetch <name> main`, which holds no url, path or git output (the git error is the
 * `cause`), so an unreachable remote is never read as "not an ancestor". The directory is removed in every case.
 */
export function ancestryOnMain(sha, { url, name }) {
  const dir = mkdtempSync(join(tmpdir(), 'contract-main-'));
  try {
    try {
      git(dir, ['init', '-q']);
      git(dir, ['fetch', '-q', '--filter=blob:none', '--no-tags', url, 'main']);
    } catch (cause) {
      throw new Error(`cannot fetch ${name} main`, { cause });
    }
    return isAncestor(dir, sha, 'FETCH_HEAD');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * The commit `HEAD` of `url` points at, read with `git ls-remote <url> HEAD` through the module's git runner: no
 * temporary directory, nothing written. Throws when git fails or the remote advertises no HEAD.
 */
export function remoteHead({ url }) {
  const line = git(tmpdir(), ['ls-remote', url, 'HEAD']).split('\n').find((l) => l.endsWith('\tHEAD'));
  const sha = line?.split('\t')[0];
  if (!/^[0-9a-f]{40}$/.test(sha ?? '')) throw new Error('the remote advertises no HEAD');
  return sha;
}

/** The contract's main ancestry, as before ancestryOnMain: any failure, an unreachable remote too, is "not on main". */
export function isOnUpstreamMain(sha, { url = repoUrl() } = {}) {
  try {
    return ancestryOnMain(sha, { url, name: 'upstream' });
  } catch {
    return false;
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
