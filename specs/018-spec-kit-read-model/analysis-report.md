---
analyzed_at: 2027-01-01T00:01:12Z
input_digest: sha256:8170f47ad15e66fc37b15a86e06187785f3332470e551d996920afec9f829412
critical: 0
high: 0
medium: 3
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/018-spec-kit-read-model`, analysis 6, at `7a46472`. The only change since analysis 5 (`22a90f9`) is
`7a46472`, which edits tasks.md (T015a **Red evidence**, **Doc** and commit steps) and plan.md (L223 change-coverage
row, L255-259 phase-1 "Docs made untrue here"). spec.md, research.md, data-model.md, contracts/ and quickstart.md have
not changed since analysis 5. All of them were loaded again, along with approvals.md and the constitution. The
following were also read: README.md:L530 and L673-676, `scripts/terminology.mjs` (scope at L34-62; the CLI scan still
exits 1 at HEAD), package.json's `hygiene`, `test:scripts` and `test:terminology`,
`.specify/extensions/story/scripts/tdd-check.sh` (L150-170: final tests on base and on scaffold) and
docs/development-workflow.md:L194 (squash merge). No `before_analyze` or `after_analyze` hook is registered in
`.specify/extensions.yml`.

**Analysis 5 findings, checked against the current artifacts:**

- **U12:** resolved. T015a's red command is now `node --test scripts/terminology.test.mjs` (tasks.md:L222-230). It
  explains why `pnpm test:terminology` cannot serve as the red command, and it points the phase-1 review at the per-test
  lines of `reviews/phase-1/check-final-tests-on-base.log`, not at tdd-check's overall status. That holds:
  `tdd-check.sh` runs every test file the phase changed (`story_test_changes`, L150) at the base and at the scaffold,
  and T015a changes `scripts/terminology.test.mjs`. At the scaffold the new cases also fail, because the export does
  not exist there, so the "final tests on scaffold" check (L168) gets a red run as well.
- **I13:** resolved. T015a's **Doc** step (tasks.md:L245-247) names the "Known limits" `terminology` bullet
  (README.md:L673-676, line numbers correct) and asks for the same full scope and R18 exception. plan.md:L255-259 and
  the L223 change-coverage row name both README passages, and the commit step (tasks.md:L251-252) includes the bullet.
- **CA1:** unchanged, pending the re-approval gate. approvals.md still ends at the drift-main row (L12).
- **C12, U9:** unchanged. The operator deferred them to phase 3's opening commit (approvals.md:L11).
- **I5, U10:** unchanged (LOW).

Two new LOW findings: I14 (stale entry range in the plan's documentation tree) and A1 (SC-006's "every commit"
wording).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| CA1 | Constitution | MEDIUM | research.md:L570-587 (R18 Exception record, L586-587 Approval); plan.md:L125-130; approvals.md:L5-12; constitution.md § Governance, VIII, IX | **Pending the re-approval gate** (unchanged since analysis 5). R18's scope, rationale and sunset are complete. The operator's approval of the C-009 exception still has no approvals.md row with the operator's id (VIII), and IX requires explicit operator approval to relax a quality standard. No task or landing step yet checks that the PR description repeats the R18 block, which § Governance requires ("recorded in the pull request"). | At the re-approval gate, the operator records the C-009 option-A decision with `record-gate.sh`, with a note naming R18 and its sunset. At landing, the PR description repeats R18's Exception record. CA1 closes when the approvals.md row exists. |
| C12 | Coverage | MEDIUM | tasks.md:L390-399 (T031), L400-407 (T032), L477-490 (T041); research.md R11; spec.md FR-015, FR-015a; contracts/client-port.md:L228; approvals.md:L11 | Unchanged since analysis 3; the operator deferred it to phase 3's opening commit. The truncated `DocumentContent` must mirror a raw file larger than 262144 bytes (FR-015a). No task creates that file, and FR-015 allows hand edits only for situations that stock output cannot produce. | Before T031, name the situation, the raw file and the recorded hand edit that grows it past the cap. Name the same file in T032 and in PROVENANCE.md. |
| U9 | Underspecification | MEDIUM | tasks.md:L390-399 (T031: "the fixed arguments R11 lists", "the hand edits R11 allows"); research.md R11; spec.md FR-015, SC-005; quickstart.md § 4; approvals.md:L11 | Unchanged since analysis 3; deferred to phase 3's opening commit. R11 does not list the fixed arguments or give a closed list of permitted hand edits. | A per-situation table in R11 or T031, written before T031 runs. |
| I5 | Inconsistency | LOW | spec.md:L301-305 (Key Entities); data-model.md:L95; contracts/stage-derivation.md:L13-18 | Open since analysis 1. The spec's Document kinds omit `quickstart`, and its Evidence kinds omit `section-present`. | Align them at the next spec edit. |
| U10 | Underspecification | LOW | data-model.md:L91-109, L214-229; tasks.md:L400-407 (T032) | Open since analysis 3. No coherence rule ties `DocumentRef.size` to `DocumentContent.size` for the same file. | Add a coherence rule with a red case, or state why the sizes may differ. |
| I14 | Inconsistency | LOW | plan.md:L140 (`research.md # R1–R17`), L198 (`README.md # contracts/fixtures/ contents; mission-shell layout row`); research.md:L530 (R18); tasks.md:L11 ("R1 to R18"); plan.md:L223 | New. The plan's documentation tree still gives research.md as R1-R17, but R18 exists and tasks.md cites R1 to R18. The source tree's `README.md` comment lists only the fixtures and layout passages, not the `Gate: hygiene` row and the "Known limits" bullet that L223 and T015a now change. Nothing depends on these comments. | At the next plan edit, change L140 to R1-R18 and add the two terminology passages to the L198 comment. |
| A1 | Ambiguity | LOW | spec.md:L336-337 (SC-006: "on every commit of this mission"); constitution.md VII ("every commit that lands"); docs/development-workflow.md:L194 (squash merge); tasks.md:L222-230 (T015a red commit); README.md:L530 | New. Under the README's `Gate: hygiene` definition, which runs `pnpm test:scripts` and `pnpm test:terminology`, SC-006 read literally is already false. The phase-1 green commit `562da16` carries the 44 terminology findings (the scan still exits 1 at HEAD), and T015a's tests-only commit fails `scripts/terminology.test.mjs` by design (VIII). The constitution's wording ("every commit that lands") is met because the operator squash-merges. SC-006 says "every commit of this mission", which is stricter, and no task asserts it. | At the next spec edit, reword SC-006 to "every commit that lands (the squash commit) and every phase's final commit", or similar. T016, T023, T038 and T051 already check the phase ends. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 versioned-schema | Yes | T002, T008, T010 | phase 1 done |
| FR-002 seven-resources-and-stream | Yes | T008, T002 | phase 1 done |
| FR-003 derived-stage-with-evidence | Yes | T004, T008, T011 | |
| FR-003a derivation-table-normative | Yes | T004, T009, T011, T015, T027, T035 | |
| FR-004 unknown-representable | Yes | T004, T008 | |
| FR-005 rust-expressible-constructs | Yes | T003, T011, T015 | |
| FR-005a rust-structs-round-trip | Yes | T017, T018, T021, T022, T029 | relies on T015a (R18) |
| FR-006 version-rules | Yes | T002, T008, T009, T042 | |
| FR-007 gates-cover-schema | Yes | T002, T010, T012, T013, T015 | |
| FR-008 separate-from-vendored-checks | Yes | T006, T013, T016 | |
| FR-009 fail-on-not-run-or-zero | Yes | T002, T006, T012, T028 | |
| FR-010 client-port-decision | Yes | T046 | ADR 0001 accepted |
| FR-011 port-coverage-test | Yes | T040, T045, T050 | |
| FR-012 stub-serves-and-scripts | Yes | T041, T047, T032 | C12 |
| FR-012a typed-failures-hold-break | Yes | T041, T042, T047 | |
| FR-013 no-io | Yes | T046, T047, T051 | |
| FR-014 existing-consumers-unchanged | Yes | T043, T048, T051 | |
| FR-015 generated-corpus-provenance | Yes | T031, T033, T038 | U9 |
| FR-015a hand-authored-json | Yes | T028, T032, T033 | C12 |
| FR-016 scrub-and-hygiene | Yes | T031, T038 | |
| FR-017 no-copy-check | Yes | T025, T034, T037 | |
| FR-018 corpus-situations | Yes | T028, T031, T032 | |
| FR-019 raw-trees-not-parsed | Yes | T026, T034 | |
| FR-020 out-of-scope | Yes | T019, T021, phase reviews | |
| SC-001 one-schema-all-validated | Yes | T002, T008, T012 | |
| SC-002 stub-exercises-all | Yes | T041, T042 | |
| SC-003 seeded-mutation-caught | Yes | T040 | 2 of 2; re-approved (approvals.md:L9-10) |
| SC-004 stages-have-evidence | Yes | T004, T011, T027, T035 | |
| SC-005 provenance-reproduces | Yes | T033, T038 | manual by design (R11); U9 |
| SC-006 hygiene-no-io-every-commit | Yes | T016, T023, T038, T051 | each phase check runs the CI hygiene gate's script and terminology suites; A1 on the "every commit" wording |
| SC-007 rust-round-trip-all | Yes | T018, T029 | |

**Constrained-Field Coverage:**

data-model.md has not changed since analysis 3. `7a46472` touched only T015a (tasks.md) and plan.md's README rows,
and neither states or cites a field constraint. Every canonical field in data-model.md (`Project.*`,
`KnownString.value`, `UnknownValue.reason`, `FeatureSummary.*`, `Stage.*`, `Evidence`, `DocumentRef.*`,
`DocumentContent.*`, `Tasks.*`, `TaskGroup.*`, `Task.*`, `UnknownEntry.*`, `ChecklistSummary.*`, `WorkflowRun.*`,
`ChangeEvent.*`, `ResourceRef.*`, `NotFound.*`, `schemaVersion`) is still cited with its `Entity.field` by at least one
implementing task.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `DocumentContent.truncated`, `.size`, `.text` | data-model.md:L102-109 | T008 (tasks.md:L144-145), T032 (tasks.md:L403-405) | Cited; consistent with T002's cap (262144 UTF-8 bytes). U10 and C12 concern the fixture source, not the constraint. |
| `ChangeEvent.seq`, `.kind`; `ResourceRef.type` | data-model.md:L158-178 | T008, T021, T032 (tasks.md:L406-407) | Cited; consistent. |
| All other fields | data-model.md:L17-203 | T008, T021, T042 | Cited; no contradiction. |

No task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:**

- **CA1 (MEDIUM, pending the gate):** the operator-id record of the C-009 exception (VIII, IX) and its repetition in
  the PR description (§ Governance). R18's content is complete, and the design contradicts no MUST principle.
- VII: each phase check runs the full CI hygiene command. T015a now updates both README passages that describe the
  terminology scope (I13 resolved). SC-006's wording is stricter than VII's "every commit that lands" (A1, LOW).
- VIII: T015a's red command now runs the new cases (U12 resolved), and tdd-check's base and scaffold runs cover the
  changed test file.
- I, II, III, IX, X: unchanged since analysis 4.

**Unmapped Tasks:** none. T015a maps to constitution VII and R18 (tasks.md:L602).

**Metrics:**

- Total Requirements: 31 (24 FR, 7 SC)
- Total Tasks: 52 (T001-T051 and T015a; 15 done)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 1 (A1)
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There is no CRITICAL or HIGH finding. The tasks may go to the re-approval gate.
- At the re-approval gate (**CA1**): the operator records the C-009 option-A decision with
  `tooling/speckit/bin/record-gate.sh`, with a note naming R18. At landing, the PR description repeats R18's
  Exception record.
- Phase 1 can resume with T015a as written: red with `node --test scripts/terminology.test.mjs`, then the
  implementation and both README passages.
- Before T031 (phase 3's opening commit, as the operator ruled): **C12 and U9**.
- LOW: I5 and A1 at the next spec edit, I14 at the next plan edit, U10 (one coherence rule).
- Suggested commands:
  - the operator runs `tooling/speckit/bin/record-gate.sh` for CA1;
  - edit research.md (R11 table) and tasks.md (T031, T032) by hand for C12 and U9 before phase 3;
  - fold I5, A1 and I14 into the next `/speckit-specify` refinement and plan edit; they do not block.
