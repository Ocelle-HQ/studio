---
phase: 3
round: 2
reviewer: reviewer-renata
verdict: approved
base: aba41ca55aa910e8c972d6c56fe4626be7aa2f43
head: 618759d9499fa93918d6ce873991a0495074ae6f
tdd_check: pass
lenses: [security, docs-hygiene]
architecture_receipt: architecture-2.json
architecture_digest: sha256:7423761e7c5ac2e0d4fd77436675605c0e1d56d21e50957d6e26af0e90660c1d
---

# Phase 3 review, round 2

Scope: the whole phase, `git diff aba41ca5..618759d9`. I re-read the part that changed since round 1
(`git diff 1fbaa5bd..618759d9`). It contains the red commit `a267d50f` (tests only), the fix `f4d4c14b`, the fix-note
record `0486aa03`, the red/green record `d22b9184` and architecture receipt 2 `618759d9`. The class is
`governance-security`. Lenses from `review-plan.mjs phase 3`: `security` and `docs-hygiene`. `ci-perf` is dropped
and no stack lens applies.

Architect Andy receipt `architecture-2.json`: `architecture-check.sh phase-status 3` exited 0 and printed `ready: true`,
0 blocking, 0 operator-required, `overruled: []`, `remediate: []` and the digest above. It has no findings, so there are
no ARCH rows to copy. ARCH-001 of receipt 1 stays settled by the operator's overrule in `architecture-1-decision.md`
(SC-005 does not cover other roles' earlier review records; the follow-up is #235).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | other | security | specs/032-mission-ui-story-suite/reviews/phase-3/tdd-check.json | The committed `tdd-check.json` had head `0486aa03`, not HEAD, because the red/green record `d22b9184` and receipt 2 came after it. I re-ran `tdd-check.sh 3` at HEAD (pass, see Checks run). The regenerated file and logs are committed with this round. | None. |

No blocking finding.

## Contract fidelity

- **ARCH-002 fix (`story-test.sh` lines 891, 1080, 1268, 1317).** GATES_MAP, CARGO_MAP, MS_MAP and MU_MAP now end
  with `process.exitCode = ...`, as NODE_MAP does (line 493). Each sets it after it writes its result file with
  `fs.writeFileSync`, so the result file, the exit the shell reads and its clamp to 0-2 are unchanged. I grepped
  `story-test.sh` and found no `process.exit(` call left. In the mapping code (lines 700-1330) I found no `await`,
  Promise, timer, async spawn or server that could keep the process alive once the exit is left to the event loop.
  The only `createServer` is in `free_port` (line 428), a separate one-line `node -e` that closes its server.
  `story-bound.mjs` still calls `process.exit`, but it runs the tool with `stdio: 'inherit'` and writes only short
  stderr lines itself, so it does not buffer the tool's output.
- **Spec FR-019 and the US scenario (the log names the cause with its bound and source).** The mission-ui test asserts
  the line `unusable: tool timed out (1 s, STORY_BROWSER_TOOL_TIMEOUT)`, each tool's exit line and the per-file perf
  verdict in a log of more than 64 KiB read through a slow pipe. So the log now carries what the contract says it
  carries.
- **R1-02 (data-model.md:66-71).** The `countBase` bullet now names `files_exit`, the fallback to the worst file entry
  and the refusal of a files part of 2 that has no file entry at 2. This matches `story-suites.mjs:290, 320-335`.
- **Nothing else changed.** Since round 1 the diff has no other source change. Tasks T032-T038 are still `[X]`, and
  `tasks.md` is unchanged.
- **Security lens.** The fix changes only how the log ends. It does not change what `tdd-check` accepts, the result
  file or any exit. No secret, pin, workflow, permission, `ci.yml` or `gates/dormant.json` changes: the diff against
  `988b7edf` is empty. The fix diff and the regenerated evidence contain no home, temporary or browser-cache path
  (grepped).
- **Docs-hygiene lens.** The added comments and the data-model prose contain no private reference and no sandbox path.
  `npm run hygiene` reports 0 findings.

## Test quality

- **Red for the right reason.** `a267d50f` adds only the four ARCH-002 cases to `story-test-exit.test.mjs`, and
  `red-commits` records `fix-1` with exit 1. In `red-fix-1.log` the four cases fail on `assert.match` of the verdict
  lines. The printed log tail stops in the middle of the loud output (for example at `loud line 1357`), which is the
  truncation the finding describes. The one other failure there is `tdd-check.test.mjs` case 12. That case runs
  `story-test-exit.test.mjs` nested and reports the same 4 failures, so it is a consequence, not a setup error.
- **Nothing was loosened.** `git diff a267d50f..HEAD -- tooling/speckit/test/` is empty, and
  `git diff 1424986e..HEAD -- tooling/speckit/test/` contains only the 66 added lines.
- **Assertions.** Each case asserts that the log is larger than 64 KiB (the gates case, larger than 200 KiB), asserts
  the verdict and exit lines with anchored regexes, and asserts the result-file exit. The mission-ui and mission-shell
  cases also assert that the last loud line is present. None has a conditional assertion or a skip. The fix note
  correctly adds the CARGO_MAP case, because Andy's "Where" named it.
- **At HEAD.** `node --test --test-name-pattern ARCH-002 story-test-exit.test.mjs` gives 4 pass, 0 fail.

## Checks run

All checks ran on candidate `618759d9499fa93918d6ce873991a0495074ae6f` in this container (Node v22, Linux,
`PLAYWRIGHT_BROWSERS_PATH` set).

| Command | Result |
|---------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (re-run because the committed file had head `0486aa03`) | `status: pass`, head `618759d9`, both red commits exit 1, `final_tests_on_base_exit` 1 (counted 1), `head_exit` 0, no problems; 54 min. The regenerated `tdd-check.json` and `check-*.log` are committed with this round. |
| `node --test --test-name-pattern ARCH-002 tooling/speckit/test/story-test-exit.test.mjs` | 4 pass, 0 fail |
| `pnpm test:scripts` | exit 0, 1819 pass, 0 fail, 0 skipped (2 min 40 s) |
| `pnpm test:story-flow` | exit 0, 82 pass, 0 fail, 0 skipped (9 min 4 s) |
| `node tooling/speckit/bin/sync-check.mjs` | exit 0, in sync |
| `npm run hygiene` | exit 0, 0 findings |
| `git diff 988b7edf..HEAD -- .github/workflows/ci.yml gates/dormant.json` | empty |
| `git grep -lF "$PLAYWRIGHT_BROWSERS_PATH" HEAD` | the same 3 earlier review records as in round 1 (ARCH-001, overruled); none from this phase |
| `tooling/speckit/bin/architecture-check.sh phase-status 3` | exit 0, ready, blocking 0, digest as in the frontmatter |

Not run: the real-tree throwaway `tdd-check` of T038. It is a measurement, not a check, and this fix does not change
its inputs. Its figures in `measurements.md` do not bear on the verdict.

## Earlier findings

- **ARCH-002 (blocking, round 1): resolved.** The four mappings use `process.exitCode` (`story-test.sh` lines 891,
  1080, 1268, 1317). The red test came first: `red-commits` has `fix-1 a267d50f` with exit 1 and the right failure
  reason. The tests pass at HEAD, and receipt 2 records the finding as resolved.
- ARCH-001 (note, overruled): there is no change and none is due. The grep result is unchanged.
- R1-01 (note): no change. The review required none.
- R1-02 (note): resolved, as described under Contract fidelity.
