---
analyzed_at: 2026-12-21T21:24:14Z
input_digest: sha256:e8b1ee0ab2d703b7ca7e490056dd87d9dca6f3e183fc2f1578236b3801af666d
critical: 0
high: 2
medium: 1
low: 0
coverage: 100
---

## Specification Analysis Report

Feature `specs/005-rust-crate-rename` at `685d192` (branch `claude/w1-design-rust-005-rename`). This is a re-run after
the previous report (at `fa5ddea`, findings X1–X4, P1–P5, C1–C3, L1–L3) was addressed in 685d192 with the
operator's answers Q1 (mission 014's scope amended; plan precondition 4), Q2 (phase 1 check 2 accepted at the phase-1
review) and Q3 (a) (phase 4 keeps its red commit; check 2 accepted as structural). Operator-accepted check-2 results
are not findings.

Inputs: spec.md, plan.md, research.md R1–R8, data-model.md, contracts/names.md, quickstart.md, tasks.md and the
constitution. The new text was checked against the story tooling on this branch
(`.specify/extensions/story/{story-config.yml,scripts/common.sh,verdict.sh,units.sh,accept.sh}`), the squad evidence
script (`.specify/extensions/squad/scripts/evidence.mjs`, `status.sh`), the flow skill (`.claude/skills/ocelle-run`),
`tooling/speckit/governance/bounds.json`, `scripts/check-hygiene.mjs` and `scripts/hygiene/index.js`, and against
mission 014's design at the head of `origin/claude/tooling-story-test-suites` (9ad148b: plan.md D12,
contracts/exit-mapping.md "Rust compile-red on base", contracts/story-suites.md). Two probes were run outside the
repository. (1) `check-hygiene.mjs --root <temporary git repository>` in default mode, with `yaml` from the locked
fetch, exits 1 with three findings and does not throw, so T040's default-mode case can be built. (2) `rustc
--error-format=json` on `env!("CARGO_BIN_EXE_<missing>")` reports `"code": null` (see I1).

No `hooks.before_analyze` or `hooks.after_analyze` entries exist in `.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | tasks.md:73 (TDD layout phase 2), tasks.md:88 (T002 ii), tasks.md:148 (T020), tasks.md:192 (T032); plan.md:62-64 (precondition 4 ii), plan.md:77 (VIII row), plan.md:170-173; 014 plan.md D12 and contracts/exit-mapping.md at 9ad148b | Phase 2's check-2 red is meant to be the base build failure, counted red under "mission 014's compile-red rule". The failure is `env!("CARGO_BIN_EXE_studio-…")` with the `[[bin]]` not yet renamed on base, and rustc gives it no error code (`"code": null`, "environment variable … not defined at compile time"). 014's rule, the only cargo compile-red rule designed (D12), counts a base build failure as red only when every error code is one of E0425, E0412, E0433, E0599 or E0432. An error with no code goes into `unattributed`, and a non-zero `unattributed` keeps the result at 2. So under 014 as designed, phase 2's tdd-check fails on check 2, and T032 expects `pass`. Q1 amended only the Node half (`ERR_MODULE_NOT_FOUND`). Plan precondition 4 (ii) and T002 (ii) say "a cargo build failure" in general. A 014 test case with E0425 would satisfy T002 literally, so T002 would pass and the failure would only show at phase 2. T002 also reads `tooling/speckit/test/tdd-check.test.mjs`. 014 puts the rule in `story-suites.mjs` (`compileRed`), with fixtures in its story-flow tests, so the confirming test case may be in another file. | Operator question before the tasks gate. Either (a) amend 014's scope so that an `env!` error for an undefined `CARGO_BIN_EXE_<name>` counts as red under the same conditions: primary span in an overlaid `crates/*/tests/**` file, `<name>` a `[[bin]]` the scaffold adds, and scaffold run exit 1. Or (b) accept phase 2's check 2 like phase 1's and phase 4's. Then make plan precondition 4 (ii) and T002 (ii) name this exact case, checked by code and by a test case wherever 014 keeps it, and correct the TDD layout row and T032 to match the answer. |
| X5 | Constitution Alignment | HIGH | approvals.md:8 (plan gate at 001265b, recorded 47aead3); tasks.md:12; plan.md:80-83; 685d192 (plan.md, research.md, data-model.md, contracts/names.md, quickstart.md changed); `.specify/extensions/squad/scripts/status.sh --final` | The design artifacts changed after the plan gate. 685d192 is the only commit since 001265b that touches them. `status.sh --final` now fails with "verify-1.md is stale: the design artifacts changed after it". Because verify-1 is stale, its 19 confirmed findings are counted unresolved. The flow's resume rule ("stale or invalid evidence means a new review, not approval") would read the plan step as incomplete. tasks.md:12 still cites "plan gate approved at 47aead3" for a plan.md that was not the one approved. Approving a plan is the operator's (IX). The content changes carry out the operator's answers Q1–Q3 and the text alignments P1–P5, so nothing conflicts yet. They are recorded in tasks.md "Notes" and plan.md:80-83 without a date or the operator's id. | Before the tasks gate: the operator re-records the plan gate on the current head (`record-gate.sh plan approve`, its note naming the analysis answers Q1–Q3 and, once settled, I1), after a squad verify pass bound to the current design digest makes `status.sh --final` exit 0, or after an operator acceptance of the stale verify. Then update tasks.md:12 to cite the new gate record. If implementation started on the stale gate, this would become a CRITICAL conflict with IX. |
| U1 | Underspecification | MEDIUM | tasks.md:72, :75 (TDD layout), tasks.md:131 (T018), tasks.md:369 (T061), tasks.md:485-498 (Notes); `.specify/extensions/story/scripts/verdict.sh:43`, `units.sh:33-36`, `accept.sh`; `.claude/skills/ocelle-run/SKILL.md` §4 steps 2 and 4.4; bounds.json `review_rounds_per_batch: 3` | The artifacts say the check-2 result is "accepted by the operator at the phase-1 (phase-4) review", but the flow cannot record it there. `verdict.sh` marks a review `approved` with `tdd_check: fail` as invalid. So the phase-4 review (and the phase-1 review if the anchor test does not make check 2 red) cannot be approved. The only route is `accept.sh N` at gate "phase N", which the flow offers only "after a batch without approval": up to three review rounds, each followed by a "fix phase N" delegation that has nothing to fix. The optional fold also requires `tdd-check.sh N` to report `pass` on the folded SHAs (§4 step 4.4), so these phases cannot be folded. Nothing tells the reviewer, the orchestrator or the implementer this. | Say in tasks.md "Notes" and T018/T061 how it is recorded. The reviewer reports `tdd_check: fail` and judges everything else. The round cannot be `approved`. The operator accepts the phase with `.specify/extensions/story/scripts/accept.sh N` at gate "phase N" (`operator-accepted.md`, `accepted_by: human:<id>`), and `units.sh` then requires only `tdd-check.json`. Phases 1 and 4 are not folded unless tdd-check passes. Ask the operator whether gate "phase N" may be offered after the first round when the accepted check-2 result is the only open problem, instead of after a full batch. |

### Previous findings

| Previous | Was | Status at 685d192 | Where it was resolved |
|----------|-----|-------------------|-----------------------|
| X1 | high | Resolved by Q1 (plants under the Node suite; locked install in story worktrees) and precondition 4. T005 now measures `story_run_tests_at` with setup on `BASE`. | plan.md:60-66; tasks.md:64-68, :88, :91 |
| X2 | high | Resolved for the Node case (Q1 ii; T002 checks both cases). The cargo half carries a new gap: see I1. | plan.md:62-64; tasks.md:88 |
| X3 | high | Resolved by Q2 (operator-accepted; T018 quotes tdd-check verbatim, never as passed). The recording mechanics are in U1. | plan.md:77, :166-169; tasks.md:72, :131, :491-494 |
| X4 | high | Resolved by Q3 (a): the red is kept in `hygiene.test.mjs`, recorded by `red.sh` under 014, and check 2 is accepted as structural with no `tdd-exempt.md`. The VIII row agrees. | plan.md:77, :220-225; tasks.md:75, :331-332, :369, :495-498 |
| P1 | medium | Resolved: the `index.js` import is in the phase-3 scaffold. | plan.md:137, :197-200; research.md:139-144; tasks.md:212 |
| P2 | medium | Resolved: the consistency rule is restated and phase 2 has three steps. | data-model.md:46-52; plan.md:170-173, :190-193 |
| P3 | medium | Resolved: the `--scan-dir` and record wording and gate-proof's runner form. | research.md:128-137, :144-147; contracts/names.md:38-43 |
| P4 | medium | Resolved: plan phase 2 and the source tree now list every file the tasks touch. tasks.md:18-19 refers to both. | plan.md:107-130, :170-189 |
| P5 | medium | Resolved: precondition 4, the scaffolds in the Phases preamble and the VIII row. | plan.md:60-66, :77, :153-156 |
| C1 | medium | Resolved: T040 adds a default-mode runner case, red on the scaffold. Probe (1) shows the runner runs on a minimal temporary repository. | tasks.md:257; plan.md:204-206; research.md:144-148 |
| C2 | medium | Resolved: named in plan phase 2 and T032 for the phase-2 review. | plan.md:193-195; tasks.md:193, :499-501 |
| C3 | medium | Resolved: T063 runs the full hygiene gate on the merged head. | tasks.md:379 |
| L1 | low | Resolved: Node test counts are in T057 and quickstart §3. | tasks.md:351; quickstart.md:35-38 |
| L2 | low | Resolved: line numbers are hints. | tasks.md:51-52 |
| L3 | low | Resolved: T004 writes outside the checkout, then creates `evidence/` and copies the file in. | tasks.md:90 |

No other new inconsistency was found in the 685d192 changes. The scaffold and red ordering of phases 2 and 3 matches
`red.sh` (`story_non_test_changes`) and `test_pathspec`. `void import('./crate-names.test.mjs')` matches the form used in
`scripts/hygiene/index.js`. The phase-3 check-2 overlay also carries T046's comment-only edits under
`crates/studio-*/tests/**`, which pass on base and do not affect the counted Node red. quickstart, research R5 and R8,
and contracts/names.md §2 agree with plan.md and tasks.md.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T008, T010, T016 | |
| FR-002 | Yes | T008, T011, T012, T013 | |
| FR-003 | Yes | T020, T021, T022, T028 | binary names in the phase-2 scaffold; its check-2 red depends on I1 |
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

**Constitution Alignment Issues:** no conflict with a MUST at this commit. X5 is an IX matter: the plan the operator
approved is not the plan as it stands, and the plan step's squad evidence is stale. It becomes a conflict only if
implementation starts before the operator re-approves. The two operator-accepted check-2 results (Q2, Q3) are not
findings. U1 is about how they are recorded with the operator's id (VIII).

**Unmapped Tasks:** none. T001–T006 and T062–T063 are preconditions and landing tasks with no story, by design.

**Metrics:**

- Total Requirements: 20 (14 FR, 6 SC)
- Total Tasks: 63
- Coverage: 100% (20 of 20 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL finding. All fifteen previous findings are resolved. Two new HIGH findings and one MEDIUM finding
  remain. Settle them before the tasks gate and `/speckit-implement`.
- Operator questions:
  1. Phase 2 (I1): should mission 014 count the `env!` "not defined at compile time" error for a `CARGO_BIN_EXE_*` the
     scaffold adds (rustc code null) as a compile-red on base, or does the operator accept phase 2's check 2 as with
     phases 1 and 4?
  2. Plan gate (X5): re-record the plan gate on the current head, after a squad verify pass bound to the current
     design digest or an operator acceptance of the stale verify-1?
  3. Phase acceptance (U1): may gate "phase N" be offered after the first review round for phases 1 and 4 when the
     accepted check-2 result is the only open problem?
- Text to change once answered (the orchestrator routes it to the plan author; every edit changes the tasks digest, so
  the analysis runs again): plan.md precondition 4 (ii) and the VIII row and phase 2 (I1); tasks.md TDD layout row 2,
  T002 (ii), T032 (I1), tasks.md:12 (X5), "Notes", T018 and T061 (U1).
