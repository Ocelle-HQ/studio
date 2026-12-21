---
verify: 3
input_digest: sha256:cddb57100f240668e2ef6d8ad1a669136cc629dbe890acc292a20ed8edf81098
---

# Squad round 1: verify 3

Judged against the artifacts at 436145d (spec.md, plan.md, research.md, data-model.md, contracts/names.md,
quickstart.md), not against fixes-1.md. verify-2 is stale. Since verify-2 (996cec7), 436145d is the only commit that
changed a design file. It edited plan.md (precondition 4, the Constitution Check VIII row and its re-check note, the
phase 1, 2 and 4 tdd-check notes, and the mission 014 Risks entry), research.md R8 (the mission 014 paragraph) and
quickstart.md §1 (the mission 014 note). spec.md, data-model.md and contracts/names.md are unchanged since verify-2.
Forks are judged against the recorded choice: PLAN-CORRECTNESS-1-003 (b), PLAN-CORRECTNESS-1-006 (b),
PLAN-SECURITY-1-003 (a).

What 436145d changed:

- Precondition 4 gains part (iii), mission 014 amendment 4 (analysis Q4 (a)). In check 2, the uncoded rustc error from
  `env!("CARGO_BIN_EXE_<bin>")` counts as compile-red when the phase adds that binary, under the same scaffold
  condition. The VIII row, the phase 2 scaffold note, the Risks entry, R8 and quickstart §1 now say the same thing.
- Phases 1 and 4: the operator accepts check 2 at gate "phase N" with `.specify/extensions/story/scripts/accept.sh N`.
  The acceptance is offered after the first review round, when that check 2 is the only blocking item, and the
  implementer never runs it. The landing pass folds those phases citing the acceptance (analysis Q5 (a)).

These edits change how tdd-check results are counted and recorded. They change no test, file list, name map, matcher,
exclusion, evidence step or per-phase hygiene criterion. Repository check: `accept.sh` takes a phase number, requires
a review round of that phase to exist (`round > 0`) and takes the operator id from `STUDIO_OPERATOR` or `git config
studio.operator`. That matches "after the first review round" and "never by the implementer". Each row below was
re-read against the current text.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CI-PERF-1-002 | resolved | 436145d did not touch phase 3. The scaffold commit still adds the `index.js` import before the red commit. plan phase 3 acceptance is still "`pnpm test:scripts` output names the crate-names tests", failing on red and passing on green. quickstart §5 still greps for `crate-names`. |
| PLAN-CI-PERF-1-003 | resolved | Unchanged: R4, R5 and the source tree say both new modules import Node built-ins only. plan Risks still names the hygiene job with no `node_modules`, and quickstart §5 runs the hygiene commands as CI does. The precondition 4 note on the offline install in story worktrees is unchanged in substance. |
| PLAN-CI-PERF-1-006 | resolved | Unchanged: quickstart §5 and plan phase 4 record the proof with `gate-proof.mjs local --only hygiene` / `--only rust` (a throwaway worktree of HEAD). `leg` is described only as what CI runs. The 436145d edit to phase 4 is confined to the tdd-check acceptance sentence. |
| PLAN-CORRECTNESS-1-001 | resolved | R6 US2-4 (child-process re-exec test with `env_clear()`, an absolute PATH with no candidate, and the new-variable and old-variable-only cases, both red on base) is unchanged. plan phase 2 red and quickstart §4 still carry it. The phase 2 edit only names the uncoded `env!` error as the scaffold's check-2 red. |
| PLAN-CORRECTNESS-1-003 | resolved | Fork (b) still holds. plan precondition 3, the phases preamble (line 161), Constitution Check VII, R8 and quickstart §1 still allow implementation before triage 011. They judge each phase head by "no finding beyond the base operator-id findings and no `[old-crate-name]` finding", with full green before merge (SC-006). The new R8 sentences concern mission 014 only. |
| PLAN-CORRECTNESS-1-004 | resolved | Unchanged: R4 `EXCLUDED` item 4 covers only the anchored allow-list and test lines, and item 7 covers only the FR-012 leg object. The matcher cases plant a name elsewhere in those files. data-model agrees. |
| PLAN-CORRECTNESS-1-005 | resolved | Unchanged: R4 returns `{ rule: 'old-crate-name', file, line, message }` with the withheld message. R5, data-model "Finding" and contracts §2 print `FINDING [old-crate-name] <path>:<line>: <message>`. |
| PLAN-CORRECTNESS-1-006 | resolved | Fork (b) still holds. The spec (US4, SC-005) and contracts §1 are unchanged. plan phases 3 and 4 and quickstart §7 still define the substitutions, bounded reads and SIGTERM stop, and record the host line as not run until #20. |
| PLAN-CORRECTNESS-1-007 | resolved | data-model rows and the phase 2 assignment are unchanged. The scaffold, red and green order still rules out a vacuous `wait_no_fakes`, because tests that use the needle read `env!("CARGO_BIN_EXE_...")` and fail to compile until red. Amendment 4 now names that same uncoded `env!` error as the counted check-2 red, so it is consistent with the order. It is not a design change. |
| PLAN-DOCS-HYGIENE-1-001 | resolved | contracts §1 (the exact README note text) is unchanged. R4 still has the no-finding matcher case, and plan phase 3 still cites the text. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | Unchanged: Constitution Check VII, plan phase 4 and quickstart §8 run `redact-sandbox-paths.sh --in-place` over every evidence file before commit. The evidence commit's acceptance is a hygiene run with no new finding. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | Unchanged: plan phase 3 adds the docs/hygiene.md `old-crate-name` entry, makes the docs/ci.md hygiene row name the check and records the docs/ci.md rename as a no-op. |
| PLAN-FRESH-1-002 | resolved | The phase 4 red commit is still there: hygiene.test.mjs appends the new pattern and covers index 18, and the green appends the leg at the end of `plant.json`. The source tree lists hygiene.test.mjs. 436145d only says how the operator's check-2 acceptance is recorded (gate "phase 4", `accept.sh 4`). The red commit is kept, so the fix is not undone. |
| PLAN-FRESH-1-006 | resolved | Unchanged: R4 mask (b) has no letter or digit before `the` or after `mission`, with negative cases for the plural and for a letter before `the`. |
| PLAN-FRONTEND-1-001 | resolved | Unchanged: R5 and contracts §2 run the check in default mode only, over `listFiles(root)`. It is never in `scanFiles`/`scanText`, `DEFAULT_STATIC`, `--storybook-static` or `--scan-dir`, and never over `--record` files. The runner tests are as in verify-2. |
| PLAN-RUST-HOST-1-003 | resolved | Unchanged: R6 US2-2 uses old-header values that differ from the route default, plus a positive control with the new header. plan phase 2 and quickstart §4 carry it. |
| PLAN-SECURITY-1-001 | resolved | Unchanged: R4 mask (a) matches the record path alone, or followed by `/` and segments that are not `..`, ending at a non-path character. There are negative cases for `-`, `_`, `.` and `..`. |
| PLAN-SECURITY-1-003 | resolved | Fork (a) still holds. contracts §1 ("ignored: discovery goes on to the PATH search", with the README note), the data-model state rule, and the plan source tree and phase 2 `discovery.rs` module doc are unchanged. |
| PLAN-SECURITY-1-005 | resolved | Unchanged: R4 uses `\r?\n` in the group A/C separator and in mask (b), with CRLF matcher cases. |

Counts: 19 confirmed findings, 19 resolved, 0 unresolved.
