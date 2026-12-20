# Governance validation (issue #41)

What was exercised on 2026-12-20 to validate the Spec Kit flow, with the actual commands and their outputs
(shortened where marked `…`). Everything ran on disposable fixture repositories built from this branch, never on
`main`. Each fixture is `git archive` of `tooling/`, `.specify/`, `.claude/`, `triage/`, `ops/` and `knowledge/`,
plus a tiny `lib/clamp.mjs` with a known bug (`clamp(n, lo, hi)` returns `lo` above the range). Paths are shown as
`<tmp>`.

**Who did what.** Triage records, the op setup of the bug-fix op and the operator answers were written by the
validating session and are labelled as fixture input. The operator was simulated as
`STUDIO_OPERATOR=fixture-operator`, and no real operator decision was made. The validating session also played the
implementer. **Every review was an independent subagent** that got the fixture path and the `reviewer-renata`
profile, nothing of the implementer's view, and that wrote and committed its own review file. No review file was
written by the validating session.

## Results

| # | Scenario | Result |
|---|---|---|
| 1 | Docs-only op | Passed the flow; the reviewer blocked on a missing hygiene check; ended by operator acceptance |
| 2 | Bug fix: red → green → review | Red proven, green proven, three independent review rounds |
| 3 | Broken implementation rejected | `tdd-check` `fail`, reviewer `changes_requested` with 3 blocking findings |
| 4 | Interrupted and resumed step | Engine run failed at `units`, resumed after the fix, paused at the operator gate |
| 5 | Stale design check | `spec-status.sh --final` exits 1 after the spec changed |
| 6 | Failed review cannot silently disappear | Deleting, rewriting, editing or dropping a review all fail closed |
| 7 | Phase advances incomplete | `base.sh 2` refuses; `--require-phase 1` and `--require-all` exit 1 |

Defects the validation found in this branch and fixed:

- The review procedure ran `verdict.sh` before committing the review, but `verdict.sh` judges committed files only.
  Two reviewers independently hit this, and the procedure now commits first (commit `eaa04c6`).
- `install.sh` restored timestamp-only bookkeeping with a line filter. The round-3 reviewer showed it would undo a
  real change that shares a line with a timestamp. It now compares the parsed JSON (commit `d12e6fe`).

## 1. Docs-only op

```
$ .specify/extensions/triage/scripts/status.sh
{"ok":true,"record":"triage/001-fix-readme-typo.md","triage":1,"decision":"op","class":"docs-only","areas":"[docs-hygiene]","status":"proposed",…}
$ env STUDIO_OPERATOR=fixture-operator .specify/extensions/triage/scripts/decide.sh approved
{"record":"triage/001-fix-readme-typo.md","status":"approved"}
$ .specify/extensions/triage/scripts/op-new.sh --scaffold
{"op":"ops/001-fix-readme-typo","number":1}
$ node tooling/speckit/bin/review-plan.mjs current
{"ok":true,…,"class":"docs-only","tdd":"exempt:docs-only","review_lenses":["docs-hygiene"],"agents_min_one_phase":3}
$ .specify/extensions/story/scripts/base.sh 1
{"phase":"1","base":"49c155f…"}
# implementer: fix the typo, tick T001, record tdd-exempt.md (kind docs-only), commit
$ .specify/extensions/story/scripts/tdd-check.sh 1
{"phase":"1","status":"exempt","kind":"docs-only","class":"docs-only",…,"problems":[]}
```

Independent review, round 1: **changes_requested**, 1 blocking finding. The fixture had no `npm run hygiene`, and
the procedure treats a check that cannot run as not run, never as a pass. The reviewer confirmed the typo fix
itself and re-ran `tdd-check.sh` (identical result).

```
$ .specify/extensions/story/scripts/verdict.sh 1
{"ok":true,"phase":"1","round":1,"verdict":"changes_requested","fresh":true,"batch":1,"round_in_batch":1,…}
$ .specify/extensions/story/scripts/units.sh --require-phase 1
{"ok":false,"phase":1,"problems":["phase 1: latest review (round 1) is not approved"]}
$ env STUDIO_OPERATOR=fixture-operator .specify/extensions/story/scripts/accept.sh 1     # simulated operator
{"phase":"1","accepted_round":1}
$ .specify/extensions/story/scripts/units.sh --require-all
{"ok":true,"phases":[1],"problems":[]}
$ .specify/extensions/story/scripts/summary.sh --commit
{"file":"knowledge/speckit-flows/runs/op-001-fix-readme-typo.md","phases":1}
```

## 2 and 3. Bug fix through red, a broken green, review and fix

The fixture got its own hygiene script (`scripts/fixture-hygiene.mjs`), a real scan that can fail, so the reviewer
had a gate to run.

```
$ .specify/extensions/triage/scripts/op-new.sh --scaffold
triage: --scaffold is for the docs-only class only; other ops are set up by planner-pim            [exit 1]
$ .specify/extensions/triage/scripts/op-new.sh clamp-upper-bound
{"op":"ops/001-clamp-upper-bound","number":1}
$ env STUDIO_OPERATOR=fixture-operator tooling/speckit/bin/record-gate.sh op approve
{"feature":"ops/001-clamp-upper-bound","gate":"op","choice":"approve"}
$ node tooling/speckit/bin/review-plan.mjs current
{"ok":true,…,"class":"bug-fix","tdd":"required","review_lenses":[],"agents_min_one_phase":4}
# red: add "above the range gives hi", commit tests only
$ .specify/extensions/story/scripts/red.sh 1 phase
{"phase":"1","label":"phase","sha":"b87754d…","tests_only":true,"red":true,"recorded":true,"exit_code":1,…}
# broken green: `return n` instead of `return hi`, tasks ticked
$ .specify/extensions/story/scripts/tdd-check.sh 1
{"phase":"1","status":"fail",…,"final_tests_on_base_exit":1,"head_exit":1,"problems":["tests fail at HEAD (exit 1)"]}
```

- **Round 1** (independent reviewer): **changes_requested**, 3 blocking findings: the wrong return value, the failing
  red/green check, and T002 ticked without its work.
- **Fix round** (implementer): a red test for round 1, then the real fix.

```
$ .specify/extensions/story/scripts/red.sh 1 fix-1
{"phase":"1","label":"fix-1","sha":"7a96b30…","tests_only":true,"red":true,"recorded":true,"exit_code":1,…}
$ .specify/extensions/story/scripts/tdd-check.sh 1
{"phase":"1","status":"pass",…,"red_commits":[{"label":"phase",…,"exit_code":1},{"label":"fix-1",…,"exit_code":1}],"final_tests_on_base_exit":1,"head_exit":0,"problems":[]}
$ .specify/extensions/story/scripts/verdict.sh 1
{"ok":true,"phase":"1","round":1,"verdict":"changes_requested","fresh":false,…}      # fixes not yet reviewed
```

- **Round 2**: the clamp fix was confirmed correct, but the verdict was **changes_requested** with 2 blocking
  findings. While refreshing the fixture's review procedure, the validating session had updated the installed copy
  without its canonical source. The fixture's own `sync-check` tests went red, and the reviewer caught the drift.
- **Round 3**: **changes_requested** with 2 blocking findings:
  - the governance change does not belong in a `bug-fix` op (it is a `security`-area change);
  - the `install.sh` timestamp filter defect, fixed on this branch as described above.
- The batch cap was reached (`"round_in_batch":3,"rounds_per_batch":3`), so the decision went to the operator. The
  simulated operator accepted:

```
$ .specify/extensions/story/scripts/units.sh --require-phase 1
{"ok":false,"phase":1,"problems":["phase 1: latest review (round 3) is not approved"]}
$ env STUDIO_OPERATOR=fixture-operator .specify/extensions/story/scripts/accept.sh 1     # simulated operator
{"phase":"1","accepted_round":3}
$ .specify/extensions/story/scripts/units.sh --require-all
{"ok":true,"phases":[1],"problems":[]}
```

## 4. Interrupted and resumed step (Spec Kit workflow engine 1.4.8)

On the finished bug-fix fixture, with the current-feature pointer removed to simulate an interrupted setup:

```
$ uvx --from git+https://github.com/github/spec-kit@v1.4.8 specify workflow run studio-implement --json
{"run_id":"ac0af296","workflow_id":"studio-implement","status":"failed","current_step_id":"units",…,"error":"Shell command exited with code 1."}
# restore .specify/feature.json
$ … specify workflow resume ac0af296 --json
{…,"status":"paused","current_step_id":"feature-review","current_step_index":4,"gate":{"step_id":"feature-review",…,"options":["approve","reject"],"choice":null}}
$ … specify workflow resume ac0af296 --input choice=approve --json
{…,"status":"paused",…,"choice":null}
```

The resume re-ran the failed step and went on through the empty phase fan-out, `units.sh --require-all` and
`summary.sh --commit`. It stopped at the operator gate, which a non-interactive resume cannot answer.

## 5. Stale design check

```
$ .specify/extensions/squad/scripts/spec-status.sh --final
{"ok":true,"check":1,…,"verdict":"clean","fresh":true,…}
# spec.md gains FR-002 after the check
$ .specify/extensions/squad/scripts/spec-status.sh
{"ok":true,"check":1,…,"verdict":"clean","fresh":false,…}
$ .specify/extensions/squad/scripts/spec-status.sh --final
{"ok":false,…,"verdict":"invalid","fresh":false,…,"problems":["specs/001-clamp-modes/reviews/spec/check-1.md is stale: spec.md changed after the check (fresh check needed; no stale approval)"]}   [exit 1]
```

The check report in this fixture is synthetic: it tests the status script, not a review.

## 6. A failed review cannot silently disappear

On the docs-only fixture, after its round-1 `changes_requested`:

```
# a commit deletes round-1.md and the acceptance
$ .specify/extensions/story/scripts/units.sh --require-all
{"ok":false,"phases":[1],"problems":["commit 2aa053b deleted a review file of phase 1","phase 1 has no review round"]}   [exit 1]
# a commit rewrites its verdict to approved
$ .specify/extensions/story/scripts/verdict.sh 1
{"ok":false,…,"problems":["commit 8bdc2e5 changed a committed review file of phase 1 (chore: rewrite the failed review)","…round-1.md: approved with 1 blocking findings"]}   [exit 1]
# the same edit left uncommitted
$ .specify/extensions/story/scripts/verdict.sh 1
{"ok":false,…,"problems":["uncommitted change to a review file: M …/round-1.md",…]}   [exit 1]
# history reset to before the review
$ .specify/extensions/story/scripts/units.sh --require-all
{"ok":false,"phases":[1],"problems":["phase 1 has no review round"]}   [exit 1]
```

## 7. A phase tries to advance incomplete

Two phases; phase 1 has its task ticked but no review:

```
$ .specify/extensions/story/scripts/units.sh --require-phase 1
{"ok":false,"phase":1,"problems":["phase 1 has no review round"]}   [exit 1]
$ .specify/extensions/story/scripts/base.sh 2
{"phase":"2","base":null,"blocked_by":{"ok":false,"phase":1,"problems":["phase 1 has no review round"]}}
story: phase 1 is not complete; phase 2 cannot start   [exit 1]
$ .specify/extensions/story/scripts/units.sh --require-all
{"ok":false,"phases":[1,2],"problems":["phase 1 has no review round","phase 2 has 1 open tasks","phase 2 has no review round"]}   [exit 1]
```

## Agent invocations

| Class | Computed minimum (one phase) | Measured in the fixtures |
|---|---|---|
| docs-only | 3 | 1 reviewer call (triage and implementation were done by the validating session; no planner call: scripted scaffold) |
| bug-fix | 4 | 3 reviewer calls over 3 rounds (triage, op setup and implementation were done by the validating session) |
| bounded-op | 4 | not run |
| feature | 8 | not run |
| architectural | 10 | not run |
| cross-runtime-contract | 12 | not run |
| governance-security | 10 | not run |

The mission classes were checked only through `review-plan.mjs` and the script scenarios (5 and 7), not with
agents.

## Not exercised

- No local-model (Qwen or other) harness: none exists here, so the profiles' fitness for local inference is untested.
- No full workflow-engine run with agent command steps (`claude` CLI as the integration), and no plan squad with real
  lens, refuter and verifier agents.
- `fold-history.sh` was syntax- and lint-checked but not run on a fixture.
- `install.sh` was run in this repository, not in a fresh clone.

## Checks on this branch

```
$ node --test tooling/speckit/test/*.test.mjs
# pass 26   # fail 0
$ node tooling/speckit/bin/sync-check.mjs
sync-check: tooling/speckit and the installed .specify/ and .claude/skills copies are in sync
$ node scripts/terminology.mjs
terminology: … 0 finding(s)
$ node scripts/check-hygiene.mjs
hygiene: 12 finding(s)        # all changed-files-gate on the .sh evidence scripts; see development-workflow.md
$ shellcheck -S warning (every new .sh)
(no warnings)
```
