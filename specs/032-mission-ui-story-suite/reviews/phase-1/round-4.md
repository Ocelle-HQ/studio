---
phase: 1
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: 988b7edf6ff1b38598cd0e47c27e06bf8a5e5868
head: eb2a892bd63f45d04162e8ca4a2d6e7e6b611c2d
tdd_check: pass
lenses: [security, docs-hygiene]
architecture_receipt: architecture-3.json
architecture_digest: sha256:721b59f660f7fc772cf7bbfbfae2d8c930096034a484de54f44bcbeca0e8c64e
---

# Phase 1 review, round 4

This round reviews the fix for operator round 3 at landing (OP-01 to OP-04, SonarCloud and ESLint). The candidate is
eb2a892b. Measured against the landing start 5f0eeeac, the net change outside `specs/` is 4 files:
`tooling/speckit/bin/story-bound.mjs`, `tooling/speckit/test/fixtures/vitest-browser/stubs.mjs`,
`tooling/speckit/test/story-bound.test.mjs`, and `tooling/speckit/test/story-test-exit.test.mjs`. The last one is
phase 2 OP-01: it adds assertions and is stricter. The early merge 17658ebf is fully reverted by beacefdd.

The code fix is correct, was written test-first where the behaviour can be observed, and passes every check I could
run. One thing keeps this round from approving: the operator's stated done condition, "SonarCloud's PR gate is OK", has
no evidence for this candidate. The branch on origin is still at cee526ec, and SonarCloud has analysed only that
commit. A reviewer may not push. The escalation rule therefore makes this a blocking row (R4-01). I found no written
operator acceptance of the gap in `approvals.md`, in `round-3.md` or in the decision record.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R4-01 | blocking | security | security | reviews/phase-1/round-3.md:27; SonarCloud PR 208 | There is no evidence for the done condition of operator round 3, "SonarCloud's PR gate is OK". SonarCloud last analysed cee526ec (origin/claude/032-mission-ui-story-suite). On that commit the "SonarCloud Code Analysis" check run concludes `failure` (C Reliability, B Security on new code). The candidate eb2a892b is not pushed, so it has not been analysed, and this role may not push. A read-only issue search on PR 208 shows exactly the 7 gate-relevant issues this fix targets: S9383 x2, S4036 x1 and S3403 x4, all in story-bound.mjs and stubs.mjs. By code reading, each pattern is gone. So the gate will probably pass, but that is an inference, not a result for the candidate. | The orchestrator pushes the candidate's branch (not main) and the next round confirms that SonarCloud's quality gate passes on the pushed head. Or the operator accepts the gap in writing. |
| R4-02 | note | security | security | tooling/speckit/bin/story-bound.mjs:30-31, :92 | `PS_LOCATIONS` lists `/bin`, `/usr/bin`, `/usr/local/bin` and `/opt/homebrew/bin`. On a host with ps in none of these (for example NixOS, `/run/current-system/sw/bin/ps`), `processTable()` returns `[]`. The walk then misses process-group escapees, and `survivors` reads 0 even if one is still alive. This is the same fail-open path as a ps that cannot run, which existed before, and it follows the 001 fixed-paths precedent. It is not a regression on supported hosts. | None required. A later change could make a missing ps visible in the status, for example `survivors: null`. |
| R4-03 | note | other | security | tooling/speckit/bin/story-suites.mjs:447-448, tooling/speckit/bin/story-browser.mjs:137, tooling/speckit/test/fixtures/vitest-browser/provider/vitest-stub.sh:11-24 | SonarCloud still lists 12 open CODE_SMELL issues on PR 208 that operator round 3 did not name: S8786 super-linear regex x3 and S7688 `[[` x9. The gate ran in standard mode (C reliability came from MAJOR bugs), so these smells do not fail it. The regexes work on single lines of a workspace YAML file and on known paths, not on hostile input. | None required for this round. If the gate still fails once the candidate is analysed, the operator decides on these. |
| ARCH-002 | note | scope | architecture | commit beacefdd (revert of merge 17658ebf) | Andy's note in receipt 3: origin/main (484ed629) is already the merge base, so a plain re-merge of origin/main would be a no-op and leave main's changes reverted. The landing must revert the revert and then merge, as beacefdd's message says. | Landing step: restore main's changes by reverting beacefdd before or while merging origin/main. |

## Contract fidelity

- **OP-01 (S9383).** `story-bound.mjs:175-176`: the signal handlers and the timer now call `finish(...).catch(fail)`.
  `fail` (`:157-160`) writes a message to stderr and exits 2 without a status file. The runner already maps a missing
  status to exit 2 (contracts/exit-mapping.md, receipt 2), so a rejection fails closed. I found no other floating
  promise in `main()`.
- **OP-02 (S4036).** `:30-31` and `:91-93`: ps is the first existing absolute entry of the exported `PS_LOCATIONS` and
  is never resolved through PATH. If no ps is found, the table is empty, the same as a ps that fails (see R4-02). The
  OP-02 test proves the property that matters: with a ps on PATH that lists nothing, the grandchild in its own group
  is still ended.
- **OP-03 (S3403).** `stubs.mjs:57`: `missing` now defaults to `''`, so the `!==` checks at :61-63 compare string with
  string and each one can be false. `:93`: `Array.isArray(unhandled)` replaces `!== null`. I checked the callers.
  No caller passes `missing: null`. The `unhandled` values passed are arrays (story-test-exit.test.mjs:1547, :1646,
  :1662, from `.unhandled` of the recorded JSON) or `null`, so fixture behaviour is unchanged. The fixture suites pass.
- **OP-04 (no-useless-assignment).** `:119-123`: the grace loop still breaks when no snapshot pid is live, and the same
  condition now appears without the dead `alive` variable.
- **Phase 1 tasks.** All 21 tasks under `## Phase 1:` are ticked, and no task is open.
- **Constitution.** The change stays inside the tooling (I, II). It changes no contract, Rust code or generated type
  (III). Enforcement code was read, not only run (VIII). No private paths or references were added (hygiene passes).
- **Lens docs-hygiene.** The new comments and test names are plain and accurate, with no sandbox paths. The evidence
  logs committed with this round contain no `/home/`, `/tmp/` or `/root/` paths (grep), and they use the `<tmp>`
  placeholder.

## Test quality

- The only new test is `story-bound OP-02` (story-bound.test.mjs:171-192, red commit 3106ea1a). In red-fix-3.log
  (check-red-fix-3.log:10841-10858) it fails on the old helper for the right reason: "the grandchild (28912) is still
  running", an assertion failure, not a setup error. The other 13 story-bound tests pass.
- It asserts observable behaviour: exit 2, the status file `{timed_out: true, seconds: 1, survivors: 0}`, no pid from
  the tree still running, and `PS_LOCATIONS` exported with absolute entries only. There is no conditional assertion,
  skip or mock of the unit. `stdio: 'ignore'` has a comment explaining why: a surviving grandchild would otherwise hold
  the pipe open.
- `git diff 3106ea1a..HEAD -- tooling/speckit/test/` changes no phase 1 test after its red commit. It touches only the
  stubs fixture (OP-03) and adds stricter assertions to story-test-exit.test.mjs for phase 2 OP-01.
- OP-01, OP-03 and OP-04 have no red test. The fix note gives the reasons: a rejection of `endTree` cannot be reached
  through the helper's interface, and OP-03 and OP-04 are non-behavioural. I agree. `endTree` catches its own kill
  errors, and a ps failure gives an empty table.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun: the earlier tdd-check.json had head 4c41dea0) | eb2a892b | pass. Red commits phase, fix-1 and fix-3 each exit 1. Final tests on base exit 1 (counted 1). Head exit 0. No problems. |
| `node --test tooling/speckit/test/story-bound.test.mjs` | eb2a892b | pass 14, fail 0 |
| `node --test tooling/speckit/test/story-test-exit.test.mjs` | eb2a892b | pass 215, fail 0 |
| `node --test tooling/speckit/test/story-browser.test.mjs` | eb2a892b | pass 23, fail 0 |
| `node --test tooling/speckit/test/story-suites.test.mjs` | eb2a892b | pass 203, fail 0 |
| `node --test tooling/speckit/test/story-test-lists.test.mjs` | eb2a892b | pass 8, fail 0 |
| `node --test tooling/speckit/test/story-test-fixtures.test.mjs` | eb2a892b | pass 66, fail 0 |
| `node --test tooling/speckit/test/story-test-worktree.test.mjs` | eb2a892b | pass 1, fail 0 |
| `node --test tooling/speckit/test/tdd-check.test.mjs` | eb2a892b | pass 116, fail 0 |
| `node --test tooling/speckit/test/story-browser-real.test.mjs` | eb2a892b | pass 16, fail 0, skipped 0 |
| `npx eslint --max-warnings 0 tooling/speckit` | eb2a892b | exit 0 |
| `npm run lint` (whole repository) | eb2a892b | exit 0 |
| `npm run hygiene` (sync-check and check-hygiene) | eb2a892b | exit 0, 0 findings, copies in sync |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | eb2a892b | ready, 0 blocking, 0 operator required, digest as in the frontmatter |
| SonarCloud quality gate on the candidate | eb2a892b | **not run**: the candidate is not pushed and this role may not push (R4-01). For context only: on cee526ec the check run concludes `failure`, with 19 open issues, of which 7 are the OP-01 to OP-03 targets. |

## Earlier findings

Round 3 is an operator round (`reviewer: human:MOES-Media`).

| ID | Status | Evidence |
|----|--------|----------|
| OP-01 | resolved in code | `finish(...).catch(fail)` at story-bound.mjs:175-176. ESLint clean. The SonarCloud confirmation is still open (R4-01). |
| OP-02 | resolved in code, red first | `PS_LOCATIONS` and `processTable()` at :30-31 and :91-93. The red is 3106ea1a, recorded as `fix-3` in red-commits, failing for the right reason. It passes at HEAD. The SonarCloud confirmation is still open (R4-01). |
| OP-03 | resolved in code | stubs.mjs:57 and :93 compare like with like, and the fixture suites pass. The SonarCloud confirmation is still open (R4-01). |
| OP-04 | resolved | story-bound.mjs:119-123. `npm run lint` and ESLint on tooling/speckit both exit 0. |
