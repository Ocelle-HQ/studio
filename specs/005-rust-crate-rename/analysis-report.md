---
analyzed_at: 2026-12-21T21:31:50Z
input_digest: sha256:97c40dcd35c7b910888132887512df1a1adfda986d8c7ef19e23e8bb83c838c5
critical: 0
high: 0
medium: 1
low: 1
coverage: 100
---

## Specification Analysis Report

Feature `specs/005-rust-crate-rename` at `d25f4bf` (branch `claude/w1-design-rust-005-rename`). This is a re-run after
the previous report (at `8b206fe`, findings I1, X5 and U1). Two commits have landed since then. 996cec7 is the squad's
verify-2, and `status.sh --final` now exits 0 (`verify: 2`, `fresh: true`, `unresolved: 0`). d25f4bf adds the
operator's answers to tasks.md. Q4 (a) is mission 014 amendment 4: the uncoded rustc error from
`env!("CARGO_BIN_EXE_<bin>")` counts as compile-red when the phase adds that binary (T002 (iii)). Q5 (a) has the
operator accept phase 1's and phase 4's check 2 with `accept.sh N` at gate "phase N", offered after the first review
round, and the landing pass folds those phases citing the acceptance. Check failures the operator has accepted (phase 1
and phase 4 check 2) are not findings.

Inputs: spec.md, plan.md, research.md R1–R8, data-model.md, contracts/names.md, quickstart.md, tasks.md and the
constitution. Since 8b206fe only tasks.md changed among the analysed files. spec.md, plan.md and the other design
artifacts are byte-identical to the previous run. The new tasks text was checked against the story tooling on this
branch: `.specify/extensions/story/scripts/{accept.sh,units.sh,verdict.sh}`, `tooling/speckit/bin/fold-history.sh`,
the flow skills `.claude/skills/ocelle-run/SKILL.md` (§4) and `.claude/skills/ocelle-land/SKILL.md` (steps 1 and 7),
`tooling/speckit/governance/bounds.json` and the squad `status.sh --final`.

`.specify/extensions.yml` has no `hooks.before_analyze` or `hooks.after_analyze` entries.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I2 | Inconsistency | MEDIUM | plan.md:60-66 (precondition 4), plan.md:77 (VIII row), plan.md:80-83 (re-check note), plan.md:166-169 (phase 1), plan.md:170-173 (phase 2), plan.md:224-225 (phase 4), plan.md:240-242 (Risks); quickstart.md:12-14; research.md R8 (:218); tasks.md:8-10 (Input "Q1–Q3"); against tasks.md:66-70, :76, :91 (T002 iii), :95 (T006), :195 (T032), :501-509 (Notes Q4, Q5) | d25f4bf applied Q4 and Q5 only to tasks.md. plan.md still gives precondition 4 as Q1's two parts and stops "if 014 lands without either part". T002 now requires a third part (amendment 4) and stops without it. Plan phase 2 and the VIII row cite "mission 014's compile-red rule (precondition 4)" with no mention of the uncoded `env!` case. Plan phases 1 and 4, the VIII row and the re-check note still say the operator accepts check 2 "at the phase review", the path U1 showed the flow cannot record. The tasks now say gate "phase N" via `accept.sh N`. The Risks entry does not list amendment 4. quickstart.md:12-14 and research R8 repeat the Q1-only scope. tasks.md's Input line still names "Q1–Q3". Execution is protected because T002 is stricter than the plan and stops. The gap is that the plan the operator is about to re-approve (X5) would not record Q4 and Q5. | Before the plan gate is re-recorded, add amendment 4 to plan precondition 4 as part (iii) and to its stop sentence ("any of the three parts"). Change the phase 1, phase 4, VIII row and re-check wording to gate "phase N" via `accept.sh N` (Q5 (a)). Add amendment 4 to the Risks entry. Align quickstart §1 and research R8. Change tasks.md:10 to "Q1–Q5". Then re-record the plan gate on the resulting head. |
| U2 | Underspecification | LOW | tasks.md:78 (row 4), :82, :95 (T006), :372 (T061), :505-509 (Notes Q5); `.claude/skills/ocelle-run/SKILL.md` §4 steps 2 and 4; `.claude/skills/ocelle-land/SKILL.md` step 7; `tooling/speckit/bin/fold-history.sh:47-53` | "The landing pass folds phases 1 and 4" does not match the fold tooling for phase 1. ocelle-land step 7 folds from "the latest remap commit or PR base". If the optional per-phase fold (ocelle-run §4 step 4) runs for phase 2 or phase 3, the latest remap commit comes after phase 1's commits, so the landing fold cannot reach phase 1. Phase 1 then stays unfolded (harmless: folding is optional). The landing step's proof, `tdd-check.sh N` for every phase, will report phases 1 and 4 as failed. That result is the accepted one and is not a finding, but neither skill says what to do with it. Q5's early gate (after round 1, not after a batch as in ocelle-run §4 step 2) is also recorded only in tasks.md, so the orchestrator has to read the Notes to apply it. | Either say in tasks.md "Notes" (Q5) that phases 2 and 3 are not folded per phase when phase 1 is to be folded at landing, or that the landing fold for this mission starts from phase 1's `base.sha` (BASE, the T003 merge commit, which `fold-history.sh` accepts as the range base because the merge itself is outside the range). Otherwise drop the claim for phase 1. Say that the landing proof's failed check 2 for phases 1 and 4 is reported verbatim with a citation of `reviews/phase-N/operator-accepted.md`. No change to the flow skills is needed for this mission. |

### Previous findings

| Previous | Was | Status at d25f4bf | Where |
|----------|-----|-------------------|-------|
| I1 | high | Resolved in tasks by Q4 (a). Mission 014 amendment 4 counts the uncoded `env!("CARGO_BIN_EXE_<bin>")` error as compile-red when the phase adds that binary, under the scaffold condition. T002 (iii) confirms it by code and by a test case and stops without it. TDD layout row 2 cites it. T032 expects `pass` only with it in place, and otherwise reports verbatim and stops. Notes record Q4. T002 still names `tooling/speckit/test/tdd-check.test.mjs` and asks for "a test case", so a case kept in another 014 test file still satisfies it in substance. The plan text was not updated (see I2). | tasks.md:66-70, :76, :91, :195, :501-504 |
| X5 | high | Resolved once the operator re-records the plan gate at or after this head (d25f4bf) or at a later head that carries the I2 plan edits. Done in that order, the I2 edits are inside the approved plan. Verify-2 (996cec7) makes the squad evidence fresh: `status.sh --final` exits 0 with `fresh: true` and `unresolved: 0`. approvals.md still holds only the plan approval at 001265b, and tasks.md:12 still cites "plan gate approved at 47aead3". After the re-record, tasks.md:12 must cite the new record, which changes the tasks digest and needs a new analysis run. | approvals.md:8; tasks.md:12; reviews/plan/round-1/verify-2.md |
| U1 | medium | Resolved in tasks by Q5 (a). Acceptance happens at gate "phase N" through `accept.sh N`, run by the operator (it needs the operator id, and the implementer never runs it). The gate is offered after the first review round when the accepted check 2 is the only blocking item. This matches the tooling: `accept.sh` needs at least one review round, records `operator-accepted.md` for the latest round with `accepted_by: human:<id>`, and `units.sh` then needs only `tdd-check.json` and an intact review history. The per-phase fold, which needs `pass`, is replaced by the landing fold (see U2 for phase 1). Plan wording left over: I2. | tasks.md:75, :78, :95, :134, :372, :505-509 |

Nothing else new was found in d25f4bf. Q5's early offer of gate "phase N" is an operator decision under IX ("a phase
accepted without approval" is the operator's). It does not conflict with the constitution, and the acceptance is
recorded with the operator's id (VIII). The acceptance covers only the latest round (`units.sh`), so a fix round
after it would need a fresh review or acceptance. The tasks already say a phase is accepted only when check 2 is the
only blocking item.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T008, T010, T016 | |
| FR-002 | Yes | T008, T011, T012, T013 | |
| FR-003 | Yes | T020, T021, T022, T028 | binary names in the phase-2 scaffold; check-2 red under amendment 4 (T002 iii) |
| FR-004 | Yes | T021, T025, T029 | |
| FR-005 | Yes | T022, T023, T027 | |
| FR-006 | Yes | T022, T024, T027 | |
| FR-006a | Yes | T021, T022, T030 | thread name guarded from phase 3 by the tree test (T032 note) |
| FR-007 | Yes | Rules; T026, T032, T057 | |
| FR-008 | Yes | T014, T015, T056 | |
| FR-009 | Yes | T045, T046, T047, T048 | |
| FR-010 | Yes | T038, T043, T050 | |
| FR-011 | Yes | T037, T045 | |
| FR-012 | Yes | T035–T044, T049, T055, T056 | wiring red-first through T040's default-mode case |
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

**Constitution Alignment Issues:** none at this commit. The plan step's squad evidence is fresh again. The only
open IX item is the plan gate re-record, which the operator handles after this analysis (X5). Implementation must not
start before that re-record. The operator-accepted check-2 results (Q2, Q3, Q5) are not findings, and Q5 records
them with the operator's id through `accept.sh` (VIII).

**Unmapped Tasks:** none. T001–T006 and T062–T063 are preconditions and landing tasks with no story, by design.

**Metrics:**

- Total Requirements: 20 (14 FR, 6 SC)
- Total Tasks: 63
- Coverage: 100% (20 of 20 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL or HIGH finding. I1 and U1 are resolved. X5 is resolved once the plan gate is re-recorded at or after
  this head.
- Recommended order: (1) the plan author makes the I2 edits to plan.md, quickstart.md and research.md R8, plus the
  tasks.md Input line, and optionally the U2 note in tasks.md "Notes". (2) The operator re-records the plan gate
  (`tooling/speckit/bin/record-gate.sh plan approve`, its note naming Q1–Q5) on that head. (3) tasks.md:12 cites the
  new gate record. (4) The analysis runs again, because every edit changes the tasks digest. (5) The tasks gate.
- If the operator re-records the plan gate on d25f4bf without the I2 edits, the approved plan omits Q4 and Q5, and a
  later plan edit would make the gate stale again.
