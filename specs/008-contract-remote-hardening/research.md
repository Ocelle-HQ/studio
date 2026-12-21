# Research: Contract remote hardening

Facts from the code on this branch; operator answers in `reviews/spec/check-1-fixes.md` and `check-2-fixes.md`;
operator fork decisions of plan squad round 1 in `reviews/plan/round-1/refute.md` (commit 1709b06).

## R1. fetchRef cleanup (#26)

- **Fact**: `remote.mjs:141-159` runs `git init`, `git fetch --depth 1`, `git rev-parse FETCH_HEAD^{commit}` and an
  eager `git show -s --format=%cI` after `mkdtempSync` with no guard (spec check 3 note SPEC-3-01: four steps, not
  three). `isOnUpstreamMain` (L124-135) already uses try/finally.
- **Decision** (PLAN-CORRECTNESS-1-003, operator option (a)):
  `fetchRef(ref, { url = repoUrl(), rm = rmSync, run = git })` takes two seams: `rm`, the directory removal (for
  the removal-failure edge case, SPEC-1-08), and `run`, the git runner, with the signature of the module's
  `git(cwd, args, opts)`. Every git call of `fetchRef`, including those of the returned helpers, goes through `run`.
  The four steps after `mkdtempSync` sit in one
  `try { … } catch (err) { try { rm(dir, { recursive: true, force: true }) } catch {} throw err; }`; on success the
  returned `cleanup()` is unchanged. Prefix, returned shape and `exitCodeFor` are unchanged (FR-002).
- **Tests** (`remote.test.mjs`, new): each test sets a private `TMPDIR` for its `fetchRef` call and counts
  `contract-remote-*` entries in it, before and after. A failure in each of the four steps, after the directory
  exists:
  - `init`: an injected `run` that throws on `init` and delegates every other call to real git;
  - `fetch`: an unreachable local URL, and a reachable stub repository with a missing ref (real git);
  - `rev-parse`: a stub repository with a tag on a tree, so the fetch succeeds and `rev-parse FETCH_HEAD^{commit}`
    fails (real git);
  - `show`: an injected `run` that throws on `show` and delegates every other call to real git.

  Each asserts that the original error is rethrown unchanged and that zero `contract-remote-*` entries remain. A
  removal failure (an injected `rm` that throws) still rethrows the original git error. A TMPDIR that is a file is not
  used: `mkdtempSync` then throws before any directory exists, so that case cannot fail before the fix.

## R2. One source for the release pattern (#51 C)

- **Fact**: `RELEASE`, `releaseOrder`, `isReleaseCandidate` live in `remote.mjs:23-38`; check.mjs imports only
  network-free modules (`common.mjs` says "nothing here reads the network", L2) and C8 (`provenanceProblems`,
  `check.mjs:103-119`) accepts any non-empty tag.
- **Decision**: move the regex (unchanged, with its 1–4 digit bound per number; `data-model.md` Release tag) and
  both functions to `common.mjs` (add `isReleaseTag(tag)`); `remote.mjs` and `drift.mjs` import them from there, and
  `remote.mjs` re-exports `releaseOrder` for `cli.test.mjs:11`; C8 adds, for a tag pin, "tag … is not a service-v release tag
  (service-v<major>.<minor>.<patch>[-rc.<n>])" under `TOKENS.pinProvenance`.
- **Guard**: an import-graph test for check.mjs, copying the pattern of `drift.test.mjs:348-366`, asserts that none of
  `remote.mjs`, `update.mjs`, `verify-remote.mjs`, `drift.mjs` and `node:child_process` is in check.mjs's import
  graph. None of check.mjs's imports (generate, registry, overlays, validate, hygiene rules) imports
  `node:child_process` today.

## R3. The core commit field

- **Decision**: `coreSha` (40 lowercase hex), top level in PIN.json, on every provenance; `buildPin` takes it.
  Repository is the constant `CORE_REPO` (`common.mjs:34`), not recorded.
- **C8**: missing or not `/^[0-9a-f]{40}$/` → "a pin needs coreSha, the Spec Kitty core commit of the lane weights
  (40 lowercase hex; re-pin with pnpm contract:update)", with or without `--require-main`, under `TOKENS.pinProvenance`
  (the string `pin provenance`).
- **Plants**: two new entries in `gates/plants/contract/plant.json` (same `ciCommand` as the others):
  - find `"tag": "service-v` → replace `"tag": "v`, expectFailPattern `is not a service-v release tag`. The anchor
    quotes no version, so it survives the stable re-pin that exit 5 asks for; it occurs exactly once in PIN.json.
  - find `"coreSha": "` → replace `"coreSha": "X`, expectFailPattern `a pin needs coreSha`.

  Neither pattern appears in a clean run.
- **Single record of the core commit**: the comment above `PRODUCER_LANE_WEIGHTS` (`check.mjs:42-45`) names core
  commit 9f41e48 and says verify-remote re-verifies "against the pinned commit". Phase 3 rewrites it to point at
  PIN.json `coreSha` as the one record of the core commit the weights were compared at. 9f41e48 may stay only as
  the historical commit the values were first copied from.

## R4. update compares the lane weights before writing (C3 (a), C4 (a), PLAN-SECURITY-1-001 (a))

- **Fact**: `update.mjs:42-92`. The contract is fetched at L55 or L64, before the `try` at L67. The fetched-commit
  and main-ancestry checks are at L68-71, the writes start at L74 (`rmSync` of the vendored tree), and PIN.json is
  written at L82. The only `at.cleanup()` is in the `finally` at L83-85. Errors become
  `contract:update: fail closed: …` exit 2 (L94-99). The `deps` seam is at L44-47.
- **Decision**:
  - New network-free `lane-weights.mjs`: `PROGRESS_PY = 'src/specify_cli/status/progress.py'`,
    `extractLaneWeights`, `compareLaneWeights` (moved from `verify-remote.mjs:16-32`; it imports and re-exports
    them, for `check.test.mjs:15`). `lane-weights.mjs` imports `PRODUCER_LANE_WEIGHTS` from `./check.mjs`, as
    `verify-remote.mjs` does today, so both signatures stay unchanged; check.mjs is network-free and already in
    `update.mjs`'s import graph, and check.mjs never imports `lane-weights.mjs` (no cycle).
  - New network-free reader in `remote.mjs`, `readCoreFromRepo(repoPath, sha)`, beside `readTreeFromRepo`. It returns
    the core handle shape `{ commit, file(path), cleanup }`. It checks the commit with `git cat-file -e <sha>^{commit}`
    and reads a file with `git cat-file blob <sha>:<path>`. It reads no `UPSTREAM_PATHS` and no working tree, and its
    messages never contain the path. `readCommitFromRepo` cannot read core: it requires the contract paths, which core
    removed at a212ccdf, and it has no `file()` reader.
  - Network path (`--sha`, optionally `--tag`): `--core-sha <sha>` is optional. Core is read with
    `fetchRef(coreSha ?? 'HEAD', { url: coreRepoUrl() })`, and the recorded sha is `core.commit`.
  - `--from-repo` path: `--core-from-repo <dir>` and `--core-sha <sha>` are both required. Core is read with
    `readCoreFromRepo(dir, sha)`, never over the network.
  - Order and cleanup:
    - The contract checks run first and are unchanged: tag resolution, then the fetched commit and the main ancestry
      inside the existing `try`.
    - Then, still inside that `try`, the core is read. A nested `try { … } finally { core.cleanup() }` holds three
      steps:
      - with `--core-sha`, `core.commit` must equal it;
      - on the network path, `ancestryOnMain(core.commit, { url: coreRepoUrl(), name: 'Spec Kitty core' })` (below)
        must return true. When it returns false, update throws `core <sha> is not an ancestor of Spec Kitty core
        main`. When it throws because core `main` cannot be fetched, that error (`cannot fetch Spec Kitty core main`)
        propagates unchanged. Both exit 2 through update's existing fail-closed handler (`contract:update: fail
        closed: …`, update.mjs L94-99) and write nothing, but only the first says "not an ancestor";
      - the lane-weight comparison.
    - Only then do the writes start.

    A core read failure, a core that is not on main, or a mismatch removes the contract fetch's directory (outer
    `finally`) and the core fetch's directory (inner `finally`): no `contract-remote-*` and no `contract-main-*`
    entry remains (#26). A test that fails before the core read never fetches core.
  - Mismatch message: `lane weights at core <sha> differ from PRODUCER_LANE_WEIGHTS: <lane> <ours> vs <theirs>, …`.
    It exits 2 and writes nothing (orchestrator interpretation of C3, recorded in check-2-fixes.md).
  - The `--from-repo` path does not check core-main ancestry, because it must not reach the network (FR-004). It does
    not check ancestry against a branch of the local core checkout either. The operator decided this as Q1 (a)
    (plan.md, Decisions): a `--from-repo` pin is a `branch` pin, which `--require-main` refuses and verify-remote does
    not verify upstream, and the next network re-pin checks the core sha.
  - Argument errors (SPEC-3-02): `parseUpdateArgs` throws, and the update exits 2, when `--core-sha` is not 40
    lowercase hex, when `--core-from-repo` is given without `--from-repo`, or when only one of the two `--core-*`
    options is given on the from-repo path. `parseUpdateArgs` returns `coreSha` and `coreFromRepo` in addition to
    today's keys.
  - Ancestry that tells a fetch failure apart from a negative answer (PLAN-SECURITY-1-001, verify 1). Today's
    `isOnUpstreamMain` (remote.mjs L124-135) catches every error and returns false, so an unreachable remote reads as
    "not an ancestor". Phase 3 adds `ancestryOnMain(sha, { url, name })` to `remote.mjs`:
    - In a fresh `contract-main-*` directory it runs `git init` and `git fetch --filter=blob:none --no-tags <url>
      main`. If either step throws, it throws `cannot fetch <name> main`. The message holds no url, path or git
      stderr (sandbox-path), and the git error is kept as the `cause`.
    - Once `main` is fetched it returns `isAncestor(dir, sha, 'FETCH_HEAD')`: true, or false when the sha is not in
      main's history (including a sha unknown to the fetched repository).
    - Its `finally` removes the directory in every case.

    `isOnUpstreamMain(sha, { url })` becomes `try { return ancestryOnMain(sha, { url, name: 'upstream' }) } catch {
    return false }`. The contract's main ancestry check keeps today's behaviour and messages unchanged. Only core uses
    the distinction. Every call passes the url explicitly: `repoUrl()` for the contract and `coreRepoUrl()` for core.
    The contract check keeps the `deps.isOnUpstreamMain` seam. The core check uses a new `deps.ancestryOnMain` seam,
    which receives `(sha, { url, name })`, so a stub can answer true or false, or throw to simulate an unreachable
    core.
  - `deps` gains `readCore`, so that tests can stub core without a repository where that is simpler. At least one
    test runs without `readCore` against a stub core repository that holds only `progress.py` (see plan Phase 3).
- **Core URL notice** (PLAN-SECURITY-1-002): `coreRepoUrl()` writes
  `NOTICE: CONTRACT_CORE_URL is set; the core remote is overridden and nothing here is verified against upstream.` to
  stderr when the override is set. This is the same rule as `repoUrl()`, because update writes the coreSha it read
  from that URL into PIN.json.
- **Spawned tests never reach the real core** (PLAN-CI-PERF-1-001): the spawn helper `run` in `cli.test.mjs` defaults
  the child environment to `GIT_ALLOW_PROTOCOL=file` and to a `CONTRACT_CORE_URL` that names a path that does not
  exist under the test's temporary directory. A test that needs a stub core overrides the variable. With
  `GIT_ALLOW_PROTOCOL=file`, a stray `https` fetch fails ("transport 'https' not allowed") instead of reaching
  GitHub.

## R5. verify-remote at the recorded commit (FR-005, FR-006, PLAN-CORRECTNESS-1-005 (a), PLAN-SECURITY-1-001 (a))

- **Fact**: `verify-remote.mjs:76-81` reads core HEAD; branch pins exit early as "not verifiable upstream" (L47-52);
  the success line at L82 ends "; lane weights compared".
- **Decision**, in this order:
  1. On every provenance, before `provenanceDecision`: a missing `coreSha`, or one that is not 40 lowercase hex,
     prints `contract:verify-remote: PIN.json has no valid coreSha (the Spec Kitty core commit of the lane weights,
     40 lowercase hex); re-pin with pnpm contract:update` and exits 1. A branch pin with a valid `coreSha` keeps
     today's early exit ("not verifiable upstream", exit 0, or 1 with `--require-main`).
  2. The contract checks run as today: tag resolution, or main ancestry.
  3. `ancestryOnMain(pin.coreSha, { url: coreRepoUrl(), name: 'Spec Kitty core' })` (R4). The step has two
     outcomes, kept apart:
     - Core `main` was fetched and the result is false: verify-remote prints `contract:verify-remote: coreSha <sha> is
       not an ancestor of Spec Kitty core main; re-pin with pnpm contract:update` and exits 1.
     - Core `main` cannot be fetched (unreachable core, or no `main` branch): `ancestryOnMain` throws `cannot fetch
       Spec Kitty core main`. verify-remote does not catch the error. It reaches the existing handler
       (verify-remote.mjs L100-104), which prints `contract:verify-remote: fail closed: cannot fetch Spec Kitty core
       main` and exits 2. That is today's behaviour for a failed fetch, the same exit and form as a failed core fetch
       at L76 today. It is never reported as "not an ancestor".

     Either way, no `contract-main-*` directory remains. The contract's own main ancestry check (step 2) is unchanged.
  4. The contract fetch and the byte comparison run as today. Then
     `fetchRef(pin.coreSha, { url: coreRepoUrl() })` runs in its own `try/finally`, and the lane weights are compared
     there.
  5. The success line becomes `contract:verify-remote: pin <sha> exists; <n> vendored files compared with <m> upstream
     files; lane weights compared at core <coreSha>`.
  6. `remoteHead({ url: coreRepoUrl() })` is new: `git ls-remote <url> HEAD`, with no temporary directory. When its
     sha differs from `coreSha`, verify-remote prints `contract:verify-remote: core HEAD <sha> differs from the
     recorded <coreSha> (information)` and the exit code does not change.

## R6. Drift exit 5 (C1 (a), C5 (a))

- **Fact**: `drift.mjs:112-118` picks `latestReleaseTag()`. `summarise` (L78-80) prints the stable line only when the
  newest tag is stable. The returns after the tag list are:
  - L114-116: no release tag;
  - L122-127: the fetch failed, with the heading and one line only;
  - L142-143: the summary;
  - L144-145: an error, with the heading and one line only.

  `releaseTags()` (remote.mjs:41-52) already returns every release tag.
- **Decision**:
  - Right after the tag list of an rc tag pin, compute `newerStable`: the release tags that are not rc and order
    above the pin. `releaseTags()` is called once (its result also gives the newest tag), so there is no extra
    network call.
  - The stable-release line names the newest of `newerStable` and the pinned rc tag, worded `Stable release:
    \`<stable>\` is newer than the pinned release candidate \`<pin tag>\`. Re-pin to it (docs/ci.md, "Contract
    drift").` (today's line names only the stable tag, so the expected stdout at `drift.test.mjs:266-281` changes in
    the Phase 5 red commit; analysis A1). It is appended to the text of
    every return after the tag list (exits 1, 2, 3 and 4), not only to `summarise`'s.
  - If the comparison's code is 0 and `newerStable` is non-empty, return 5. Codes 1–4 keep precedence.
  - Main and branch pins never get 5.
  - `drift()` gains an optional second parameter `{ releaseTags, fetchRef }` (defaults: the remote.mjs functions), so
    that in-process tests can make the fetch or the read fail after the tag list (exits 2 and 3).
- **Workflow**: the `contract-drift.yml` case gains
  `5) msg="A stable release (see the job summary) is newer than the release-candidate pin; the contract bytes are unchanged. This run stays red until the contract is re-pinned to the stable release with pnpm contract:update --tag <tag> --sha <commit> (docs/ci.md, Contract drift). PR gates are unaffected." ;;`
  The existing `::error title=Contract drift (exit $code)::` line then emits exit 5's own title. The header comment
  (L5-7) names every red exit, 1 to 5: 3 as "the check itself failed" (the `*)` arm, which exits with the code, so 3
  is red today and the header's current list of 1, 2 and 4 is narrower than the step; analysis I1), and 5 as "red
  until re-pinned".
- **Sources of the exit codes and their forms** (PLAN-DOCS-HYGIENE-1-002):
  - `drift.mjs`: prose in the leading comment block ("Exit 0 in sync, 1 drift, …, 5 …").
  - `docs/ci.md`: a Markdown table (`| Exit | Meaning |`) under the heading `## Contract drift`.
  - README: prose ("Exit codes: 0 in sync, …, 5 …") under the heading `### Upstream drift alert`, followed by the red
    range, which becomes "Exit 1 to 5 turn the run red".
  - `contract-drift.yml`: the `case` arms, and the header comment's list of red exits.

  The tests anchor on these headings and blocks, never on line numbers.
- **Workflow tests** (`contract-drift-workflow.test.mjs`, new, offline, SPEC-3-03):
  - **Run test**: the test extracts the step's `run:` block from the workflow text and runs it with `bash`, with a
    stub `node` first on `PATH` and a private `GITHUB_STEP_SUMMARY`. For each exit 0 to 5 of the stub, it asserts:
    - the step's exit code equals the stub's;
    - for exits other than 0, stdout carries `::error title=Contract drift (exit N)::` followed by that arm's message
      (3 gets the generic `*)` message, and exit 0 prints no annotation);
    - the summary file ends with that message in bold.

    For exit 5 it also asserts these phrases: "is newer than the release-candidate pin", "contract bytes are
    unchanged", "stays red until", "pnpm contract:update".
  - **Table test**: the test parses each source in its own form. It asserts:
    - each source lists exactly the codes 0–5;
    - the workflow's own arms are {1, 2, 4, 5} (3 falls to `*)`), and the header comment's red exits are
      {1, 2, 3, 4, 5};
    - the README's red range reads "1 to 5".

## R7. Re-pinning the current PIN.json

- **Decision**: in Phase 3, after the code lands green against stubs, run the real
  `pnpm contract:update --tag service-v0.1.0-rc.5 --sha c4ae9879fb032518153be8c32b33fa591d7a1772` (network). The
  expected diff is `coreSha` added and `retrievedAt` changed, and nothing else: the vendored bytes, hashes,
  generated types and fixtures are unchanged. The update refuses in two cases: core HEAD is not on core `main`, or
  the lane weights at core HEAD do not match. If it refuses, stop and ask the operator: that is real producer drift,
  not a tooling problem. If core `main` cannot be fetched (`fail closed: cannot fetch Spec Kitty core main`), that is
  a network failure, not a refusal: stop and report it, as for any unreachable upstream (plan.md, the re-pin note at
  the end of Phases).
