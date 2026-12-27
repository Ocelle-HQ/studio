# Phase 4, review round 1: fixes

Tested candidate: `1b2114f2671271f0abbacf7007ed68a6ba11c438`. Red commit `7bf177f` (`fix-1` in `red-commits`,
log `red-fix-1.log`).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | disputed: the finding is agreed, but no code change can resolve it, so it goes to the operator. The gap is environmental: the tdd-check worktree has no `node_modules` (#63), so `cargo-pins.test.mjs` #9 and `rust-toolchain.test.mjs` #5 fail there because `scripts/check-hygiene.mjs` cannot import `yaml`. In the main checkout both pass. The same two tests are the only other failures in `red-fix-1.log`. Either the operator accepts the gap for phase 4 in writing at the phase gate, as for phases 1 to 3, or the orchestrator reruns the check once the #63 fix is on this branch. | none (not behavioural) | `reviews/phase-4/tdd-check.json` (written by the orchestrator, not the implementer) |
| R1-02 | fixed | none (task bookkeeping, not behaviour) | `tasks.md:254`: T041 is ticked in `1b2114f`, as phases 2 and 3 ticked T005, T018 and T033. Its checks ran at `744e758` (`tdd-check.sh 4` by the orchestrator; timings in `status-timings.log`). They ran again for this candidate (below). `units.sh` now reports phase 4 `open: 0` of 8. |
| R1-03 | fixed | `7bf177f`: three tests in `tooling/speckit/test/sync-check.test.mjs`. `studio-sdd (installed) scope-checks Andy's post-task step with role architecture (FR-017)` and `studio-story (installed) scope-checks Andy's phase step with role architecture (FR-017)` check the steps after the `architect` step. `studio-plan-squad (installed) scope-checks the lens fan-out, Andy's lens file included, with role lens (FR-017)` checks the steps after the `lenses` fan-out. Each requires a shell step that records `git rev-parse HEAD` as JSON, placed after the input step (`architecture-input` or `round`) and before Andy's step, in the same step list. Each also requires exactly one shell step after Andy's step and before the next step (`architecture-status` or `refute`). That step runs `scope-check.sh <role> "$BASE"` with `BASE` bound through `env` to the recorded sha, and has no `continue_on_error`. At red all three failed on `one scope-check.sh <role> step beside <step>` (tests 30 to 32 in `red-fix-1.log`), because the steps did not exist. | `tooling/speckit/workflows/studio-sdd/workflow.yml` and `studio-story/workflow.yml`: `architect-base` comes before `architect` and `architect-scope` (`scope-check.sh architecture`) after it, inside the `architecture` `if`. The input mode has just refused a dirty tree, so HEAD is the base. `studio-plan-squad/workflow.yml`: `lens-base` comes after `round.sh`, which commits the round's opening. `lens-scope` (`scope-check.sh lens`) comes after the fan-out and before `refute`. As in `/ocelle-run` 2.4, one `lens` check covers every lens file, and Andy's `lens-architecture.json` is one of them. A non-zero exit fails the run. The sha reaches the shell through `env`, not by interpolation into `run`. Installed copies were re-rendered with `bash tooling/speckit/install.sh`. `max_iterations` is unchanged. |
| R1-04 | deferred: note, left alone as instructed. | none | none |
| R1-05 | deferred: note, left alone as instructed. | none | none |
| R1-06 | deferred: note, left alone as instructed. | none | none |
| R1-07 | deferred: note, left alone as instructed. | none | none |
| R1-08 | deferred: note, left alone as instructed. | none | none |

## Checks run at the candidate

| Command | Result |
|---|---|
| `node --test tooling/speckit/test/sync-check.test.mjs` | pass, 32/32 |
| `npm run test:scripts` | pass, 431/431, 0 skipped |
| `node tooling/speckit/bin/sync-check.mjs` | pass, exit 0 |
| `npx eslint --max-warnings 0 tooling/speckit/test/sync-check.test.mjs` | pass |
| Pinned Spec Kit 1.4.8 `WorkflowEngine.validate` on the three installed `studio-*` workflows (scratch script outside the repository) | pass, no errors |
| Pinned Spec Kit 1.4.8 `ShellStep.execute` on the new base and scope steps, in a throwaway worktree of the candidate (scratch script outside the repository) | the base step yields `data.sha`. Clean tree: every scope step exits 0. Stray untracked file: every scope step fails with exit 1 and names it. A phase receipt plus a squad lens file: `architecture` rejects only the lens file, and `lens` rejects only the receipt. |
| `tooling/speckit/bin/scope-check.sh implement 1efd04e` | ok, nothing outside |
| `git diff --stat origin/main...HEAD -- vendor packages apps crates contracts` | empty (FR-021) |
| `.specify/extensions/story/scripts/units.sh` | phase 4 `open: 0` of 8 |
| `npm run hygiene` | exit 1: the same 9 `private-repo-ref` findings in flow records as R1-08, none from this fix |
| End-to-end engine run of the three workflows | not run: it needs agent sessions and a feature with Andy (012 is legacy) |
| `tdd-check.sh 4` | not run by the implementer; the orchestrator runs it |
