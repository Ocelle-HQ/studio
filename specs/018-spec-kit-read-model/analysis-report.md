---
analyzed_at: 2026-12-22T01:39:32Z
input_digest: sha256:fdf7a9d2aa575c45b92fddd3266cee4cc7b32d2f3868765d31a246c1ae5b2fe1
critical: 0
high: 1
medium: 2
low: 6
coverage: 100
---

## Specification Analysis Report

Feature: `specs/018-spec-kit-read-model`, analysis 2, at `0c86e2b`. The tasks were revised in `b73b75d`, which also
edited ADR 0001, and SC-003 was amended in `0c86e2b`. Loaded: spec.md, plan.md, tasks.md (T001-T051), data-model.md,
contracts/client-port.md, contracts/stage-derivation.md, contracts/no-copy.md, research.md, quickstart.md, ADR 0001,
approvals.md and the constitution. For the red/green findings, the story extension on this branch
(`.specify/extensions/story/scripts/{scaffold,tdd-check,common}.sh`, `tooling/speckit/bin/story-test.sh`) was
loaded too, along with mission 014's runner and spec on its unmerged branch (`claude/tooling-story-test-suites`),
which the tasks name as a precondition (tasks.md:L39, L42-46). No `before_analyze` or `after_analyze` hook is
registered in `.specify/extensions.yml`.

**Analysis 1 findings:** U1, U2, U3, C1-C5, C7-C11, A1, I1-I4, I6, I7, U4 and U5 are resolved in the artifacts. The
dependency on mission 014 resolves U2 and U3 once 014 is on main. C6 is partly resolved and its rest is C12 below. I5
is still open. Wording that design docs still carry from before the resolutions is collected in I9.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U6 | Underspecification | HIGH | tasks.md:L81-92 (T002), L287-293 (T025, T026), L42-46, L207; .specify/extensions/story/scripts/tdd-check.sh:L5-7, L66-72, L94-101; contracts/no-copy.md:L62-72; 014 spec.md FR-018 (branch `claude/tooling-story-test-suites`) | The scaffold commits fix the `red.sh` run, but `tdd-check.sh` step 2 still runs each phase's final tests against the phase **base**, which has no scaffold, and accepts only exit 1. The new scripts do not exist at base. 014's FR-016 and FR-018 (its phases 4 and 5, still open) count a base-run module or compile error as red only for an import in the test file's **own process**. They do not count one "in a child process it starts". T002 ("runs `check.mjs` … zero examples exits non-zero") and T025/T026 (no-copy.md § Tests: "an empty corpus exits 2") test the scripts as CLIs. At base, the child's `MODULE_NOT_FOUND` reaches the test output, and 014's runner maps any such text to 2. So `tdd-check.sh 1` and `tdd-check.sh 3` fail, and the phase-1 and phase-3 checkpoints (L207, L366) cannot be met as written. | Require every phase-1 and phase-3 test file that runs a new script as a child process to also import that script statically, in its own process (for example one exported function). Then at base it fails at load with the accepted in-process error, and at the scaffold it reaches its assertions. State that `tdd-check.sh` at base relies on 014's FR-016 (phase 2, Rust) and FR-018 (phases 1, 3 and 4), so those 014 phases must be on main before 018's phase 1. |
| C12 | Coverage | MEDIUM | research.md:L152-153 (R7); tasks.md:L405 (T041), L319-333 (T031, T032); contracts/client-port.md:L223-239 | T041 asserts that "the truncated document fixture reads with `truncated: true` and its original `size`", but no task creates a truncated fixture. T032 writes the model documents and T031 the raw trees, and neither mentions one. The model mirrors its raw tree, so a truncated fixture needs a raw document over 262144 bytes, which R11's allowed hand edits must cover. As written, T041's row cannot go green. The client-port.md tests table has no truncation row either. | Add a truncated document to T031/T032 (which situation, the R11 hand edit that makes it over the cap, recorded in PROVENANCE.md), and add the row to the client-port.md § Tests table. |
| I8 | Inconsistency | MEDIUM | spec.md:L329-330 (SC-003, changed in `0c86e2b`); approvals.md (spec approve at `57e7cf2`, plan approve at `24ac917`); `spec-status.sh` and `status.sh` output `"fresh":false` | SC-003 changed after the spec gate and the plan gate. The operator's choice (analysis 1 I2, option a) is recorded only in the commit message, as relayed by the orchestrator, with no operator id and no approvals.md row. The spec check (check-3) and the plan squad evidence are now stale. The new wording agrees with plan R15, T040 and client-port.md:L229, so the content is consistent. | At the tasks gate, record a spec re-approval (and a plan re-approval) with `record-gate.sh` that names the SC-003 edit and accepts the stale check-3 on the record, as mission 014 did on 2026-12-21T22:42:15Z. |
| I5 | Inconsistency | LOW | spec.md:L301-305 (Key Entities); data-model.md:L95; contracts/stage-derivation.md:L13-18 | Open from analysis 1: the spec's Document kinds omit `quickstart`, and its Evidence kinds omit `section-present`. Both exist in the contract. | Align the spec's Key Entities lists at the next spec touch. |
| I9 | Inconsistency | LOW | research.md:L457-458 (R15); plan.md:L314 (Risks); research.md:L424 (R13); contracts/client-port.md:L68, L243 | Design docs still state what the tasks and spec now resolve: R15 says "The spec text says '1 of 1'" and the plan's Risks say that analysis checks it (resolved by `0c86e2b`). R13 says that no-parse searches all tracked files (T026 now excludes the raw trees, I3). client-port.md says `pnpm typecheck` (T051 uses the filtered mission-shell typecheck, I1). | Update these lines at the next design-doc touch, so that the tasks and the design docs agree. |
| I10 | Inconsistency | LOW | tasks.md:L120-122 (T007), L44-46 | T007 still accepts "failures come from missing scripts or assertions". After T001's scaffold the scripts exist, and L44-46 say that a missing module is unusable, not red. | Reword T007: failures come from assertions only. |
| D1 | Duplication | LOW | tasks.md:L393-397 (T039), L449-451 (T048) | The phase-4 scaffold T039 already adds "the two one-line exports in `src/index.ts` and `src/testing.ts`". Green task T048 adds them again. | Make T048 confirm that the scaffold's exports are unchanged (FR-014), or move the exports out of the scaffold. |
| U7 | Underspecification | LOW | tasks.md:L89-92 (T002); data-model.md:L106-107; research.md:L149-150 | T002 adds a check rule, "`truncated: false` whose `size` differs from the byte length of `text` fails". It follows from R7 ("`size` is the original size in bytes"), but data-model.md, the canonical source of `DocumentContent.size`, does not state it. | Add the rule to data-model.md § Documents next to the cap. |
| U8 | Underspecification | LOW | tasks.md:L39, L42-46; plan.md:L304-314 (Risks); 014 tasks.md Phases 4-5 (unchecked) | The tasks rely on 014's runner: `story-setup.sh`, the `mission-shell` suite, and, through U6, the base-run exceptions of 014's phases 4 and 5. That runner exists only on an unmerged branch whose phases 4 and 5 are still open. The precondition names "014 on main" but not those phases, and the plan's Risks has no row for 014 landing late or in another shape. | Name the 014 features the phases need (setup, the mission-shell suite, FR-016, FR-018), and add a Risks row for them. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 versioned-schema | Yes | T002, T008, T010 | |
| FR-002 seven-resources-and-stream | Yes | T008, T002 | |
| FR-003 derived-stage-with-evidence | Yes | T004, T008, T011 | |
| FR-003a derivation-table-normative | Yes | T004, T009, T011, T015, T027, T035 | |
| FR-004 unknown-representable | Yes | T004, T008 | |
| FR-005 rust-expressible-constructs | Yes | T003, T011, T015 | |
| FR-005a rust-structs-round-trip | Yes | T017, T018, T021, T022, T029 | base run: U6 (FR-016 of 014) |
| FR-006 version-rules | Yes | T002, T008, T009, T042 | |
| FR-007 gates-cover-schema | Yes | T002, T010, T012, T013, T015 | |
| FR-008 separate-from-vendored-checks | Yes | T006, T013, T016 | |
| FR-009 fail-on-not-run-or-zero | Yes | T002, T006, T012, T028 | |
| FR-010 client-port-decision | Yes | T046 | ADR 0001 accepted |
| FR-011 port-coverage-test | Yes | T040, T045, T050 | |
| FR-012 stub-serves-and-scripts | Yes | T041, T047 | truncated fixture: C12 |
| FR-012a typed-failures-hold-break | Yes | T041, T042, T047 | |
| FR-013 no-io | Yes | T046, T047, T051 | |
| FR-014 existing-consumers-unchanged | Yes | T043, T048, T051 | |
| FR-015 generated-corpus-provenance | Yes | T031, T033, T038 | |
| FR-015a hand-authored-json | Yes | T028, T032, T033 | |
| FR-016 scrub-and-hygiene | Yes | T031, T038 | |
| FR-017 no-copy-check | Yes | T025, T034, T037 | base run: U6 |
| FR-018 corpus-situations | Yes | T028, T031, T032 | |
| FR-019 raw-trees-not-parsed | Yes | T026, T034 | base run: U6 |
| FR-020 out-of-scope | Yes | T019, T021, phase reviews | |
| SC-001 one-schema-all-validated | Yes | T002, T008, T012 | |
| SC-002 stub-exercises-all | Yes | T041, T042 | |
| SC-003 seeded-mutation-caught | Yes | T040 | 2 of 2 now in the spec; gate record: I8 |
| SC-004 stages-have-evidence | Yes | T004, T011, T027, T035 | |
| SC-005 provenance-reproduces | Yes | T033, T038 | manual by design (R11) |
| SC-006 hygiene-no-io-every-commit | Yes | T016, T023, T038, T051 | |
| SC-007 rust-round-trip-all | Yes | T018, T029 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Project.kind`, `.specKitVersion`, `.integration`, `.constitution`, `.featureDirectory`, `.featureCount` | data-model.md:L31-38 | T008, T021 | Cited. |
| `KnownString.value`, `UnknownValue.reason` | data-model.md:L40-50 | T008 (with the per-field sets) | Cited. T005 restates the reason sets consistently. |
| `FeatureSummary.id`, `.title`, `.path`, `.stage`, `.documentCount`, `.taskCount` | data-model.md:L56-63 | T008, T021 | Cited. |
| `Stage.state`, `.value`, `.evidence`; `Evidence` | data-model.md:L78-87; contracts/stage-derivation.md § Inputs | T008, T021 | Cited. |
| `DocumentRef.kind`, `.path`, `.size` | data-model.md:L91-97 | T008, T021 | Cited. |
| `DocumentContent.encoding`, `.path`, `.size`, `.truncated`, `.text` | data-model.md:L102-108 | T008 | Cited. T002's byte cap matches; its size rule is not in data-model.md: U7. |
| `Tasks.state`, `.path`, `.groups`, `.unknown` | data-model.md:L112-117 | T008 | Cited. |
| `TaskGroup.title`, `.line`, `.tasks`; `Task.line`, `.checked`, `.text`, `.id`, `.parallel`, `.story` | data-model.md:L121-126 | T008 | Cited. |
| `UnknownEntry.path`, `.rawKind`, `.line` | data-model.md:L130 | T008, T021 | Cited. |
| `ChecklistSummary.path`, `.total`, `.checked` | data-model.md:L137 | T008 | Cited. |
| `WorkflowRun.id`, `.workflow`, `.state`, `.featureId`, `.startedAt`, `.endedAt`, `.steps` | data-model.md:L145-153 | T008, T021 | Cited. |
| `ChangeEvent.seq`, `.kind`, `.reason`, `.resource` | data-model.md:L157-167 | T008, T021, T032 | Cited. T028's "+1 within the subscription, opening with `reset` `opened` at 1" matches R5 for the script's single subscription. |
| `ResourceRef.type`, `.featureId`, `.path` | data-model.md:L169-177 | T008, T021, T032 | Cited. |
| `NotFound.type`, `.title`, `.resource` | data-model.md:L199-202 | T008 | Cited. |
| `schemaVersion` (all carriers) | data-model.md:L17-27 | T008 (§ Version field) | Cited by section. T002 and T042 restate `^0\.[0-9]+$` and the exact `major.minor` rule consistently. |

No task-stated constraint contradicts data-model.md. T002's `DOCUMENT_TEXT_CAP` (262144 UTF-8 bytes), T021's
`u32`/`u64` sizing, T025's 250/199-character cases (no-copy.md) and T042's `"1.0"`/`"0.2"` rejections agree with
their sources.

**Constitution Alignment Issues:** none at MUST level.

- I: the port and stub use JSON imports and explicit stepping, with no timers (T046, T047), under the no-I/O gate.
- II: nothing parses Spec Kit files. T026 keeps no-parse out of the raw trees, and no host code is added.
- III: both sides land in one pull request (tasks.md:L48-49), with a wire test (T018, T029).
- VIII: every phase has a scaffold, a tests-only red commit and `tdd-check.sh`. The base-run gap (U6) is a
  feasibility gap in how the evidence is produced, not a principle conflict. The spec amendment's gate record (I8) is
  pending, not refused.
- IX, X: review lenses, signed-off conventional commits, and operator gates are present.

**Unmapped Tasks:** none. T001, T007, T016, T017, T020, T023, T024, T030, T038, T039, T044 and T051 are scaffold,
commit, check and gate steps of mapped phases.

**Metrics:**

- Total Requirements: 31 (24 FR, 7 SC)
- Total Tasks: 51
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 1
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issue. Resolve the HIGH finding before `/speckit-implement`:
  - U6: edit tasks.md (T002, T025, T026 and the preconditions) so that each phase's final tests are red against
    the phase base as well, under the rules of 014's FR-016 and FR-018.
- MEDIUM:
  - C12: edit tasks.md T031/T032 (and contracts/client-port.md § Tests) to create the truncated fixture that T041
    asserts.
  - I8: the operator records spec and plan re-approvals at the tasks gate (`record-gate.sh`).
- LOW: I10, D1 and U8 are one-line edits of tasks.md. U7 and I9 are design-doc touch-ups (data-model.md,
  research.md, plan.md, client-port.md). I5 waits for the next spec touch (/speckit-specify with refinement).
- Suggested commands: edit tasks.md manually for U6, C12, I10, D1 and U8. Edit data-model.md, research.md, plan.md
  and contracts/client-port.md for U7, I9 and C12's table row. The operator records I8 at the tasks gate.
