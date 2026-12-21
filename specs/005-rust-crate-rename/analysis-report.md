---
analyzed_at: 2026-12-21T21:47:55Z
input_digest: sha256:706f17c058368db66e2460b6e795b04b4d5a623a6716dfc018025fc709c5bdc9
critical: 0
high: 0
medium: 1
low: 0
coverage: 100
---

## Specification Analysis Report

Feature `specs/005-rust-crate-rename` at `ab88b48` (branch `claude/w1-design-rust-005-rename`). This is a re-run after
the previous report (3133935, at d25f4bf: I2 medium, U2 low, X5 pending re-approval). Since then:

- 436145d carried the operator answers Q4 (a) and Q5 (a) into plan.md, research.md R8 and quickstart.md §1. It also
  added the landing-fold note to tasks.md (U2) and changed the tasks.md Input line to Q1–Q5.
- c961f5d is the squad's verify-3. `status.sh --final` exits 0 (`verify: 3`, `fresh: true`, `unresolved: 0`).
- 60ca6c8 records the plan gate re-approval (`human:MOES-Media`, HEAD c961f5d, note "re-approval after post-gate
  operator decisions Q1-Q5 and analysis fixes").
- ab88b48 makes tasks.md:12 cite that re-approval.

Check failures the operator has accepted (phase 1 and phase 4 check 2; Q2, Q3, Q5) are not findings.

Inputs: spec.md, plan.md, research.md R1–R8, data-model.md, contracts/names.md, quickstart.md, tasks.md and the
constitution. spec.md, data-model.md and contracts/names.md are byte-identical to the previous run. I checked the tasks
text against this story tooling:

- `.specify/extensions/story/scripts/{base.sh,accept.sh,tdd-check.sh,verdict.sh}`
- `tooling/speckit/bin/fold-history.sh` and `tooling/speckit/bin/record-gate.sh`
- `.claude/skills/ocelle-run/SKILL.md` §4 and `.claude/skills/ocelle-land/SKILL.md` §2 steps 2 and 7
- the squad `status.sh --final`

`.specify/extensions.yml` has no `hooks.before_analyze` or `hooks.after_analyze` entries.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I3 | Inconsistency | MEDIUM | tasks.md:381 (T062), :382 (T063), :384-391 (History fold note), :519-523 (Notes, U2); tasks.md:469 (T062 row); plan.md:175, :234; research.md:225; against `tooling/speckit/bin/fold-history.sh:48`, `:54` and `.claude/skills/ocelle-land/SKILL.md:72-73`, `:90-95` | The new U2 note promises a landing fold that reaches phase 1, with its range base at phase 1's `base.sha`. The tasks do not place that fold before T062's merge of `origin/main`. T062 is listed first in the landing gate ("Before landing … Merge `origin/main` into the branch"), and T063 then commits evidence on the merged head. If the fold runs after that merge, `fold-history.sh` refuses the range: line 48 rejects merge commits ("history has merge commits; fold before merging main"), and line 54 rejects commits that are already on main. ocelle-land orders this the other way: it checks the merge only with `git merge-tree` at step 2 and merges for real after the fold, at step 7. Nothing breaks if the order is wrong, because folding is optional and phases 1 and 4 would simply stay unfolded. But the plan and research statement "the landing pass folds phases 1 and 4" would not hold. The range itself is valid: phase 1's `base.sha` is BASE or a later commit (T007 runs after T003's merge), so the T003 merge commit falls outside the range. | In the tasks.md "History fold" note (and in Notes, U2), say that the landing fold runs before T062's merge, in ocelle-land step 7 order (fold, then `git merge --signoff origin/main`). T062's merge is that step-7 merge, and T063 runs on the merged head after the fold. Also say that no `main` merge happens between phases, so the range from phase 1's `base.sha` holds no merge commit. Add the fold as T062's prerequisite in the "Task prerequisites and paths" table, or in the T062 text. |

### Previous findings

| Previous | Was | Status at ab88b48 | Where |
|----------|-----|-------------------|-------|
| I2 | medium | **Resolved.** Plan precondition 4 now has part (iii), amendment 4: the uncoded `env!("CARGO_BIN_EXE_<bin>")` error counts as compile-red when the phase adds that binary, under the scaffold condition. Its stop sentence reads "any of the three parts". The VIII row, phase 2 and the post-analysis re-check cite amendment 4 (precondition 4 (ii) and (iii)). Phases 1 and 4, the VIII row and the re-check say acceptance happens at gate "phase N" via `accept.sh N`, offered after the first review round, and that the implementer never runs it. The Risks entry lists amendment 4 and phase 2's check 2. quickstart §1 lists all three parts and the stop. Research R8 states Q4 (a) and Q5 (a). The tasks.md Input line reads Q1–Q5. "phase review", "Q1–Q3" and "either part" no longer appear in any analysed file. | plan.md:60-69, :80, :84-87, :169-180, :232-234, :249-252; quickstart.md:13-18; research.md:218-225; tasks.md:10 |
| U2 | low | **Resolved as worded.** The tasks name the two ways the landing fold can reach phase 1: no per-phase fold for phases 2 and 3, or a landing range base at phase 1's `base.sha` instead of the latest remap commit. This matches ocelle-run §4 step 2 and `fold-history.sh`, which accepts any ancestor commit as the base. The tasks also say that phases 1 and 4 are not folded per phase, that the landing proof reports their check 2 verbatim and cites `reviews/phase-N/operator-accepted.md`, and that phases 2 and 3 must report `pass`. The note is silent on when the fold runs relative to T062's merge: see I3 (new). | tasks.md:384-391, :519-523 |
| X5 | high (pending) | **Resolved.** approvals.md:9 records the plan approval by `human:MOES-Media` at HEAD c961f5d (commit 60ca6c8). The note names Q1–Q5 and the analysis fixes. c961f5d carries 436145d's I2 edits and the fresh verify-3. plan.md, research.md, quickstart.md, data-model.md, contracts/names.md and spec.md are unchanged from c961f5d to ab88b48. Only approvals.md and tasks.md changed, so the approval covers the current plan. tasks.md:12 cites "re-approved at 60ca6c8", the recording commit, which follows the same convention as the earlier "47aead3". | approvals.md:9; tasks.md:12; reviews/plan/round-1/verify-3.md |

Nothing else new was found. The Q4/Q5 text in plan, research and quickstart matches tasks.md T002 (iii), T006, T032,
T061 and Notes Q4/Q5 word for word on every point that matters: the three parts, the stop, `accept.sh N` at gate
"phase N" after the first round, the operator id, and the verbatim reporting. No principle is relaxed beyond what the
operator accepted.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T008, T010, T016 | |
| FR-002 | Yes | T008, T011, T012, T013 | |
| FR-003 | Yes | T020, T021, T022, T028 | binary names in the phase-2 scaffold; check-2 red under amendment 4 (T002 iii) |
| FR-004 | Yes | T021, T025, T029 | |
| FR-005 | Yes | T022, T023, T027 | |
| FR-006 | Yes | T022, T024, T027 | |
| FR-006a | Yes | T021, T022, T030 | thread name guarded from phase 3 on by the tree test (T032 note) |
| FR-007 | Yes | Rules; T026, T032, T057 | |
| FR-008 | Yes | T014, T015, T056 | |
| FR-009 | Yes | T045, T046, T047, T048 | |
| FR-010 | Yes | T038, T043, T050 | |
| FR-011 | Yes | T037, T045 | |
| FR-012 | Yes | T035–T044, T049, T055, T056 | wired in red-first through T040's default-mode case |
| FR-013 | Yes | T037, T043, T045, T046 | |
| SC-001 | Yes | T041, T050, T060 | |
| SC-002 | Yes | T032, T057 | Rust and Node counts |
| SC-003 | Yes | T014, T015, T056 | |
| SC-004 | Yes | T050, T058 | |
| SC-005 | Yes | T045, T059 | |
| SC-006 | Yes | T063 | full gate on the merged head |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| Workspace member.package | data-model.md:5-14 | T008, T011 | consistent |
| Workspace member.path | data-model.md:5-14 | T008 | consistent |
| Workspace member.library | data-model.md:5-14 | T011 | consistent (T012 implements) |
| Checked name.group | data-model.md Checked name | T036, T043 | consistent (A, B, C) |
| Checked name.pattern | data-model.md Checked name | T036, T043 | consistent |
| Checked name.exception | data-model.md Checked name | T036, T043 | consistent |
| Finding.rule | data-model.md Finding | T039, T043 | consistent (`old-crate-name`) |
| Finding.file | data-model.md Finding | T039, T043 | consistent |
| Finding.line | data-model.md Finding | T039, T043 | consistent (1-based, line of `kitty`) |
| Finding.message | data-model.md Finding | T039, T043 | consistent (fixed withheld text) |
| Exclusion.scope | data-model.md Exclusion | T038, T043 | consistent (closed list of seven) |
| AllowedForm | data-model.md AllowedForm | T037, T043 | cited without a field name; consistent |
| Gate plant leg.target | data-model.md Gate plant leg | T054, T055 | consistent (index 18) |
| Gate plant leg.expectFailPattern | data-model.md Gate plant leg | T054, T055 | consistent |

**Constitution Alignment Issues:** none. The spec gate and the plan gate (re-approved at HEAD c961f5d) are recorded
with the operator's id, and the squad's plan evidence is fresh (verify-3). The operator-accepted check-2 results (Q2,
Q3, Q5) are recorded through `accept.sh` with the operator's id (VIII, IX) and are not findings. I3 does not touch the
constitution: folding is optional, and the evidence and acceptances stay intact whether or not the fold runs.

**Unmapped Tasks:** none. T001–T006 and T062–T063 are preconditions and landing tasks with no story, by design.

**Metrics:**

- Total Requirements: 20 (14 FR, 6 SC)
- Total Tasks: 63
- Coverage: 100% (20 of 20 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL or HIGH finding. I2, U2 and X5 are resolved. You may go to the tasks gate.
- I3 (medium) can be fixed now or at landing. Fixing it now means one tasks.md edit to the "History fold" note, the
  Notes U2 entry and T062's prerequisites, saying that the fold runs before T062's merge. That edit changes the tasks
  digest and needs another analysis run before the tasks gate. If it is left open, the landing pass must still run the
  fold before merging `main` (ocelle-land step 7). Otherwise `fold-history.sh` refuses the fold and phases 1 and 4
  stay unfolded, which does no harm.
- No plan change is needed. I3 is a task-ordering detail inside the approved plan's "the landing pass folds phases 1
  and 4", so fixing it does not make the plan gate stale.
