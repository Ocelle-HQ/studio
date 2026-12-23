---
phase: 2
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: da18352c58bc92f0856b2b024485dbe4eb77ed61
head: 890decf0433ff15518856d768555eea4c3ab8a77
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 2 review, round 4

This round reviews the fix for the operator's landing round 3 (OP-01) on phase 2 of `specs/012-port-architect-andy`.
The class is `governance-security` and the lenses are `security` and `docs-hygiene` (`review-plan.mjs current`).
`architecture-check.sh required` prints `{"applicable":false}` because this feature is itself in
`architecture_legacy`, so there is no Andy receipt to bind. The change under review is still `da18352..HEAD`. HEAD is
`890decf` (`chore(phase-2): red/green check after round 3 fixes`). The fix commits since round 3 are `16a6342` (red,
`fix-3`), `ac92f52` (the candidate) and `f3576eb` (`round-3-fixes.md` and red evidence). `git diff ac92f52 890decf`
outside `reviews/` is empty, so the code at HEAD is the code of `ac92f52`.

The committed `tdd-check.json` recorded `head` `f3576eb`, which is not HEAD. As the skill requires, I reran
`tdd-check.sh 2` at `890decf`. Its rewritten `tdd-check.json` and `check-*.log` files are committed with this review.
The result is still `status: fail`, with the same two problems. I checked both causes myself (see Checks run). Neither
is a defect in this feature's work. But the skill makes each listed problem a blocking finding, and the written
operator acceptance in `reviews/phase-2/operator-accepted.md` covers round 2 only and does not name these causes.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R4-01 | blocking | specs/012-port-architect-andy/reviews/phase-2/tdd-check.json:1 | "tests fail at HEAD (exit 1)". `check-head.log` has three failures, all environmental: `cargo-pins` #9 (check-head.log:454), `operator-id` #6 (check-head.log:766) and `rust-toolchain` #5 (check-head.log:1035). Each one spawns `scripts/check-hygiene.mjs`, which fails closed in the tdd-check worktree because there is no `node_modules` and it cannot import `yaml` (issue #63). `operator-id` #6 came in with the main merge `b47fc8d`. It has the same cause: in a fresh worktree of HEAD without `node_modules`, `check-hygiene.mjs` prints `hygiene: fail closed: Cannot find package 'yaml'` on stderr. The test then sees an empty stdout and fails, exactly as at check-head.log:766. In the main checkout all three files pass (41/41) and `npm run test:scripts` passes (701/701). This is not a defect of this feature. | The operator accepts this environmental gap for phase 2 at this round in writing. The alternative is to rerun `tdd-check.sh 2` once the #63 fix is on this branch and record `pass`. |
| R4-02 | blocking | specs/012-port-architect-andy/reviews/phase-2/tdd-check.json:1 | "final tests on base: unusable red evidence (exit 2)". The phase base `da18352` predates the operator-directed merge `b47fc8d`, so `story_test_changes(base, HEAD)` also picks up main's new test files. The 10 `scripts/supply-chain/*.test.mjs` files are "unusable (syntax or module error)" (check-final-tests-on-base.log:1774 to :2116) because the modules they import do not exist at base (for example `scripts/supply-chain/cargo-age.mjs` is absent at `da18352`). They came from feature 003 through main (`f99ae16`, `33b621c`). The phase's own tests are usable red evidence. I copied `architecture-gates`, `review-plan` and `sync-check` from HEAD onto a base worktree and ran them: each exits 1 (39, 11 and 11 failures). 60 of those failures are `ERR_ASSERTION` and one is a TypeError on a missing receipt; there are no module errors. This is an artifact of the tool after the merge, not a defect of the phase's tests. | The operator accepts this tool artifact for phase 2 in writing. The alternative is to have `tdd-check` judge base evidence against only the phase's own test changes. That is a tooling change outside this phase. |

## Contract fidelity

The fix diff (`git diff c1dea63..ac92f52`) touches two files:

- **`tooling/speckit/governance/classes.json:150`.** `specs/021-constitution-ii-spec-kit-reader` is appended to
  `architecture_legacy`, and directory order is kept. `architecture_legacy_comment` (`:135`) keeps the seed probe
  text (13 directories, 37 refs, origin/main at 512e97a). It adds the landing re-probe (round 3, OP-01) and states
  `Result: 14 directories`. The file is valid JSON. Nothing else changed.
- **`tooling/speckit/test/review-plan.test.mjs:115`.** One new test pins the exact 14-entry list with `deepEqual` and
  requires the comment to state the count.

**Independent re-probe (plan D1).** I ran `git fetch origin --prune`, which leaves 38 refs under `refs/remotes/origin`,
including `origin/main` at `d123ac7`. For every ref, I listed `specs/*/approvals.md` and kept a directory when a table
row has gate `plan` and choice `approve`. The union is exactly 14 directories, and `diff` against
`architecture_legacy` shows them identical, in the same order. 021's plan approval is dated 2026-12-22T01:41:14Z, which
is before Architect Andy has landed on main, so D1 makes it legacy. No other document cites the old count of 13: the
spec, plan, data-model, quickstart, research and `contracts/cli.md` refer to the list by name only. Nothing installs
`classes.json`, so there is no installed copy to re-render, and `sync-check` passes.

**Security lens.** The change takes one feature out of Andy's review, which relaxes a governance control. It is
justified by the D1 rule, by the operator's written decision in round 3 and by the re-probe above. The test now pins
the exact list, so adding another entry later needs a reviewed test change. That makes the exemption harder to widen
silently. The fix adds no secret, dependency, permission, spawn or gate logic.

**Docs-hygiene lens.** The comment is accurate and dated, and it gives no operator id, e-mail or home path. The
rerun logs use `<tmp>` redaction: a search for absolute temporary or home paths in the committed evidence finds nothing.
`npm run hygiene` reports 0 findings with the rerun logs in the tree.

## Test quality

- The `fix-3` red (`16a6342`) is recorded in `red-commits`, and the failure is for the right reason. In
  `red-fix-3.log:3638` and `check-red-fix-3.log:3638`, the new test fails on `ERR_ASSERTION`: the list lacks
  `specs/021-constitution-ii-spec-kit-reader`. The log's other three failures are the R4-01 environmental ones.
- `git diff 16a6342..HEAD -- tooling/speckit/test/` is empty, so the test is unchanged since its red commit.
- The test asserts observable configuration with an exact `deepEqual` and a count match. It has no conditional, skip
  or swallowed error, and it can fail: it fails at the red commit and at base.
- The phase red `05e7c5e` is unchanged and still fails on assertions (`check-red-phase.log`).

## Checks run

All checks ran on candidate `890decf0433ff15518856d768555eea4c3ab8a77` (the code of `ac92f52`).

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | `fail`: head_exit 1, final_tests_on_base_exit 2, red `phase` 1, red `fix-3` 1 (R4-01, R4-02) |
| `npm run test:scripts` (main checkout) | pass, 701/701 |
| `node --test` on the `operator-id`, `cargo-pins` and `rust-toolchain` hygiene tests (main checkout) | pass, 41/41 |
| `node --test scripts/hygiene/operator-id.test.mjs` "end to end" in a HEAD worktree without `node_modules` | fail; `check-hygiene.mjs` fails closed on missing `yaml` (cause of R4-01) |
| Phase test files from HEAD (`architecture-gates`, `review-plan`, `sync-check`) on a base worktree | exit 1 each, assertion failures only (R4-02 analysis) |
| `node tooling/speckit/bin/sync-check.mjs` | pass, exit 0 |
| `npm run hygiene` | pass, 0 findings |
| `npx eslint --max-warnings 0 tooling/speckit/test/review-plan.test.mjs` | pass |
| D1 re-probe across `refs/remotes/origin` (38 refs) | 14 directories, identical to `architecture_legacy` |
| `tooling/speckit/bin/architecture-check.sh required` | `{"applicable":false}` (feature is legacy; no receipt) |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: the fix changes no Rust code (tdd-check's cargo pass on base is recorded in its log) |

## Earlier findings

- **OP-01** (round 3, blocking): resolved. `specs/021-constitution-ii-spec-kit-reader` is in `architecture_legacy`
  (`classes.json:150`), and a red test that pins the list came first (`fix-3`, `16a6342`). My re-probe across
  origin/main and every remote branch confirms that the 14-entry list is complete and exact.
