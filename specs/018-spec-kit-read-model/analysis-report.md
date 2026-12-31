---
analyzed_at: 2026-12-31T23:53:48Z
input_digest: sha256:ca2714852b8b7e6e44c8587046cca01cd8f317ed08a19cbb70633a6d130361dc
critical: 0
high: 1
medium: 5
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/018-spec-kit-read-model`, analysis 4, at `5f97aed`. Changes since analysis 3 (`52634aa`):

- main was merged (`ab9a9b1`);
- drift edits landed (`58dc211`): relative CI budgets, the resolved `studio-core` name, the phase-2 routing note,
  T043 and T049;
- phase 1 was implemented (`50ab52e`..`33eb42f`), with T001 to T015 checked;
- `5f97aed` added the C-009 terminology exception: research R18, plan rows and paths, and the new task T015a.

spec.md, data-model.md, contracts/, quickstart.md and the ADR have not changed since `b8ab412`. All of them were
loaded again, along with plan.md, tasks.md (T001 to T051 and T015a), research.md, approvals.md and the
constitution. The following were also read: `scripts/terminology.mjs`, `scripts/terminology.test.mjs`, the
`hygiene` job in `.github/workflows/ci.yml`, `package.json`'s `hygiene`, `test:scripts` and `test:terminology`,
`README.md:530`, `.specify/extensions/story/scripts/red.sh` and `tdd-check.sh`, and
`reviews/phase-1/measurements.md`. No `before_analyze` or `after_analyze` hook is registered in
`.specify/extensions.yml`.

**Analysis 3 findings, checked against the current artifacts:**

- **Resolved:** I8. approvals.md:L9-11 holds the spec and plan re-approvals (SC-003 amended, I8) and the tasks
  approval, each with the operator id.
- **Still open, deferred by the operator:** C12 and U9. T031, T032 and R11 are unchanged. The tasks-gate note
  (approvals.md:L11) says "C12/U9 fixed first in phase 3", so they stay MEDIUM until phase 3 starts.
- **Still open:** I5 and U10 (LOW). Neither file changed.
- **New:** CA1, C13, U11, I11 and I12. All of them come from the C-009 exception (`5f97aed`).

**C-009 facts checked against the repository:**

- R18's facts hold:
  - `node scripts/terminology.mjs` at HEAD reports 304 files and 44 findings, all in the two generated phase-1
    files.
  - `scannedFiles` covers `packages/*/src`, `.rs` files under `crates/*/{src,tests}` and the quickstart. It covers
    neither `packages/*/test`, `contracts/` nor `scripts/`.
- The rule is not in the constitution. It comes from the Spec Kitty-era mission constraint (`kitty-specs/…`, "C-009").
  The rule is enforced through the CI `hygiene` gate (ci.yml:L78:
  `… && pnpm test:scripts && pnpm test:terminology`), which constitution VII requires to pass on every commit that
  lands.
- That gate currently fails on this branch (`reviews/phase-1/measurements.md` § "Open, escalated").

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| CA1 | Constitution | HIGH | plan.md:L88-89, L110 (row VII), L125-128; research.md:L530-569 (R18, L536 "Operator decision, option A, typed in session …"); tasks.md:L203-234 (T015a); approvals.md:L5-12; constitution.md § Governance (L125-127), VIII, IX | The plan calls the C-009 change "one recorded exception" under row VII. The constitution's Governance section says exceptions "are recorded in the pull request with scope, rationale and sunset criteria, and need operator approval". R18 gives a scope and a rationale but no **sunset criteria**. Under IX, relaxing a quality standard needs explicit operator approval, and VIII requires operator decisions to be recorded "with the operator's id". The approval exists only as a session id in R18 and in the `5f97aed` commit message, which an agent wrote. approvals.md has no row for it, although the drift-main decision of the same phase has one (L12). This is HIGH, not CRITICAL, for three reasons: C-009 itself is not a constitution principle; the narrowed rule still keeps the hygiene gate green; and both missing records can be added before the pull request lands without changing the design. If the PR lands without them, the exception conflicts with § Governance and VIII. | The operator records the decision with `record-gate.sh` (for example gate `c009-exception`, choice `option-a`), with a note that names R18. R18 gains a **Sunset** bullet, for example "removed when Spec Kit renames its unit, or when C-009 is retired or rescoped". The PR description repeats the scope, rationale and sunset. Do not change the six-path list. |
| C13 | Coverage | MEDIUM | tasks.md:L300-302 (T023), L404-415 (T038), L511-524 (T051); L235-248 (T016); package.json:L20 (`hygiene`), L35, L38; ci.yml:L78; measurements.md ("`pnpm hygiene`: 0 findings" while `test:terminology` fails) | The phase checks run `pnpm hygiene`, which is only `sync-check.mjs && check-hygiene.mjs`. The CI `hygiene` gate also runs `pnpm test:scripts && pnpm test:terminology`. Only T016 adds `test:terminology`, and no phase runs `test:scripts`. Phases 2 and 4 add the files R18 exempts, and they also edit `crates/studio-core/src/lib.rs`, `packages/mission-shell/src/index.ts` and `src/testing.ts`. R18 (L548-550) says these three files "must stay clean". No phase check would catch "feature" in one of them, for example a re-exported `FeatureSummary` type. Phase 1 has already shown that a local "`pnpm hygiene`: 0" can sit beside a red CI hygiene gate. | Add `pnpm test:scripts && pnpm test:terminology` (the CI gate's full command) to T023, T038 and T051. Alternatively, have each phase check run the CI hygiene command exactly as `ci.yml` gives it. |
| U11 | Underspecification | MEDIUM | tasks.md:L206-216, L230-231 (T015a); L126-129 (T007, analysis I10); scripts/terminology.test.mjs:L9; .specify/extensions/story/scripts/red.sh:L19-20; tdd-check.sh:L132-137; reviews/phase-1/red-commits | T015a's red evidence is undefined in two ways. (1) It asks for a test-first commit but names no `red.sh` call. `red.sh` accepts only the labels `phase` and `fix-<round>`, and `red.sh 1 phase` would replace the recorded phase-1 red commit (`742c3cf`). The T015a red therefore leaves no recorded evidence, against VIII's "evidence recorded in the repository". (2) The test file imports the rule by name (L9: `import { findForbidden, QUICKSTART, scan, scannedFiles } from './terminology.mjs'`). Adding `SPEC_KIT_UPSTREAM_TERM_PATHS` to that line makes the whole file fail to link before the export exists. Every existing terminology case would then fail on a load error, not an assertion. T007 forbids that for this phase ("failures come from assertions, never from syntax errors or missing modules", I10), and no scaffold step adds the export first. | In T015a, either first commit a scaffold that exports an empty `SPEC_KIT_UPSTREAM_TERM_PATHS`, or have the test read it through a namespace import (`import * as terminology`). Also name how the red is recorded: a labelled exception agreed with the orchestrator, or a note for `tdd-check.sh 1`'s final-tests-on-scaffold run, which covers the file. |
| I11 | Inconsistency | MEDIUM | README.md:L530 ("the terminology scan: the word "feature" never appears in `packages/*/src` or the mission quickstart"); plan.md:L253-254 (phase 1 "Docs made untrue here"); tasks.md:L203-234 (T015a), L193-195 (T014) | After T015a, the root README's hygiene-gate row is untrue: "feature" will appear in four `packages/*/src` paths of R18. The row also omits the `crates/*` scope that the rule already has. Neither plan.md's phase-1 "Docs made untrue here" nor T015a or T014 lists this row, so the docs-hygiene lens has no task to check against. | Add README.md:L530 to plan.md's phase-1 "Docs made untrue here" list and to T015a's paths. The row should name the R18 exception (or point to `SPEC_KIT_UPSTREAM_TERM_PATHS`) and the crate scope. |
| C12 | Coverage | MEDIUM | tasks.md:L376-383 (T032), L366-375 (T031), L456 (T041); research.md:L323ff. (R11), R7; spec.md FR-015, FR-015a; contracts/client-port.md:L228; approvals.md:L11 | Unchanged since analysis 3; the operator deferred it to the start of phase 3. Each model document must mirror its raw tree (FR-015a), so the truncated `DocumentContent` needs a raw file larger than 262144 bytes. No task creates that file, and FR-015 allows hand edits only for situations that stock output cannot produce. | As in analysis 3. Before T031, name the situation, the raw file and the recorded hand edit that grows it past the cap. Name the same file in T032's PROVENANCE.md mapping. |
| U9 | Underspecification | MEDIUM | tasks.md:L366-375 (T031: "the fixed arguments R11 lists", "the hand edits R11 allows"); research.md:L323ff. (R11); spec.md FR-015, SC-005; quickstart.md § 4; approvals.md:L11 | Unchanged since analysis 3; deferred to the start of phase 3. R11 lists neither the fixed arguments nor a closed list of permitted hand edits (workflow run, checked tasks, unknown lines, the truncated document). The phase-3 review and the manual SC-005 check therefore have no reference to compare against. | As in analysis 3: a per-situation table in R11 or T031, written before T031 runs. |
| I12 | Inconsistency | LOW | tasks.md:L233-234 (T015a "Serves FR-007 and FR-009 (the gate stays green)"), L576 (traceability); spec.md:L240-244 (FR-007, FR-009) | FR-007 and FR-009 are about the Spec Kit contract gate: it covers the schema, and it fails when not run or at zero. T015a changes the terminology scan in the hygiene gate. The mapping stretches both requirements. The task really serves the plan-level decision R18 and constitution VII's hygiene gate. | Map T015a to R18 and constitution VII only, or call it a plan-level task with no FR. Coverage does not change. |
| I5 | Inconsistency | LOW | spec.md:L301-305 (Key Entities); data-model.md:L95; contracts/stage-derivation.md:L13-18 | Open since analysis 1. The spec's Document kinds omit `quickstart`, and its Evidence kinds omit `section-present`. | Align them at the next spec edit. |
| U10 | Underspecification | LOW | data-model.md:L91-109, L216-229; tasks.md:L376-383 (T032) | Open since analysis 3. No coherence rule ties `DocumentRef.size` to `DocumentContent.size` for the same file. | Add a coherence rule with a red case, or state why the sizes may differ. |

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
| FR-007 gates-cover-schema | Yes | T002, T010, T012, T013, T015 | T015a's mapping here: I12 |
| FR-008 separate-from-vendored-checks | Yes | T006, T013, T016 | |
| FR-009 fail-on-not-run-or-zero | Yes | T002, T006, T012, T028 | |
| FR-010 client-port-decision | Yes | T046 | ADR 0001 accepted |
| FR-011 port-coverage-test | Yes | T040, T045, T050 | |
| FR-012 stub-serves-and-scripts | Yes | T041, T047, T032 | truncated fixture's raw source: C12 |
| FR-012a typed-failures-hold-break | Yes | T041, T042, T047 | |
| FR-013 no-io | Yes | T046, T047, T051 | |
| FR-014 existing-consumers-unchanged | Yes | T043, T048, T051 | T043 now lists the four `./testing` exports |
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
| SC-006 hygiene-no-io-every-commit | Yes | T016, T023, T038, T051 | phase checks omit the CI hygiene gate's terminology and script suites: C13 |
| SC-007 rust-round-trip-all | Yes | T018, T029 | |

**Constrained-Field Coverage:**

data-model.md has not changed since analysis 3, and the field-citing tasks have not changed either: T002, T005,
T008, T021, T025, T028, T032 and T042 (the drift edits touched T016, T019, T043, T049 and T051, and none of them
states a field constraint). Analysis 3's table therefore stands:

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Project.kind`, `.specKitVersion`, `.integration`, `.constitution`, `.featureDirectory`, `.featureCount` | data-model.md:L31-38 | T008, T021 | Cited. |
| `KnownString.value`, `UnknownValue.reason` | data-model.md:L40-50 | T008 | Cited; T005 consistent. |
| `FeatureSummary.id`, `.title`, `.path`, `.stage`, `.documentCount`, `.taskCount` | data-model.md:L56-63 | T008, T021 | Cited. |
| `Stage.state`, `.value`, `.evidence`; `Evidence` | data-model.md:L78-87; contracts/stage-derivation.md § Inputs | T008, T021 | Cited. |
| `DocumentRef.kind`, `.path`, `.size` | data-model.md:L91-97 | T008, T021 | Cited; U10. |
| `DocumentContent.encoding`, `.path`, `.size`, `.truncated`, `.text` | data-model.md:L102-109 | T008, T032 | Cited; T002's cap and size rule match. |
| `Tasks.state`, `.path`, `.groups`, `.unknown` | data-model.md:L113-120 | T008 | Cited. |
| `TaskGroup.*`, `Task.*` | data-model.md:L122-127 | T008 | Cited. |
| `UnknownEntry.path`, `.rawKind`, `.line` | data-model.md:L131 | T008, T021 | Cited. |
| `ChecklistSummary.path`, `.total`, `.checked` | data-model.md:L138 | T008 | Cited. |
| `WorkflowRun.*` | data-model.md:L146-154 | T008, T021 | Cited. |
| `ChangeEvent.seq`, `.kind`, `.reason`, `.resource` | data-model.md:L158-168 | T008, T021, T032 | Cited; T028 matches R5. |
| `ResourceRef.type`, `.featureId`, `.path` | data-model.md:L170-178 | T008, T021, T032 | Cited. |
| `NotFound.type`, `.title`, `.resource` | data-model.md:L196-203 | T008 | Cited. |
| `schemaVersion` (all carriers) | data-model.md:L17-27 | T008 | Cited; T002 and T042 consistent. |

No task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:**

- **CA1 (HIGH):** the C-009 exception has no sunset criteria, and the operator's decision has no record with the
  operator's id (§ Governance, VIII, IX). This is not CRITICAL, because no MUST principle is contradicted by the
  narrowed rule itself. It must be closed before the pull request lands.
- I: unchanged. The port and the stub have no timers, and the no-I/O gate covers them (T046, T047, T051).
- II: unchanged. Nothing parses Spec Kit files (T026, FR-019).
- III: one PR (tasks.md:L52-53), with the wire test (T018, T029).
- VII: the scrub and the hygiene scan cover the corpus (T031, T038). The CI hygiene gate fails on the branch until
  T015a lands (measurements.md). C13 is the phase-check gap.
- VIII: each phase has a scaffold, a red commit and `tdd-check.sh`. T015a's red is unrecorded (U11).
- IX, X: lenses come from `review-plan.mjs`; commits are signed off and conventional.

**Unmapped Tasks:** none. T015a maps to R18 and constitution VII; its FR mapping is weak (I12).

**Metrics:**

- Total Requirements: 31 (24 FR, 7 SC)
- Total Tasks: 52 (T001-T051 and T015a; 15 done)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There is no CRITICAL finding. **CA1 (HIGH) needs the operator** before the pull request lands:
  - record the C-009 option-A decision with `record-gate.sh`, with the operator's id;
  - add sunset criteria to R18;
  - restate the scope, rationale and sunset in the PR description.
- Before or with T015a (phase 1, still open):
  - **U11:** add a scaffold or a namespace import, and say how T015a's red is recorded;
  - **I11:** add README.md:L530 to the phase-1 docs and to T015a's paths.
- Before phase 2:
  - **C13:** add the CI hygiene gate's `test:scripts && test:terminology` to T023, T038 and T051.
- Before T031 (the start of phase 3, as the operator ruled): **C12 and U9**.
- LOW: I12 (traceability wording), I5 (next spec edit) and U10 (one coherence rule).
- Suggested commands:
  - the operator runs `tooling/speckit/bin/record-gate.sh` for CA1;
  - edit research.md (R18 sunset; R11 table for C12 and U9) by hand;
  - edit tasks.md (T015a, T023, T038, T051, traceability) and plan.md (phase-1 docs list) by hand.
