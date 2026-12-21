# Research: Contract remote hardening

Facts from the code on this branch; operator answers in `reviews/spec/check-1-fixes.md` and `check-2-fixes.md`.

## R1. fetchRef cleanup (#26)

- **Fact**: `remote.mjs:141-159` runs `git init`, `git fetch --depth 1`, `git rev-parse FETCH_HEAD^{commit}` and an
  eager `git show -s --format=%cI` after `mkdtempSync` with no guard (spec check 3 note SPEC-3-01: four steps, not
  three). `isOnUpstreamMain` (L124-135) already uses try/finally.
- **Decision**: wrap the four steps in `try { … } catch (err) { try { rm(dir) } catch {} ; throw err; }`, where
  `fetchRef(ref, { url, rm = rmSync })` takes an injectable removal (the seam for the removal-failure edge case,
  SPEC-1-08). On success the returned `cleanup()` is unchanged. Prefix, shape and `exitCodeFor` unchanged (FR-002).
- **Tests**: a private `TMPDIR` per test (as `drift.test.mjs:92` does for the child), counting `contract-remote-*`.
  The `show` failure is produced with a fetched tag object whose peeled commit the test removes? No: simpler, inject a
  `git` runner? Rejected (bigger seam). Decision: test `show` through an injected `rm` that records the directory and a
  ref whose `show` fails is not constructible cheaply, so the `show` step is covered by moving it inside the same
  try block and asserting, with a counting `rm`, that the catch path removes the directory for each failure the test
  can construct (init via a TMPDIR that is a file, fetch via an unreachable URL, fetch via a missing ref, rev-parse via a
  ref that names a tree). The reviewer checks by inspection that `show` is inside the block.

## R2. One source for the release pattern (#51 C)

- **Fact**: `RELEASE`, `releaseOrder`, `isReleaseCandidate` live in `remote.mjs:23-38`; check.mjs imports only
  network-free modules (`common.mjs` says "nothing here reads the network", L2) and C8 (`provenanceProblems`,
  `check.mjs:103-119`) accepts any non-empty tag.
- **Decision**: move the regex and both functions to `common.mjs` (add `isReleaseTag(tag)`); `remote.mjs` and
  `drift.mjs` import them from there; C8 adds, for a tag pin, "tag … is not a service-v release tag
  (service-v<major>.<minor>.<patch>[-rc.<n>])" under `TOKENS.pinProvenance`.
- **Guard**: an import-graph test for check.mjs, copying the pattern of `drift.test.mjs:348-366`, asserting
  `remote.mjs` and `node:child_process` are not in check.mjs's graph… except that check.mjs already imports
  `node:os`/`node:util`; the assertion is limited to "no remote.mjs, no update.mjs, no verify-remote.mjs, no drift.mjs".

## R3. The core commit field

- **Decision**: `coreSha` (40 lowercase hex), top level in PIN.json, on every provenance; `buildPin` takes it.
  Repository is the constant `CORE_REPO` (`common.mjs:34`), not recorded.
- **C8**: missing or not `/^[0-9a-f]{40}$/` → "a pin needs coreSha, the Spec Kitty core commit of the lane weights
  (40 lowercase hex; re-pin with pnpm contract:update)", with or without `--require-main`.
- **Plants**: two new entries in `gates/plants/contract/plant.json` (same `ciCommand` as the others):
  `"tag": "service-v0.1.0-rc.5"` → `"tag": "v0.1.0-rc.5"` with expectFailPattern `is not a service-v release tag`;
  `"coreSha": "` → `"coreSha": "X` with expectFailPattern `a pin needs coreSha`. Neither text appears in a clean run.

## R4. update compares the lane weights before writing (C3 (a), C4 (a))

- **Fact**: `update.mjs:42-92`; writes start at L67 (`rmSync` of the vendored tree) and PIN.json at L82; errors become
  `contract:update: fail closed: …` exit 2 (L94-99); `deps` seam L44-47.
- **Decision**:
  - New network-free `lane-weights.mjs`: `PROGRESS_PY = 'src/specify_cli/status/progress.py'`,
    `extractLaneWeights`, `compareLaneWeights` (moved from `verify-remote.mjs:16-32`; it keeps importing them).
  - Network path (`--sha`, optionally `--tag`): `--core-sha <sha>` optional; core is read with
    `fetchRef(coreSha ?? 'HEAD', { url: coreRepoUrl() })`; the recorded sha is `core.commit`.
  - `--from-repo` path: `--core-from-repo <dir>` and `--core-sha <sha>` both required, read with
    `readCommitFromRepo(dir, sha)`; never the network.
  - The comparison runs after both reads and before L67; a mismatch throws
    `lane weights at core <sha> differ from PRODUCER_LANE_WEIGHTS: <lane> <ours> vs <theirs>, …` → exit 2, nothing
    written (orchestrator interpretation of C3, recorded in check-2-fixes.md).
  - Argument errors (SPEC-3-02): `--core-sha` not 40 lowercase hex, `--core-from-repo` without `--from-repo`, either
    `--core-*` half alone on the from-repo path → `parseUpdateArgs` throws → exit 2.
  - `deps` gains `readCore` so tests stub core without a repository where that is simpler.

## R5. verify-remote at the recorded commit (FR-005, FR-006)

- **Fact**: `verify-remote.mjs:76-81` reads core HEAD; branch pins exit early as "not verifiable upstream" (L38-52).
- **Decision**: main and tag pins: missing or malformed `coreSha` → problem "PIN.json has no valid coreSha; re-pin with
  pnpm contract:update" (exit 1); otherwise `fetchRef(pin.coreSha, { url: coreRepoUrl() })`. Then
  `remoteHead({ url: coreRepoUrl() })` (new, `git ls-remote <url> HEAD`, no temp dir) and, when it differs, print
  "core HEAD <sha> differs from the recorded <sha> (information)". Branch pins keep today's early exit: their core
  commit is checked offline by C8 and, at update time, in the local core checkout (SPEC-3-04 resolved this way).

## R6. Drift exit 5 (C1 (a), C5 (a))

- **Fact**: `drift.mjs:112-118` picks `latestReleaseTag()`; `summarise` (L78-80) prints the stable line only when the
  newest tag is stable; codes at L129-145; `releaseTags()` (remote.mjs:41-52) already returns every release tag.
- **Decision**: for an rc tag pin, compute `newerStable` = release tags that are not rc and order above the pin; if
  the comparison's code is 0 and `newerStable` is non-empty, return 5; codes 1–4 keep precedence; the summary names the
  newest of `newerStable`. Main and branch pins never get 5. `releaseTags()` is called once (its result also gives the
  latest tag), so no extra network call.
- **Workflow**: `contract-drift.yml` case gains
  `5) msg="A stable release (see the job summary) is newer than the release-candidate pin. Re-pin to it with pnpm contract:update --tag <tag> --sha <commit> (docs/ci.md, Contract drift). PR gates are unaffected." ;;`
  The existing `::error title=Contract drift (exit $code)::` line then emits exit 5's own title.
- **Table test** (SPEC-3-03): new `contract-drift-workflow.test.mjs` reads the workflow as text and asserts the case
  arms for 1, 2, 4, 5; parses the exit tables in the drift.mjs header, docs/ci.md (L280-286) and README (L440-443) and
  asserts each lists 0–5.

## R7. Re-pinning the current PIN.json

- **Decision**: in Phase 3, after the code lands green against stubs, run the real
  `pnpm contract:update --tag service-v0.1.0-rc.5 --sha c4ae9879fb032518153be8c32b33fa591d7a1772` (network). Expected
  diff: `coreSha` added, `retrievedAt` changed, nothing else (vendored bytes, hashes, generated types and fixtures
  unchanged). If the lane weights at core HEAD do not match, the update refuses: stop and ask the operator (that is
  real producer drift, not a tooling problem).
