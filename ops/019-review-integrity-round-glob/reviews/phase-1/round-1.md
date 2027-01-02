---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 7f669172b104bdc0ec942c6493127a6ad382b014
head: 07932b68b5c0960e5fad96aea5337815abc82399
tdd_check: pass
lenses: [security]
---

# Phase 1 review, round 1

The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 1` (exit 0), which gives `lenses: [security]`.
The `ci-perf` area was approved, but it is listed in `dropped_areas` because none of its area paths match the
phase's paths, so it is not a lens of this round. No stack lens applies. Architect Andy does not apply
(`architecture-check.sh required` printed `{"applicable":false}`).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | security | security | tooling/speckit/extensions/story/scripts/common.sh:374-375 (and the identical `.specify/extensions/story/scripts/common.sh:374-375`) | The uncommitted-change check now tests only the last path of each `git status --porcelain` line (`"${line##*/}"`). For a staged rename the line reads `R  <dir>/round-2.md -> <dir>/round-2-old.md`, so the regex sees only the destination. A staged `git mv` of a review round to any `round-*` name that is not a review round, such as `round-2-old.md` or `round-1-x.md`, is no longer reported. Base reported it. I checked this end to end with `verdict.sh` on a fixture: round 1 approved, round 2 `changes_requested` with a blocking row, then `git mv round-2.md round-2-old.md` left staged. At base the result is exit 1, `invalid`, with the problem `uncommitted change to a review file: R  .../round-2.md -> .../round-2-old.md`. At HEAD the result is exit 0, `ok: true`, `verdict: approved`, with no problem. So a failed review disappears and the phase reads as approved. The spec says renames "are not detected today; this op does not change that" (spec.md:43), and that gap covers the committed delete and modify paths (op.md, "Out of scope"). The uncommitted path did detect this rename before the change. FR-002 keeps every other rule unchanged, and this narrowing goes beyond FR-001, because the source path of the line is a review round. | Report a porcelain line when any path on it is a review round: for `R`/`C` entries, check the source path before ` -> ` as well as the destination. Apply the same change to both copies so they stay byte-identical. First add a red test to `tooling/speckit/test/verdict.test.mjs`: a staged `git mv` of `round-1.md` (or of a later round) to `round-1-old.md` must give `invalid` with a problem starting `uncommitted change to a review file:`. Record it as a `fix-1` red commit. |
| R1-02 | note | contract-fidelity | security | tooling/speckit/extensions/story/scripts/common.sh:374 | The loop now reads with `IFS=`, so the status code keeps its leading space. For an unstaged change the message becomes `uncommitted change to a review file:  D <path>` (two spaces); base printed `... file: D <path>`. The prefix that callers and tests match is unchanged, and the new text is more faithful to porcelain. FR-002 says the messages are unchanged. | None required. Keep it in mind if R1-01's fix touches this loop. |
| R1-03 | note | test-quality | security | tooling/speckit/test/verdict.test.mjs:145-204 | The spec edge case "a commit that touches both a fix note and a review round is still reported" has no test. I checked it by hand and it holds at HEAD: a commit that modifies both is reported once as changed. A commit that deletes `round-1.md` and modifies a fix note is reported as deleted. A commit that deletes a fix note and modifies `round-1.md` is reported as changed only, which is correct. FR-004 requires only scenarios 1 to 8. | Optional: pin the mixed-commit edge case. |

## Contract fidelity

- **FR-001, delete and modify paths** (`common.sh:368-373`, `:380-394`): the new helper `story_review_rounds_touched`
  keeps the wide `:(glob)$dir/round-*.md` pathspec to pick candidate commits, lists names with `--name-only` under
  the same `--diff-filter`, and prints a commit once when a listed name directly under `$dir` matches
  `^round-[0-9]+\.md$`. I compared base and HEAD in a throwaway repository:
  - `round-.md` and `round-12-notes.md` edits and deletions are no longer reported. Base reported them.
  - A nested `sub/round-1.md` is not reported at base or at HEAD, because the `:(glob)` `*` does not cross `/`.
  - A merge that brings in an edit of `round-1.md` is reported at both, through the side commit.
  - A round file whose name contains a space is not a review round, and is not reported.
  - The `chore(landing): redact` exception still matches only at the start of the subject.
  - `--diff-filter` also limits the listed names, so the delete check cannot be triggered by a modified round, and
    the reverse.
  - mawk 1.3.4 reads the `\001` record marker correctly.
- **FR-001, uncommitted path** (`common.sh:374-375`): correct for modified, deleted and untracked entries. It is
  incomplete for staged renames and copies. See R1-01.
- **FR-002**: the messages, the gap check and the redaction exception are textually unchanged, apart from R1-02's
  whitespace. `verdict.sh`, `units.sh`, `accept.sh` and `story_same_code` are unchanged: they do not appear in
  `git diff 7f66917..HEAD`.
- **FR-003**: `cmp` of the two `common.sh` copies gives exit 0, and `sync-check.mjs` passes.
- **FR-004**: scenarios 1 to 8 each have a test (`verdict.test.mjs:145-204`).
- **Tasks**: T001 to T004 are ticked and their work is present. The changed files are exactly the plan's list plus
  the phase evidence the story scripts write.
- **Constitution**: VII holds. Fixtures live under the OS temp directory and are removed in `after`. The evidence
  holds no absolute path: I grepped the phase logs and `tdd-check.json`. VIII holds: the red commit `e4e8d2b`
  changes only the test file. IX is weakened by R1-01, because a failed review round can be hidden by a staged
  rename without being reported. X holds: every phase commit is signed off and conventional.

## Test quality

- The red log (`red-phase.log`) shows s1, s2 and s3 failing for the right reason:
  - s1 with `commit ae32fe9 changed a committed review file of phase 1 (docs(fix): update phase 1 fix notes)`;
  - s2 with `commit b040dd3 deleted a review file of phase 1`;
  - s3 with the uncommitted `round-1-fixes.md` and untracked `round-2-fixes.md` lines.

  s4 to s8 and the two existing tests pass on the red commit.
- `git diff e4e8d2b..HEAD -- tooling/speckit/test/` is empty, so no test was changed after its red commit.
- Every assertion is unconditional and checks observable `verdict.sh` output: exit code, `ok`, `verdict`, and a
  named problem fragment or an empty `problems`. None is skipped or marked `only`, and no mock is asserted.
- s7 asserts only on the integrity problem, as the plan specifies.
- The tests miss the staged-rename case (R1-01) and the mixed-commit edge case (R1-03).

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run because the committed `tdd-check.json` was for `457cc8c`, not HEAD) | 07932b68b5c0960e5fad96aea5337815abc82399 | `status: pass`, red commit exit 1, final tests on base exit 1, HEAD exit 0, no problems |
| `node --test tooling/speckit/test/verdict.test.mjs` | 07932b68b5c0960e5fad96aea5337815abc82399 | exit 0, 10 tests, 10 pass |
| `cmp tooling/speckit/extensions/story/scripts/common.sh .specify/extensions/story/scripts/common.sh` | 07932b68b5c0960e5fad96aea5337815abc82399 | exit 0, identical |
| `node tooling/speckit/bin/sync-check.mjs` | 07932b68b5c0960e5fad96aea5337815abc82399 | exit 0, in sync |
| `pnpm hygiene` | 07932b68b5c0960e5fad96aea5337815abc82399 | exit 0, `hygiene: 0 finding(s)` |
| `pnpm test:scripts` | 07932b68b5c0960e5fad96aea5337815abc82399 | exit 0, 1639 tests, 1639 pass, 0 fail |
| Boundary probes of `story_review_integrity`, base versus HEAD, and the end-to-end `verdict.sh` staged-rename fixture (disposable, not committed) | 07932b68b5c0960e5fad96aea5337815abc82399 and 7f669172b104bdc0ec942c6493127a6ad382b014 | as described in R1-01 and Contract fidelity |

Cargo, Lit and Svelte checks are not run separately: the phase changes no Rust or UI code. `tdd-check.sh` ran its
selected suites in its own worktrees, and its logs are committed with this round.

## Earlier findings

None. This is round 1.
