---
phase: 4
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: b9d61b209d0fc77968a6cf863b2cac25c928b4c0
head: 2ee4a12bd96fb080274ec7bf308d6c532de53bd9
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 4 review, round 2

Phase 4, "Rust compile-red on base" (FR-016, plan D12, US5), of `specs/014-story-test-ts-suites`. Change class
`governance-security`; lenses security, ci-perf, docs-hygiene (`review-plan.mjs current`). Architect Andy does not
apply (`architecture-check.sh required` prints `{"applicable":false}`).

Round 1 (`be4e1c7`) approved candidate `530044d`. After it, the operator approved a one-off merge of `origin/main`
(`8b6969c`) at the phase 4/5 boundary: merge commit `b4bbdba`. HEAD `2ee4a12` adds only the new tdd-check evidence
(four files under `reviews/phase-4/`). The tested candidate is `b4bbdba`. Every check below ran at HEAD `2ee4a12`,
whose code is identical to `b4bbdba`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | reviews/phase-4/tdd-check.json; check-final-tests-on-base.log | `tdd-check.sh 4` at `b4bbdba` reports `fail`. The final tests on base exit 2, counted 2. That problem rule is binding, so this round cannot approve. I judge the failure **a merge artifact and not a phase-4 defect**: (a) The phase range `b9d61b2..HEAD` now contains main's changes (merge base `753b212`), so main's new and changed test files are overlaid onto base `b9d61b2`, which lacks their helper modules. (b) Every exit-2 file in the base log is from main: 10 under `scripts/supply-chain/`, plus `scripts/hygiene/dependabot-ignores`, `hygiene`, `architecture-evidence` and `architecture-gates`, all `ERR_MODULE_NOT_FOUND`. (c) I diffed this base log's per-file outcomes against round 1's (`bc63410`). The other new failures are all main's files too (gate-proof, operator-id, security-age-exception, supply-chain-gate, entry-points, constitution-ii, review-plan, sync-check). The one other change is `story-test-lists`, which now fails on main's four unlisted `architecture-*`/`constitution-ii`/`review-plan` files. (d) Phase 4's four test files keep their round-1 outcome on base: exit 1, assertion failures on the missing behaviour (`story-suites.mjs exports no compileRed`, D12 fixture cases). (e) Red `30b2ad9` still exits 1 and HEAD exits 0. The tooling has no rule that subtracts a merged main range, so I cannot turn this into a pass. | **Operator decision.** One option is to accept phase 4 at this round through `accept.sh` (as for phases 1 and 2), citing the pass at `bc63410` (round 1) and this analysis. The other is to direct a tooling change so that tdd-check excludes merged main changes; that is outside phase 4's scope. No change to phase 4's code is needed. |
| R2-02 | note | reviews/phase-4/base.sha | Phase 5 should start from a base after `b4bbdba`, so that its own tdd-check range does not carry main's changes. If phase 5's base were `b9d61b2`-era, R2-01 would recur. | Check `base.sha` when phase 5 starts. |
| R2-03 | note | (round 1 R1-01, R1-02, R1-05) | Round 1's notes are unchanged by the merge. R1-05 (extension version bump through install.sh) is still an open operator decision for landing. | None now. |

## Merge resolution (b4bbdba)

- **Files changed on both sides** since merge base `753b212`: `package.json`, `docs/development-workflow.md` (the two
  conflicts), `docs/ci.md`, both copies of `extensions/story/scripts/common.sh`, and the installed
  `speckit-story-fix`/`speckit-story-review` SKILL.md renders.
- **Files changed on one side only:** every one is byte-identical in `b4bbdba` to that side's version (blob
  comparison over the union of both change sets). So nothing of phase 4 or of main was lost outside the shared
  files.
- **`package.json`:** `test:scripts` is the exact union. Main contributes `scripts/supply-chain`, `constitution-ii`,
  `architecture-evidence`, `review-plan` and `architecture-gates`; the branch contributes `story-test-exit`,
  `story-test-lists` and `story-suites`. `test:story-flow` is kept. No other line differs (`git show --cc`).
- **`docs/development-workflow.md`:** both sections are kept in full, the branch's "The red/green check: suites,
  selection and dependencies" (including the FR-016 paragraph) and main's "Architecture review". The combined diff
  has no other hunk.
- **`common.sh` and `docs/ci.md`** (auto-merged): the merge's diff against each parent has the same stable patch-id
  as the other side's own change since the merge base, so each side's change is carried over intact. The installed
  `common.sh` and the source `common.sh` are identical.
- **SKILL.md renders:** main's Architect Andy step is present, with the branch's `version: 2.2.0`. `sync-check`
  passes.
- **Phase 4's mechanism files** (`story-test.sh`, `story-suites.mjs`, `tdd-check.sh`, and the four test files) are
  untouched by main, so they are identical to the approved candidate `530044d`.

## Contract fidelity

Round 1's contract analysis (runner T043, `compileRed`/`countBase` T044, `tdd-check.sh` T045) still holds. Phase 4's
mechanism files have not changed since `530044d`, and the only shared file, `common.sh`, keeps phase 4's
`story_result_file`/`story_cargo_members` hunks unchanged (patch-id check above). Tasks T039-T046 remain ticked.

## Test quality

- No test file of phase 4 changed after round 1: `git diff 530044d b4bbdba` touches none of phase 4's four test files.
- The red evidence is unchanged. The re-run of red `30b2ad9` exits 1, and phase 4's tests fail on base for the
  same reasons as in round 1.
- Round 1's coverage assessment of US5 stands.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `npm run -s test:scripts` | `b4bbdba` code (HEAD `2ee4a12`) | pass, 944/944 |
| `npm run -s test:story-flow` (run alone; includes the 12 real fixture-crate D12 tdd-check runs) | `b4bbdba` code | pass, 45/45 |
| `npm run -s hygiene` (`sync-check` + `check-hygiene`) | `b4bbdba` code | pass: in sync, 0 findings |
| `tdd-check.sh 4` (automatic, `tdd-check.json`, head `b4bbdba`) | `b4bbdba` | **fail**: red `30b2ad9` exit 1, final tests on base raw 2, counted 2, HEAD 0. Not re-run: its `head` is the candidate, and HEAD only adds its evidence. See R2-01. |
| Per-file comparison of the base-run outcomes, round 1 (`bc63410`) against now | evidence logs | every difference is a main-side file or a list test reading main's files |
| Merge integrity (blob comparison per one-sided file; patch-id per auto-merged file; `--cc` of the conflicts) | `b4bbdba` | nothing lost on either side |
| `cargo fmt`/`clippy`/`cargo test` as separate checks | — | not run: phase 4 changes no crate. Cargo ran inside the tdd-check HEAD run (exit 0) and inside the D12 fixture runs. |

## Lenses

- **security.** The merge brings no change to phase 4's fail-closed rule. tdd-check refused an unusable base run
  rather than counting it, which is the intended behaviour; R2-01 shows the gate failing closed, not a weakness.
  The evidence logs are redacted (`<tmp>`, `<home>`).
- **ci-perf.** `ci.yml` is unchanged by phase 4. `test:scripts` grows only by main's own suites.
- **docs-hygiene.** Both workflow sections are present and accurate. Hygiene has 0 findings, so the 17 deferred
  record-line findings of round 1 no longer appear.

## Earlier findings

Round 1 had no blocking finding. Its notes R1-01 through R1-06 are unaffected by the merge (see R2-03).
