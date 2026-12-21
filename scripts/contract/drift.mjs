// pnpm contract:drift (the scheduled drift alert, FR-012; needs the network, not a CI gate): fetch upstream with the
// existing remote path and compare the files below UPSTREAM_PATHS, file by file, with the
// sha256 hashes of PIN.json. Exit 0 in sync, 1 drift, 2 upstream unreachable (a failed git fetch), 3 any other error,
// 4 the pinned tree removed or relocated: every pinned file is gone upstream. That is still a failure, never "in sync";
// the summary lists every removed file and names the new location when upstream's own pin lockfile of the extracted
// read service (RELOCATION_PIN) records one. What is fetched follows the pin: a `tag` pin (a release of the
// `service-v*` line) is compared with the newest release tag upstream, so commits on upstream `main` between releases
// never alert; a `main` or `branch` pin is compared with upstream `main` (HEAD).
// The Markdown summary goes to stdout and, when GITHUB_STEP_SUMMARY is set, to that file (never through a shell).
// Imports: Node built-ins, common.mjs and remote.mjs only (F-41).
import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RELEASE_TAG_PREFIX, REPO, ROOT, UPSTREAM_PATHS, comparePinnedFiles, readText, LAYOUT } from './common.mjs';
import { fetchRef, isReleaseCandidate, latestReleaseTag } from './remote.mjs';

const HEADING = '## Contract drift';
/** Upstream's pin of the extracted read service, whose release carries the contract bundles (upstream ADR 2026-10-29-1). */
export const RELOCATION_PIN = 'pins/read-service.source.yaml';

class PinError extends Error {}

/** Exit code of a thrown error: 2 only when a `git fetch` command failed (network or remote), 3 for anything else. */
export function exitCodeFor(err) {
  const fetchFailed = typeof err?.status === 'number' && /^Command failed: git (?:\S+ )*?(?:fetch|ls-remote)\b/.test(String(err?.message));
  return fetchFailed ? 2 : 3;
}

function readPinFiles(root) {
  let pin;
  try {
    pin = JSON.parse(readText(root, LAYOUT.pin));
  } catch (err) {
    if (err instanceof SyntaxError) throw new PinError('PIN.json is not valid JSON.');
    throw new PinError('PIN.json cannot be read.');
  }
  const files = pin?.files;
  const valid = files && typeof files === 'object' && !Array.isArray(files) && Object.keys(files).length > 0 &&
    Object.values(files).every((v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v));
  if (!valid) throw new PinError('PIN.json has no files map of sha256 hashes.');
  const tag = pin.provenance === 'tag' && typeof pin.tag === 'string' && pin.tag ? pin.tag : null;
  return { sha: typeof pin.sha === 'string' ? pin.sha : 'unknown', files, tag };
}

const files = (n) => `${n} file${n === 1 ? '' : 's'}`;
const list = (title, paths) => [`### ${title} (${paths.length})`, '', ...(paths.length ? [...paths.map((p) => `- \`${p}\``), ''] : [])];

/** Pure: `in-sync`, `drift`, or `removed` when every one of the `pinCount` pinned files is gone upstream. */
export function classify(result, pinCount) {
  if (pinCount > 0 && result.removed.length === pinCount) return 'removed';
  return result.added.length + result.removed.length + result.changed.length > 0 ? 'drift' : 'in-sync';
}

/**
 * Pure: `{ repo, tag, commit }` from the text of a pin lockfile (top-level `repository:`, `tag:` and `commit:` lines,
 * read without a YAML parser), or null. Upstream text reaches the summary only when each value is a plain GitHub
 * owner/name, tag name or 40-hex commit.
 */
export function relocationFrom(text) {
  if (typeof text !== 'string') return null;
  const field = (k) => new RegExp(`^${k}:[ \\t]*['"]?([^'"\\s]*)['"]?[ \\t]*$`, 'm').exec(text)?.[1];
  const repo = /^https:\/\/github\.com\/([A-Za-z0-9-]+\/[A-Za-z0-9._-]+?)(?:\.git)?$/.exec(field('repository') ?? '')?.[1];
  const tag = field('tag');
  const commit = field('commit');
  if (!repo || !/^[A-Za-z0-9][A-Za-z0-9._\/-]*$/.test(tag ?? '') || !/^[0-9a-f]{40}$/.test(commit ?? '')) return null;
  return { repo, tag, commit };
}

/**
 * Pure: the Markdown summary of a comparison. `relocation` matters only when the whole pinned tree was removed.
 * `release` (`{ tag, pinTag }`) says the comparison was against the newest release tag `tag`, for a pin of `pinTag`.
 */
export function summarise({ head, pinSha, result, total, pinCount = Infinity, relocation = null, release = null }) {
  const lines = release
    ? [HEADING, '', `Upstream \`${REPO}\` release \`${release.tag}\` (\`${head}\`), the newest \`${RELEASE_TAG_PREFIX}*\` tag, `
      + `compared with the pinned \`${release.pinTag}\` (\`${pinSha}\`).`, '']
    : [HEADING, '', `Upstream \`${REPO}\` HEAD \`${head}\` compared with the pinned \`${pinSha}\`.`, ''];
  if (release && release.tag !== release.pinTag && isReleaseCandidate(release.pinTag) && !isReleaseCandidate(release.tag)) {
    lines.push(`Stable release: \`${release.tag}\` is not a release candidate, and the pin is. Re-pin to it (docs/ci.md, "Contract drift").`, '');
  }
  const count = result.added.length + result.removed.length + result.changed.length;
  const kind = classify(result, pinCount);
  if (kind === 'in-sync') return [...lines, `In sync: ${files(total)} match PIN.json.`, ''].join('\n');
  const paths = UPSTREAM_PATHS.map((p) => `\`${p}\``).join(' and ');
  const lead = kind === 'removed'
    ? [
      `Removed or relocated: every pinned file (${result.removed.length}) is gone from upstream ${paths}. This is not ordinary `
        + 'drift: upstream removed or moved the pinned contract tree. Re-pinning to a new source is an operator decision (docs/ci.md, "Contract drift").', '',
      relocation
        ? `New location named by upstream (\`${RELOCATION_PIN}\`): \`${relocation.repo}\` tag \`${relocation.tag}\` (commit \`${relocation.commit}\`), `
          + `the same ${paths} layout.`
        : `New location: upstream names none (no \`${RELOCATION_PIN}\` with a GitHub repository, a tag and a commit).`, '',
    ]
    : [`Drift: ${files(count)} ${count === 1 ? 'differs' : 'differ'} from PIN.json. Review with \`pnpm contract:update\` and re-pin.`, ''];
  return [
    ...lines, ...lead,
    ...list('Added', result.added), ...list('Removed', result.removed), ...list('Changed', result.changed),
  ].join('\n');
}

/** Run the comparison; returns { code, text }. Nothing here prints. */
export function drift(root = ROOT) {
  let pin;
  try {
    pin = readPinFiles(root);
  } catch (err) {
    return { code: 3, text: [HEADING, '', `Error: ${err.message}`, ''].join('\n') };
  }
  let head;
  let release = null;
  try {
    if (pin.tag) {
      const latest = latestReleaseTag();
      if (!latest) {
        return { code: 3, text: [HEADING, '', `Error: upstream \`${REPO}\` has no \`${RELEASE_TAG_PREFIX}*\` release tag to compare with.`, ''].join('\n') };
      }
      release = { tag: latest.tag, pinTag: pin.tag };
      head = fetchRef(`refs/tags/${latest.tag}`);
    } else {
      head = fetchRef('HEAD');
    }
  } catch (err) {
    const code = exitCodeFor(err);
    const line = code === 2
      ? `Upstream unreachable: the git fetch of \`${REPO}\` failed, so nothing was compared.`
      : `Error: ${err.message.split('\n')[0]}`;
    return { code, text: [HEADING, '', line, ''].join('\n') };
  }
  try {
    const fetched = head.contractFiles();
    const result = comparePinnedFiles(pin.files, fetched);
    const pinCount = Object.keys(pin.files).length;
    const kind = classify(result, pinCount);
    let relocation = null;
    if (kind === 'removed') {
      try {
        relocation = relocationFrom(head.file(RELOCATION_PIN));
      } catch {
        relocation = null; // no such file at upstream HEAD
      }
    }
    const code = { 'in-sync': 0, drift: 1, removed: 4 }[kind];
    return { code, text: summarise({ head: head.commit, pinSha: pin.sha, result, total: Object.keys(fetched).length, pinCount, relocation, release }) };
  } catch (err) {
    return { code: 3, text: [HEADING, '', `Error: ${err.message.split('\n')[0]}`, ''].join('\n') };
  } finally {
    head.cleanup();
  }
}

function main() {
  const { code, text } = drift();
  process.stdout.write(text);
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) {
    try {
      appendFileSync(summary, text);
    } catch {
      process.stderr.write('contract drift: cannot write the step summary\n');
      return 3;
    }
  }
  return code;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main();
