---
analyzed_at: 2026-12-22T01:43:37Z
input_digest: sha256:21ed52a5c04922586c6dab366a50986650610eec4a873aea0f4c607e3de1ce21
critical: 0
high: 0
medium: 3
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/018-spec-kit-read-model`, analysis 3, at `b8ab412`. Since analysis 2, `b8ab412` revised tasks.md,
data-model.md, research.md, plan.md and contracts/client-port.md. Loaded: spec.md, plan.md, tasks.md (T001-T051),
data-model.md, contracts/client-port.md, contracts/stage-derivation.md, contracts/no-copy.md, research.md,
quickstart.md, ADR 0001, approvals.md and the constitution. For U6, the story extension on this branch
(`.specify/extensions/story/scripts/tdd-check.sh`) and mission 014's runner on its unmerged branch
(`claude/tooling-story-test-suites`, `tooling/speckit/bin/story-test.sh`) were read again. No `before_analyze` or
`after_analyze` hook is registered in `.specify/extensions.yml`.

**Analysis 2 findings, checked against the current artifacts:**

- **Resolved:** U6, I9, I10, D1, U7 and U8.
  - U6: T002, T025 and T026 also import their scripts directly (tasks.md:L97-98, L296, L301-302), and the
    preconditions require 014's FR-016 and FR-018 (L41-44). At the phase base, a missing script then fails in the
    test's own process, not in a child. The other script tests (T003-T006, T019, T027) start no child for a new
    script.
  - U8: there is a precondition (tasks.md:L41-44) and a Risks row (plan.md:L316-317).
  - I9: R13 (research.md:L424-426), R15 (L459), the plan's Risks (plan.md:L314-315) and client-port.md (L68, L244)
    now agree with the tasks.
  - I10: T007, tasks.md:L126-129.
  - D1: T048, tasks.md:L461-464.
  - U7: data-model.md:L106-108.
- **Partly resolved:** C12. The model fixture and the client-port.md test row now exist (tasks.md:L341-343,
  client-port.md:L228), but nothing defines the raw document they mirror. See C12 below.
- **Still open:** I8 is left for the tasks gate, and approvals.md has no new row. I5 stays LOW.
- **New:** U9 and U10. Analyses 1 and 2 did not raise either.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C12 | Coverage | MEDIUM | tasks.md:L338-343 (T032), L328-337 (T031), L413-417 (T041); research.md:L152-153 (R7), L374-384 (R11 record); spec.md:L266-277 (FR-015, FR-015a); contracts/client-port.md:L228 | Partly resolved. T032 now hand-authors a `DocumentContent` with `truncated: true`, `text` cut at `DOCUMENT_TEXT_CAP` and "the original `size`". Each model document "mirrors its raw tree" (T032, FR-015a), and PROVENANCE.md maps it to the raw files it mirrors. So the truncated document needs a raw file over 262144 bytes. No task creates one. T031 does not mention it, stock 1.4.8 output does not produce a file that size, and FR-015 allows hand edits only where stock output cannot produce a required situation. The tasks also name no situation or path for the document. As written, an implementer either authors a truncated document that mirrors no raw file, which breaks FR-015a and PROVENANCE.md's mapping, or makes an unrecorded raw edit. Analysis 1 (C6) and analysis 2 (C12) both asked for the hand edit to be recorded. | In T031, name the situation and the raw file. Add the hand edit that grows that file past the cap, for example appended task lines in a `tasks.md`, which PROVENANCE.md records under FR-015. In T032, name the same file as the truncated document's source in the mapping table. Note in R7 or R11 that the hand edit exists only to produce the truncated situation R7 requires. |
| I8 | Inconsistency | MEDIUM | spec.md:L329-330 (SC-003, changed in `0c86e2b`); approvals.md:L7-8 (spec approved at `57e7cf2`, plan at `24ac917`); plan.md:L314-315; `spec-status.sh` reports `"fresh":false` for check-3 | Unchanged since analysis 2. SC-003 changed after the spec and plan gates. The operator's choice appears only in a commit message relayed by the orchestrator. It has no operator id and no approvals.md row, and the spec check (check-3) is stale. plan.md's Risks now says that the operator re-approves at the tasks gate. The content is consistent: SC-003, R15, T040 and client-port.md:L230 all say 2 of 2. | At the tasks gate, record spec and plan re-approvals with `record-gate.sh`. The note should name the SC-003 edit and accept the stale check-3 on the record (constitution VIII: operator decisions with the operator's id). |
| U9 | Underspecification | MEDIUM | tasks.md:L328-337 (T031: "the fixed arguments R11 lists", "Apply only the hand edits R11 allows"); research.md:L339-341, L374-384 (R11); spec.md:L266-273 (FR-015), L333-335 (SC-005); quickstart.md:L82, L90-92 | T031 limits the corpus run to "the fixed arguments R11 lists" and to "the hand edits R11 allows". R11 lists neither. It names the six situations and what PROVENANCE.md must record, but gives no argument for any command, no closed list of permitted hand edits, and does not say how a "recorded workflow run" (`with-workflow-run`) comes about: a stock command or a hand edit. FR-015 limits hand edits to situations stock output cannot produce, but nothing before T031 states which those are: checked tasks, an unknown task line and document, possibly the workflow run, and the truncated document of C12. The phase-3 review and the manual SC-005 check therefore have no fixed list to check PROVENANCE.md against. | Add to R11 (or to T031) a per-situation table: the commands with their fixed arguments, and each permitted hand edit with its file and the FR-015 reason why stock output cannot produce it. Include the workflow run and the truncated document. Then T031's references resolve, and the reviewer compares PROVENANCE.md with that table. |
| I5 | Inconsistency | LOW | spec.md:L301-305 (Key Entities); data-model.md:L95; contracts/stage-derivation.md:L13-18 | Open from analysis 1. The spec's Document kinds omit `quickstart`, and its Evidence kinds omit `section-present`. The contract has both. | Align the spec's Key Entities lists the next time the spec is edited. |
| U10 | Underspecification | LOW | data-model.md:L91-109 (`DocumentRef.size`, `DocumentContent.size`), L216-229 (Coherence rules 1-6); tasks.md:L338-343 (T032) | No coherence rule says that a document's `DocumentRef.size` in `listDocuments`/`getFeature` equals `DocumentContent.size` of its `getDocumentContent` read. Both are "the size" of one file. For the new truncated fixture, where `size` is not derivable from `text`, a mismatch between the listing and the content would pass every check. | Add a rule (for example rule 3a, size agreement for each listed document) to data-model.md § Coherence, with a red case in T005, or state that the sizes may differ and why. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 versioned-schema | Yes | T002, T008, T010 | |
| FR-002 seven-resources-and-stream | Yes | T008, T002 | |
| FR-003 derived-stage-with-evidence | Yes | T004, T008, T011 | |
| FR-003a derivation-table-normative | Yes | T004, T009, T011, T015, T027, T035 | |
| FR-004 unknown-representable | Yes | T004, T008 | |
| FR-005 rust-expressible-constructs | Yes | T003, T011, T015 | |
| FR-005a rust-structs-round-trip | Yes | T017, T018, T021, T022, T029 | base run relies on 014 FR-016 (precondition) |
| FR-006 version-rules | Yes | T002, T008, T009, T042 | |
| FR-007 gates-cover-schema | Yes | T002, T010, T012, T013, T015 | |
| FR-008 separate-from-vendored-checks | Yes | T006, T013, T016 | |
| FR-009 fail-on-not-run-or-zero | Yes | T002, T006, T012, T028 | |
| FR-010 client-port-decision | Yes | T046 | ADR 0001 accepted |
| FR-011 port-coverage-test | Yes | T040, T045, T050 | |
| FR-012 stub-serves-and-scripts | Yes | T041, T047, T032 | truncated fixture's raw source: C12 |
| FR-012a typed-failures-hold-break | Yes | T041, T042, T047 | |
| FR-013 no-io | Yes | T046, T047, T051 | |
| FR-014 existing-consumers-unchanged | Yes | T043, T048, T051 | |
| FR-015 generated-corpus-provenance | Yes | T031, T033, T038 | allowed arguments and hand edits undefined: U9 |
| FR-015a hand-authored-json | Yes | T028, T032, T033 | truncated document's mapping: C12 |
| FR-016 scrub-and-hygiene | Yes | T031, T038 | |
| FR-017 no-copy-check | Yes | T025, T034, T037 | |
| FR-018 corpus-situations | Yes | T028, T031, T032 | |
| FR-019 raw-trees-not-parsed | Yes | T026, T034 | |
| FR-020 out-of-scope | Yes | T019, T021, phase reviews | |
| SC-001 one-schema-all-validated | Yes | T002, T008, T012 | |
| SC-002 stub-exercises-all | Yes | T041, T042 | |
| SC-003 seeded-mutation-caught | Yes | T040 | 2 of 2; gate record: I8 |
| SC-004 stages-have-evidence | Yes | T004, T011, T027, T035 | |
| SC-005 provenance-reproduces | Yes | T033, T038 | manual by design (R11); no reference list: U9 |
| SC-006 hygiene-no-io-every-commit | Yes | T016, T023, T038, T051 | |
| SC-007 rust-round-trip-all | Yes | T018, T029 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Project.kind`, `.specKitVersion`, `.integration`, `.constitution`, `.featureDirectory`, `.featureCount` | data-model.md:L31-38 | T008, T021 | Cited. |
| `KnownString.value`, `UnknownValue.reason` | data-model.md:L40-50 | T008 (with the per-field sets) | Cited. T005 restates the reason sets consistently. |
| `FeatureSummary.id`, `.title`, `.path`, `.stage`, `.documentCount`, `.taskCount` | data-model.md:L56-63 | T008, T021 | Cited. |
| `Stage.state`, `.value`, `.evidence`; `Evidence` | data-model.md:L78-87; contracts/stage-derivation.md § Inputs | T008, T021 | Cited. |
| `DocumentRef.kind`, `.path`, `.size` | data-model.md:L91-97 | T008, T021 | Cited. No coherence rule ties `.size` to `DocumentContent.size`: U10. |
| `DocumentContent.encoding`, `.path`, `.size`, `.truncated`, `.text` | data-model.md:L102-109 | T008, T032 (`.truncated`, `.size`) | Cited. T002's byte cap and size rule now match data-model.md:L106-108. |
| `Tasks.state`, `.path`, `.groups`, `.unknown` | data-model.md:L113-120 | T008 | Cited. |
| `TaskGroup.title`, `.line`, `.tasks`; `Task.line`, `.checked`, `.text`, `.id`, `.parallel`, `.story` | data-model.md:L122-127 | T008 | Cited. |
| `UnknownEntry.path`, `.rawKind`, `.line` | data-model.md:L131 | T008, T021 | Cited. |
| `ChecklistSummary.path`, `.total`, `.checked` | data-model.md:L138 | T008 | Cited. |
| `WorkflowRun.id`, `.workflow`, `.state`, `.featureId`, `.startedAt`, `.endedAt`, `.steps` | data-model.md:L146-154 | T008, T021 | Cited. |
| `ChangeEvent.seq`, `.kind`, `.reason`, `.resource` | data-model.md:L158-168 | T008, T021, T032 | Cited. T028's "+1 within the subscription, opening with `reset` `opened` at 1" matches R5. |
| `ResourceRef.type`, `.featureId`, `.path` | data-model.md:L170-178 | T008, T021, T032 | Cited. |
| `NotFound.type`, `.title`, `.resource` | data-model.md:L196-203 | T008 | Cited. |
| `schemaVersion` (all carriers) | data-model.md:L17-27 | T008 (§ Version field) | Cited by section. T002 and T042 restate `^0\.[0-9]+$` and the exact `major.minor` rule consistently. |

No task-stated constraint contradicts data-model.md. These agree with their sources:

- T002's `DOCUMENT_TEXT_CAP` (262144 UTF-8 bytes) and size rule;
- T021's `u32`/`u64` sizing;
- T025's 250- and 199-character cases (no-copy.md);
- T032's truncated document;
- T042's rejection of `"1.0"` and `"0.2"`.

**Constitution Alignment Issues:** none at MUST level.

- I: the port and the stub use JSON imports and explicit stepping, with no timers (T046, T047), and run under the
  no-I/O gate.
- II: nothing parses Spec Kit files. T026 keeps no-parse out of the raw trees, and no host code is added.
- III: both sides land in one pull request (tasks.md:L52-53), with a wire test (T018, T029).
- VII: the scrub step and the hygiene gate run over the corpus (T031, T038).
- VIII: every phase has a scaffold, a tests-only red commit and `tdd-check.sh`, and the base-run evidence now holds
  under 014's FR-016 and FR-018, which are a precondition. The operator's re-approval of SC-003 (I8) is pending at
  the tasks gate. It has not been refused.
- IX, X: review lenses, signed-off conventional commits, and operator gates are present.

**Unmapped Tasks:** none. T001, T007, T016, T017, T020, T023, T024, T030, T038, T039, T044 and T051 are the
scaffold, commit, check and gate steps of mapped phases.

**Metrics:**

- Total Requirements: 31 (24 FR, 7 SC)
- Total Tasks: 51
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There is no CRITICAL or HIGH finding, so `/speckit-implement` may proceed after the tasks gate. Fix these first:
  - **C12 and U9:** edit research.md R11 (or tasks.md T031) to give a per-situation table of commands, fixed
    arguments and permitted hand edits. Include the oversized raw file behind the truncated fixture, and name that
    file in T032's mapping.
  - **I8:** the operator records spec and plan re-approvals at the tasks gate with `record-gate.sh`.
- LOW:
  - U10 adds one coherence rule (data-model.md) with a red case in T005.
  - I5 waits for the next spec edit (`/speckit-specify` with refinement).
- Suggested commands:
  - edit research.md (R11) and tasks.md (T031, T032, T005) by hand for C12, U9 and U10;
  - edit data-model.md § Coherence by hand for U10;
  - the operator records I8 at the tasks gate.
