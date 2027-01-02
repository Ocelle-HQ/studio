---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: approved
base: 7f669172b104bdc0ec942c6493127a6ad382b014
head: e507ea89e4851d09fc544a96fe2e68b9a9208397
tdd_check: pass
lenses: [security]
---

# Phase 1 review, round 2

The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 1` (exit 0), which gives `lenses: [security]`.
The `ci-perf` area is in `dropped_areas` because none of its area paths match the phase's paths. No stack lens
applies. Architect Andy does not apply (`architecture-check.sh required` printed `{"applicable":false}`).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | red-first | security | tooling/speckit/test/verdict.test.mjs:222-228 | The R1-02 message fix (`${line# }`, `common.sh:382`) arrived in the same commit as its test (`cc997e0`). It was not in the `fix-1` red commit `f17030e`. The fix note says so and says the test fails on `f17030e`. R1-02 was a note, and the round-1 blocker R1-01 has its red commit, so this does not block. | None. |

## Contract fidelity

- **R1-01 fix, uncommitted path** (`common.sh:374-384`, both copies identical): each porcelain line is split into
  `<source> -> <destination>`, and the line is reported when either base name matches `^round-[0-9]+\.md$`. I compared
  base `7f66917`, round-1 head `07932b6` and HEAD by sourcing each `common.sh` and calling `story_review_integrity`
  on disposable repositories:
  - `git mv round-2.md round-2-old.md` staged: base reported it, `07932b6` did not, HEAD does. The regression is
    closed.
  - A staged rename with a non-ASCII destination (`round-2-é.md`, which git quotes) is reported at HEAD, because the
    source still matches.
  - A staged rename to `other.md`, to another directory, or to `round 2.md` shows as `D  .../round-2.md`. It is
    reported at all three revisions.
  - `round-1-fixes.md` renamed to `round-3.md` is reported, because the destination matches.
  - `round-1-fixes.md` renamed to `round-1-notes.md` is not reported, as FR-001 intends.
  - `git rm --cached round-2.md` is reported as both `D` and `??`.
  - A new `round-3.md` is reported. An added `round-2-copy.md` beside an edited `round-2.md` reports only the edit.
  - An added file literally named `round-3 -> round-4.md` is quoted by git and not reported. It is not a review
    round, so this is correct.
- **Quoted feature directories.** A feature directory that needs quoting (with a space or non-ASCII) would defeat the
  base-name regex on all three paths, because git prints the path in C quotes. I confirmed this on a disposable
  repository. It cannot happen through the story scripts, because `story_feature_dir` (`common.sh:13`) accepts only
  `^(specs|ops)/[0-9]{3,}-[a-z0-9]+(-[a-z0-9]+)*$`. So this is not a finding.
- **R1-02**: the message prints `${line# }`. An unstaged deletion reads `uncommitted change to a review file: D
  <path>` again, the same as base (FR-002). Staged lines (`R  `, `D  `, `M  `) keep their two-column form, also as
  at base.
- **FR-001 to FR-004**: unchanged from round 1 and still hold. The delete and modify paths
  (`story_review_rounds_touched`) did not change since round 1. FR-003: `cmp` exit 0 and `sync-check.mjs` passes.
  FR-004: scenarios 1 to 8 are at `verdict.test.mjs:145-204`.
- **Scope**: since round 1 the changes are both copies of `common.sh` (the same 10-line hunk), `verdict.test.mjs`
  (+33 lines) and the phase evidence under `reviews/phase-1/`. Nothing outside the phase was touched.
- **Constitution**: VII holds. I grepped the new logs and `tdd-check.json` for absolute home, root or temp paths and
  found none. VIII holds: `f17030e` changes only the test file. IX holds again, because a staged rename can no longer
  hide a failed review round. X holds: `f17030e`, `cc997e0`, `d2f09cd` and `e507ea8` are signed off and
  conventional.
- **Security lens**: nothing now merges that did not merge before, apart from the fix-note exemption the operator
  approved. No secret, pin, workflow or CSP surface is touched.

## Test quality

- `red-fix-1.log` shows exactly one failure, `op 019 R1-01: a staged git mv of round-2.md to round-2-old.md makes the
  phase invalid`, with `exit 1 expected, problems: []`. That is the missing behaviour, not a setup error. The other
  10 verdict tests pass on `f17030e`.
- `git diff f17030e..HEAD -- tooling/speckit/test/` only adds tests. The red test is unchanged, and no earlier test
  was weakened, skipped or removed.
- The three added tests (the R1-01 counter-case, R1-02 and R1-03) assert exit code, `ok`, `verdict` and an exact
  problem fragment, or an empty problem list, through `assertInvalid` and `assertApproved`. None is conditional,
  skipped or mocked. R1-03 pins the spec edge case "a commit that touches both a fix note and a review round is still
  reported" (spec.md:42).

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run: the committed `tdd-check.json` had `head` `d2f09cd`, not HEAD) | e507ea89e4851d09fc544a96fe2e68b9a9208397 | exit 0, `status: pass`, red `phase` exit 1, red `fix-1` exit 1, final tests on base exit 1, HEAD exit 0, no problems |
| `node --test tooling/speckit/test/verdict.test.mjs` | e507ea89e4851d09fc544a96fe2e68b9a9208397 | 14 tests, 14 pass, 0 fail |
| `cmp tooling/speckit/extensions/story/scripts/common.sh .specify/extensions/story/scripts/common.sh` | e507ea89e4851d09fc544a96fe2e68b9a9208397 | exit 0, identical |
| `node tooling/speckit/bin/sync-check.mjs` | e507ea89e4851d09fc544a96fe2e68b9a9208397 | exit 0, in sync |
| `pnpm hygiene` | e507ea89e4851d09fc544a96fe2e68b9a9208397 | exit 0, `hygiene: 0 finding(s)` |
| `pnpm test:scripts` | e507ea89e4851d09fc544a96fe2e68b9a9208397 | exit 0, 1643 tests, 1643 pass, 0 fail |
| Boundary probes of the uncommitted path (base, `07932b6` and HEAD) and of quoted feature directories (base and HEAD), on disposable repositories that were not committed | e507ea89e4851d09fc544a96fe2e68b9a9208397, 07932b68b5c0960e5fad96aea5337815abc82399 and 7f669172b104bdc0ec942c6493127a6ad382b014 | as described in Contract fidelity |

I did not run Cargo, Lit or Svelte checks separately, because the phase changes no Rust or UI code. `tdd-check.sh`
ran every selected suite, the workspace `cargo test` included, in its own worktrees. Its logs are committed with
this round.

## Earlier findings

- **R1-01 (blocking)**: resolved. HEAD reports the staged `git mv round-2.md round-2-old.md` again, as shown by my
  probe and by the test at `verdict.test.mjs:206-213`. The test failed on red commit `f17030e` (`red-commits` has a
  `fix-1` entry) and passes at HEAD. Both copies of `common.sh` carry the same change.
- R1-02 (note): addressed. The message has its base form again, and it is pinned by the test at
  `verdict.test.mjs:222-228`. See R2-01.
- R1-03 (note): addressed. The mixed-commit edge case is pinned by the test at `verdict.test.mjs:230-237`.
