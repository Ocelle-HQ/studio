// pnpm contract:verify-remote (needs the network, not a CI gate): PIN.json has a valid coreSha, the pinned sha exists
// remotely, coreSha is on Spec Kitty core main, the vendored bytes equal the upstream bytes, and the producer's lane
// weights at coreSha still equal PRODUCER_LANE_WEIGHTS in check.mjs. A core HEAD past coreSha is information only.
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { LAYOUT, ROOT, listFiles, readPin } from './common.mjs';
import { compareLaneWeights, extractLaneWeights } from './lane-weights.mjs';
import { ancestryOnMain, coreRepoUrl, fetchRef, isOnUpstreamMain, remoteHead, resolveTag } from './remote.mjs';

// The lane-weight reader moved to lane-weights.mjs (network-free, shared with contract:update); re-exported here.
export { compareLaneWeights, extractLaneWeights };

/**
 * Pure: what verify-remote may do with a pin. A `branch` pin is a local lane commit and cannot be compared with
 * upstream: it prints "not verifiable upstream" and exits 0, or non-zero with `--require-main`.
 */
export function provenanceDecision(pin, { requireMain = false } = {}) {
  if (pin.provenance === 'main' || pin.provenance === 'tag') return { verifiable: true, exitCode: 0, message: '' };
  const base = 'not verifiable upstream (local lane commit)';
  return requireMain
    ? { verifiable: false, exitCode: 1, message: `${base}; --require-main refuses a branch pin` }
    : { verifiable: false, exitCode: 0, message: base };
}

const CORE_SHA = /^[0-9a-f]{40}$/;

async function main() {
  const pin = readPin(ROOT);
  // on every provenance, before the branch pin's early exit: the lane weights are compared at this core commit
  if (typeof pin.coreSha !== 'string' || !CORE_SHA.test(pin.coreSha)) {
    process.stdout.write('contract:verify-remote: PIN.json has no valid coreSha (the Spec Kitty core commit of the lane weights, 40 lowercase hex); re-pin with pnpm contract:update\n');
    return 1;
  }
  const decision = provenanceDecision(pin, { requireMain: process.argv.includes('--require-main') });
  if (!decision.verifiable) {
    process.stdout.write(`contract:verify-remote: ${decision.message}\n`);
    return decision.exitCode;
  }
  if (pin.provenance === 'tag') {
    const resolved = resolveTag(pin.tag);
    if (resolved !== pin.sha) {
      process.stdout.write(`contract:verify-remote: ${pin.tag} resolves upstream to ${resolved ?? 'nothing'}, not the pinned ${pin.sha}\n`);
      return 1;
    }
  } else if (!isOnUpstreamMain(pin.sha)) {
    process.stdout.write(`contract:verify-remote: ${pin.sha} is not an ancestor of upstream main; a main pin needs a commit that is on main\n`);
    return 1;
  }
  // core main cannot be fetched: ancestryOnMain throws `cannot fetch Spec Kitty core main`, which reaches the
  // fail-closed handler below (exit 2); it is never reported as "not an ancestor"
  if (!ancestryOnMain(pin.coreSha, { url: coreRepoUrl(), name: 'Spec Kitty core' })) {
    process.stdout.write(`contract:verify-remote: coreSha ${pin.coreSha} is not an ancestor of Spec Kitty core main; re-pin with pnpm contract:update\n`);
    return 1;
  }
  const problems = [];
  const at = fetchRef(pin.sha);
  try {
    if (at.commit !== pin.sha) problems.push(`fetched ${at.commit}, expected ${pin.sha}`);
    const upstream = at.contractFiles();
    const vendorDir = join(ROOT, LAYOUT.vendor);
    const local = listFiles(vendorDir).filter((f) => f !== 'PIN.json');
    for (const f of local) {
      if (!Object.hasOwn(upstream, f)) problems.push(`vendored but not upstream: ${f}`);
      else if (!readFileSync(join(vendorDir, f)).equals(upstream[f])) problems.push(`bytes differ from upstream: ${f}`);
    }
    for (const f of Object.keys(upstream)) if (!local.includes(f)) problems.push(`upstream but not vendored: ${f}`);
    // the producer's lane weights live in Spec Kitty core, not in the contract repository: read them at the recorded
    // core commit, so an unrelated core commit never moves the result
    const core = fetchRef(pin.coreSha, { url: coreRepoUrl() });
    try {
      problems.push(...compareLaneWeights(extractLaneWeights(core.file('src/specify_cli/status/progress.py'))));
    } finally {
      core.cleanup();
    }
    process.stdout.write(`contract:verify-remote: pin ${pin.sha} exists; ${local.length} vendored files compared with ${Object.keys(upstream).length} upstream files; lane weights compared at core ${pin.coreSha}\n`);
    const coreHead = remoteHead({ url: coreRepoUrl() });
    if (coreHead !== pin.coreSha) process.stdout.write(`contract:verify-remote: core HEAD ${coreHead} differs from the recorded ${pin.coreSha} (information)\n`);
    const head = fetchRef('HEAD');
    try {
      const was = at.treeIds();
      const now = head.treeIds();
      const changed = Object.keys(was).filter((p) => was[p] !== now[p]);
      process.stdout.write(`contract:verify-remote: upstream head ${head.commit}; contract paths ${changed.length ? `changed since the pin (${changed.join(', ')})` : 'unchanged since the pin'}\n`);
    } finally {
      head.cleanup();
    }
  } finally {
    at.cleanup();
  }
  for (const p of problems) process.stdout.write(`contract:verify-remote: ${p}\n`);
  process.stdout.write(problems.length ? `contract:verify-remote: ${problems.length} problem(s)\n` : 'contract:verify-remote: ok\n');
  return problems.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main().catch((err) => {
    process.stdout.write(`contract:verify-remote: fail closed: ${err.message}\n`);
    return 2;
  });
}
