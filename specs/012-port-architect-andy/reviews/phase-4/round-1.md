---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 905bb16593a8aa599c4db33fe1a115c1397dc6e0
head: 5680541727a456aa305fe5408b1af654fc557e50
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 4 review, round 1

This round reviews phase 4 of `specs/012-port-architect-andy` (orchestration, triage rule, docs and installed
copies; T034 to T041). The class is `governance-security`, and `review-plan.mjs current` gives the lenses `security`
and `docs-hygiene`. The base is `905bb16` (`base.sha`). The red commit is `f0083fa` (`phase` in `red-commits`), and
the candidate is `5680541`. HEAD is `744e758` (`chore(phase-4): red/green check`). `git diff --stat 5680541 744e758`
lists only `tdd-check.json` and the three `check-*.log` files under `reviews/phase-4/`. `tdd-check.json` records
`head` `5680541`, which has the same code as HEAD. As in the earlier phases, I did not rerun `tdd-check.sh`, because
a rerun would only rewrite its own evidence for the same code.

`tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}` (D1: 012 is in
`architecture_legacy` and is not reviewed by Andy). This round binds no receipt.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | specs/012-port-architect-andy/reviews/phase-4/tdd-check.json | `status: fail` with `head_exit 1`, `final_tests_on_base_exit 1` and red exit 1. At the candidate the only failures are `scripts/hygiene/cargo-pins.test.mjs` test 9 (check-head.log:405) and `scripts/hygiene/rust-toolchain.test.mjs` test 5 (check-head.log:801). They are the issue #63 worktree gap: the test worktree has no `node_modules`, so the hygiene script cannot import `yaml` and reports no finding (`+ []`). The same two tests fail at the same lines in `check-red-phase.log` and `check-final-tests-on-base.log`. In the main checkout both pass (`npm run test:scripts`, 428/428 at HEAD). `reviews/phase-4/` has no `operator-accepted.md`, and `approvals.md` has no phase-4 acceptance. The gap comes from the environment, but nobody has accepted it in writing for this phase. | Either the operator accepts the environmental TDD gap for phase 4 in writing at the phase gate, as for phases 1 to 3, or the check is rerun once the #63 fix is on this branch and records `pass`. |
| R1-02 | blocking | specs/012-port-architect-andy/tasks.md:254 | T041 is not ticked. Because of it, `units.sh` reports phase 4 as `"open":1,"total":8`, so the phase can never be complete (`--require-phase 4` and `--require-all` fail), even after approval. The work of T041 is done. T034's tests pass, `npm run test:scripts` and `sync-check.mjs` pass, the FR-021 diff is empty, the timings are in `status-timings.log` (every status mode about 90 ms), and `tdd-check.sh 4` ran at `744e758`. Its last step is run by the orchestrator, but in phases 2 and 3 the implementer ticked the equivalent tasks (T005 :80, T018 :137, T033 :208), which also ended with checks the orchestrator reran. Leaving it open does not record anything useful, and it blocks `units.sh`. | Tick T041 in the fix commit. |
| R1-03 | blocking | tooling/speckit/workflows/studio-sdd/workflow.yml:103; tooling/speckit/workflows/studio-story/workflow.yml:72; tooling/speckit/workflows/studio-plan-squad/workflow.yml:35-43 (and their installed copies) | FR-017 (spec.md:326-328) says the `studio-*` workflows MUST delegate Andy's steps to `architect-andy` "and check his output with the scope check for his roles". `/ocelle-run` and `/ocelle-land` run `scope-check.sh architecture` after Andy (and `lens` after the lens fan-out). The workflows delegate to Andy through prompt steps but run no scope check afterwards. The added-alone check in the validator only catches a receipt committed together with another file. It misses a separate commit, or an uncommitted edit, by Andy outside `reviews/*/architecture-*.json`. Plan D9 and T037 do not mention the scope check, and no `studio-*` workflow scope-checks any profile today, so the gap comes from the plan, not from a choice the implementer made. It still leaves a MUST of the approved spec unmet for the unattended path. | Either add a scope check after each of Andy's workflow steps: record HEAD in a shell step before the delegation, then run `tooling/speckit/bin/scope-check.sh architecture <that sha>` (and `lens` after the squad fan-out), so that a non-zero exit fails the run. Or the operator narrows FR-017 for the workflows in writing (plan amendment), for example because the validator's added-alone check is accepted as the workflow-side control. |
| R1-04 | note | specs/012-port-architect-andy/contracts/cli.md:72 | Departure 1 (`phase-status` exit 2). The caller row says "exit 2: stop" for `/ocelle-run` and `studio-story`. The same contract (:27) says a status mode prints its JSON on exit 2 "for blocking findings ... so a caller can tell a blocking receipt from a refusal". Plan D6 (plan.md:214-229) has Renata bind a blocking receipt and copy its `ARCH` blockers, and has `verdict.sh` accept a blocking receipt for a round that is not `approved`. D9 has the fix command remediate Andy's findings, and so do `architecture-review.md:125-126` and the review command (step 5: only "exit 4 or a refusal without JSON" stops). Read literally, the row would stop the flow before any remediate-routed `ARCH` blocker could reach a review round, and those other parts of the approved plan could never run. The implementation (`ocelle-run/SKILL.md:147-148`; `studio-story/workflow.yml:78-109`) stops on exit 2 with empty stdout and passes exit 2 with JSON to the review. That is the only reading that agrees with D6, D9 and the contract's own note at :27. `architecture-evidence.mjs:369-370,447` confirms that only a blocking result prints JSON on exit 2. So I see no contradiction with the approved design that needs the operator. The row text is imprecise, and the execution row just below it (:73) already makes the distinction. | No change for the implementer. When the contract is next edited, the planner (with the operator's approval) should word the row like :73, for example "exit 2 without JSON: stop; exit 2 with JSON: Renata's round binds it". |
| R1-05 | note | tooling/speckit/workflows/studio-plan-squad/workflow.yml:38-43; studio-sdd/workflow.yml:98-106; studio-story/workflow.yml:67-75 | Departure 2 (prompt-step delegation). In the pinned Spec Kit 1.4.8 the Claude integration does not override `validate_runtime_config`, and the base class rejects any per-step `integration_args` (`integrations/base.py:578`). That confirms there is no per-step agent selection. The fan-out now sends `architecture` to `architect-andy` and every other lens to `lens-lotte`. That matches D4 and moves the unattended squad to the profiles `/ocelle-run` already uses: before, lenses ran in an unprofiled session. I validated the three installed workflows with the pinned engine's `WorkflowEngine.validate` (no errors). I also evaluated their new conditions with its expression evaluator. `applicable:false` and `reused:true` skip Andy. `decisions` renders as a list. The story stop condition is true for exit 4 and for exit 2 with empty stdout, and false for exit 0 and for exit 2 with JSON. Whether the delegation happens depends on the model following the prompt, and none of these steps has run on the engine end to end. | None for this phase. The operator should know that the unattended lens, post-task and phase steps are prompt-driven and have not been exercised end to end. |
| R1-06 | note | tooling/speckit/workflows/studio-sdd/workflow.yml:124-130; .claude/skills/ocelle-run/SKILL.md:118-120, :62 | Departure 3. `studio-sdd` stops at `architecture-ready` (exit 2) on a remediate finding instead of looping through Planner Pim. This fails closed, and the comment points to `/ocelle-run` 2.6 to resume. A loop would need a new `bounds.json` key, which is a governance change outside the tasks. The interactive Pim loop in `/ocelle-run` 2.6 has no cap, while rule 5 (:62) says caps come from `bounds.json`. Plan D5 sets none either. | Optional, for the operator: decide whether the post-task tasks-fix loop gets a bound (for example reuse `fix_verify_passes`) in a later change. |
| R1-07 | note | tooling/speckit/test/sync-check.test.mjs:261, :277 | Departure 4 (two red assertions changed in the green commit). The role-row regex `^\|…` could never match: the table in `/ocelle-run` was already indented by three spaces at base (`905bb16`, SKILL.md:39). The new `^ {3}\|…` accepts a different set of strings, not a larger one, and is anchored as exactly. The independence regex now allows any whitespace between the same words in the same order (`\s+` for a single space). That is technically looser, but only in line wrapping, which does not change the rendered Markdown. The required text and `[^.]*` scope are unchanged. Red evidence still holds with the final tests. `check-red-phase.log:2796` fails test 26 at the red commit on `role table row for Andy`, and base has no `architect-andy` in the skill at all, so the independence assertion would fail there too. | None. |
| R1-08 | note | specs/012-port-architect-andy/reviews/phase-3/operator-accepted.md:5 | `npm run hygiene` exits 1 with 9 `private-repo-ref` findings, all on the operator id in this feature's Markdown flow records: `approvals.md:7-10`, `reviews/phase-1/operator-accepted.md:5`, `reviews/phase-2/operator-accepted.md:5`, `reviews/phase-3/operator-accepted.md:5`, `reviews/phase-3/round-1.md:90` and `triage/012-port-architect-andy.md:13`. Since phase 3 round 2, one new finding has appeared, `reviews/phase-3/operator-accepted.md:5`. It was written by the phase-3 acceptance at the phase base, not by this phase. Phase 4 adds none. These are the findings the Constitution Check (plan.md:61, VII) expects until triage 011 is on main, and they block landing until then. | None for the implementer. |

## Contract fidelity

- **`/ocelle-run` (T035, D9).** The role table has the Andy row (`architecture`, `lens`). Step 2.4 sends
  `lens=architecture` to `architect-andy` and every other lens to `lens-lotte`, and states that `round.sh` lists the
  lens only for a feature with Andy (D1). Step 2.6 runs `execution-input`, Andy and `execution-status` before the
  tasks gate. It stops for the operator on exit 4 with `record-gate.sh architecture execution`, routes exit 2 with
  JSON to Pim's tasks fix (D5), and stops on exit 2 without JSON. Step 4.2 runs `tdd-check.sh N`, `phase-input N`,
  Andy and `phase-status N` without `--head`, before "review phase N" (amendment a). It stops for the operator on
  exit 3 or 4 and records with `record-gate.sh architecture phase-N`. The fold note (D12) is at step 4.3. The
  independence rule (FR-004) gives Andy only the stage, round, feature, phase and committed decision-record paths.
  The resume list adds `execution-status` and `phase-status N`. `architecture-check.sh` joins the fail-closed
  scripts of rule 4.
- **`/ocelle-land` (T036, D7).** In §4 the retrospective now comes first for every mission and op PR, then the Andy
  landing receipt (`landing-input`, Andy, `landing-status` must exit 0), then the CI wait. The CI wait runs
  `landing-status` again in a checkout of the recorded PR head, and the handoff check forbids a recommendation while
  it exits non-zero. The blocking loop follows D7: decision record on exit 4; for remediate, an operator round,
  then a phase fix through the phase flow, a merge of `origin/main`, step 8, the docs, then `landing-input` again,
  with no fold across the merge. The step 7 note (D12) and the step 8 note (receipts and decision records are never
  redacted) are present. The 012 legacy-list re-probe repeats D1's probe and adds through an operator round and
  phase fix. Rule 4 adds the `architecture` scope role and the independence rule. At landing it leaves out the
  phase, which landing does not have.
- **Workflows (T037, D9).** The lens fan-out routes by lens. In `studio-sdd`, the post-task steps sit after
  `analysis-status` and before `review-tasks`, with an operator gate on exit 4 and a final `execution-status` that
  must exit 0. In `studio-story`, the phase steps sit inside the round loop, after `tdd-check` and before `review`,
  with no `--head`, an operator gate on exit 4, and a stop on exit 4 or on exit 2 without JSON. `phase-input` exit 3
  or 2 fails the run, because the shell step has no `continue_on_error`. `max_iterations` are unchanged and equal
  `bounds.json`, which `sync-check.mjs` confirms. The installed copies are byte-identical to the sources, and the
  registry is unchanged except that `install.sh` restored the timestamps. Departure 5 (versions stay `1.0.0`): no
  check or rule in the repository requires a version bump, and `sync-check.mjs` compares the registry version with
  the YAML, which agree. No finding. The scope-check gap is R1-03.
- **Triage (T038, FR-018).** `triage-tara.md:34-39` re-triages an op with architectural impact as a mission. It
  applies both at triage and when an op in progress reports such impact, and it defines impact by the boundary,
  the dependency direction between Studio's units, or a contract.
- **Docs (T039).** The "Architecture review" section covers classes, stages, receipts, decision records, the legacy
  list and provenance. The class table counts (12, 14, 16, 14) and lenses match `review-plan.mjs plan` for each
  mission class. The per-extra-phase, per-round and per-later-squad-round increments match the plan's cost table.
  The "History folds" line names the kept receipt and decision-record commits.
- **Units and provenance (lens coverage).** `triage-tara.md`, `ocelle-land/SKILL.md` §4 and the docs name the same
  units that `architecture-review.md:54-60` defines: `crates/` (`kitty-core`, `kitty-stub`), the `apps/` hosts
  (`apps/desktop` Tauri, `apps/dashboard` server) and `apps/storybook`, `packages/mission-ui` (Lit),
  `packages/mission-shell` (Svelte), `contracts/` and `vendor/ocelle`. I checked them against the tree and the
  package manifests (`lit` and `svelte` dependencies). The provenance is stated as Ocelle-HQ/ocelle-components PR
  161 at `53196e3f0c44a02e12defddb05e8a98fc4751522` (development-workflow.md:110-111). Every occurrence of the sha
  in the repository is either that full value or its `53196e3f` prefix. Each of the five ported files names the
  full sha once. "Studio has no ADR directory" is accurate.
- **Nothing pushes or writes to ocelle-components.** The phase diff adds no `git push`, no `gh` call and no write
  outside this repository. The only additions that mention ocelle-components are the provenance sentence and the
  existing deferred-items list.
- **FR-021.** `git diff --stat origin/main...HEAD -- vendor packages apps crates contracts` is empty. The same holds
  for `905bb16..HEAD`.
- **Scope of the phase.** The diff touches only the files the tasks name, the phase-4 evidence and the task ticks.
  `red-commits` and `red-phase.log` were committed with the green commit, which is what `red.sh` leaves uncommitted
  by design.

**Security lens.** The new shell steps interpolate only `inputs.phase`, which is a number input. The prompt steps
interpolate validator output (`round`, decision-record paths that pass the validator's path rules). No permission,
trigger, secret, pin or `settings.json` entry changes. The handoff rule makes what may merge stricter, not looser.
A blocking phase receipt that continues to review is still held back by `verdict.sh`, which refuses to approve a
blocking receipt. The unattended path has no scope check after Andy (R1-03).

**Docs-hygiene lens.** The phase's prose adds no sandbox or home path, no personal data and no operator id.
`npm run hygiene` reports nothing in a file this phase changed (R1-08). Issue numbers are written with their
repository, or as this repository's `#NN`, as in the existing text.

## Test quality

- **Red reason.** All seven new tests in `sync-check.test.mjs` fail at red `f0083fa` because the behaviour is
  missing. The failures are a missing literal, a missing step or section, or the role row
  (`check-red-phase.log:2237-3428`, `red-phase.log`). None is a setup error. The final tests, run on base and red,
  fail the same way.
- **Weakening.** `git diff f0083fa 5680541 -- tooling/speckit/test/` changes two assertions only (R1-07). Nothing
  was skipped, deleted or made conditional.
- **Assertions.** The tests read the committed installed workflows, the skills, the triage profile and the docs.
  They assert presence and, where order matters, the order: post-task after the analysis and before `review-tasks`;
  phase steps after `tdd-check` and before `review`; no `--head` in the story workflow; landing receipt after the
  retrospective and before the CI wait, with a second `landing-status`. They also assert the operator gate with
  the right `record-gate.sh architecture <stage>`. FR-004 and FR-018 are procedural (plan D10), so text assertions
  are what the plan asks for. Executing the workflows is not tested, which I covered with my own engine validation
  (R1-05).
- **Gaps.** No test asserts that the workflows scope-check Andy's output, because the plan never asked for it
  (R1-03). There is no scaffold commit.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 4` (committed evidence from `744e758`; not rerun, see intro) | 5680541727a456aa305fe5408b1af654fc557e50 | fail. `head_exit 1`, `final_tests_on_base_exit 1`, red exit 1. The only failures at the candidate are environmental (R1-01). |
| `npm run test:scripts` (main checkout, `node_modules` installed) | 744e758 (same code as 5680541) | pass, 428/428, 0 skipped |
| `node tooling/speckit/bin/sync-check.mjs` | 744e758 (same code as 5680541) | pass, exit 0 |
| `npx eslint --max-warnings 0 tooling/speckit/test/sync-check.test.mjs` | 744e758 (same code as 5680541) | pass, exit 0 |
| `npm run hygiene` | 744e758 (same code as 5680541) | exit 1: 9 `private-repo-ref` findings on the operator id in flow records, none in a file this phase changed (R1-08) |
| `git diff --stat origin/main...HEAD -- vendor packages apps crates contracts` | 744e758 | empty (FR-021) |
| `tooling/speckit/bin/architecture-check.sh required` | 744e758 | `{"applicable":false}`, exit 0 |
| `units.sh` | 744e758 | phase 4 `open: 1` of 8 (R1-02) |
| Pinned Spec Kit 1.4.8 `WorkflowEngine.validate` on the three installed `studio-*` workflows (scratch script outside the repository, nothing committed) | 744e758 (same code as 5680541) | pass, no errors for any of the three |
| Pinned Spec Kit 1.4.8 expression evaluator on the new `if` conditions and the `decisions` prompt interpolation (synthetic step outputs) | 744e758 (same code as 5680541) | behaves as described in R1-05 |
| End-to-end run of `studio-sdd`, `studio-story` or `studio-plan-squad` on the engine | — | not run: it needs agent sessions and a feature with Andy; none exists on this branch (012 is legacy) |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | — | not run: the phase changes no Rust |

## Earlier findings

None: this is the first round of phase 4.
