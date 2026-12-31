---
analyzed_at: 2026-12-31T23:58:21Z
input_digest: sha256:686d4c52d5c450eddc8c0188a3461989abe7bdb1bf1a4dbc67eaa2581421a606
critical: 0
high: 0
medium: 5
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/018-spec-kit-read-model`, analysis 5, at `453755f`. The only change since analysis 4 (`4e42d16`) is
`453755f`, which edits research.md (R18 "Exception record"), plan.md (row VII re-check, phase-1 "Docs made untrue
here") and tasks.md (T015a, T016, T023, T038, T051, traceability). spec.md, data-model.md, contracts/ and
quickstart.md have not changed since analysis 4. All of them were loaded again, along with approvals.md and the
constitution. The following were also read: `scripts/terminology.mjs` (CLI exit at L91),
`scripts/terminology.test.mjs:L9`, `package.json`'s `hygiene`, `test:scripts` and `test:terminology`, ci.yml:L78,
README.md:L530 and L673-676, docs/ci.md:L18, `.specify/extensions/story/scripts/red.sh`, `tdd-check.sh`,
`story-config.yml`, `tooling/speckit/bin/story-suites.mjs:L89-91` and `reviews/phase-1/{base.sha,red-commits}`. No
`before_analyze` or `after_analyze` hook is registered in `.specify/extensions.yml`.

**Analysis 4 findings, checked against the current artifacts:**

- **CA1 (was HIGH):** partly resolved. R18 now has an "Exception record" with scope, rationale, three sunset
  conditions, a review at mission 019's design, and a note that the PR description repeats the block
  (research.md:L570-587). The operator-id record is not yet in approvals.md (the last row is drift-main, L12). As
  the orchestrator directs, and as analysis 3 treated I8, that part is pending the re-approval gate, where
  `record-gate.sh` records it. CA1 stays open as MEDIUM until that row exists.
- **C13:** resolved. T016 (L249-257), T023 (L315-317), T038 (L421-425) and T051 (L529-536) now run
  `pnpm test:scripts && pnpm test:terminology` after `pnpm hygiene`, as ci.yml:L78 does. The claims hold:
  `crates/studio-core/src/lib.rs`, `packages/mission-shell/src/index.ts` and `src/testing.ts` are in the scan's scope
  and are not listed in R18.
- **U11:** mostly resolved. T015a reads the export through a namespace import, so the test file still links before
  the export exists. It also no longer calls `red.sh`, and it names the test-only commit. One new defect sits in the
  red step's command (U12).
- **I11:** resolved for README.md:L530. T015a's **Doc** step (tasks.md:L237-240) and plan.md:L255-257 name the row.
  A second README passage that describes the same scope is not listed (I13).
- **I12:** resolved. T015a and the traceability row (tasks.md:L595) map it to constitution VII and R18 only.
- **C12, U9:** unchanged. The operator deferred them to the start of phase 3 (approvals.md:L11).
- **I5, U10:** unchanged (LOW).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| CA1 | Constitution | MEDIUM | research.md:L570-587 (R18 Exception record, L586-587 Approval); plan.md:L125-130; approvals.md:L5-12; constitution.md § Governance, VIII, IX | **Pending the re-approval gate.** The sunset criteria now exist, so the § Governance content is complete. The operator's approval of the C-009 exception still has no approvals.md row with the operator's id (VIII), and IX requires explicit operator approval to relax a quality standard. R18 says `record-gate.sh` records it at the re-approval gate. No task or landing step yet checks that the PR description carries the R18 block, which § Governance requires ("recorded in the pull request"). | At the re-approval gate, the operator records the C-009 option-A decision with `record-gate.sh`. The note should name R18 and its sunset. At landing, the PR description repeats R18's Exception record. CA1 closes when the approvals.md row exists. |
| U12 | Underspecification | MEDIUM | tasks.md:L222-226 (T015a **Red evidence**); package.json:L38 (`test:terminology`: `node scripts/terminology.mjs && node --test scripts/terminology.test.mjs …`); scripts/terminology.mjs:L91; tdd-check.sh (step 2) | T015a requires the test-only commit to show, through `pnpm test:terminology`, the new cases failing on assertions. That cannot happen. At that commit the CLI scan still reports the 44 findings (checked at HEAD: exit 1, "304 file(s) scanned, 44 finding(s)"), so `&&` stops before `node --test` runs. The new cases never execute, and the only output shows the scan failing. The step's other source of evidence is weaker than its wording: tdd-check step 2 judges the exit of the whole run of the final tests on base. The phase-1 contract tests already fail there, so that exit does not show that the terminology cases are red. Only `check-final-tests-on-base.log` shows that, per test. | Name `node --test scripts/terminology.test.mjs` (or `pnpm test:scripts`) as the red command for the test commit, with the expected failing case names. Have the phase-1 review read the terminology cases' failures in `reviews/phase-1/check-final-tests-on-base.log`, and do not cite tdd-check's status as evidence for them. |
| I13 | Inconsistency | MEDIUM | README.md:L673-676 (`terminology` limits bullet: "in the source files of `packages/*/src` and in the mission `quickstart.md`"); tasks.md:L237-240 (T015a **Doc**: line 530 only); plan.md:L255-257 ("Docs made untrue here"), L223 (change-coverage row for `README.md`: "the `contracts/fixtures/` paragraph and table; the `packages/mission-shell` layout row") | README.md describes the terminology rule's scope twice. T015a and plan phase 1 fix only the `Gate: hygiene` row (L530). The "Known limits" bullet at L673-676 also leaves out the `crates/*` scope. After T015a it will not mention the R18 exception either, so it becomes untrue in the same way the row does. The plan's change-coverage row for `README.md` (L223) lists neither passage. | Add README.md:L673-676 to T015a's **Doc** step and to plan.md's phase-1 "Docs made untrue here" list. Name both the `Gate: hygiene` row and the terminology bullet in the L223 change-coverage row. |
| C12 | Coverage | MEDIUM | tasks.md:L383-392 (T031), L393-400 (T032), T041; research.md R11; spec.md FR-015, FR-015a; contracts/client-port.md:L228; approvals.md:L11 | Unchanged since analysis 3; the operator deferred it to the start of phase 3. The truncated `DocumentContent` must mirror a raw file larger than 262144 bytes (FR-015a). No task creates that file, and FR-015 allows hand edits only for situations that stock output cannot produce. | As in analysis 3. Before T031, name the situation, the raw file and the recorded hand edit that grows it past the cap. Name the same file in T032 and in PROVENANCE.md. |
| U9 | Underspecification | MEDIUM | tasks.md:L383-392 (T031: "the fixed arguments R11 lists", "the hand edits R11 allows"); research.md R11; spec.md FR-015, SC-005; quickstart.md § 4; approvals.md:L11 | Unchanged since analysis 3; deferred to the start of phase 3. R11 does not list the fixed arguments or give a closed list of permitted hand edits. | As in analysis 3: a per-situation table in R11 or T031, written before T031 runs. |
| I5 | Inconsistency | LOW | spec.md:L301-305 (Key Entities); data-model.md:L95; contracts/stage-derivation.md:L13-18 | Open since analysis 1. The spec's Document kinds omit `quickstart`, and its Evidence kinds omit `section-present`. | Align them at the next spec edit. |
| U10 | Underspecification | LOW | data-model.md:L91-109, L216-229; tasks.md:L393-400 (T032) | Open since analysis 3. No coherence rule ties `DocumentRef.size` to `DocumentContent.size` for the same file. | Add a coherence rule with a red case, or state why the sizes may differ. |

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
| SC-006 hygiene-no-io-every-commit | Yes | T016, T023, T038, T051 | each phase check now runs the CI hygiene gate's script and terminology suites (C13 resolved) |
| SC-007 rust-round-trip-all | Yes | T018, T029 | |

**Constrained-Field Coverage:**

data-model.md has not changed. `453755f` touched only T015a, T016, T023, T038, T051 and the traceability table,
and none of them states or cites a field constraint. Analysis 3's and 4's table therefore stands: every canonical
field in data-model.md (`Project.*`, `KnownString.value`, `UnknownValue.reason`, `FeatureSummary.*`, `Stage.*`,
`Evidence`, `DocumentRef.*`, `DocumentContent.*`, `Tasks.*`, `TaskGroup.*`, `Task.*`, `UnknownEntry.*`,
`ChecklistSummary.*`, `WorkflowRun.*`, `ChangeEvent.*`, `ResourceRef.*`, `NotFound.*`, `schemaVersion`) is cited
with its `Entity.field` by at least one implementing task (T008, plus T021, T032 and T042 where analysis 3 lists
them).

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `DocumentContent.truncated`, `.size` | data-model.md:L102-109 | T008, T032 (tasks.md:L397-398) | Cited; consistent with T002's cap; U10 and C12 concern the fixture source, not the constraint. |
| `ChangeEvent.seq`, `.kind`; `ResourceRef.type` | data-model.md:L158-178 | T008, T021, T032 (tasks.md:L399-400) | Cited; consistent. |
| All other fields | data-model.md:L17-203 | T008, T021, T042 | Unchanged since analysis 3; cited, no contradiction. |

No task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:**

- **CA1 (MEDIUM, pending the gate):** the operator-id record of the C-009 exception (VIII, IX) and its repetition
  in the PR description (§ Governance). R18's content (scope, rationale, sunset) is now complete. No MUST principle
  is contradicted by the design itself.
- VII: each phase check now runs the full CI hygiene command (C13 resolved). Two README passages describe the
  terminology scope, and T015a updates only one of them (I13).
- VIII: T015a's red step names a command that cannot run the new cases (U12). The phase-1 scaffold, red commit
  (`742c3cf`) and `tdd-check.sh` are otherwise in place.
- I, II, III, IX, X: unchanged since analysis 4.

**Unmapped Tasks:** none. T015a maps to constitution VII and R18 (tasks.md:L595).

**Metrics:**

- Total Requirements: 31 (24 FR, 7 SC)
- Total Tasks: 52 (T001-T051 and T015a; 15 done)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There is no CRITICAL or HIGH finding. The tasks may go to the re-approval gate.
- At the re-approval gate (**CA1**): the operator records the C-009 option-A decision with
  `tooling/speckit/bin/record-gate.sh`, with a note naming R18. At landing, the PR description repeats R18's
  Exception record.
- Before T015a's test commit (phase 1, still open):
  - **U12:** change the red command in tasks.md:L224 to `node --test scripts/terminology.test.mjs`, and point the
    review at the per-test lines of `check-final-tests-on-base.log`.
  - **I13:** add README.md:L673-676 to T015a's **Doc** step, to plan.md's phase-1 docs list, and to the L223
    change-coverage row.
- Before T031 (the start of phase 3, as the operator ruled): **C12 and U9**.
- LOW: I5 (next spec edit) and U10 (one coherence rule).
- Suggested commands:
  - the operator runs `tooling/speckit/bin/record-gate.sh` for CA1;
  - edit tasks.md (T015a) and plan.md (L223, L255-257) by hand for U12 and I13;
  - edit research.md (R11 table) by hand for C12 and U9 before phase 3.
