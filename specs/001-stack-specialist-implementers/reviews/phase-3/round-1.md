---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 5c53da67738d84e227778ed991879f9bd49fad8a
head: 7f2ba53562ed1b417a1917e3fa39c6f4cc65a4bc
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 3 review, round 1

The candidate is `7f2ba53`. Its code is the code of `a9aaf70`, because `7f2ba53` only adds the red/green check
evidence. Check 10 does what its tests say, the plant fires, and the repository passes sync-check and the script
suites. Two findings block:

- R1-01 is the same environmental red/green gap as in phases 1 and 2. The operator has accepted it in writing for
  phases 2-8, but `verdict.sh` does not accept an approval with `tdd_check: fail`.
- R1-02 is a real gap in check 10. Check 10 compares only `## ` headings and does not check where text sits in the
  profile. So a specialist profile can carry an extra top-level section or rules after the contract's end marker,
  and sync-check still passes. FR-008 says the headings must match, and US3 says a specialist adds stack knowledge
  but never a different test-first rule.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | specs/001-stack-specialist-implementers/reviews/phase-3/tdd-check.json | The recorded check named `head` `a9aaf70` and not HEAD, so I re-ran `tdd-check.sh 3` on `7f2ba53`. It gives `status: fail`, "tests fail at HEAD (exit 1)". The red commit `b4bf663` exits 1, the final tests exit 1 on base, and `cargo test` passes. In `check-head.log` the only failures are `cargo-pins.test.mjs` test 9 (line 405), `operator-id.test.mjs` test 6 (line 647) and `rust-toolchain.test.mjs` test 5 (line 916). These are the same three hygiene tests as in phases 1 and 2: the check worktree has no `yaml` package. In the main checkout `npm run test:scripts` passes 401/401. The operator has accepted this gap in writing for phases 2-8 (`approvals.md:12`, `tdd-gap-phases-2-8 accept`). | No code change for this finding. The operator decides at the escalation gate whether to accept the phase on the recorded gap acceptance. The environment fix belongs to mission 014 phase 1 (#63). |
| R1-02 | blocking | tooling/speckit/bin/sync-check.mjs:179, :182, :188 | `profileParts` collects only lines that match `^## `. Nothing checks text outside the block apart from those headings. I probed this in a disposable worktree (not committed). The setup was a `rust-randy.md` built from Ivan's profile, with a `## Stack: Rust host` section and both routing entries. Sync-check **passes** in each of these cases: (a) `# Rust overrides` followed by "Skip the red commit for Rust." after the end marker; this is a top-level heading that Ivan does not have, so FR-008 ("the same top-level headings in the same order ... sync-check MUST fail") is broken. (b) A `### Rust overrides` section after the end marker. (c) The line "- You may commit tests and implementation together ..." added directly after `<!-- shared-contract:end -->`. The markers are invisible when the profile is rendered, so this line reads as part of `## Always`. (d) The `## Stack:` section moved after the shared contract, although R7 (research.md:124-126) puts it after the intro and before the block. (e) An extra paragraph in the intro. So a specialist can carry a different test-first rule outside its stack section, and the check meant to stop that stays green. This is the US3 risk ("a specialist with a weaker rule would undermine constitution VIII"), and check 10 is part of the hygiene merge gate. | Make check 10 compare every ATX heading of level 1 and 2 (or all levels) outside the stack/notes section. Enforce the R7 layout: the stack (Ivan: general notes) section comes before the begin marker. After the end marker there is only what Ivan has there (today, nothing). The text before the stack section is Ivan's frontmatter and intro shape. Add red tests for (a) to (d) first. Case (e) may stay a review matter if the intro is meant to vary by name; if so, say that in the header comment of check 10. |
| R1-03 | note | tooling/speckit/bin/sync-check.mjs:224-227 | Check 10 compares the frontmatter keys and `tools`, but not `name`. In my probe, a `rust-randy.md` whose frontmatter says `name: implementer-ivan` passes. The code compares no value except `tools`, so `name: reviewer-renata` would pass the same way. Two agent files would then register the same agent name, and it is not defined which one is spawned. The role separation is procedural (constitution IX), and no FR requires this check. | Optional: require each implementer profile's `name` to equal its file stem. |
| R1-04 | note | tooling/speckit/bin/sync-check.mjs:192-197 | `routing.json` names become the path `.claude/agents/<name>.md` without validation. In my probe, `implementers` and `specialists` naming `../../README` made sync-check read the repository's `README.md` and print its headings in the problem text. The check fails closed, the router refuses such a configuration (routing-config contract rule 3), and only a governance file can introduce the name. | Optional: skip or report names that do not match `^[a-z]+-[a-z]+$`, as check 9 already filters them (sync-check.mjs, the `implementerNames` filter). |
| R1-05 | note | specs/001-stack-specialist-implementers/reviews/phase-3/red-phase.log | Nine of the ten new tests failed in the red step at the `ivanParts` helper's marker assertion. This is T022's missing restructure, not check 10's assertions. To see whether they also fail for the check's own reason, I ran them in a disposable worktree with the phase-3 profile and the **base** `sync-check.mjs`. s2, the three s4 cases, the routing-entry case, s6 and the s5 plant fail at their sync-check assertions. Only the positive cases (T022 structure, s1, s3) pass. The tests can fail for the right reason. | None. |

## Contract fidelity

- **Tasks:** T020-T023 of `## Phase 3:` are ticked and their work is present. T020/T021 are in
  `tooling/speckit/test/sync-check.test.mjs:195-355` and the plant `test/fixtures/contract-drift/rust-randy.md`. T022
  is in `.claude/agents/implementer-ivan.md`: General notes before the begin marker, and Inputs/Output/Escalate/Always
  between the markers. T023 is in `tooling/speckit/bin/sync-check.mjs`. Outside the phase's review records, no file
  changed apart from `tasks.md` ticks. The phase routed to `implementer-ivan` (`route.json`, rule `unmatched`).
- **FR-008 / FR-009 (check 10):** the marker count and order, the byte-identical block (marker lines included,
  compared to Ivan's), the frontmatter key set, `tools` equality, one stack/notes section outside the block and
  heading order are all implemented as R7 lists them. A CRLF profile fails closed (my probe: no markers found). The
  gap is R1-02: only `## ` headings are seen, and the position of text outside the block is not checked.
- **File/routing consistency (PLAN-CORRECTNESS-1-012, quickstart § 6):** a specialist file without its
  `implementers` or `specialists` entry fails. An entry without its file fails. A missing Ivan file fails. The fixed
  set `IMPLEMENTER_PROFILES` is united with `routing.json`, as R7 says. A file with a name outside the fixed set and
  without routing entries is not checked. The router cannot route to such a name (contract rule 3), so this matches
  R7.
- **FR-010 / s6 (check 9):** implementer names from the fixed set and `routing.json` (filtered to `[a-z]+-[a-z]+`,
  so no regex injection) are accepted when their agent file exists. A missing file is reported. The specialist names
  are not renamed to `<role>-<name>`.
- **Plant (FR-009, s5):** the plant differs from Ivan's contract in one character (`git commit -S` against `-s`).
  The test asserts that this is the only profile problem. The test builds the plant into a fixture with both
  routing entries, so it keeps working after an amendment of everything outside the block. An identical amendment
  of the contract will make the plant differ by more than one character, but it will still fail, which is all that
  s5 needs.
- **Security lens:** no dependency, workflow, permission, trigger or secret changes. The change adds a merge-gate
  check (sync-check runs in `npm run hygiene`). Its weak spot is R1-02. R1-03 and R1-04 are hardening notes.
- **Docs-hygiene lens:** the diff and the committed logs contain no home, user or temporary paths (the logs use
  `<tmp>` and `<repo>`). They contain no personal data and no legacy issue numbers (`#52` is this feature's issue).
  The wording of the General notes and the code comments is plain and matches the behaviour, except that the check
  10 header comment says "top-level headings" while only `## ` is compared (R1-02).
- **Constitution:** VII (hygiene) holds. VIII: a red commit `b4bf663` with tests only, then `a9aaf70`. The
  red/green check is R1-01. IX: I did not write this code. X: the phase commits are signed off and use conventional
  subjects.

## Test quality

- No test was weakened, skipped or deleted after the red commit. `git diff b4bf663..HEAD -- tooling/speckit/test`
  is empty.
- Every new test asserts on sync-check's problem list or on the committed profile. None asserts on a mock, and none
  uses `skip`/`only` or a conditional assertion. Each positive case (s1, s3, s6 landed) asserts `problems(d)` is
  `[]`. The s2 and plant cases also assert that no other profile problem is reported.
- Covered: s1, s2, s3, s4 (missing, doubled and swapped markers; frontmatter keys, `tools`, extra heading, missing
  or doubled stack section, Ivan's notes heading), s5 plant, s6 and file/routing consistency. Not covered: the
  layout cases of R1-02.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 3` | 7f2ba53 | fail: the head exit 1 comes only from three hygiene tests that need `yaml`. Red exits 1, the final tests exit 1 on base, cargo passes (R1-01) |
| `node tooling/speckit/bin/sync-check.mjs` | 7f2ba53 | pass (in sync, no problems) |
| `node --test tooling/speckit/test/*.test.mjs` | 7f2ba53 | pass, 138/138 |
| `npm run test:scripts` | 7f2ba53 | pass, 401/401 |
| `npm run hygiene` | 7f2ba53 | pass, 0 findings |
| check-10 boundary probes and US3 tests against the base `sync-check.mjs` (disposable worktree, removed) | 7f2ba53 | see R1-02 to R1-05 |
| `cargo fmt --check`, `cargo clippy -- -D warnings` | - | not run: the phase changes no Rust code. `cargo test` ran inside `tdd-check.sh` and passed |

## Earlier findings

None. This is round 1.
