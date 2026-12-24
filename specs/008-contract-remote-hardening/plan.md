# Implementation Plan: Contract remote hardening

**Branch**: `claude/w1-design-c-contract` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/008-contract-remote-hardening/spec.md` (spec gate approved, `approvals.md`).
Triage: `triage/008-contract-remote-hardening.md` (class `governance-security`; areas contract, security, ci-perf,
docs-hygiene). Issues #26, #51.

## Summary

Fix the temporary-directory leak in `fetchRef` (#26). Give the release-tag pattern one network-free home and make gate
C8 reject a tag pin whose tag is not a `service-v` release, offline (#51 C). Record the Spec Kitty core commit in
`PIN.json` as `coreSha` on every pin. `contract:update` requires that commit to be on Spec Kitty core `main` (network
path), reads and compares the producer lane weights there and refuses on a mismatch. C8 requires its shape, and
`contract:verify-remote` checks its shape on every pin and its ancestry on core `main`, then reads the lane weights
there instead of at core HEAD (#51 B). Make the scheduled drift alert exit 5 when any stable release is newer than an
rc pin, with its own workflow annotation (#51 A). Each step test-first against local stub repositories. Decisions:
[research.md](research.md).

## Technical Context

**Language/Version**: Node 22.22.2 ESM scripts (`scripts/contract/*.mjs`), Bash in one workflow step

**Primary Dependencies**: git CLI (through `execFileSync`); `yaml` only in check.mjs (already). No new dependency.

**Storage**: `contracts/spec-kitty/PIN.json` (one new field `coreSha`)

**Testing**: `node --test scripts/contract/*.test.mjs` (`pnpm test:contract`) and `pnpm contract:check`; both run in the
active CI gate `contract` (`.github/workflows/ci.yml` job `contract`: `pnpm contract:check && pnpm test:contract`) and
its proof leg (`gates/plants/contract/plant.json`). Network paths are tested with local repositories through
`CONTRACT_REMOTE_URL` / `CONTRACT_CORE_URL` and a private `TMPDIR` (helpers in `drift.test.mjs:22-110`,
`cli.test.mjs:26-142`).

**Target Platform**: CI (ubuntu, GitHub Actions) and maintainer machines.

**Project Type**: repository tooling (CLI scripts), one gate, one scheduled workflow.

**Performance Goals**: the new tests run offline against local stubs, with no meaningful change to the contract gate's
run time. drift adds no network call. Its `releaseTags()` is called once.

verify-remote fetches core at `coreSha` instead of core HEAD (still one depth-1 fetch). It adds one `git ls-remote` of
core HEAD and one fetch of core `main` history without file contents (`--filter=blob:none`) for the ancestry check.

update, on the network path, adds one depth-1 core fetch and one fetch of core `main` history without file contents.
On the `--from-repo` path it adds no network call.

Neither command is a CI gate.

**Constraints**: check.mjs and everything it imports stay network-free (FR-010); no test reaches the real network;
existing exit codes 0–4 keep their meaning; messages carry no absolute paths (hygiene `sandbox-path`).

**Scale/Scope**: 6 scripts, 1 workflow, PIN.json, 1 plant file, docs/ci.md and README sections; ~6 test files.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Note |
|---|---|---|
| I. Screens perform no I/O | Pass | No screen change. |
| II. Explicit boundaries | Pass | The pin record gains one documented field. |
| III. Rust and frontend contracts compatible | Pass | PIN.json has no Rust or frontend reader (triage 008); the vendored contract bytes and generated types do not change. |
| IV. Accessibility, visual | Pass | N/A. |
| V. Ocelle | Pass | N/A. |
| VI. Naming | Pass | New names `coreSha`, `--core-sha`, `--core-from-repo` carry no legacy prefix. |
| VII. Public-repository hygiene | Pending (dependency: triage 011) | Not a Pass yet. Hygiene gate on every commit; messages withhold paths. `node scripts/check-hygiene.mjs` exits 1 on this branch with `private-repo-ref` findings, and every one of them is the bare operator id in a markdown flow record of this feature (analysis H1, at 75ad308); the flow adds more such lines as it runs (each gate row of `approvals.md`, any `accepted_by` of an operator acceptance). The rule, not a list or a count, decides: a finding is allowed only if it is `private-repo-ref` for the bare id, with no reference form (no `/` immediately before or after it, no `.` plus a letter or digit immediately after it), in a markdown flow record inside triage 011's path scope (011 spec FR-002: `triage/NNN-*.md`; `*.md` at the top level of `specs/NNN-*/` or `ops/NNN-*/`; `*.md` under their `reviews/` or `checklists/`). Any other finding blocks. Triage 011 (`triage/011-hygiene-operator-id-exception.md`, branch `claude/op-hygiene-operator-id`) carries that exception: its spec is operator-approved at 0e8dd5b, its rule is not implemented and not on main. The records are not reworded (operator decision, triage 011). Operator decision on analysis H1 (2026-12-21, relayed by the orchestrator): this branch lands only after triage 011 is on main and main is merged into this branch; a passing hygiene run on that merged commit is required then and is cited here. If 011's landed rule no longer covers a finding, that finding's rewording is planned then. |
| VIII. Test-first | Pass (dependency: mission 014) | Every phase starts with a red commit; docs-only edits ride along in the phase that changes the behaviour (docs/ci.md and README are split across Phases 2 to 5 accordingly). The story tooling must see this feature's tests: `red.sh` and `tdd-check.sh` run `story-test.sh` (the story `test_command`) in a fresh worktree whose `setup_command` runs only `cargo fetch`, so it has no `node_modules`, and `story-test.sh` skips every test file whose import graph needs a missing npm package. That skips 12 of the 14 tracked `scripts/contract/*.test.mjs`, among them `check.test.mjs`, `cli.test.mjs` and `update.test.mjs`: Phases 2 and 4 could record no red commit, Phase 3 only a partial one, and `tdd-check.sh` would fail them (analysis U1; skipped never counts as red). Operator decision (a) on analysis U1, relayed 2026-12-21: a separate tooling lane, mission 014 (triage 014, branch `claude/tooling-story-test-suites`, Studio #63), adds an offline `pnpm install` to the story worktree setup and fixes the two hygiene tests that fail in a worktree. Implementation of this feature does not start until mission 014 is on main and main is merged into this branch (tasks.md T000). How that merge is done is operator decision (a) on analysis finding U1 (2026-12-21, relayed by the orchestrator), the operator's recorded exception to the `ocelle-run` rule "never merge `main` during a run" (`.claude/skills/ocelle-run/SKILL.md` step 4.1): the lane orchestrator itself runs `git merge --signoff origin/main` (never a rebase), outside any delegated step, only after mission 014 is on main, and before `base.sh 1`; no implementer agent ever merges. `ocelle-run` step 4.1 is then read as "no merge commit after the fold base": every phase fold starts at or after `reviews/phase-1/base.sha`, which follows the merge. The landing fold (`/ocelle-land` step 7) starts at `reviews/phase-1/base.sha` (or a later remap commit of a phase fold), never at the PR base, because `fold-history.sh` refuses a range that holds a merge commit; `/ocelle-land` does not read plan.md, so that base is also written in the PR body and the run summary (Risks "Merge of main before Phase 1"). After the merge, T000 checks that `story-test.sh` runs the contract test files (`check`, `cli`, `update` and the rest) without skipping them; if it does not, stop and ask the operator. `red.sh` and its recorded `red-commits` are then the red evidence. |
| IX. Independent review | Pass | Class governance-security: phase reviews with the security, contract, ci-perf, docs-hygiene lenses, and a landing review. |
| X. Signed-off commits | Pass | |

Post-design re-check: I–VI and IX–X pass; VIII passes once mission 014 is merged (its row); VII is pending on triage 011 as
stated in its row.

## Project Structure

### Documentation (this feature)

```text
specs/008-contract-remote-hardening/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/
│   ├── pin-record.md          # PIN.json fields after this mission, C8 rules
│   └── drift-exit-codes.md    # 0–5, precedence, workflow mapping
└── tasks.md
```

### Source Code (repository root)

```text
scripts/contract/
├── common.mjs            # + RELEASE_TAG pattern, releaseOrder, isReleaseCandidate, isReleaseTag (moved from remote.mjs); buildPin(coreSha)
├── remote.mjs            # fetchRef cleanup (try/catch, injectable rm and git runner); re-uses common's release functions;
│                         #   coreRepoUrl() NOTICE when CONTRACT_CORE_URL is set; + readCoreFromRepo(); + remoteHead();
│                         #   + ancestryOnMain() (throws when main cannot be fetched); isOnUpstreamMain wraps it, unchanged
├── lane-weights.mjs      # NEW, network-free: PROGRESS_PY path, extractLaneWeights, compareLaneWeights (moved from verify-remote.mjs,
│                         #   which re-exports them); reads PRODUCER_LANE_WEIGHTS by importing it from check.mjs
├── check.mjs             # C8: tag pattern, coreSha shape (provenanceProblems); PRODUCER_LANE_WEIGHTS comment points at coreSha
├── update.mjs            # --core-sha, --core-from-repo; core on core main (network path); compare weights before any write
├── verify-remote.mjs     # coreSha shape on every pin; coreSha on core main; weights at pin.coreSha; core HEAD as information
├── drift.mjs             # exit 5; stable-release line on every return after the tag list; header prose 0–5
├── *.test.mjs            # red tests per phase (remote, check, update, cli, drift, workflow)
contracts/spec-kitty/PIN.json          # + "coreSha"
gates/plants/contract/plant.json       # + 2 C8 plants
.github/workflows/contract-drift.yml   # case 5); header comment names every red exit, 1 to 5
docs/ci.md ("Contract drift", L251-295), README.md (L432-447, L577-591, L641-642)
```

**Structure Decision**: all code stays under `scripts/contract/`; one new network-free module for lane weights so that
`update.mjs` and `verify-remote.mjs` share the extraction without `update.mjs` importing a CLI entry point.

## Phases

Before Phase 1, the lane orchestrator merges main in once mission 014 is on main (Constitution Check row VIII; Risks
"Merge of main before Phase 1"; tasks.md T000). Phases run in this order; each starts with a red commit of the tests
it names. All tests are Node tests under
`scripts/contract/` (no Rust code changes, so there is no `tests/` crate test and no `#[cfg(test)]` module). Each
spawned test sets a private `TMPDIR`, `GIT_ALLOW_PROTOCOL=file` and, unless it names a stub core, a
`CONTRACT_CORE_URL` that does not exist (R4).

### Phase 1. fetchRef leaves nothing behind (#26)

- **Requirements**: FR-001, FR-002.
- **Red tests**: `remote.test.mjs` (new), per R1. There is one failure after `mkdtempSync` for each of the four git
  steps:
  - `init`: an injected `run` that throws on `init`;
  - `fetch`: an unreachable URL, and a missing ref;
  - `rev-parse`: a tag on a tree;
  - `show`: an injected `run` that throws on `show`.

  Each asserts the original error and zero `contract-remote-*` entries in a private TMPDIR. A removal failure through
  the injected `rm` still rethrows the original error. There is no TMPDIR-is-a-file case.
- **Touches**: `scripts/contract/remote.mjs` (fetchRef: try/catch, `rm` and `run` seams),
  `scripts/contract/remote.test.mjs` (new).

### Phase 2. C8 checks the tag name offline (#51 C)

- **Requirements**: FR-009 (tag part), FR-010, FR-011 (tag plant), FR-013 (part).
- **Red tests**:
  - `check.test.mjs`: a table of valid and invalid tags.
  - An import-graph test (R2): check.mjs's graph holds no `remote.mjs`, `update.mjs`, `verify-remote.mjs`,
    `drift.mjs` or `node:child_process`.
- **Touches**:
  - `scripts/contract/common.mjs`, `scripts/contract/remote.mjs` and `scripts/contract/drift.mjs` (the release
    functions move to common.mjs, and both other modules import them from there; `remote.mjs` re-exports
    `releaseOrder`, which `cli.test.mjs:11` imports from it, so no test file changes in an implementation commit);
  - `scripts/contract/check.mjs`, `scripts/contract/check.test.mjs`;
  - `gates/plants/contract/plant.json`: the tag plant, anchored on `"tag": "service-v` (R3);
  - `README.md` L588-591.

### Phase 3. Core commit recorded and compared at update (#51 B)

- **Requirements**: FR-003, FR-004, FR-009 (coreSha part), FR-011 (coreSha plant), FR-013 (part).
- **Red tests**, in `update.test.mjs` (new tests):
  - update records core HEAD by default;
  - `--core-sha`, where a `core.commit` that differs from it is refused;
  - a core commit that is not an ancestor of core `main` is refused with exit 2 and `not an ancestor of Spec Kitty
    core main`, and the tree is unchanged. The `ancestryOnMain` stub receives the core url, and the contract's
    `isOnUpstreamMain` stub does not (R4);
  - core `main` cannot be fetched: the injected `readCore` succeeds and the `ancestryOnMain` stub throws `cannot
    fetch Spec Kitty core main`. Update exits 2 with `contract:update: fail closed: cannot fetch Spec Kitty core
    main`, the output does not contain `not an ancestor`, the tree is unchanged, and the core handle's `cleanup()`
    ran;
  - a lane-weight mismatch is refused with exit 2, and the tree is unchanged;
  - `--from-repo` with `--core-from-repo` and `--core-sha` against a stub core repository that holds only
    `src/specify_cli/status/progress.py`, with no injected `readCore`. It records `coreSha`;
  - `--from-repo` without one or both `--core-*` options is refused at parse time. Neither the network seams nor the
    core seams are called;
  - an invalid `--core-sha`, and `--core-from-repo` without `--from-repo`, are refused;
  - `readCoreFromRepo`: an unknown sha and a missing file both throw, and neither message contains the path;
  - spawned `update.mjs` against a contract stub, with a private TMPDIR. Each of three core failures exits 2 and
    leaves zero `contract-remote-*` and `contract-main-*` entries:
    - an unreachable `CONTRACT_CORE_URL`, with `contract:update: fail closed:` and no `not an ancestor` in the
      output;
    - a stub core whose weights differ;
    - `--core-sha` of a stub-core commit outside `main`.
  - spawned `update.mjs` with a stub core that has no `main` branch, and `--core-sha` of one of its commits. The core
    fetch by sha succeeds, but core `main` cannot be fetched. The run exits 2 with `contract:update: fail closed:
    cannot fetch Spec Kitty core main`, without `not an ancestor`. It writes nothing, and zero `contract-remote-*` and
    `contract-main-*` entries remain. An in-process case makes the
    injected `readCore` throw after the contract fetch and asserts that `at.cleanup()` ran.
- **Red tests**, existing `update.test.mjs` tests changed in the red commit, because the intended behaviour breaks
  them (PLAN-CORRECTNESS-1-004):
  - the exact key set returned by `parseUpdateArgs` (L61) gains `coreSha` and `coreFromRepo`;
  - (c) (L71-73), (d) (L96) and "--branch overrides" (L139) pass `--core-from-repo` and `--core-sha` of a stub core;
  - (d) keeps its path-leak assertions and extends them to the stub core's directory name and path.
- **Red tests**, other files:
  - `remote.test.mjs`: `ancestryOnMain` against stub repositories with a private TMPDIR (R4):
    - it returns true for a commit on `main`, and false for a side-branch commit and for an unknown sha;
    - it throws `cannot fetch <name> main` for an unreachable url and for a repository without a `main` branch. The
      message contains no url or path;
    - zero `contract-main-*` entries remain in every case;
    - `isOnUpstreamMain` still returns false for an unreachable url.
  - `check.test.mjs`: a missing and a malformed coreSha, on main, tag and branch pins, with and without
    `requireMain`;
  - `cli.test.mjs`: the spawn helper `run` defaults to `GIT_ALLOW_PROTOCOL=file` and a non-existent
    `CONTRACT_CORE_URL` (R4);
  - `cli.test.mjs`: next to the `CONTRACT_REMOTE_URL` notice test (L194-202), a `CONTRACT_CORE_URL` notice test. The
    notice is printed on stderr only when the override is set.
- **Touches**:
  - `scripts/contract/lane-weights.mjs` (new);
  - `scripts/contract/verify-remote.mjs` (imports the moved functions and re-exports them, since `check.test.mjs:15`
    imports them from it; nothing else);
  - `scripts/contract/update.mjs`;
  - `scripts/contract/remote.mjs` (`readCoreFromRepo`; `ancestryOnMain`, with `isOnUpstreamMain` rewritten as a
    wrapper that keeps its behaviour; the `coreRepoUrl()` notice);
  - `scripts/contract/common.mjs` (`buildPin`);
  - `scripts/contract/check.mjs`: C8 coreSha, and the comment above `PRODUCER_LANE_WEIGHTS` at L42-45, which is
    rewritten to name PIN.json `coreSha` as the one record of the core commit (R3);
  - `scripts/contract/update.test.mjs`, `scripts/contract/check.test.mjs`, `scripts/contract/cli.test.mjs`,
    `scripts/contract/remote.test.mjs`;
  - `contracts/spec-kitty/PIN.json` and `gates/plants/contract/plant.json` (the coreSha plant);
  - `README.md` L583-585;
  - `docs/ci.md`, "Contract drift": the pin paragraph (L262-271) and the re-pin command in "When to re-pin"
    (L289-292). These now cover the core commit, `--core-sha`, `--core-from-repo` and the refusals (not on core
    `main`, lane-weight mismatch, missing `--core-*` on `--from-repo`).

### Phase 4. verify-remote reads weights at the recorded commit (#51 B)

- **Requirements**: FR-005, FR-006, FR-013 (part).
- **Red tests**: `cli.test.mjs`, verify-remote cases, per R5:
  - a stub contract upstream and a stub core with commit X (matching weights) on `main`, and a later HEAD with
    different weights. The pin's coreSha is X. The run exits 0, prints `lane weights compared at core X`, and prints
    `core HEAD <sha> differs from the recorded X (information)`;
  - a missing coreSha and a malformed coreSha, on main, tag and branch pins, each exit 1 with a message naming
    `coreSha` and `pnpm contract:update`. The branch-pin case exits 0 today. A branch pin with a valid coreSha still
    exits 0 with "not verifiable upstream";
  - a coreSha on a stub-core side branch only, with matching weights, exits 1 with `not an ancestor of Spec Kitty core
    main`;
  - core `main` cannot be fetched, for a main and a tag pin with a valid coreSha. Two cases: the spawn helper's
    default non-existent `CONTRACT_CORE_URL`, and a stub core without a `main` branch. Each exits 2 with
    `contract:verify-remote: fail closed: cannot fetch Spec Kitty core main`, and the output does not contain `not an
    ancestor`. Zero `contract-main-*` entries remain in a private TMPDIR.
- **Touches**:
  - `scripts/contract/verify-remote.mjs`;
  - `scripts/contract/remote.mjs` (`remoteHead`);
  - `scripts/contract/cli.test.mjs`;
  - `README.md` L641-642;
  - `docs/ci.md` L294-295. verify-remote now reads the lane weights at PIN.json `coreSha`, checks that coreSha is on
    core `main`, and reports core HEAD as information.

### Phase 5. Stable release over an rc pin: exit 5 (#51 A)

- **Requirements**: FR-007, FR-008, FR-013 (part).
- **Red tests**:
  - `drift.test.mjs`. An rc pin with identical bytes and a newer stable release exits 5, both when the newest tag is
    stable and when the newest tag is a newer rc. Only newer rcs exit 0. A stable pin is unchanged. Exits 1–4 win
    over 5, and the stable-release line is present on exits 1, 2, 3 and 4 after the tag list. Exits 1 and 4 come
    from stub repositories; exits 2 and 3 come in-process through `drift()`'s injected `fetchRef` (R6).
  - `contract-drift-workflow.test.mjs` (new), per R6:
    - The run test runs the extracted step with a stub `node` that exits 0 to 5 and a private
      `GITHUB_STEP_SUMMARY`. It asserts the exit code, each arm's `::error title=Contract drift (exit N)::` message,
      the summary line, and the exit-5 phrases.
    - The table test parses each exit-code source in its own form, anchored on headings, and covers the workflow
      header comment and the README's "1 to 5".
- **Touches**:
  - `scripts/contract/drift.mjs`: exit 5, the stable line on every return after the tag list, and the header prose;
  - `scripts/contract/drift.test.mjs`;
  - `.github/workflows/contract-drift.yml`: the `5)` arm, and the header comment at L5-7, which names every red exit
    1 to 5 (3 as "the check itself failed", 5 as red until re-pinned);
  - `scripts/contract/contract-drift-workflow.test.mjs` (new);
  - `docs/ci.md`, "Contract drift": the exit table at L278-284, and the stable-release sentence of "When to re-pin"
    at L289-292;
  - `README.md` L432-447: the exit prose, and "Exit 1 to 5 turn the run red".

Phase 3 must land PIN.json's `coreSha` in the same phase as C8's new requirement, or main goes red. Producing it needs
network access to both upstream repositories (`pnpm contract:update --tag service-v0.1.0-rc.5 --sha
c4ae9879fb032518153be8c32b33fa591d7a1772`). If the implementing session cannot reach them, it stops and reports. The
bytes, hashes and generated files must come out unchanged: only `coreSha` and `retrievedAt` may differ.

## Decisions

- **Q1 (from PLAN-SECURITY-1-001 (a)), decided (a), relayed by the orchestrator on 2026-12-21**: a `--from-repo`
  re-pin must not reach the network (FR-004), so update does not check its `--core-sha` against Spec Kitty core
  `main`. It does not check against the local core checkout's `main` either; option (b), which would have, was not
  chosen. A `--from-repo` pin is a `branch` pin, which `--require-main` refuses and verify-remote does not verify
  upstream, and the next network re-pin checks the core sha. The accepted gap is listed under Risks.
- **Unreachable core (PLAN-SECURITY-1-001, verify 1)**: an unreachable core `main` keeps today's fail-closed
  behaviour for a failed fetch, exit 2 with `fail closed: …`, in both verify-remote and update. "Not an ancestor"
  applies only after core `main` was fetched: exit 1 in verify-remote, an exit-2 refusal in update. `ancestryOnMain`
  tells the two apart (R4, R5 step 3).

## Risks

- **Network for Phase 3's re-pin**: see above; the result is reviewable as a two-field PIN.json diff.
- **Red until re-pinned**: once Phase 5 lands, the scheduled run goes red as soon as `service-v0.1.0` (or any newer
  stable) exists: that is the operator's chosen behaviour (C1 (a)).
- **`--from-repo` core sha not checked against core `main`** (Q1 (a)): accepted. Until the next network re-pin, the
  core sha of a `branch` pin is evidence of the comparison only. The pin cannot pass `--require-main`, and
  verify-remote stops at "not verifiable upstream".
- **Cost of the core-main ancestry check**: update and verify-remote each fetch core `main` history without file
  contents. These are manual commands, not gates (PLAN-SECURITY-1-001 (a)).
- **Exit-code drift between docs**: guarded by the Phase 5 table test.
- **PR 55 / triage 011 also edit hygiene**: no overlap in the code paths this feature edits, but a landing dependency
  (next item).
- **Hygiene dependency (triage 011; operator decision on analysis H1, 2026-12-21)**: until triage 011's hygiene
  exception is on main and main is merged into this branch, the hygiene check reports operator-id findings in this
  feature's flow records (Constitution Check VII), and the flow keeps adding them (gate rows of `approvals.md`,
  `accepted_by` of an operator acceptance). Judge them by rule, not by a list or a count: a finding is allowed only if
  it is `private-repo-ref` for the bare id, with no reference form, in a markdown flow record inside triage 011's path
  scope (`triage/NNN-*.md`; `*.md` at the top level of `specs|ops/NNN-*/`; `*.md` under their `reviews/` and
  `checklists/`); any other finding blocks. Phase evidence records these findings as known findings; it never reports
  the check as clean while they exist (constitution VIII). Triage 011's spec is operator-approved (0e8dd5b) but its
  rule is not implemented: re-check the findings against its landed rule, and plan the rewording of any finding it no
  longer covers. The records are not reworded now. This branch does not land before 011 is on main and merged in; the
  passing run on the merged commit is cited in row VII.
- **Story tooling dependency (mission 014; operator decision (a) on analysis U1, 2026-12-21)**: in the fresh worktree of
  `red.sh` and `tdd-check.sh`, `story-test.sh` skips every contract test file that reaches an npm package (12 of the
  14 tracked `scripts/contract/*.test.mjs`, including `check.test.mjs`, `cli.test.mjs` and `update.test.mjs`), so the
  red steps of Phases 2 and 4 could not be recorded and Phase 3's only partly (Constitution Check VIII). Mission 014
  (triage 014, branch `claude/tooling-story-test-suites`, Studio #63) adds an offline `pnpm install` to the story
  worktree setup and fixes the two hygiene tests that fail in a worktree; it lands first. Implementation does not
  start until mission 014 is on main and main is merged here, and the merged `story-test.sh` is checked to run the
  contract test files without skipping them (tasks.md T000). If mission 014 lands with a different shape, stop and ask
  the operator before Phase 1.
- **Merge of main before Phase 1 (operator decision (a) on analysis U1, 2026-12-21)**: the operator's recorded
  exception to the `ocelle-run` rule "never merge `main` during a run". The lane orchestrator runs
  `git merge --signoff origin/main` itself (never a rebase), outside any delegated step, only after mission 014 is on
  main, and before `base.sh 1`; no implementer agent ever merges (a delegated `implement` step would also fail
  `scope-check.sh`, since the merge brings in files such as mission 014's `triage/*` record). The merge commit then sits
  before `reviews/phase-1/base.sha`, so phase folds are unaffected. The landing fold must start at
  `reviews/phase-1/base.sha` (or a later remap commit of a phase fold), never at the PR base: `fold-history.sh`
  refuses a range that holds a merge commit. `/ocelle-land` does not read plan.md or tasks.md (its step 0 reads
  `triage.ref`, `approvals.md`, the run summary and the phase reviews, and its step 7 otherwise folds from the PR
  base, which `fold-history.sh` rejects with exit 2). So the landing-fold base (phase 1's `base.sha`, or a later
  remap commit of a phase fold, named by commit) must also be written in the PR body and in the run summary
  (`summary.sh --commit`), where the landing pass reads it. If the merged `story-test.sh` does not run the contract
  test files, stop and ask the operator.

## Complexity Tracking

No constitution violations. Row VII is pending on a dependency (triage 011), not waived: triage 011's path-scoped
exception (bare operator id in markdown flow records; reference forms still findings everywhere) covers every finding
that meets the rule in that row, and its operator-approved spec (0e8dd5b) may still change before it lands. Row VIII
depends on mission 014 landing first (operator decision (a)); no TDD check is relaxed or waived.
