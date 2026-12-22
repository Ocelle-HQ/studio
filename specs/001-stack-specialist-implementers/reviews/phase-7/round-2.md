---
phase: 7
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: 4ee5cd979057909b6f903e0f6b74ee06bde7a121
head: c58c3289f01143b2625414cda42f15a9d333143b
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 7 review, round 2

Scope: `git diff 4ee5cd9..c58c328`, with a focus on what changed since round 1 (`b1d5200..c58c328`). That is red
commit `b021993`, fix commit `ea6162e`, the fix note `bf4fd1d` and the red/green evidence `c58c328`. The candidate is
`c58c328`; its code is the code of `ea6162e`. Lenses come from `node tooling/speckit/bin/review-plan.mjs phase 7`
(exit 0): class `governance-security`, areas `security` and `docs-hygiene`, `stack_lenses: []`,
`dropped_areas: []`.

The fix commit resolves all four code findings of round 1 (R1-01 to R1-04). Its new tests failed in the red commit
for the missing behaviour. Every test passes in the main checkout. The only blocking item left is the environmental
TDD gap that the operator has already accepted (R2-01). It needs no code change, but `verdict.sh` does not allow an
approval while `tdd_check` is `fail`, so the verdict has to stay `changes_requested` and the operator decides at the
escalation gate. That is how phases 2 to 5 and round 1 of this phase were handled. Plan decision I1 still holds: the
branch has no `docs/governance/` directory, and the fix created no scorecard or snapshot.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-7/tdd-check.json | I re-ran `tdd-check.sh 7` on `c58c328` because the committed file had `head` `bf4fd1d`. It returns `fail` (`tests fail at HEAD (exit 1)`). At HEAD only three tests fail: `cargo-pins` 9, `operator-id` 6 and `rust-toolchain` 5. These are the yaml-dependent hygiene tests. The check worktree has no npm dependencies, the same three fail at base (check-final-tests-on-base.log), and they pass in the main checkout (`npm run test:scripts` 476/476). The operator accepted this gap in writing for phases 2 to 8 (`approvals.md`, row `tdd-gap-phases-2-8 accept`). | None for the implementer. The operator decides at the escalation gate. |
| R2-02 | note | contract-fidelity | security | tooling/speckit/bin/landing-record.mjs:78, :91-93; tooling/speckit/extensions/triage/scripts/common.sh:22-23 | The producer and the consumer still differ on whitespace, but only in the safe direction. `frontmatter()` trims the whole value before the quotes are stripped, and `triage_field` keeps trailing whitespace. I probed this in a disposable worktree that was not committed. `followed_up: [001-a/phase-1]` followed by trailing spaces, the same value ending in CR, and `" "` are all rejected by `status.sh` and accepted by `write`. Every value that `status.sh` accepts is also accepted by `write`, with the same list. So a record that passes triage cannot stop `/ocelle-land`, which was the defect in R1-04. | Optional: make `status.sh` trim trailing whitespace too, so the two read exactly the same syntax. |
| R2-03 | note | contract-fidelity | docs-hygiene | tooling/speckit/bin/profile-scorecard.mjs:409 | The rendered scorecard still says a comparison needs "at least N phases" on both sides. Since the fix, the rule at :405 counts known values per aggregate, as docs/development-workflow.md:227 says. For a signal with unknown phases, "phases" is not the number being checked. | Optional: say "known values" in the rendered sentence. |

## Contract fidelity

- **R1-02 (FR-020, SC-005).** `COMPARED` (profile-scorecard.mjs:346-357) lists all ten per-profile aggregates, so
  every column of the per-profile table except `Phases (n)`. `Phases (n)` is the sample size, and every cell already
  shows it. Each comparison cell applies the per-aggregate rule `mine.n < minSample || base.n < minSample`
  (profile-scorecard.mjs:402-405). `signal()` now returns `{n, text}` with n = the known values, so a signal with
  unknown phases is compared on its known count only. That matches the "known values" wording that was added to
  docs/development-workflow.md:227.
- **R1-03 (FR-018, US7 s13).** `featureLevel` counts, for each phase, the reverts of its feature's squash SHA
  (profile-scorecard.mjs:215-223). `featureReverts` is `unknown` wherever `reverts` is unknown (:306). The Reverts
  cell shows `feature-level=k`, and a line under the table explains it (:335, :376). `featureReverts` is kept out of
  the measurement JSON, so the `measure` output contract does not change. The key format
  `${feature}#${phase}` at :335 matches `key()` at :201.
- **R1-04.** `followedUp()` now strips one leading and one trailing double quote and treats an empty value as no
  list, the way `triage_field` and `status.sh` do (landing-record.mjs:89-93). The pattern `FOLLOWED_RE`
  (landing-record.mjs:22) is the same as the `item` pattern in status.sh:26. The residual whitespace difference is
  safe (R2-02).
- **R1-01.** Test-only change (see Test quality).
- **Docs.** The docs/development-workflow.md changes (:223-227) describe the feature-level cell and the
  every-aggregate comparison as implemented.
- **Tasks and scope.** Every task under `## Phase 7:` is still ticked. Since round 1 the changes touch only
  docs/development-workflow.md, the scorecard and landing-record scripts, their tests, triage-status.test.mjs and this
  phase's review evidence, all inside the phase's paths.

**Security lens.** The fix adds no new input, command, network call or write path. `refresh` is unchanged (GET
only, slug from `classes.json`). The test that reads `followed_up` copies `status.sh` and `common.sh` into a temporary
fixture and runs them there, never in this repository.

**Docs-hygiene lens.** The new lines and the regenerated logs contain no home, temporary or sandbox path. The logs
use `<tmp>` and `<repo>` (a search of check-*.log for home, temporary and root paths: no match). `npm run hygiene`
reports 0 findings.

## Test quality

- **Red step (fix-1, `b021993`).** check-red-fix-1.log shows the five new or changed cases failing on assertions,
  not on setup errors:
  - landing-record 6 and 7 (R1-04);
  - profile-scorecard 9, 10 and 11 (per-profile cell, feature-level, every-aggregate comparison).

  The only other failures are the three yaml hygiene tests (R2-01). The new `triage-status.test.mjs` cases pass in
  red. That is expected: they pin behaviour `status.sh` already had (fix note).
- **After the red commit.** `git diff b021993..HEAD -- tooling/speckit/test` changes only the R1-01 case in
  profile-scorecard.test.mjs. The test no longer asserts that the files are absent. Instead it runs `refresh`,
  `generate`, `check` and `measure` in the fixture and checks that this repository's scorecard and snapshot are the
  same before and after the case and since the file loaded. This is stricter on what US7 s12 and FR-024 mean, and it
  no longer breaks on the scorecard gate branch. R1-01 was a test-quality finding with no behaviour change, so it
  needs no red test. No other test was loosened.
- **R1-01 probe.** In a disposable worktree at `c58c328` (not committed), with an uncommitted
  `docs/governance/profile-scorecard.md` present, `profile-scorecard.test.mjs` passes 16/16 and leaves the file
  unchanged. In round 1 the same probe failed.
- **Assertions.** Exact rows, an exact cell, an exact explanatory sentence, exit codes and records. Producer and
  consumer are checked for agreement on 13 values. The min-2 case shows that the rule applies per aggregate, and a
  phase-commit revert is shown to add no feature-level count. None of the assertions is conditional apart from the
  agreement test's `if (w.status === 0)`. That branch follows a stricter unconditional assert that both sides agree
  on acceptance, so it can still fail. No skips.
- No `scaffold.sha` in this phase.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 7` (re-run: the committed `tdd-check.json` had `head` `bf4fd1d`, not HEAD) | c58c328 | fail. Head exit 1 only from the three yaml hygiene tests (R2-01, accepted gap). Red `phase` and `fix-1` exit 1, base exit 1, as required. |
| `node --test tooling/speckit/test/*.test.mjs` | c58c328 | pass (213/213) |
| `npm run test:scripts` (main checkout, npm deps installed) | c58c328 | pass (476/476) |
| `npm run hygiene` (sync-check + check-hygiene) | c58c328 | pass (in sync, 0 findings) |
| Probe: `profile-scorecard.test.mjs` with a scorecard file present (disposable worktree, removed) | c58c328 + uncommitted probe | pass (16/16), file unchanged |
| Probe: agreement test with eight more `followed_up` values: lone quotes, `[ ]`, padded list, doubled quotes, trailing spaces, `" "`, trailing CR (disposable worktree, removed) | c58c328 + uncommitted probe | Agree on all except trailing spaces, CR and `" "`, where only `status.sh` refuses (R2-02, safe direction) |
| Rust `cargo fmt/clippy/test`, frontend gates | - | not run here: no Rust or frontend file changed in this phase. `cargo test` ran inside tdd-check (check-head.log). |

## Earlier findings

- **R1-01** (blocking): resolved. The test asserts the files are unchanged, not absent. The probe with a scorecard
  present passes.
- **R1-02** (blocking): resolved. All ten aggregates are compared, with the per-aggregate insufficient-data rule.
  The red test is `fix-1` (profile-scorecard 11).
- **R1-03** (blocking): resolved. The Reverts cell has `feature-level=k`, with an explanatory line. The red test is
  `fix-1` (profile-scorecard 9 and 10).
- **R1-04** (blocking): resolved. `write` reads the value as `status.sh` does, and nothing `status.sh` accepts is
  refused (probe above; R2-02 is the safe residue). The red test is `fix-1` (landing-record 6 and 7).
- **R1-05** (blocking, environmental): unchanged. Carried forward as R2-01 for the operator's decision, under the
  accepted `tdd-gap-phases-2-8`.
- **R1-06, R1-07, R1-08** (notes): deferred by the implementer. They are optional and do not block.
