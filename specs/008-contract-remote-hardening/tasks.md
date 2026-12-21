# Tasks: Contract remote hardening

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md),
[contracts/pin-record.md](contracts/pin-record.md), [contracts/drift-exit-codes.md](contracts/drift-exit-codes.md),
[quickstart.md](quickstart.md)

**Tests**: required (FR-012, constitution VIII). Class `governance-security`. All five phases are test-first: each
starts with a tests-only red commit whose failure is the red evidence named in plan.md "Phases". No phase is
tdd-exempt. FR-002 (kept behaviour) is covered by the existing tests, and the docs edits (FR-013) ride along in the
phase that changes the behaviour they describe (plan.md Constitution Check row VIII). Every proof runs in the active
`contract` gate (`pnpm contract:check && pnpm test:contract`) and its proof leg (`gates/plants/contract/plant.json`).
No test reaches the real network: each spawned test sets a private `TMPDIR`, `GIT_ALLOW_PROTOCOL=file` and, unless it
names a stub core, a `CONTRACT_CORE_URL` that does not exist (research R4).

**Organization**: the five phases of plan.md, in plan order; each phase is one implement → review unit. One
prerequisite task (T000, not a review phase) comes first: merging mission 014 so the story tooling runs this feature's
contract tests. There is no other setup, foundational or polish phase: the contract tooling, its gate and its tests already exist, and the
cross-cutting checks (gate, gate proof, hygiene, quickstart) are tasks inside each phase.

## Format: `[ID] [P?] [Story] Description`. Each task gives its prerequisites and the exact paths it touches.

- **[P]**: can run in parallel with the other [P] tasks of the same block (different files, no open prerequisite).
- **[USn]**: the user story of spec.md the task serves. Paths are relative to the repository root.
- Red evidence: the story `test_command` (`tooling/speckit/bin/story-test.sh`) selects every tracked `*.test.mjs`,
  but `red.sh` and `tdd-check.sh` run it in a fresh worktree, and on this branch today that worktree has no
  `node_modules`: `story-test.sh` skips every file whose import graph needs a missing npm package, which is 12 of the
  14 tracked `scripts/contract/*.test.mjs` (only `bulk.test.mjs`, `drift.test.mjs` and the new `remote.test.mjs` and
  `contract-drift-workflow.test.mjs` run; `check.test.mjs`, `cli.test.mjs` and `update.test.mjs` are skipped), and
  skipped never counts as red (analysis U1). Operator decision (a) (plan.md Constitution Check row VIII, Risks
  "Story tooling dependency"): mission 014 adds an offline `pnpm install` to the story worktree setup and lands first; in
  T000 the lane orchestrator merges main in before Phase 1 (never an implementer agent) and checks that every
  contract test file runs. From then on `red.sh` runs all tracked `*.test.mjs`, the log it writes
  (`reviews/phase-<N>/red-phase.log`) and the `red-commits` it records are the red evidence, and `tdd-check.sh`
  judges each phase. Each red step checks in `red-phase.log` that the phase's red files ran and were not skipped; a
  red file reported skipped is not red: stop and ask the operator. `red.sh` records a commit only when the run exits
  1 (an assertion failed); `story-test.sh` classes a whole file as unusable (exit 2) when its output contains
  `SyntaxError` or `ERR_MODULE_NOT_FOUND` anywhere. So a red test reaches a function that does not exist yet through
  a namespace import (`import * as remote from './remote.mjs'`, then `remote.ancestryOnMain(…)`), never through a
  named import of a missing export, and never imports a module that does not exist yet (`lane-weights.mjs`). Nor may
  a red test's output contain either string by any other route: no `JSON.parse` of command output without a guard
  (a parse error of non-JSON output is a `SyntaxError`), and no child output echoed into an assertion message when it
  can contain `SyntaxError` or `ERR_MODULE_NOT_FOUND`. Before amending a red commit, check `red-phase.log` for
  "unusable".
- Other phase evidence (gate-proof output, the quickstart checks, the Phase 3 re-pin diff) is written, redacted
  (`tooling/speckit/bin/redact-sandbox-paths.sh`), to
  `specs/008-contract-remote-hardening/reviews/phase-<N>/evidence.md`.
- Messages, annotations and evidence never contain absolute local paths (hygiene `sandbox-path`). Run
  `node scripts/check-hygiene.mjs` before each commit. Until triage 011 is on main and merged here it reports
  operator-id findings in this feature's flow records, and the flow keeps adding them (gate rows of `approvals.md`,
  `accepted_by` of an operator acceptance). Judge them by rule, not by a list (plan.md Constitution Check row VII,
  Risks "Hygiene dependency"): a finding is allowed only if it is `private-repo-ref` for the bare id, with no
  reference form (no `/` immediately before or after it, no `.` plus a letter or digit immediately after it), in a
  markdown flow record inside triage 011's path scope (`triage/NNN-*.md`; `*.md` at the top level of `specs/NNN-*/`
  or `ops/NNN-*/`; `*.md` under their `reviews/` or `checklists/`). Any other finding blocks the commit. The allowed
  findings are reported as known findings (file and rule, the value withheld), never as "clean" (constitution VIII);
  the records are not reworded. This branch lands only after triage 011 is on main and merged in, with a passing
  hygiene run on that merged commit (plan.md row VII).
- Gate proof for the contract plants: `node scripts/gate-proof.mjs leg --gate contract --out <a temporary directory
  outside the repository>` on the working tree, or `node scripts/gate-proof.mjs local --only contract` on a commit
  (README "Verify the gates are not vacuous").

## Prerequisite: story tooling (mission 014)

Not a review phase. Implementation does not start until this task is done (plan.md row VIII, Risks).

- [ ] T000 Run by the lane orchestrator itself, outside any delegated step; no implementer agent ever merges
  (operator decision (a) on analysis U1, 2026-12-21; plan.md row VIII and Risks "Merge of main before Phase 1"). This
  merge is the operator's recorded exception to the `ocelle-run` rule "never merge `main` during a run". Only after
  mission 014 (triage 014, branch `claude/tooling-story-test-suites`, Studio #63) is on main, and before `base.sh 1` (T001), merge
  it in with `git merge --signoff origin/main` (never a rebase), editing no artifact of this feature beyond resolving
  the merge. After the merge, run `tooling/speckit/bin/story-test.sh` the way `red.sh` does, in a fresh worktree of
  the merged commit (`story_run_tests_at`), and check that its output shows every tracked
  `scripts/contract/*.test.mjs` running and none skipped, `check.test.mjs`, `cli.test.mjs` and `update.test.mjs`
  among them, and that it passes apart from the known hygiene findings of plan.md row VII. If mission 014 is not on main,
  or the merged `story-test.sh` still skips a contract test file, stop and ask the operator; do not start T001. Fold
  base from then on: every phase fold starts at or after
  `specs/008-contract-remote-hardening/reviews/phase-1/base.sha`, and the landing fold (`/ocelle-land` step 7) starts
  at that `base.sha` (or a later remap commit of a phase fold), never at the PR base, because
  `tooling/speckit/bin/fold-history.sh` refuses a range that holds a merge commit. `/ocelle-land` does not read
  plan.md or tasks.md, so the lane orchestrator also writes that landing-fold base (phase 1's `base.sha`, or a later
  remap commit of a phase fold, named by commit) in the PR body and in the run summary (`summary.sh --commit`;
  plan.md Risks "Merge of main before Phase 1"). The `story-test.sh` output is recorded later, redacted, in
  `specs/008-contract-remote-hardening/reviews/phase-1/evidence.md` (T005).
  Prerequisites: none (mission 014 landed on main).
  Modifies: no file by hand (merge commit of main only).

## Phase 1: fetchRef leaves nothing behind

**Goal**: `fetchRef` removes its `contract-remote-*` directory when any of its four git steps after `mkdtempSync`
throws, and rethrows the original error; prefix, returned shape and `exitCodeFor` unchanged (US1; FR-001, FR-002;
issue #26).

**Independent test**: `node --test scripts/contract/remote.test.mjs` passes; for a failure in each of `init`,
`fetch`, `rev-parse` and `show`, zero `contract-remote-*` entries remain in the test's private TMPDIR (quickstart
Phase 1, SC-001).

**Test-first**: yes. Red evidence (plan.md Phase 1): `remote.test.mjs` (new) fails on one failure after `mkdtempSync`
for each of the four git steps (`init`: an injected `run` that throws on `init`; `fetch`: an unreachable URL, and a
missing ref; `rev-parse`: a tag on a tree; `show`: an injected `run` that throws on `show`), each asserting the
original error and zero `contract-remote-*` entries in a private TMPDIR, and on a removal failure through the injected
`rm` that still rethrows the original error. There is no TMPDIR-is-a-file case.

**Touches**: `scripts/contract/remote.mjs` (fetchRef: try/catch, `rm` and `run` seams),
`scripts/contract/remote.test.mjs` (new).

### Tests (red) for Phase 1

- [ ] T001 Run `.specify/extensions/story/scripts/base.sh 1` before any change.
  Prerequisites: T000.
  Adds: `specs/008-contract-remote-hardening/reviews/phase-1/base.sha` (written by `base.sh`).
- [ ] T002 [US1] Create `scripts/contract/remote.test.mjs` (research R1). Each case calls `fetchRef` with a private
  `TMPDIR` (set `process.env.TMPDIR` around the call, or spawn a child; `os.tmpdir()` reads it per call) and counts
  `contract-remote-*` entries before and after; local stub repositories only (`GIT_ALLOW_PROTOCOL=file`). Cases:
  `init` fails (injected `run` that throws on `init` and delegates every other call to real git); `fetch` fails
  (an unreachable local URL; a reachable stub repository and a missing ref); `rev-parse` fails (a stub repository
  whose ref is a tag on a tree, so the fetch succeeds and `rev-parse FETCH_HEAD^{commit}` fails); `show` fails
  (injected `run` that throws on `show`, delegating every other call). Each asserts that the original error is
  rethrown unchanged (same object, or same message for real git errors) and that zero entries remain. A removal
  failure: an injected `rm` that throws, with a failing step, still rethrows the original git error. A positive
  control: a successful fetch leaves its directory until `cleanup()` and none after it (US1 scenario 4). No case
  uses a TMPDIR that is a file.
  Prerequisites: T001.
  Adds: `scripts/contract/remote.test.mjs`.
- [ ] T003 Commit T002 alone, signed off: `test(008-contract-remote-hardening): phase 1 red — fetchRef leaves
  nothing behind`. Run `.specify/extensions/story/scripts/red.sh 1 phase`; it must report `"red":true` and
  `"recorded":true`. Every failure must be a leftover directory or a seam that is not used yet (the injected
  `run`/`rm` ignored), not a typo or a load error.
  Prerequisites: T002.
  Adds: `specs/008-contract-remote-hardening/reviews/phase-1/red-commits` and `red-phase.log` (by `red.sh`).

### Implementation for Phase 1

- [ ] T004 [US1] In `scripts/contract/remote.mjs`, change `fetchRef` (`:141-159`) to
  `fetchRef(ref, { url = repoUrl(), rm = rmSync, run = git } = {})`: every git call of `fetchRef`, including those of
  the returned helpers, goes through `run` (same signature as the module's `git(cwd, args, opts)`); the four steps
  after `mkdtempSync` sit in one `try { … } catch (err) { try { rm(dir, { recursive: true, force: true }) } catch {}
  throw err; }`. The returned `cleanup()`, the `contract-remote-` prefix, the returned shape (`commit`, file readers,
  `cleanup`) and `exitCodeFor` in `scripts/contract/drift.mjs` stay unchanged (FR-001, FR-002; research R1).
  Prerequisites: T003.
  Modifies: `scripts/contract/remote.mjs`.
- [ ] T005 [US1] Verify and record: `node --test scripts/contract/remote.test.mjs` green; `pnpm contract:check &&
  pnpm test:contract` green (drift's exit 2 on a failed fetch unchanged, US1 scenario 5); `node
  scripts/check-hygiene.mjs` reports no finding outside the rule of the hygiene note above, and its known findings
  are listed (file and rule, value withheld), not reported as clean. Record the outputs, and T000's `story-test.sh`
  output, in the phase evidence file. Commit the phase, signed off: `fix(008-contract-remote-hardening): phase 1 —
  fetchRef leaves nothing behind`, with the ticked tasks.
  Prerequisites: T004.
  Modifies: `specs/008-contract-remote-hardening/reviews/phase-1/evidence.md`,
  `specs/008-contract-remote-hardening/tasks.md`.

**Checkpoint**: US1 complete; every later phase builds on a leak-free `fetchRef` with `rm` and `run` seams.

## Phase 2: C8 checks the tag name offline

**Goal**: the release-tag pattern has one network-free home in `common.mjs`, and gate C8 rejects, offline and under
the `pin provenance` token, a tag pin whose `tag` is not a `service-v<major>.<minor>.<patch>[-rc.<n>]` release; the
contract plant proves it (US4 scenarios 1 to 4; FR-009 tag part, FR-010, FR-011 tag plant, FR-013 part; issue #51 C).

**Independent test**: `node --test scripts/contract/check.test.mjs` passes the tag table and the import-graph test;
replacing `"tag": "service-v` with `"tag": "v` in PIN.json makes `pnpm contract:check` fail with "is not a service-v
release tag" (quickstart Phase 2); the contract gate proof catches the tag plant.

**Test-first**: yes. Red evidence (plan.md Phase 2): `check.test.mjs` fails on a table of valid and invalid tags (the
invalid rows pass C8 today). The import-graph test (R2: check.mjs's graph holds no `remote.mjs`, `update.mjs`,
`verify-remote.mjs`, `drift.mjs` or `node:child_process`) is a regression guard that is green before the change, not
red evidence.

**Touches**: `scripts/contract/common.mjs`, `scripts/contract/remote.mjs` and `scripts/contract/drift.mjs` (the
release functions move to common.mjs, and both other modules import them from there);
`scripts/contract/check.mjs`, `scripts/contract/check.test.mjs`; `gates/plants/contract/plant.json` (the tag plant,
anchored on `"tag": "service-v`, R3); `README.md` L588-591.

### Tests (red) for Phase 2

- [ ] T006 Run `.specify/extensions/story/scripts/base.sh 2` before any change.
  Prerequisites: T005.
  Adds: `specs/008-contract-remote-hardening/reviews/phase-2/base.sha`.
- [ ] T007 [US4] In `scripts/contract/check.test.mjs`, add a table test of tag pins through C8, built like the
  existing tag-pin test (`:230-237`: `editPin` to `provenance: 'tag'`, no `branch`/`reason`): `service-v0.1.0-rc.5`
  and `service-v1.2.3` pass (US4 scenario 1); `v1.0`, `service-v1`, `service-v1.0.0-beta`, `service-v1.0`,
  `service-v1.0.0-rc`, `service-v1.0.0-rc.1x`, `service-v10000.0.0` and `service-v1.0.0-rc.10000` (wider than the
  1–4 digit bound) each fail with the `pin provenance` token and "is not a service-v
  release tag" naming the pattern `service-v<major>.<minor>.<patch>[-rc.<n>]` (US4 scenario 2; FR-009;
  `data-model.md` `Pin record.tag` and Release tag, the 1–4 digit bound); `service-v9999.9999.9999-rc.9999` passes. Run each row with and without `--require-main`. Through a namespace import of
  `./common.mjs`, assert that `isReleaseTag`, `releaseOrder` and `isReleaseCandidate` are functions there and that
  `isReleaseTag` agrees with the table (US4 scenario 3; FR-010; `data-model.md` Release tag).
  Prerequisites: T006.
  Modifies: `scripts/contract/check.test.mjs`.
- [ ] T008 [US4] In the same file, add the import-graph test (research R2), copying the pattern of
  `scripts/contract/drift.test.mjs:348-366`: walk check.mjs's static import graph and assert that none of
  `remote.mjs`, `update.mjs`, `verify-remote.mjs`, `drift.mjs` and `node:child_process` is in it (FR-010).
  Prerequisites: T007.
  Modifies: `scripts/contract/check.test.mjs`.
- [ ] T009 Commit T007–T008 alone, signed off: `test(008-contract-remote-hardening): phase 2 red — C8 checks the tag
  name offline`. Run `.specify/extensions/story/scripts/red.sh 2 phase`; it must report `"red":true` and
  `"recorded":true`, and `red-phase.log` must show `check.test.mjs` run, not skipped. The failures must be the
  invalid tag rows and the missing `common.mjs` exports; the import-graph test passes at this commit (a guard).
  Prerequisites: T008.
  Adds: `specs/008-contract-remote-hardening/reviews/phase-2/red-commits`, `red-phase.log`.

### Implementation for Phase 2

- [ ] T010 [US4] Move `RELEASE` (the regex), `releaseOrder` and `isReleaseCandidate` from
  `scripts/contract/remote.mjs` (`:23-38`) to `scripts/contract/common.mjs` and add `isReleaseTag(tag)` there
  (research R2; `data-model.md` Release tag: one definition in `common.mjs`). `remote.mjs` (`releaseTags`,
  `latestReleaseTag`) and `scripts/contract/drift.mjs` (`:15`, `isReleaseCandidate`) import them from
  `common.mjs`. Move the regex unchanged, with its 1–4 digit bound per number (`data-model.md` Release tag).
  `remote.mjs` re-exports common's `releaseOrder` (`scripts/contract/cli.test.mjs:11` imports it from there), so no
  test file changes in this implementation commit. `common.mjs` stays network-free.
  Prerequisites: T009.
  Modifies: `scripts/contract/common.mjs`, `scripts/contract/remote.mjs`, `scripts/contract/drift.mjs`.
- [ ] T011 [US4] In `scripts/contract/check.mjs` `provenanceProblems` (`:103-119`), for a tag pin whose `tag` fails
  `isReleaseTag` (imported from `./common.mjs`), add "tag <tag> is not a service-v release tag
  (service-v<major>.<minor>.<patch>[-rc.<n>])" under `TOKENS.pinProvenance`, with or without `--require-main`
  (FR-009; research R2; `data-model.md` `Pin record.tag`; contracts/pin-record.md). check.mjs imports nothing new
  besides `common.mjs`.
  Prerequisites: T010.
  Modifies: `scripts/contract/check.mjs`.
- [ ] T012 [P] [US4] In `gates/plants/contract/plant.json`, add one entry with the same `gate` and `ciCommand` as the
  others: overlay target `contracts/spec-kitty/PIN.json`, find `"tag": "service-v`, replace `"tag": "v`,
  `expectFailPattern` `is not a service-v release tag` (FR-011 tag plant; US4 scenario 4; research R3). The anchor
  quotes no version and occurs exactly once in PIN.json.
  Prerequisites: T009.
  Modifies: `gates/plants/contract/plant.json`.
- [ ] T013 [P] [US4] In `README.md` (L588-591, the pin paragraph of "The Mission Status contract"), say that C8
  requires a tag pin's tag to be a `service-v<major>.<minor>.<patch>[-rc.<n>]` release name, offline (FR-013 part).
  Run `node scripts/check-hygiene.mjs`.
  Prerequisites: T009.
  Modifies: `README.md`.
- [ ] T014 [US4] Verify and record: `pnpm contract:check && pnpm test:contract` green; the quickstart Phase 2 edit
  (`"tag": "service-v` → `"tag": "v` in PIN.json) makes `pnpm contract:check` fail with "is not a service-v release
  tag", then restore; the contract gate proof is green with the new tag plant caught and "is not a service-v release
  tag" absent from the clean run (US4 scenarios 4 and 7, SC-004, SC-005); record the outputs in the phase evidence
  file. Commit the phase, signed off: `feat(008-contract-remote-hardening): phase 2 — C8 checks the tag name
  offline`, with the ticked tasks.
  Prerequisites: T011, T012, T013.
  Modifies: `specs/008-contract-remote-hardening/reviews/phase-2/evidence.md`,
  `specs/008-contract-remote-hardening/tasks.md`.

**Checkpoint**: US4 tag part complete; the release pattern has one source and C8 enforces it offline.

## Phase 3: Core commit recorded and compared at update

**Goal**: every pin records the Spec Kitty core commit (`coreSha`) its lane weights were compared at.
`pnpm contract:update` records it (core HEAD, or `--core-sha`), refuses before writing when, on the network path, it
is not an ancestor of core `main`, when core `main` cannot be fetched, or when the lane weights there differ; a
`--from-repo` re-pin takes `--core-from-repo` and `--core-sha` and stays offline. C8 requires the field's shape on
every provenance, and the current PIN.json gains it by a real re-pin (US2 scenarios 2, 5 to 8 and 11; US4 scenarios 4
to 7; FR-003, FR-004, FR-009 coreSha part, FR-011 coreSha plant, FR-013 part; issue #51 B).

**Independent test**: `pnpm contract:check && pnpm test:contract` green on the re-pinned PIN.json; removing `coreSha`
makes C8 fail with "a pin needs coreSha"; the re-pin diff is `coreSha` added and `retrievedAt` changed, nothing else
(quickstart Phase 3); the contract gate proof catches the coreSha plant.

**Test-first**: yes. Red evidence (plan.md Phase 3): the new `update.test.mjs` tests (core HEAD recorded by default;
`--core-sha` and a differing `core.commit`; a core commit not an ancestor of core `main`, exit 2; core `main` cannot be
fetched, exit 2 with `cannot fetch Spec Kitty core main` and no `not an ancestor`; a lane-weight mismatch; the
`--from-repo` path with `--core-from-repo` and `--core-sha` against a stub core; the parse-time refusals;
`readCoreFromRepo`; the spawned runs with zero `contract-remote-*` and `contract-main-*` entries), the existing
`update.test.mjs` tests changed in the red commit because the intended behaviour breaks them (PLAN-CORRECTNESS-1-004:
the `parseUpdateArgs` key set at L61; (c) L71-73, (d) L96 and "--branch overrides" L139 pass `--core-from-repo` and
`--core-sha` of a stub core; (d)'s path-leak assertions extended to the stub core), `remote.test.mjs`
(`ancestryOnMain`), `check.test.mjs` (missing and malformed coreSha) and `cli.test.mjs` (spawn-helper defaults, the
`CONTRACT_CORE_URL` notice).

**Touches**: `scripts/contract/lane-weights.mjs` (new); `scripts/contract/verify-remote.mjs` (imports the moved
functions only); `scripts/contract/update.mjs`; `scripts/contract/remote.mjs` (`readCoreFromRepo`; `ancestryOnMain`,
with `isOnUpstreamMain` rewritten as a wrapper that keeps its behaviour; the `coreRepoUrl()` notice);
`scripts/contract/common.mjs` (`buildPin`); `scripts/contract/check.mjs` (C8 coreSha, and the comment above
`PRODUCER_LANE_WEIGHTS` at L42-45, rewritten to name PIN.json `coreSha` as the one record of the core commit, R3);
`scripts/contract/update.test.mjs`, `scripts/contract/check.test.mjs`, `scripts/contract/cli.test.mjs`,
`scripts/contract/remote.test.mjs`; `contracts/spec-kitty/PIN.json` and `gates/plants/contract/plant.json` (the
coreSha plant); `README.md` L583-585; `docs/ci.md` "Contract drift": the pin paragraph (L262-271) and the re-pin
command in "When to re-pin" (L289-292).

### Tests (red) for Phase 3

- [ ] T015 Run `.specify/extensions/story/scripts/base.sh 3` before any change.
  Prerequisites: T014.
  Adds: `specs/008-contract-remote-hardening/reviews/phase-3/base.sha`.
- [ ] T016 [US2] Change the existing tests of `scripts/contract/update.test.mjs` that the intended behaviour breaks
  (PLAN-CORRECTNESS-1-004): the exact key set returned by `parseUpdateArgs` (`:61`) gains `coreSha` and
  `coreFromRepo`; (c) (`:71-73`), (d) (`:96`) and "--branch overrides" (`:139`) pass `--core-from-repo` and
  `--core-sha` of a stub core; (d) keeps its path-leak assertions and extends them to the stub core's directory name
  and path. Add a stub-core helper to this file: a local repository holding only
  `src/specify_cli/status/progress.py` with `DEFAULT_LANE_WEIGHTS` equal to `PRODUCER_LANE_WEIGHTS` (a variant with
  one weight changed for the mismatch cases), and optionally a side branch and no `main`.
  Prerequisites: T015.
  Modifies: `scripts/contract/update.test.mjs`.
- [ ] T017 [US2] In the same file, add the in-process tests (research R4; injected `deps`, stub `readCore`,
  `isOnUpstreamMain` and `ancestryOnMain` where simpler): update records core HEAD by default (`coreSha` in the
  written pin equals the stub core's `commit`; US2 scenario 2); `--core-sha`, where a `core.commit` that differs from
  it is refused; a core commit that is not an ancestor of core `main` is refused with exit 2 and `not an ancestor of
  Spec Kitty core main`, the tree unchanged, and the `ancestryOnMain` stub receives the core url while the contract's
  `isOnUpstreamMain` stub does not (US2 scenario 8); core `main` cannot be fetched: `readCore` succeeds and the
  `ancestryOnMain` stub throws `cannot fetch Spec Kitty core main`, update exits 2 with `contract:update: fail
  closed: cannot fetch Spec Kitty core main`, the output does not contain `not an ancestor`, the tree is unchanged,
  and the core handle's `cleanup()` ran (US2 scenario 11); a lane-weight mismatch is refused with exit 2, a message
  naming the core commit and each differing lane, and the tree unchanged (US2 scenario 5); `--from-repo` with
  `--core-from-repo` and `--core-sha` against the stub core repository, with no injected `readCore`, records
  `coreSha` (US2 scenario 6); `--from-repo` without one or both `--core-*` options is refused at parse time and
  neither the network seams nor the core seams are called (US2 scenario 7); an invalid `--core-sha` and
  `--core-from-repo` without `--from-repo` are refused; `readCoreFromRepo` (namespace import of `./remote.mjs`): an
  unknown sha and a missing file both throw, and neither message contains the path. "Tree unchanged" means PIN.json,
  the vendored files, the types and the fixtures byte-equal before and after (`data-model.md` `Pin record.coreSha`,
  "Core-main ancestry outcome").
  Prerequisites: T016.
  Modifies: `scripts/contract/update.test.mjs`.
- [ ] T018 [US2] In the same file, add the spawned tests: `update.mjs` against a contract stub
  (`CONTRACT_REMOTE_URL`), with a private TMPDIR and `GIT_ALLOW_PROTOCOL=file`. Each of three core failures exits 2
  and leaves zero `contract-remote-*` and `contract-main-*` entries: an unreachable `CONTRACT_CORE_URL`, with
  `contract:update: fail closed:` and no `not an ancestor` in the output; a stub core whose weights differ; `--core-sha`
  of a stub-core commit outside `main`. Then a stub core that has no `main` branch and `--core-sha` of one of its
  commits: the core fetch by sha succeeds, core `main` cannot be fetched, the run exits 2 with `contract:update: fail
  closed: cannot fetch Spec Kitty core main` and without `not an ancestor`, writes nothing, and leaves zero
  `contract-remote-*` and `contract-main-*` entries. An in-process case makes the injected `readCore` throw after the
  contract fetch and asserts that `at.cleanup()` ran. No output contains an absolute path.
  Prerequisites: T017.
  Modifies: `scripts/contract/update.test.mjs`.
- [ ] T019 [P] [US2] In `scripts/contract/remote.test.mjs`, add `ancestryOnMain` tests through the namespace import,
  against stub repositories with a private TMPDIR (research R4): true for a commit on `main`; false for a side-branch
  commit and for an unknown sha; it throws `cannot fetch <name> main` for an unreachable url and for a repository
  without a `main` branch, and the message contains no url or path; zero `contract-main-*` entries remain in every
  case; `isOnUpstreamMain` still returns false for an unreachable url (`data-model.md` "Core-main ancestry outcome").
  Prerequisites: T015.
  Modifies: `scripts/contract/remote.test.mjs`.
- [ ] T020 [P] [US4] In `scripts/contract/check.test.mjs`, add a table: a missing `coreSha` and malformed ones (39 and
  41 hex characters, upper-case hex, a non-hex character) on main, tag and branch pins, with and without
  `requireMain`, each fail with the `pin provenance` token and "a pin needs coreSha" naming the field, the shape and
  `pnpm contract:update` (US4 scenarios 5 and 6; FR-009; `data-model.md` `Pin record.coreSha`; research R3). A valid
  40-lowercase-hex `coreSha` on each provenance passes (with `--require-main` the branch pin still fails for its own
  reason, not for coreSha).
  Prerequisites: T015.
  Modifies: `scripts/contract/check.test.mjs`.
- [ ] T021 [P] [US2] In `scripts/contract/cli.test.mjs`: the spawn helper `run` (`:53`) defaults the child
  environment to `GIT_ALLOW_PROTOCOL=file` and a `CONTRACT_CORE_URL` naming a path that does not exist under the
  test's temporary directory, overridable per call (research R4, PLAN-CI-PERF-1-001); next to the
  `CONTRACT_REMOTE_URL` notice test (`:194-202`), add a `CONTRACT_CORE_URL` notice test: `NOTICE: CONTRACT_CORE_URL
  is set` is printed on stderr only when the override is set (PLAN-SECURITY-1-002).
  Prerequisites: T015.
  Modifies: `scripts/contract/cli.test.mjs`.
- [ ] T022 Commit T016–T021 alone, signed off: `test(008-contract-remote-hardening): phase 3 red — Core commit
  recorded and compared at update`. Run `.specify/extensions/story/scripts/red.sh 3 phase`; it must report
  `"red":true` and `"recorded":true`, and `red-phase.log` must show `update.test.mjs`, `remote.test.mjs`,
  `check.test.mjs` and `cli.test.mjs` run, not skipped. The failures must be the missing behaviour (no `coreSha`
  written, no refusal,
  options unknown, `remote.ancestryOnMain`/`remote.readCoreFromRepo` not functions, C8 accepting a missing coreSha,
  no core notice), not load errors.
  Prerequisites: T016, T017, T018, T019, T020, T021.
  Adds: `specs/008-contract-remote-hardening/reviews/phase-3/red-commits`, `red-phase.log`.

### Implementation for Phase 3

- [ ] T023 [P] [US2] Create `scripts/contract/lane-weights.mjs`, network-free: `PROGRESS_PY =
  'src/specify_cli/status/progress.py'`, `extractLaneWeights` and `compareLaneWeights`, moved from
  `scripts/contract/verify-remote.mjs` (`:16-32`), which now imports them from there, re-exports both
  (`scripts/contract/check.test.mjs:15` imports them from `./verify-remote.mjs`, and no test file changes in this
  implementation commit) and changes nothing else (research R4). `lane-weights.mjs` gets `PRODUCER_LANE_WEIGHTS` by
  importing it from `./check.mjs`, as `verify-remote.mjs` does today, so both functions keep their signatures
  (`compareLaneWeights(extracted)`); check.mjs never imports `lane-weights.mjs`.
  Prerequisites: T022.
  Adds: `scripts/contract/lane-weights.mjs`.
  Modifies: `scripts/contract/verify-remote.mjs`.
- [ ] T024 [P] [US2] In `scripts/contract/remote.mjs` (research R4): add `readCoreFromRepo(repoPath, sha)` beside
  `readTreeFromRepo`, returning `{ commit, file(path), cleanup }`, checking the commit with `git cat-file -e
  <sha>^{commit}` and reading with `git cat-file blob <sha>:<path>`, no `UPSTREAM_PATHS`, no working tree, no path in
  any message; add `ancestryOnMain(sha, { url, name })`: in a fresh `contract-main-*` directory, `git init` and `git
  fetch --filter=blob:none --no-tags <url> main`, either failing → throw `cannot fetch <name> main` (no url, path or
  git stderr; the git error as `cause`), else return `isAncestor(dir, sha, 'FETCH_HEAD')`, the directory removed in
  `finally`; rewrite `isOnUpstreamMain(sha, { url })` as `try { return ancestryOnMain(sha, { url, name: 'upstream' })
  } catch { return false }` with today's behaviour and messages; make `coreRepoUrl()` write `NOTICE:
  CONTRACT_CORE_URL is set; the core remote is overridden and nothing here is verified against upstream.` to stderr
  when the override is set, as `repoUrl()` does (`data-model.md` "Core-main ancestry outcome").
  Prerequisites: T022.
  Modifies: `scripts/contract/remote.mjs`.
- [ ] T025 [P] [US4] `buildPin` in `scripts/contract/common.mjs` takes `coreSha` and writes it top level on every
  provenance (`data-model.md` `Pin record.coreSha`; research R3). In `scripts/contract/check.mjs`
  `provenanceProblems`, a missing `coreSha` or one that is not `/^[0-9a-f]{40}$/` gives "a pin needs coreSha, the
  Spec Kitty core commit of the lane weights (40 lowercase hex; re-pin with pnpm contract:update)" under
  `TOKENS.pinProvenance`, with or without `--require-main` (FR-009; contracts/pin-record.md). Rewrite the comment
  above `PRODUCER_LANE_WEIGHTS` (`:42-45`) to name PIN.json `coreSha` as the one record of the core commit the
  weights were compared at; 9f41e48 may stay only as the commit the values were first copied from (research R3).
  Prerequisites: T022.
  Modifies: `scripts/contract/common.mjs`, `scripts/contract/check.mjs`.
- [ ] T026 [US2] In `scripts/contract/update.mjs` (research R4): `parseUpdateArgs` accepts `--core-sha <sha>` (40
  lowercase hex) and `--core-from-repo <dir>`, returns `coreSha` and `coreFromRepo`, and throws (exit 2) for an
  invalid `--core-sha`, `--core-from-repo` without `--from-repo`, or a `--from-repo` run missing either `--core-*`
  option, naming the missing option. Network path: core is read with `fetchRef(coreSha ?? 'HEAD', { url:
  coreRepoUrl() })` and the recorded sha is `core.commit`. `--from-repo` path: core is read with
  `readCoreFromRepo(dir, sha)`, never the network, and no core-main ancestry check (plan.md Decisions, Q1 (a)).
  Order: the contract checks first and unchanged; then, inside the existing `try`, the core read and a nested `try {
  … } finally { core.cleanup() }` holding: `core.commit` equals `--core-sha` when given; on the network path
  `deps.ancestryOnMain(core.commit, { url: coreRepoUrl(), name: 'Spec Kitty core' })` true, else throw `core <sha>
  is not an ancestor of Spec Kitty core main` (a thrown `cannot fetch Spec Kitty core main` propagates unchanged);
  the lane-weight comparison through `lane-weights.mjs`, a mismatch throwing `lane weights at core <sha> differ from
  PRODUCER_LANE_WEIGHTS: <lane> <ours> vs <theirs>, …`. Only then do the writes start, and `buildPin` gets the core
  commit. `deps` gains `readCore` and `ancestryOnMain`; the contract check keeps `deps.isOnUpstreamMain`. Every
  refusal exits 2 through the existing fail-closed handler (`:94-99`) and writes nothing (FR-004; `data-model.md`
  `Pin record.coreSha`, "Core-main ancestry outcome"; contracts/pin-record.md, update options).
  Prerequisites: T023, T024, T025.
  Modifies: `scripts/contract/update.mjs`.
- [ ] T027 [P] [US4] In `gates/plants/contract/plant.json`, add one entry with the same `gate` and `ciCommand` as the
  others: overlay target `contracts/spec-kitty/PIN.json`, find `"coreSha": "`, replace `"coreSha": "X`,
  `expectFailPattern` `a pin needs coreSha` (FR-011 coreSha plant; US4 scenario 4; research R3). The anchor exists
  only after T028.
  Prerequisites: T022.
  Modifies: `gates/plants/contract/plant.json`.
- [ ] T028 [US2] Re-pin the current PIN.json once the code is green against stubs: run the real `pnpm
  contract:update --tag service-v0.1.0-rc.5 --sha c4ae9879fb032518153be8c32b33fa591d7a1772` (network; research R7).
  The diff must be `coreSha` added and `retrievedAt` changed in `contracts/spec-kitty/PIN.json`, and nothing else:
  vendored bytes, hashes, generated types and fixtures unchanged (`data-model.md` `Pin record.coreSha`, `Pin
  record.retrievedAt`). If update refuses (core HEAD not on core `main`, or lane weights differ), stop and ask the
  operator: that is real producer drift. If either upstream cannot be reached (including `fail closed: cannot fetch
  Spec Kitty core main`), stop and report; do not hand-write `coreSha`. Record the command, its output and `git diff
  --stat` in the phase evidence file.
  Prerequisites: T026.
  Modifies: `contracts/spec-kitty/PIN.json`, `specs/008-contract-remote-hardening/reviews/phase-3/evidence.md`.
- [ ] T029 [P] [US2] Docs (FR-013 part): in `README.md` L583-585 (the re-pin sentence of "The Mission Status
  contract"), the re-pin records the Spec Kitty core commit as `coreSha`, compares the lane weights there and refuses
  on a mismatch, and the `--from-repo` form needs `--core-from-repo <dir> --core-sha <sha>`. In `docs/ci.md`,
  "Contract drift": the pin paragraph (L262-271) adds `coreSha` to what PIN.json records, and the re-pin command in
  "When to re-pin" (L289-292) covers the core commit, `--core-sha`, `--core-from-repo` and the refusals (not on core
  `main`, lane-weight mismatch, missing `--core-*` on `--from-repo`). Leave the stable-release sentence and the
  exit table to Phase 5, and the verify-remote sentence (L294-295) to Phase 4. Run `node scripts/check-hygiene.mjs`.
  Prerequisites: T022.
  Modifies: `README.md`, `docs/ci.md`.
- [ ] T030 [US2] Verify and record: `pnpm contract:check && pnpm test:contract` green on the re-pinned PIN.json;
  removing `coreSha` from PIN.json makes `pnpm contract:check` fail with "a pin needs coreSha", then restore
  (quickstart Phase 3); the contract gate proof is green with both new plants caught and neither pattern in the clean
  run (SC-004, SC-005); `node scripts/check-hygiene.mjs` reports no finding outside the rule of the hygiene note
  above, with its known findings listed, not reported as clean. Record the outputs in the phase evidence file. Commit
  the phase, signed off: `feat(008-contract-remote-hardening): phase 3 — Core commit recorded and compared at
  update`, with the ticked tasks.
  Prerequisites: T027, T028, T029.
  Modifies: `specs/008-contract-remote-hardening/reviews/phase-3/evidence.md`,
  `specs/008-contract-remote-hardening/tasks.md`.

**Checkpoint**: US4 complete; the update half of US2 complete; PIN.json carries `coreSha` and main stays green.

## Phase 4: verify-remote reads weights at the recorded commit

**Goal**: `pnpm contract:verify-remote` checks `coreSha`'s shape on every provenance before anything else, checks it
is an ancestor of core `main` for main and tag pins (exit 1 when not; exit 2 fail closed when core `main` cannot be
fetched), reads the lane weights at `coreSha` instead of core HEAD, and reports a moved core HEAD as information only
(US2 scenarios 1, 3, 4, 9, 10; FR-005, FR-006, FR-013 part; issue #51 B).

**Independent test**: `node --test scripts/contract/cli.test.mjs` passes the verify-remote cases against a stub
contract and a stub core whose HEAD has moved past the recorded commit with different weights; with an unreachable
core, verify-remote exits 2 with "fail closed: cannot fetch Spec Kitty core main", not exit 1 "not an ancestor"
(quickstart Phase 4, SC-002).

**Test-first**: yes. Red evidence (plan.md Phase 4): the `cli.test.mjs` verify-remote cases (R5): weights compared at
the recorded X while core HEAD moved, exit 0 with `lane weights compared at core X` and `core HEAD <sha> differs from
the recorded X (information)`; a missing and a malformed coreSha on main, tag and branch pins each exit 1 naming
`coreSha` and `pnpm contract:update` (the branch-pin case exits 0 today); a coreSha on a stub-core side branch only
exits 1 with `not an ancestor of Spec Kitty core main`; core `main` cannot be fetched, for a main and a tag pin, exits
2 with `contract:verify-remote: fail closed: cannot fetch Spec Kitty core main` and no `not an ancestor`.

**Touches**: `scripts/contract/verify-remote.mjs`; `scripts/contract/remote.mjs` (`remoteHead`);
`scripts/contract/cli.test.mjs`; `README.md` L641-642; `docs/ci.md` L294-295.

### Tests (red) for Phase 4

- [ ] T031 Run `.specify/extensions/story/scripts/base.sh 4` before any change.
  Prerequisites: T030.
  Adds: `specs/008-contract-remote-hardening/reviews/phase-4/base.sha`.
- [ ] T032 [US2] In `scripts/contract/cli.test.mjs`, add the verify-remote cases (research R5), spawned through the
  helper `run` with a private TMPDIR, a stub contract upstream (`upstream()`, `:142`) and, where named, a stub core
  (add a helper: a local repository holding only `src/specify_cli/status/progress.py`, with `main` and optionally a
  side branch). Cases: (a) stub core commit X on `main` with matching weights and a later HEAD with different
  weights, the pin's `coreSha` X: exit 0, `lane weights compared at core X`, and `core HEAD <sha> differs from the
  recorded X (information)` (US2 scenarios 1 and 4); (b) a missing `coreSha` and a malformed one, on main, tag and
  branch pins: each exits 1 with a message naming `coreSha` and `pnpm contract:update`, before the branch pin's
  "not verifiable upstream" exit; a branch pin with a valid `coreSha` still exits 0 with "not verifiable upstream"
  (US2 scenario 3); (c) a `coreSha` on a stub-core side branch only, with matching weights: exit 1 with `not an
  ancestor of Spec Kitty core main` (US2 scenario 9); (d) core `main` cannot be fetched, for a main and a tag pin
  with a valid `coreSha`, once with the helper's default non-existent `CONTRACT_CORE_URL` and once with a stub core
  without a `main` branch: exit 2 with `contract:verify-remote: fail closed: cannot fetch Spec Kitty core main`, no
  `not an ancestor`, and zero `contract-main-*` entries in the private TMPDIR (US2 scenario 10; `data-model.md`
  `Pin record.coreSha`, "Core-main ancestry outcome"; contracts/pin-record.md, verify-remote order).
  Prerequisites: T031.
  Modifies: `scripts/contract/cli.test.mjs`.
- [ ] T033 Commit T032 alone, signed off: `test(008-contract-remote-hardening): phase 4 red — verify-remote reads
  weights at the recorded commit`. Run `.specify/extensions/story/scripts/red.sh 4 phase`; it must report
  `"red":true` and `"recorded":true`, and `red-phase.log` must show `cli.test.mjs` run, not skipped. The failures
  must be the missing behaviour (weights read at HEAD, no coreSha
  check, no core-main check, today's message for an unfetchable core), not load errors.
  Prerequisites: T032.
  Adds: `specs/008-contract-remote-hardening/reviews/phase-4/red-commits`, `red-phase.log`.

### Implementation for Phase 4

- [ ] T034 [P] [US2] In `scripts/contract/remote.mjs`, add `remoteHead({ url })`: `git ls-remote <url> HEAD`
  through the module's git runner, with no temporary directory, returning the sha (research R5 step 6).
  Prerequisites: T033.
  Modifies: `scripts/contract/remote.mjs`.
- [ ] T035 [US2] In `scripts/contract/verify-remote.mjs`, in this order (research R5; contracts/pin-record.md):
  1. on every provenance, before `provenanceDecision` (`:47-52`), a missing `coreSha` or one that is not 40
     lowercase hex prints `contract:verify-remote: PIN.json has no valid coreSha (the Spec Kitty core commit of the
     lane weights, 40 lowercase hex); re-pin with pnpm contract:update` and exits 1; a branch pin with a valid
     `coreSha` keeps today's early exit;
  2. the contract checks as today;
  3. `ancestryOnMain(pin.coreSha, { url: coreRepoUrl(), name: 'Spec Kitty core' })`: false → `contract:verify-remote:
     coreSha <sha> is not an ancestor of Spec Kitty core main; re-pin with pnpm contract:update`, exit 1; a throw is
     not caught and reaches the existing handler (`:100-104`): `contract:verify-remote: fail closed: cannot fetch
     Spec Kitty core main`, exit 2;
  4. the contract fetch and byte comparison as today, then `fetchRef(pin.coreSha, { url: coreRepoUrl() })` in its own
     `try/finally` instead of core HEAD (`:75-81`), and the lane weights compared there;
  5. the success line (`:82`) ends `lane weights compared at core <coreSha>`;
  6. `remoteHead({ url: coreRepoUrl() })`: when it differs from `coreSha`, print `contract:verify-remote: core HEAD
     <sha> differs from the recorded <coreSha> (information)`, exit code unchanged (FR-005, FR-006; `data-model.md`
     `Pin record.coreSha`, "Core-main ancestry outcome").
  Prerequisites: T034.
  Modifies: `scripts/contract/verify-remote.mjs`.
- [ ] T036 [P] [US2] Docs (FR-013 part): `README.md` L641-642 (the `contract` bullet) and
  `docs/ci.md` L294-295: verify-remote reads the lane weights at PIN.json `coreSha`, checks that coreSha is on core
  `main`, and reports core HEAD as information. Run `node scripts/check-hygiene.mjs`.
  Prerequisites: T033.
  Modifies: `README.md`, `docs/ci.md`.
- [ ] T037 [US2] Verify and record: `pnpm contract:check && pnpm test:contract` green; `pnpm contract:verify-remote`
  with `CONTRACT_CORE_URL` naming a path that does not exist exits 2 with "fail closed: cannot fetch Spec Kitty core
  main", not exit 1 "not an ancestor" (offline, quickstart Phase 4); if the network is reachable, the real `pnpm
  contract:verify-remote` prints "lane weights compared at core <coreSha>" (and the information line when core HEAD
  has moved), otherwise record that it was not run and why; `node scripts/check-hygiene.mjs` reports no finding
  outside the rule of the hygiene note above, with its known findings listed, not reported as clean. Record the
  outputs in the phase evidence file. Commit the phase, signed off: `feat(008-contract-remote-hardening): phase 4 —
  verify-remote reads weights at the recorded commit`, with the ticked tasks.
  Prerequisites: T035, T036.
  Modifies: `specs/008-contract-remote-hardening/reviews/phase-4/evidence.md`,
  `specs/008-contract-remote-hardening/tasks.md`.

**Checkpoint**: US2 complete; verify-remote's result no longer moves with unrelated core commits.

## Phase 5: Stable release over an rc pin: exit 5

**Goal**: when any stable `service-v*` release newer than an rc tag pin exists and the bytes are in sync, drift exits
5; exits 1 to 4 keep precedence and carry the stable-release line; the workflow maps 5 to its own `::error
title=Contract drift (exit 5)::` annotation and a red run; the codes 0–5 agree across drift.mjs, docs/ci.md, the
README and the workflow (US3; FR-007, FR-008, FR-013 part; issue #51 A).

**Independent test**: `node --test scripts/contract/drift.test.mjs
scripts/contract/contract-drift-workflow.test.mjs` passes (quickstart Phase 5, SC-003).

**Test-first**: yes. Red evidence (plan.md Phase 5): `drift.test.mjs` — an rc pin with identical bytes and a newer
stable release exits 5, both when the newest tag is stable and when the newest tag is a newer rc; only newer rcs exit
0; a stable pin is unchanged; exits 1–4 win over 5, with the stable-release line present on exits 1, 2, 3 and 4
after the tag list (1 and 4 from stub repositories, 2 and 3 in-process through `drift()`'s injected `fetchRef`, R6);
`contract-drift-workflow.test.mjs` (new) — the run test (a stub `node` exiting 0 to 5, asserting the exit code, each
arm's `::error title=Contract drift (exit N)::` message, the summary line and the exit-5 phrases) and the table test
(each exit-code source parsed in its own form, anchored on headings, covering the workflow header comment and the
README's "1 to 5").

**Touches**: `scripts/contract/drift.mjs` (exit 5, the stable line on every return after the tag list, the header
prose); `scripts/contract/drift.test.mjs`; `.github/workflows/contract-drift.yml` (the `5)` arm, and the header
comment at L5-7, which names exit 5 as red until re-pinned); `scripts/contract/contract-drift-workflow.test.mjs`
(new); `docs/ci.md` "Contract drift" (the exit table at L278-284, and the stable-release sentence of "When to re-pin"
at L289-292); `README.md` L432-447 (the exit prose, and "Exit 1 to 5 turn the run red").

### Tests (red) for Phase 5

- [ ] T038 Run `.specify/extensions/story/scripts/base.sh 5` before any change.
  Prerequisites: T037.
  Adds: `specs/008-contract-remote-hardening/reviews/phase-5/base.sha`.
- [ ] T039 [P] [US3] In `scripts/contract/drift.test.mjs` (research R6; `data-model.md` Drift outcome `Exit` and
  `Precedence`; contracts/drift-exit-codes.md): an rc pin with identical bytes and a newer stable release exits 5,
  with the stable-release line naming the stable tag and the pinned rc tag, (a) when the newest tag is stable and
  (b) when the newest tag is a newer rc (`service-v0.1.0-rc.5` pin, `service-v0.1.0`, newest `service-v0.2.0-rc.1`;
  US3 scenarios 1 and 6); only newer rcs exit 0 with no stable line (scenario 2); a stable pin with a newer stable
  release is unchanged (scenario 3); exits 1 and 4 from stub repositories, and exits 2 and 3 in-process through
  `drift(root, { releaseTags, fetchRef })` with the injected `fetchRef` (or a reader) failing after the tag list,
  each keep their code and carry the stable-release line (scenario 4); main pins never exit 5. The stable-release
  line reads exactly `Stable release: \`<stable>\` is newer than the pinned release candidate \`<pin tag>\`. Re-pin
  to it (docs/ci.md, "Contract drift").` (research R6). Today's line names only the stable tag, so in this red commit
  change the expected stdout of the existing "a stable release says to re-pin, exit 1" test (`:266-281`, the line at
  `:277`) to that wording, with `service-v0.1.0` and `service-v0.1.0-rc.1`, keeping its place after the comparison
  line.
  Prerequisites: T038.
  Modifies: `scripts/contract/drift.test.mjs`.
- [ ] T040 [P] [US3] Create `scripts/contract/contract-drift-workflow.test.mjs`, offline (research R6). Run test:
  extract the drift step's `run:` block from `.github/workflows/contract-drift.yml` as text and run it with `bash`,
  with a stub `node` first on `PATH` and a private `GITHUB_STEP_SUMMARY`; for each stub exit 0 to 5 assert the step's
  exit code equals the stub's; for non-zero exits stdout carries `::error title=Contract drift (exit N)::` followed
  by that arm's message (3 gets the generic `*)` message; 0 prints no annotation); the summary file ends with that
  message in bold; for 5, the phrases "is newer than the release-candidate pin", "contract bytes are unchanged",
  "stays red until" and "pnpm contract:update". Table test: parse the `drift.mjs` leading comment prose, the
  `| Exit | Meaning |` table under `## Contract drift` in `docs/ci.md`, the "Exit codes:" prose under `### Upstream
  drift alert` in `README.md`, and the workflow's `case` arms and header comment; assert drift.mjs, docs/ci.md and the
  README each list exactly 0–5, the step's own arms are {1, 2, 4, 5} (3 falls to `*)`), the header comment's red
  exits are {1, 2, 3, 4, 5}, and the README's red range reads "1 to 5" (contracts/drift-exit-codes.md). Anchor on headings and blocks, never on line numbers; no npm dependency.
  Prerequisites: T038.
  Adds: `scripts/contract/contract-drift-workflow.test.mjs`.
- [ ] T041 Commit T039–T040 alone, signed off: `test(008-contract-remote-hardening): phase 5 red — Stable release
  over an rc pin: exit 5`. Run `.specify/extensions/story/scripts/red.sh 5 phase`; it must report `"red":true` and
  `"recorded":true`, and `red-phase.log` must show `drift.test.mjs` and `contract-drift-workflow.test.mjs` run, not
  skipped. The failures must be exit 0 where 5 is expected, the missing stable line on exits 2 to 4 and after a newer
  rc, today's stable-line wording (including the changed expectation at `drift.test.mjs:277`), the generic message
  for exit 5, the sources listing 0–4, and the header's red exits lacking 3 and 5.
  Prerequisites: T039, T040.
  Adds: `specs/008-contract-remote-hardening/reviews/phase-5/red-commits`, `red-phase.log`.

### Implementation for Phase 5

- [ ] T042 [P] [US3] In `scripts/contract/drift.mjs` (research R6): `drift()` gains an optional second parameter `{
  releaseTags, fetchRef }` defaulting to the remote.mjs functions; call `releaseTags()` once (it also gives the newest
  tag; no extra network call); right after the tag list of an rc tag pin compute `newerStable` (release tags that are
  not rc and order above the pin, by `releaseOrder`); the stable-release line names the newest of `newerStable` and
  the pinned rc tag, worded exactly as in T039 (`Stable release: \`<stable>\` is newer than the pinned release
  candidate \`<pin tag>\`. Re-pin to it (docs/ci.md, "Contract drift").`), replacing today's line in `summarise`
  (`:78-80`), and is part of the text of every return after the tag list (exits 1, 2, 3 and 4), not only
  `summarise`'s; a comparison code of 0 with non-empty `newerStable` returns 5; codes 1–4 keep precedence; main and
  branch pins never get 5. Rewrite the leading comment's exit prose to "Exit 0 in sync, 1 drift, 2 …, 3 …, 4 …, 5 a
  stable release is newer than the rc pin" (FR-007, FR-008; `data-model.md` Drift outcome `Exit`, `Precedence`).
  Prerequisites: T041.
  Modifies: `scripts/contract/drift.mjs`.
- [ ] T043 [P] [US3] In `.github/workflows/contract-drift.yml`, add the arm `5) msg="A stable release (see the job
  summary) is newer than the release-candidate pin; the contract bytes are unchanged. This run stays red until the
  contract is re-pinned to the stable release with pnpm contract:update --tag <tag> --sha <commit> (docs/ci.md,
  Contract drift). PR gates are unaffected." ;;` (the existing `::error title=Contract drift (exit $code)::` line then
  emits exit 5's own title), and rewrite the header comment (L5-7) to name every red exit, 1 to 5: 3 as "the drift
  check itself failed" (the `*)` arm) and 5 as red until re-pinned (FR-007, FR-008; contracts/drift-exit-codes.md).
  Prerequisites: T041.
  Modifies: `.github/workflows/contract-drift.yml`.
- [ ] T044 [P] [US3] Docs (FR-008, FR-013 part): in `docs/ci.md`, "Contract drift", add row 5 to the exit table
  (L278-284) and rewrite the stable-release sentence of "When to re-pin" (L289-292): a stable release newer than the
  rc pin makes the run exit 5 and stay red until re-pinned, even with unchanged bytes. In `README.md` L432-447
  ("Upstream drift alert"), add 5 to "Exit codes: …" and change "Exit 1 to 4 turn the run red" to "Exit 1 to 5 turn
  the run red". Run `node scripts/check-hygiene.mjs`.
  Prerequisites: T041.
  Modifies: `docs/ci.md`, `README.md`.
- [ ] T045 [US3] Verify and record: `node --test scripts/contract/drift.test.mjs
  scripts/contract/contract-drift-workflow.test.mjs` green; `pnpm contract:check && pnpm test:contract` green; the
  contract gate proof green; `node scripts/check-hygiene.mjs` reports no finding outside the rule of the hygiene note
  above, with its known findings listed, not reported as clean (SC-003; SC-005 is met only once triage 011 is merged
  in, plan.md row VII). Record the outputs in the phase
  evidence file. Commit the phase, signed off: `feat(008-contract-remote-hardening): phase 5 — Stable release over an
  rc pin: exit 5`, with the ticked tasks.
  Prerequisites: T042, T043, T044.
  Modifies: `specs/008-contract-remote-hardening/reviews/phase-5/evidence.md`,
  `specs/008-contract-remote-hardening/tasks.md`.

**Checkpoint**: US3 complete; every requirement FR-001 to FR-013 has a task.

## Dependencies

- **Prerequisite**: T000 (mission 014 on main, merged in by the lane orchestrator) before T001 (plan.md row VIII).
- **Landing**: the branch lands only after triage 011 is on main and merged in, with a passing hygiene run on the
  merged commit (plan.md row VII, Risks "Hygiene dependency"). The landing fold starts at
  `reviews/phase-1/base.sha` (or a later remap commit, named by commit), never at the PR base; `/ocelle-land` does
  not read plan.md, so that base is also written in the PR body and the run summary (`summary.sh --commit`).
- **Phase order**: 1 → 2 → 3 → 4 → 5 (`base.sh N` refuses a phase while the previous one is incomplete). Phase 1
  gives every later phase a leak-free `fetchRef`. Phase 2 moves the release functions that Phase 5's `newerStable`
  uses. Phase 3 adds `ancestryOnMain`, the spawn-helper defaults and PIN.json `coreSha` that Phase 4 relies on.
  Phases 1, 3 and 4 all edit `scripts/contract/remote.mjs`; Phases 3, 4 and 5 all edit `docs/ci.md` "Contract drift"
  and `README.md`; Phases 2 and 3 both edit `check.mjs`, `common.mjs`, `check.test.mjs` and `plant.json`.
- **Within a phase**: base → red tests → red commit and `red.sh` → implementation → verification and phase commit.
- **Phase 3 re-pin**: C8's new coreSha rule and PIN.json's `coreSha` land in the same phase, or main goes red. Until
  T028 runs, `pnpm contract:check` and the check tests that copy the real PIN.json fail; T028 needs network access to
  both upstream repositories, and the implementing session stops and reports if it cannot reach them (plan.md, the
  note after Phase 5). The coreSha plant's anchor exists only after T028.
- **Story mapping**: US1 → Phase 1; US4 → Phase 2 (tag) and Phase 3 (coreSha in C8, both plants); US2 → Phase 3
  (update) and Phase 4 (verify-remote); US3 → Phase 5.

| Phase | Tasks | Stories | Requirements | Test-first |
|---|---|---|---|---|
| 1. fetchRef leaves nothing behind | T001–T005 (5) | US1 | FR-001, FR-002 | red: `remote.test.mjs` |
| 2. C8 checks the tag name offline | T006–T014 (9) | US4 | FR-009 (tag), FR-010, FR-011 (tag), FR-013 (part) | red: `check.test.mjs` |
| 3. Core commit recorded and compared at update | T015–T030 (16) | US2, US4 | FR-003, FR-004, FR-009 (coreSha), FR-011 (coreSha), FR-013 (part) | red: `update.test.mjs`, `remote.test.mjs`, `check.test.mjs`, `cli.test.mjs` |
| 4. verify-remote reads weights at the recorded commit | T031–T037 (7) | US2 | FR-005, FR-006, FR-013 (part) | red: `cli.test.mjs` |
| 5. Stable release over an rc pin: exit 5 | T038–T045 (8) | US3 | FR-007, FR-008, FR-013 (part) | red: `drift.test.mjs`, `contract-drift-workflow.test.mjs` |

FR-012 (test-first, local stubs, no real network in tests) applies to every phase.

## Parallel execution examples

```text
Phase 2 impl: T012 plant.json  |  T013 README.md   alongside  T010 → T011
Phase 3 red:  T016 → T017 → T018 update.test.mjs  |  T019 remote.test.mjs  |  T020 check.test.mjs  |  T021 cli.test.mjs
Phase 3 impl: T023 lane-weights.mjs  |  T024 remote.mjs  |  T025 common.mjs + check.mjs  → T026 update.mjs → T028 re-pin
              alongside  T027 plant.json  |  T029 README.md + docs/ci.md
Phase 4 impl: T034 → T035  alongside  T036 README.md + docs/ci.md
Phase 5 red:  T039 drift.test.mjs  |  T040 contract-drift-workflow.test.mjs
Phase 5 impl: T042 drift.mjs  |  T043 contract-drift.yml  |  T044 docs/ci.md + README.md
```

## Implementation strategy

1. **MVP**: Phase 1 (US1). It fixes the confirmed leak in the function every other story calls, and gives the later
   phases the `rm` and `run` seams for network-free failure tests.
2. Then Phase 2 (US4 tag part, offline only), Phase 3 (the `coreSha` record, update's refusals and the real re-pin;
   it needs the network once), Phase 4 (verify-remote at `coreSha`) and Phase 5 (exit 5), each reviewed on its own
   before the next starts.
3. After Phase 5 lands, the scheduled run goes red as soon as a stable `service-v*` release newer than the rc pin
   exists, until the re-pin: the operator's chosen behaviour (plan.md Risks, C1 (a)).
