---
analyzed_at: 2027-01-01T14:34:20Z
input_digest: sha256:f1cb5090066bd47a64a9bf754e04cb8b95616d4a75be1f5f508ba4c5ce83bc25
critical: 0
high: 0
medium: 2
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/018-spec-kit-read-model`, analysis 8, at `ae08939`. Since analysis 7 (`7b0f849`, at `bf210cd`), one
commit has changed the analysed artifacts: `ae08939` (plan.md, research.md, tasks.md), which addresses I17, I16, U13
and I15. spec.md, plan.md, tasks.md, research.md, data-model.md, contracts/, quickstart.md, approvals.md and the
constitution were loaded again. The following were also read:

- `packages/mission-shell/src/testing.ts`, `src/index.ts`, `src/client/port.ts` (exports);
- `packages/mission-shell/test/port-coverage.test.ts` (L258-280, the `package entries` block);
- `tooling/speckit/bin/story-suites.mjs` (L88-105);
- `scripts/spec-kit-contract/generate.mjs` (L125-160, exports);
- `contracts/spec-kit/read-model/schemas/` (the 8 schemas with a `discriminator`);
- openapi-typescript 7.13.0's `dist/index.mjs` L42 and `dist/lib/redoc.mjs` L82 (the `cwd` option);
- `reviews/phase-4/base.sha` (untracked, `ceb26e8`).

No `before_analyze` or `after_analyze` hook is registered in `.specify/extensions.yml`.

**Analysis 7 findings, checked against the current artifacts and tree:**

- **I17 (HIGH): resolved.** T043 (tasks.md:L567-572) now expects exactly `['createControllableSettingsHost',
  'createFixtureClient', 'createSettingsFixtureHost', 'createSpecKitStub', 'settingsFixtures']`. That is the
  code-unit-sorted form the test compares (`[...Object.keys(testing)].sort()`, port-coverage.test.ts:L271), and it
  equals the four value exports of `src/testing.ts` (L7, L10, L13) plus `createSpecKitStub`. T049 (L606-609) gives the
  same five names. The explanation is correct: 030 added two exports, 029 added one, and 018 adds one. T048's "only
  entry changes" still holds, and the `.` entry (`index.ts`: `port.ts`'s four value exports plus
  `toStreamCursorString`) is unaffected by the merge.
- **I16: resolved.** T038a now names the `node` suite. This matches `story-suites.mjs` `runnerOf` (L101-102).
- **U13: resolved.** T038a (L514-521) defines "the input" as `openapi.yaml` plus the schema files its relative
  `$ref`s reach, accepts any mechanism that meets the outcome constraints, and rules out the dereferenced bundle.
  The bundle really does inline every `$ref` (generate.mjs:L127-131). The stated mechanism is feasible: openapi-typescript
  7.13.0 resolves the relative references of an in-memory object against its `cwd` option (index.mjs:L42).
- **I15: resolved.** plan.md:L147 reads R1-R19. L181 lists `discriminator.test.mjs`. L131-133 and research.md:L644-646
  use the past tense and cite approvals.md:L13. L135-137 adds the R19 re-check, with III still Pass.
- **CA2, I18, CA1, I5, U10:** still open; see the table.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| CA2 | Constitution | MEDIUM | approvals.md:L7-15; spec.md:L337-338 (`d36a2bf`); plan.md:L131-137, L147, L181, L315-331 (`d36a2bf`, `bf210cd`, `ae08939`); research.md R11, R18 (L644-646), R19; tasks.md:L473-527 (T038a), L567-572 (T043), L606-609 (T049); constitution VIII, IX | Carried from analysis 7. **Pending the re-approval gate.** The last approvals are still spec at `52634aa`, plan at `722ecfa` and tasks at `f93c793`. Since then, `d36a2bf` changed the spec (SC-006 weakened from "every commit of this mission") and the plan. `bf210cd` added T038a and R19, and `ae08939` changed the plan, research and tasks again (the analysis 7 fixes, including T043's exact `./testing` list). The operator's decisions (A1, principle II, R19 option A) are recorded only as "relayed by orchestrator". No approvals.md row carries the operator's id (VIII), and IX requires explicit operator approval to weaken a quality standard such as SC-006. No approved design contradicts a MUST principle, so this finding is not CRITICAL. | At the re-approval gate, the operator records spec, plan and tasks rows with `tooling/speckit/bin/record-gate.sh`. The notes name SC-006 (A1), principle II, R19 option A (T038a) and the analysis 7 fixes (`ae08939`). CA2 closes when those rows exist. |
| I18 | Inconsistency | MEDIUM | tasks.md:L660 ("Never: merge main mid-run"); tasks.md:L569-571 (T043 now cites the merge `6a34ce4`); merge `6a34ce4` (217 paths changed from `ceb26e8` to HEAD); approvals.md:L12 (the only drift-main row, for `58dc211`); untracked reviews/phase-4/base.sha (`ceb26e8`); routing record `128d2b5`; plan.md:L188, L213-231 (R16) | Carried from analysis 7. origin/main was merged after phase 3 was approved and after phase 4's routing record, although tasks.md forbids that merge. T043 now relies on the merge, which is a second place where the tasks contradict L660. The merge is still recorded only in the commit body, with no approvals.md row. Phase 4's base (`ceb26e8`) still comes before the merge, so the phase-4 path set and lenses include main's 029 work. R16 still lists 009 as the only mission sharing `src/testing.ts`, `test/port-coverage.test.ts` and the mission-shell README (plan.md:L222-225), but 029 has now changed `src/testing.ts`. | The operator decides whether the merge stands and records it, either as a drift-main row with `record-gate.sh` or as a recorded exception to tasks.md:L660. Before `red.sh 4`, take phase 4's base and routing again after the merge. Add 029 to the R16 rows for `src/testing.ts` (and the paths that go with it) at the next plan edit. |
| CA1 | Constitution | LOW | research.md:L628-629 ("the pull request description repeats this block"); tasks.md (no landing step); constitution § Governance | Carried. § Governance requires the exception to be "recorded in the pull request" with scope, rationale and sunset. No task or landing step says who repeats R18's Exception record in the PR description, or when. | Add it to the landing checklist: the PR description repeats R18's Exception record. CA1 closes at landing. |
| I5 | Inconsistency | LOW | spec.md:L302-306 (Key Entities); data-model.md:L95; contracts/stage-derivation.md:L13-18 | Open since analysis 1. The spec's Document kinds omit `quickstart`, and its Evidence kinds omit `section-present`. | Align them at the next spec edit. |
| U10 | Underspecification | LOW | data-model.md:L91-109, L214-229; tasks.md:L400 (T032) | Open since analysis 3. No coherence rule ties `DocumentRef.size` to `DocumentContent.size` for the same file. | Add a coherence rule with a red case, or state why the sizes may differ. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 versioned-schema | Yes | T002, T008, T010 | done |
| FR-002 seven-resources-and-stream | Yes | T008, T002 | done |
| FR-003 derived-stage-with-evidence | Yes | T004, T008, T011 | done |
| FR-003a derivation-table-normative | Yes | T004, T009, T011, T015, T027, T035 | done |
| FR-004 unknown-representable | Yes | T004, T008 | done |
| FR-005 rust-expressible-constructs | Yes | T003, T011, T015 | done |
| FR-005a rust-structs-round-trip | Yes | T017, T018, T021, T022, T029 | done |
| FR-006 version-rules | Yes | T002, T008, T009, T042 | |
| FR-007 gates-cover-schema | Yes | T002, T010, T012, T013, T015, T038a | T038a: generated types equal the wire |
| FR-008 separate-from-vendored-checks | Yes | T006, T013, T016 | done |
| FR-009 fail-on-not-run-or-zero | Yes | T002, T006, T012, T028 | done |
| FR-010 client-port-decision | Yes | T046, T038a | ADR 0001 accepted |
| FR-011 port-coverage-test | Yes | T040, T045, T050 | |
| FR-012 stub-serves-and-scripts | Yes | T041, T047, T032 | T032 done |
| FR-012a typed-failures-hold-break | Yes | T041, T042, T047 | |
| FR-013 no-io | Yes | T046, T047, T051 | |
| FR-014 existing-consumers-unchanged | Yes | T043, T048, T051 | T043's list fixed (I17 resolved) |
| FR-015 generated-corpus-provenance | Yes | T031, T033, T038 | done |
| FR-015a hand-authored-json | Yes | T028, T032, T033 | done |
| FR-016 scrub-and-hygiene | Yes | T031, T038 | done |
| FR-017 no-copy-check | Yes | T025, T034, T037 | done |
| FR-018 corpus-situations | Yes | T028, T031, T032 | done |
| FR-019 raw-trees-not-parsed | Yes | T026, T034 | done |
| FR-020 out-of-scope | Yes | T019, T021, T026, phase reviews | |
| SC-001 one-schema-all-validated | Yes | T002, T008, T012 | done |
| SC-002 stub-exercises-all | Yes | T041, T042 | |
| SC-003 seeded-mutation-caught | Yes | T040 | 2 of 2 |
| SC-004 stages-have-evidence | Yes | T004, T011, T027, T035 | done |
| SC-005 provenance-reproduces | Yes | T033, T038 | manual by design (R11) |
| SC-006 hygiene-no-io-landed-and-phase-ends | Yes | T016, T023, T038, T051 | reworded (A1); re-approval under CA2 |
| SC-007 rust-round-trip-all | Yes | T018, T029 | done |

**Constrained-Field Coverage:**

`ae08939` does not touch data-model.md. T038a's new wording cites no data-model field. Its tag literals still come
from the schema YAML `const`s, and those match the discriminator fields data-model.md defines.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `DocumentContent.truncated`, `.size`, `.text`, `.encoding` | data-model.md:L102-109 | T008, T032 | Cited and consistent (262144-byte cap; E5 fixture). T038a fixes `encoding`'s generated literal. |
| `ChangeEvent.seq`, `.kind`; `ResourceRef.type` | data-model.md:L158-178 | T008, T021, T032 | Cited and consistent. T038a makes the generated `kind` and `type` literals equal the `const`s. |
| All other fields | data-model.md:L17-203 | T008, T021, T042 | Cited; no contradiction. |

No task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:**

- **CA2 (MEDIUM, pending the gate):** the spec, plan and tasks changed after their last approval rows, most recently
  in `ae08939`. One of the changes weakens SC-006, which IX covers, and the operator's decisions have no row with the
  operator's id (VIII).
- **CA1 (LOW):** R18 still has to be repeated in the PR description (§ Governance).
- III: the new R19 re-check (plan.md:L135-137) matches the tree. T038a changes only the generator and the generated
  TypeScript; the schema, bundle, ajv options and Rust stay the same.
- VIII: T038a's test still goes into T044's tests-only red commit. Its suite is now named correctly.
- I, II, VII, IX (apart from CA2), X: no conflict.

**Unmapped Tasks:** none. T038a maps to FR-007, FR-010 and R19 (tasks.md:L683), and T015a maps to VII and R18.

**Metrics:**

- Total Requirements: 31 (24 FR, 7 SC)
- Total Tasks: 53 (T001-T051, T015a, T038a; 39 done, all of phases 1 to 3)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There is no CRITICAL or HIGH finding. Analysis 7's HIGH (I17) and three of its LOW findings (I16, U13, I15) are
  resolved by `ae08939`.
- **I18:** before `red.sh 4`, the operator decides whether merge `6a34ce4` stands and records it, either with
  `tooling/speckit/bin/record-gate.sh` (drift-main) or as an exception to tasks.md:L660. Then take phase 4's base
  and routing again after the merge.
- **CA2:** at the re-approval gate, the operator records spec, plan and tasks rows with
  `tooling/speckit/bin/record-gate.sh`. The notes name SC-006 (A1), principle II, R19/T038a and `ae08939`.
- LOW, not blocking: add 029 to R16 at the next plan edit (part of I18); I5 at the next spec edit; U10 needs one
  coherence rule; CA1 is settled at landing (the PR description repeats R18).
- Suggested commands:
  - the operator runs `tooling/speckit/bin/record-gate.sh` for I18 and CA2;
  - edit plan.md R16 by hand (029 on `src/testing.ts`) when it is next changed;
  - run `/speckit-squad-analyze` again only if spec, plan or tasks change before the gate.
