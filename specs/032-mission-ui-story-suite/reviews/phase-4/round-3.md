---
phase: 4
round: 3
reviewer: reviewer-renata
verdict: approved
base: f014e6f3edb4c44a88daa0fafc4a35857afd70cb
head: 9a15c1d74a7bad603a52bb79ace124581eded2ad
tdd_check: pass
lenses: [security, docs-hygiene]
architecture_receipt: architecture-2.json
architecture_digest: sha256:c6112da2c40706f680b0bab812cf7c4ee900acd0ccb02a1b6d797486ffb2e5ee
---

# Phase 4 review, round 3

Scope: `git diff f014e6f3..9a15c1d7` (phase 4, US7, FR-017, SC-006, plan D8). Round 2 approved at `8a33e928`. Since
then the head has moved. Outside `specs/`, `git diff 8a33e928..9a15c1d7` changes only these files:
`tooling/speckit/bin/story-bound.mjs`, `tooling/speckit/test/fixtures/vitest-browser/stubs.mjs`,
`tooling/speckit/test/story-bound.test.mjs`, `tooling/speckit/test/story-test-exit.test.mjs` (four assertions) and
the generated run summary `knowledge/speckit-flows/runs/032-mission-ui-story-suite.md`. These are the fixes from
operator round 3 on phases 1 and 2 (`97916eda`, `debebef9`, red `3106ea1a`). They show up in this range because
phase 4 is the last phase. The merge of origin/main `17658ebf` is reverted by `beacefdd` and changes nothing in the
net diff.

Lenses from `review-plan.mjs phase 4` on HEAD: `security` and `docs-hygiene`. `docs-hygiene` is new this round
because the run summary under `knowledge/` now matches its area paths; `ci-perf` is still dropped, and there is no
stack lens. Architect Andy: `architecture-check.sh phase-status 4` exits 0 on HEAD `9a15c1d7` with receipt
`architecture-2.json`, ready, `blocking: 0`, `overruled: []`, `remediate: []`, and no findings.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R3-01 | note | security | security | tooling/speckit/bin/story-bound.mjs:30-31, :92 | The new fixed `PS_LOCATIONS` lookup has the same gap phase 1 recorded as R4-02 and R5-02. On a host where ps is in none of the four locations, `processTable()` returns `[]`, and `survivors` then reports 0 when the real answer is unknown. Before this change the same thing happened when ps was missing from PATH, so this is not a regression on supported hosts. | None required. |

Round 1's R1-02 and R1-03 and Andy's receipt-1 notes ARCH-001 and ARCH-002 stay as recorded. The phase-4 code they
refer to has not changed (see Contract fidelity).

## Contract fidelity

- **The phase-4 units have not changed.** `git diff 8a33e928..HEAD` is empty for `story-suites.mjs`,
  `story-test.sh`, `missing-deps.mjs`, `story-missing-hook.mjs` and both `tdd-check.sh` copies. So the round-1 and
  round-2 analysis of FR-017 still holds on HEAD: conditions 1-4, scenario 4, the boundary probes and the D8 split
  between runner and judge. `tooling_tree` in the regenerated `tdd-check.json` is `d9e47b34`, the same as in
  receipt 2.
- **story-bound.mjs (shared helper, listed in phase 4's paths).**
  - ps now comes from fixed absolute locations instead of PATH (:28-31, :91-93). This follows the precedent set by
    `route-implementer`.
  - `finish()` rejections are now caught. The helper writes a line to stderr and exits 2 (:157-160, :175-176), so a
    failing end sequence can no longer leave an unhandled rejection. When this happens no status file is written,
    and the runner treats that as a failure.
  - The grace-loop rewrite (:119-123) does the same thing as before. The removed `alive` variable was not read after
    the loop.
  - The status-file shape is unchanged.
- **stubs.mjs.** `missing = ''` keeps the old default, because `''` matches no package name at :61-63. The
  `Array.isArray(unhandled)` check (:93) behaves the same for every caller of `stubProject`: they pass an array or
  `null`. The string case at `tdd-check.test.mjs:929` goes through `d7Base`, not this stub.
- **Tasks.** All six tasks under `## Phase 4:` (T039-T044) are ticked, and their work is present as round 1
  recorded.
- **Security lens.** No secret, workflow, pin, CSP or dependency change in the delta. The only new surface in the
  delta is the fixed-path resolution of the executable. It removes a PATH-injection vector and adds none.
- **Docs-hygiene lens.**
  - The run summary is generated (`process:story-summary`). It contains no private reference, sandbox path,
    personal data or bare legacy issue number. Its counts are as of 2027-01-01, before the phase-1 and phase-2
    operator rounds. That is a generated snapshot, not a claim this phase makes.
  - The new comments in story-bound.mjs and story-bound.test.mjs are plain and accurate.
  - `pnpm -s hygiene` reports 0 findings.
  - A grep for `/home/`, `/tmp/` and `/root/` over this phase's regenerated `check-*.log` and `tdd-check.json` finds
    nothing.

## Test quality

- **Test changes since the last phase-4 red.** `git diff 336a60f1..HEAD -- tooling/speckit/test` contains only
  additions plus the two stub edits above:
  - the story-bound OP-02 case, which failed first in red commit `3106ea1a` (phase 1 `red-commits` `fix-3`, judged
    in phase 1 round 4 and round 5);
  - four added assertions in the STORY_TEST_SUITES gates test (`story-test-exit.test.mjs:2491-2494`). They make that
    test stricter.

  No phase-4 test was weakened, skipped or removed after its red commit.
- **The OP-02 case.** It checks behaviour the user can observe: exit 2, the exact status
  `{timed_out:true, seconds:1, survivors:0}`, and that every pid is gone even with a ps first on PATH that lists
  nothing. It also checks that `PS_LOCATIONS` holds only absolute paths. It has no conditional assertion and does
  not mock the unit under test.
- **Phase-4 red evidence.** It is as round 2 recorded, and the tdd-check rerun below confirms it on HEAD:
  - red `phase` `7078245c` exits 1;
  - red `fix-1` `336a60f1` exits 1;
  - the final tests fail on base (exit 1, counted 1);
  - the head exits 0.

## Checks run

All checks ran on candidate `9a15c1d74a7bad603a52bb79ace124581eded2ad` with Node v22.24.0. The tree was clean
apart from the regenerated evidence below.

| Command | Candidate | Result |
|---------|-----------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 4` (rerun because the committed `tdd-check.json` judged `76582450`, not HEAD) | `9a15c1d7` | `pass`. Red `phase` `7078245c` exit 1, red `fix-1` `336a60f1` exit 1. Final tests on base exit 1, counted 1. HEAD exit 0. No problems. The regenerated `tdd-check.json` and `check-*.log` are committed with this round. |
| `pnpm -s hygiene` (sync-check and `check-hygiene.mjs`) | `9a15c1d7` | exit 0, 0 findings, sync-check in sync |
| `pnpm -s test:scripts` | `9a15c1d7` | exit 0. 1844 tests: 1844 pass, 0 fail, 0 skipped |
| `pnpm -s test:story-flow` | `9a15c1d7` | exit 0. 83 tests: 83 pass, 0 fail, 0 skipped |
| `architecture-check.sh phase-status 4` | `9a15c1d7` | exit 0, ready, blocking 0, digest as in the frontmatter |
| Real mission-ui / mission-shell browser tools on the real tree | - | not run. Same gap as rounds 1 and 2 (spec note SPEC-4-05). The delta changes no browser-tool path. |

## Earlier findings

Round 2 recorded no blocking finding, so nothing needed resolving. R1-01 (blocking in round 1) stays resolved: the
rerun tdd-check on HEAD still confirms red `fix-1` `336a60f1`, and `story-test.sh` has not changed since round 2.
