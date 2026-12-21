---
verify: 3
input_digest: sha256:2f2d4b41bc0bb97ca6a56b24d06e83811cf2b4a9f776c077293e87acdaedceb8
---

# Squad round 1: verify 3

Checked against the design artifacts at `499864b` (spec, plan, research, data model, contracts, quickstart) and the
code on this branch, not against `fixes-3.md`. Verify 2 (`0aa1d04`) is stale because `d760c9a` and `499864b` changed
plan.md, research.md, data-model.md and contracts/drift-exit-codes.md. spec.md and quickstart.md did not change after
`0aa1d04`. Forks are judged against the operator's choices in `1709b06`: (a) for PLAN-CORRECTNESS-1-003,
PLAN-CORRECTNESS-1-005 and PLAN-SECURITY-1-001. Q1 is still recorded in plan.md "Decisions" as decided (a).

The diff `0aa1d04..499864b` on the design artifacts does the following:

- adds the triage 011 and mission 014 dependencies and the merge of main before Phase 1 (rows VII and VIII, Post-design
  re-check, Phases intro, Risks, Complexity Tracking);
- adds the `releaseOrder` re-export from remote.mjs (`cli.test.mjs:11`) and the `compareLaneWeights` and
  `extractLaneWeights` re-export from verify-remote.mjs (`check.test.mjs:15`). Both imports exist today;
- has lane-weights.mjs import `PRODUCER_LANE_WEIGHTS` from check.mjs, as verify-remote.mjs:7 does today. check.mjs
  imports none of these modules, so there is no cycle and the R2 import-graph guard is unaffected;
- adds the 1 to 4 digit bound per number, which is the existing `RELEASE` regex at remote.mjs:23;
- words the stable-release line;
- makes the workflow header name red exits 1 to 5, since the `*)` arm already exits with code 3.

None of these edits removes an anchor that a resolution relies on, and none contradicts spec.md or quickstart.md.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CI-PERF-1-001 | resolved | research.md R4 still runs the core read inside the existing `try`, after the tag, fetched-commit and main-ancestry checks. The plan.md Phases intro still makes every spawned test set a private TMPDIR, `GIT_ALLOW_PROTOCOL=file` and a non-existent `CONTRACT_CORE_URL`. The new merge sentence comes before that rule and leaves it intact. cli.test.mjs is still in Phase 3. |
| PLAN-CI-PERF-1-002 | resolved | Unchanged: R3, plan.md Phase 2 and quickstart.md Phase 2 anchor the tag plant on `"tag": "service-v` and replace it with `"tag": "v`. |
| PLAN-CI-PERF-1-003 | resolved | R6 "Workflow tests", plan.md Phase 5 and drift-exit-codes.md still run the extracted step with a stub `node` that exits 0 to 5 and a private `GITHUB_STEP_SUMMARY`. They assert the exit code, each arm's annotation and the summary line. |
| PLAN-CI-PERF-1-004 | resolved | plan.md Phase 5 Touches and Source Code still list the contract-drift.yml header comment, and it names 5 as red until re-pinned. The I1 edit widens the header's red list to 1 to 5, because the `*)` arm (contract-drift.yml L49) exits with code 3 and makes it red. The table test now asserts arms {1, 2, 4, 5} and header {1, 2, 3, 4, 5}. R6, plan.md Phase 5 and drift-exit-codes.md agree, so the header is still covered by the test and the edit adds no contradiction. |
| PLAN-CONTRACT-1-003 | resolved | Unchanged: R3 and plan.md Phase 3 Touches rewrite the check.mjs L42-45 comment so that it names PIN.json `coreSha` as the one record. Source Code: "PRODUCER_LANE_WEIGHTS comment points at coreSha". |
| PLAN-CORRECTNESS-1-001 | resolved | R4 still defines the network-free `readCoreFromRepo(repoPath, sha)` (`git cat-file -e`, `git cat-file blob`, no `UPSTREAM_PATHS`, path-free messages). plan.md Phase 3 keeps the stub-core test with only progress.py and no injected `readCore`. |
| PLAN-CORRECTNESS-1-002 | resolved | Unchanged: R4 keeps the core read, the comparisons and the core ancestry check inside the outer `try`, with `core.cleanup()` in a nested `finally`. `ancestryOnMain` removes its directory in a `finally`. The Phase 3 spawned cases with a private TMPDIR assert zero `contract-remote-*` and `contract-main-*` entries. |
| PLAN-CORRECTNESS-1-003 | resolved | Option (a), unchanged: `fetchRef(ref, { url, rm, run })`. An injected `run` fails `init` and `show` after `mkdtempSync`, and the TMPDIR-is-a-file case is dropped. plan.md Phase 1, Source Code ("injectable rm and git runner") and SC-001 agree. |
| PLAN-CORRECTNESS-1-004 | resolved | Unchanged: the plan.md Phase 3 block still changes the existing update.test.mjs tests in the red commit (the key set at L61, (c), (d), "--branch overrides", the core options, a stub core, and (d)'s path-leak assertions extended to the core directory). |
| PLAN-CORRECTNESS-1-005 | resolved | Option (a), unchanged: spec User Story 2 scenario 3, FR-005, R5 step 1, pin-record.md and data-model.md check the coreSha shape on every provenance before the branch early exit, with exit 1. Phase 4 has red tests for main, tag and branch pins. |
| PLAN-CORRECTNESS-1-006 | resolved | The R6 `5)` message is unchanged. It still says that a stable release is newer, that the contract bytes are unchanged, and that the run stays red until re-pinned with `pnpm contract:update`, and the run test asserts these phrases. |
| PLAN-CORRECTNESS-1-007 | resolved | R6 still computes `newerStable` right after the tag list and appends the stable-release line on exits 1, 2, 3 and 4. plan.md Phase 5 asserts it. The A1 edit only words the line: it names the stable tag and the pinned rc tag, as spec User Story 3 scenarios 1 and 3 require. It also records that the expected stdout at drift.test.mjs:266-281 changes in the Phase 5 red commit, which matches the current line at drift.mjs:79. |
| PLAN-CORRECTNESS-1-008 | resolved | Unchanged: R5 defines `lane weights compared at core <coreSha>`. plan.md Phase 4, quickstart.md Phase 4 and pin-record.md quote it. |
| PLAN-DOCS-HYGIENE-1-001 | resolved | Unchanged: plan.md Phase 3 touches the docs/ci.md pin paragraph and the re-pin command, Phase 4 touches the verify-remote text (L294-295), and Phase 5 keeps the exit table. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | R6 "Sources of the exit codes" and drift-exit-codes.md still state each source's form and heading anchor, with no line numbers. README's red range must read "Exit 1 to 5 turn the run red". The workflow row now states the header's red list as 1 to 5, which matches R6 and plan.md. |
| PLAN-DOCS-HYGIENE-1-004 | resolved | R1 is one decision with no live notes. R2's guard is one statement and includes `node:child_process`. The new R2 text on the regex bound and the re-export is stated as a decision. |
| PLAN-DOCS-HYGIENE-1-005 | resolved | No `pin-provenance` remains in the design artifacts. They use `pin provenance` (`TOKENS.pinProvenance`). |
| PLAN-DOCS-HYGIENE-1-006 | resolved | spec.md has not changed. SC-001 still reads "each of the four git steps after the directory is created". |
| PLAN-DOCS-HYGIENE-1-008 | resolved | quickstart.md has not changed. It points at README "Verify the gates are not vacuous" and docs/ci.md "Running the gates locally", and both headings exist. |
| PLAN-SECURITY-1-001 | resolved | Option (a), unchanged: R4's `ancestryOnMain(sha, { url, name })` throws when core `main` cannot be fetched and otherwise returns `isAncestor`. verify-remote exits 2 `fail closed` when core `main` cannot be fetched and exits 1 when the commit is not an ancestor. update refuses with exit 2. Spec scenarios 9 to 11, FR-004, FR-005, pin-record.md, data-model.md (the `coreSha` row is unchanged) and quickstart.md Phase 4 agree. The Phase 3 and Phase 4 red tests remain, and Q1 (a) stays under Decisions with its Risks entry. |
| PLAN-SECURITY-1-002 | resolved | Unchanged: R4 "Core URL notice" gives `coreRepoUrl()` a stderr NOTICE, tested next to the `CONTRACT_REMOTE_URL` notice test. The plan.md Source Code line for remote.mjs and pin-record.md name it. |

21 resolved, 0 unresolved.
