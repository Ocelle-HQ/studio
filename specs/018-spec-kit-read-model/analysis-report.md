---
analyzed_at: 2026-12-22T01:28:00Z
input_digest: sha256:68f1f83e9cfaea5054385d2e3605df5f267b4570e16aae6b870acee92fed89aa
critical: 0
high: 8
medium: 10
low: 6
coverage: 100
---

## Specification Analysis Report

Feature: `specs/018-spec-kit-read-model` (spec, plan, tasks at `68dac3b`). Also loaded: data-model.md,
contracts/client-port.md, contracts/stage-derivation.md, contracts/no-copy.md, research.md, quickstart.md, ADR 0001,
the constitution, and, for the red/green findings, the story extension's test command
(`.specify/extensions/story/story-config.yml`, `tooling/speckit/bin/story-test.sh`). No `before_analyze` or
`after_analyze` hook is registered in `.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U1 | Underspecification | HIGH | tasks.md:L198-207 (T016, T017); tooling/speckit/bin/story-test.sh:L48-56 | T016 says the wire test "fails to compile or fails until T018", and T017 requires `red.sh 2 phase` to report `red: true`. The test command classifies a cargo build error as unusable (exit 2), and `red.sh` records red only on exit 1. A red commit whose test names `<core>::spec_kit`, which does not exist before T018, cannot compile, so phase 2 cannot record a red commit. | State how phase 2 gets an assertion-level red: for example a `scaffold.sh` commit with empty `spec_kit` types before the red commit (tdd-check.sh step 3 supports it), or red tests limited to what compiles. Drop "fails to compile" as an accepted red. |
| U2 | Underspecification | HIGH | tasks.md:L348-373 (T035-T039); tooling/speckit/bin/story-test.sh:L7, L16 | The story test command runs only the `node` (`*.test.mjs`) and `cargo` suites. Every phase-4 red test (T035-T038) is a vitest `*.test.ts` file, so `red.sh 4 phase` runs none of them. It exits 0 and cannot report the `red: true` that T039 requires, and `tdd-check.sh 4` (checkpoint, L419-420) sees no phase-4 test. | Decide, before phase 4, how phase-4 red/green evidence is produced: extend the story test command with the mission-shell `logic` project (a tooling change outside this mission's paths, operator decision), or record how the phase is judged instead. The tasks must not claim a `red.sh` result the tooling cannot give. |
| U3 | Underspecification | HIGH | tasks.md:L103-105 (T006), L270-271 (T026); .specify/extensions/story/scripts/common.sh:L111-140; story-test.sh:L22-45 | T006 accepts "failures from missing scripts". The red and tdd runs happen in a fresh temporary worktree whose `setup_command` runs only `cargo fetch`, so no `node_modules` exist there. (a) A test file that statically imports a not-yet-written script fails with `ERR_MODULE_NOT_FOUND`, which the test command treats as unusable (exit 2), not red. (b) A test whose static imports reach `ajv`, `yaml` or the ref parser, directly or through a script, is SKIPPED, and a skipped test is never red and makes tdd-check step 2 fail. | Require in T001-T005 and T021-T024 that tests reach the scripts through a child process or a dynamic import inside the test body, and that test files import no npm package statically. Or decide (operator) that the story setup installs dependencies. Check one red run before relying on it. |
| C1 | Coverage | HIGH | data-model.md:L40-50; tasks.md:L89-90 (T004, test only), L109-132 (T007) | Constrained fields `KnownString.value` (string 1..128) and `UnknownValue.reason` (enum, and a per-field reason set) are not cited as `Entity.field` in any implementing task. Only test task T004 names `UnknownValue.reason`, and test-only references do not count. | Add `KnownString.value` and `UnknownValue.reason` (with the per-field table) to T007's citation list, and cite `UnknownValue.reason` in T010 for coherence rule 5. |
| C2 | Coverage | HIGH | data-model.md:L102-108; tasks.md:L118, L128-129 (T007) | `DocumentContent.encoding`, `.truncated`, `.text` (byte cap 262144), `.size` and `.path` are covered only by the generic reference "the `DocumentContent` branches", which does not count as a field citation. | Cite each `DocumentContent` field in T007 with its constraint, including the `DOCUMENT_TEXT_CAP` byte limit on `DocumentContent.text`. |
| C3 | Coverage | HIGH | data-model.md:L112-137; tasks.md:L119-122 (T007) | `Tasks.state`, `Tasks.path`, `TaskGroup.line`, `Task.line`, `Task.checked`, `Task.text` (0..4096), `UnknownEntry.path`, `UnknownEntry.line`, and `ChecklistSummary.path`, `.total`, `.checked` have no `Entity.field` citation in an implementing task. T007 cites "the `Tasks` states" and "`ChecklistSummary`" generically, and T018 cites `UnknownEntry.*` but not the tasks or checklist fields. | Extend T007's list (and T018's citations) with these fields. |
| C4 | Coverage | HIGH | data-model.md:L143-177; tasks.md:L123-125 (T007), L218-219 (T018) | `WorkflowRun.id`, `WorkflowRun.workflow` (1..128), `WorkflowRun.steps` (step `id` 1..128, `state` enum), `ChangeEvent.reason` (four values), `ChangeEvent.resource`, `ResourceRef.featureId` and `ResourceRef.path` have no `Entity.field` citation. T007 names "the `reset` reasons including `opened`" in prose, which is not a field citation. | Cite these fields explicitly in T007 and T018. |
| C5 | Coverage | HIGH | data-model.md:L17-27, L193-202; tasks.md:L126-127 (T007) | `NotFound.type`, `NotFound.title` (1..256) and `NotFound.resource` (only the `feature` and `document` forms are valid) have no field citation ("`NotFound`" is generic). `schemaVersion` is cited only as "the `schemaVersion` carriers of § Version field", not per entity. | Cite the `NotFound` fields with the restriction on `resource`, and name the entities that carry `schemaVersion`. |
| C6 | Coverage | MEDIUM | spec.md:L182-183 (edge case Large documents); research.md:L152-153 (R7); data-model.md:L106-107; tasks.md:L285-289 (T028), L353-364 (T036); contracts/client-port.md:L223-239 | R7 requires one truncated fixture and a stub test that asserts the truncation marker. No task creates a truncated fixture (only T007's truncated example), and neither T036 nor the client-port test table asserts the marker. No task says what enforces the UTF-8 *byte* cap of `text`, which JSON Schema `maxLength` (code points) cannot express. | Add the truncated fixture to T027/T028 (with the hand edit recorded), a truncation assertion to T036 and the test table, and a check (T010/T011) that enforces the byte cap on examples and fixtures. |
| C7 | Coverage | MEDIUM | research.md:L249 (R10); tasks.md:L68-75 (T001), L264-267 (T024) | R10's `check.test.mjs` red case "a change script that names an unknown situation or replacement" is in neither T001 nor T024. | Add the case to T024. |
| C8 | Coverage | MEDIUM | research.md:L263-264 (R10); data-model.md:L217; tasks.md:L87-96 (T004) | T004 enumerates coherence red cases for rules 1, 2, 4, 5 and 6, and omits both rule-3 cases R10 lists (`documentCount` off by one; `listDocuments` not equal to `documents`). | Add the two rule-3 cases to T004. |
| C9 | Coverage | MEDIUM | plan.md:L106 (Constitution Check VIII); tasks.md:L463-467 (Traceability) | Plan row VIII says "Every FR has a failing-first test or a plant". FR-015 and FR-015a (provenance content), FR-018 (the six situations exist) and FR-020 (no reader, no crate, `contracts/spec-kitty/` unchanged) map only to authoring tasks, manual checks or "every phase's review". FR-018 in particular could be a failing test over `spec-kit.fixtures.json` `situations`. | Add a red test for FR-018 (situation set) and, where feasible, FR-020 (no diff under `contracts/spec-kitty/`, no new crate), or correct the plan's row VIII to name the FRs that are review-judged. |
| C10 | Coverage | MEDIUM | plan.md:L63-75; tasks.md:L179-180 (T015), L312-321 (T034), L416-417 (T046) | The budgets are defined on the pull request's CI run, but T015 and T046 record times after local runs and do not say where the figures come from. Phase 3 adds the largest new cost (no-copy over more than 2 MiB of raw trees, plant 4), and T034 records no time, so a breach would surface only in phase 4. | State in T015/T046 the source of each figure (CI run id, or a local figure marked as such), and add a timing record to T034. |
| A1 | Ambiguity | MEDIUM | tasks.md:L87-96 (T004), L145-147 (T010), L300-301 (T031); plan.md:L237-238 | Phase-1 red T004 tests rules 1, 2, 4 and 6 on in-test situations, so phase 1 cannot go green unless those rules are implemented in phase 1. T010 says `coherence.mjs` implements "rule 5 and the in-test situation API that phase 3 extends", and T031 says phase 3 "applies all six rules". It is unclear whether rules 1-4 and 6 are written in T010 (applied to in-test situations) or in T031. | Reword T010: implement all six rules in phase 1, with only rule 5 applied to the examples, and T031 only applies them to the fixtures and step views. |
| I1 | Inconsistency | MEDIUM | tasks.md:L408 (T046), L342 (Phase 4 independent test); package.json:L11; gates/dormant.json (`typecheck`); contracts/client-port.md:L68, L243 | T046 runs `pnpm typecheck`, which is `pnpm -r typecheck` and includes mission-ui, a gate listed as dormant because it cannot pass honestly yet. The phase's independent test and the active mission-shell gate use `pnpm --filter @moes-media/mission-shell typecheck`, whose tsconfig covers `test/**/*.ts`. | Use the filtered mission-shell typecheck in T046 and client-port.md, and report the workspace typecheck as not run (dormant) rather than as a pass (constitution VIII). |
| I2 | Inconsistency | MEDIUM | spec.md:L329-330 (SC-003); spec.md:L251-252 (FR-011); research.md:L451-458 (R15); tasks.md:L350-352 (T035) | SC-003 says "Adding a resource ... 1 of 1 seeded mutations". FR-011 also covers change-event kinds, and the plan (R15) and T035 use two seeded mutations. R15 asks analysis to check this: the plan is stricter than the spec, not contrary to it, but the approved spec's success criterion is out of date. | Amend SC-003 to "a resource or a change-event kind ... 2 of 2 seeded mutations" through the spec flow (operator approval), or record that the plan supersedes the wording. |
| I3 | Inconsistency | MEDIUM | spec.md:L284-286 (FR-019), L156-158 (US3 scenario 4); research.md:L365-367 (R11), L424-425 (R13); tasks.md:L254-255 (T022), L293-295 (T030) | FR-019 says the only exceptions to "nothing reads the raw trees" are two plain-text scans (hygiene and no-copy). R11/R13 add a third reader: `no-parse.mjs` lists the paths under each raw tree and searches "tracked files" as text. That set includes the raw-tree files unless they are excluded, and no task says whether they are. | State in T030 that no-parse's text search excludes the raw trees, and that its entry check is a path listing only, and record this third, path-only reader as consistent with FR-019 (or amend FR-019 to name it). |
| I4 | Inconsistency | MEDIUM | tasks.md:L156-160 (T012), L303 (T031), L310-311 (T033), L270-271 (T026) | The full `contract:check` wiring (no-copy, no-parse) is changed in T031 and its wiring assertion is updated afterwards in T033, in the green part of phase 3, not in the phase-3 red commit T026. The wiring change is a test written after the implementation. Plant 4 still proves no-copy runs, so this is not judged a breach of constitution VIII, but it departs from the red-first pattern the tasks state (L17-19). | Move the wiring.test.mjs update to the full R10 form into the phase-3 red commit (T021-T026). |
| I5 | Inconsistency | LOW | spec.md:L301-305 (Key Entities); data-model.md:L95; contracts/stage-derivation.md:L13-18 | Terminology drift: the spec's Document kinds omit `quickstart`, and its Evidence kinds omit `section-present`. Both exist in the contract. | Align the spec's Key Entities lists with the data model at the next spec touch. |
| I6 | Inconsistency | LOW | adr/0001-spec-kit-client-port.md:L3; approvals.md (plan approve 2026-12-22T01:18:00Z) | FR-010 requires the port decision to be recorded before tasks. The plan gate approved it, but the ADR still reads "Status: proposed with the plan". | Set the ADR status to accepted, with the plan-gate reference. |
| C11 | Coverage | LOW | spec.md:L336-337 (SC-006); tasks.md:L223-225 (T020) | SC-006 requires hygiene and no-I/O to pass on every commit. T020 (phase 2) runs neither, and no task checks the red commits. | Add `pnpm hygiene` (and `pnpm lint:no-io`) to T020, or state that the commit guard covers them. |
| I7 | Inconsistency | LOW | constitution III; tasks.md:L442-443 (Implementation strategy), L180, L224-225 | Constitution III requires both sides of a contract to change in the same change. Phase 1 commits the schema and TypeScript types before phase 2 adds the Rust structs. This holds only if the mission lands as one pull request, which the tasks do not state. | State that the four phases land in one pull request, and that phase 1 is never landed without phase 2. |
| U4 | Underspecification | LOW | tasks.md:L355 (T036); packages/mission-shell/package.json (dependencies) | "Every read over every situation validates" in the mission-shell `logic` project names no validator. mission-shell declares no `ajv`, no dependency may be added, and resolution would rely on the root devDependency. | Name the validator and how the test reaches it (root `ajv` through workspace resolution, or a validation already done by `check.mjs` that the test relies on). |
| U5 | Underspecification | LOW | tasks.md:L109-111 (T007); data-model.md:L86-87 | `Evidence` fields are defined in contracts/stage-derivation.md § Inputs, not in data-model.md. T007 writes "schemas for every component" citing R1, R2, R6, R7 and data-model.md only. | Cite contracts/stage-derivation.md § Inputs in T007 for the `Evidence` component. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 versioned-schema | Yes | T007, T008, T001 | |
| FR-002 seven-resources-and-stream | Yes | T007, T001 | |
| FR-003 derived-stage-with-evidence | Yes | T003, T007, T010 | |
| FR-003a derivation-table-normative | Yes | T003, T008, T010, T014, T023, T031 | |
| FR-004 unknown-representable | Yes | T007, T003 | |
| FR-005 rust-expressible-constructs | Yes | T002, T010, T014 | |
| FR-005a rust-structs-round-trip | Yes | T016, T018, T019, T025 | red mechanics: U1 |
| FR-006 version-rules | Yes | T007, T008, T037 | |
| FR-007 gates-cover-schema | Yes | T001, T009, T011, T012, T014 | |
| FR-008 separate-from-vendored-checks | Yes | T005, T012, T015 | |
| FR-009 fail-on-not-run-or-zero | Yes | T001, T005, T011, T024 | |
| FR-010 client-port-decision | Yes | T041 | ADR status: I6 |
| FR-011 port-coverage-test | Yes | T035, T040, T045 | SC wording: I2 |
| FR-012 stub-serves-and-scripts | Yes | T036, T042 | |
| FR-012a typed-failures-hold-break | Yes | T036, T037, T042 | |
| FR-013 no-io | Yes | T041, T042, T046 | |
| FR-014 existing-consumers-unchanged | Yes | T038, T043, T046 | |
| FR-015 generated-corpus-provenance | Yes | T027, T029, T034 | no failing test: C9 |
| FR-015a hand-authored-json | Yes | T028, T029 | no failing test: C9 |
| FR-016 scrub-and-hygiene | Yes | T027, T034 | |
| FR-017 no-copy-check | Yes | T021, T030, T033 | |
| FR-018 corpus-situations | Yes | T027, T028 | no failing test: C9 |
| FR-019 raw-trees-not-parsed | Yes | T022, T030 | scope of no-parse: I3 |
| FR-020 out-of-scope | Yes | T018, phase reviews | no failing test: C9 |
| SC-001 one-schema-all-validated | Yes | T001, T007, T011 | |
| SC-002 stub-exercises-all | Yes | T036, T037 | |
| SC-003 seeded-mutation-caught | Yes | T035 | I2 |
| SC-004 stages-have-evidence | Yes | T003, T010, T023, T031 | |
| SC-005 provenance-reproduces | Yes | T029, T034 | manual by design (R11) |
| SC-006 hygiene-no-io-every-commit | Yes | T015, T034, T046 | C11 |
| SC-007 rust-round-trip-all | Yes | T016, T025 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Project.kind`, `.specKitVersion`, `.integration`, `.constitution`, `.featureDirectory`, `.featureCount` | data-model.md:L31-38 | T007, T018 | Cited. |
| `KnownString.value`, `UnknownValue.reason` | data-model.md:L40-50 | none | C1 (T004 is test-only). |
| `FeatureSummary.id`, `.title`, `.path`, `.stage`, `.documentCount`, `.taskCount` | data-model.md:L56-63 | T007, T018 | Cited. |
| `Stage.state`, `.value`, `.evidence` | data-model.md:L78-84 | T007, T018 | Cited. |
| `DocumentRef.kind`, `.path`, `.size` | data-model.md:L91-97 | T007, T018 | Cited. |
| `DocumentContent.*` | data-model.md:L102-108 | none (generic) | C2. Byte cap enforcement: C6. |
| `Tasks.state`, `Tasks.path`, `TaskGroup.line`, `Task.line`, `.checked`, `.text` | data-model.md:L112-126 | none | C3. |
| `TaskGroup.title`, `Task.id`, `Task.parallel`, `Task.story` | data-model.md:L121-126 | T007 | Cited. |
| `UnknownEntry.rawKind` | data-model.md:L130 | T007, T018 | Cited. |
| `UnknownEntry.path`, `.line` | data-model.md:L130 | T018 (`UnknownEntry.*`) | C3: not in T007. |
| `ChecklistSummary.path`, `.total`, `.checked` | data-model.md:L137 | none (generic) | C3. |
| `WorkflowRun.state`, `.featureId`, `.startedAt`, `.endedAt` | data-model.md:L145-153 | T007, T018 | Cited. |
| `WorkflowRun.id`, `.workflow`, `.steps` | data-model.md:L147-153 | T018 (`WorkflowRun.*`) | C4: not in T007. |
| `ChangeEvent.seq`, `.kind` | data-model.md:L157-167 | T007, T018, T028 | Cited. T024's "opening with `reset` `opened` at 1" matches the script's single subscription. |
| `ChangeEvent.reason`, `.resource` | data-model.md:L159-160 | T018 (`ChangeEvent.*`) | C4: T007 prose only. |
| `ResourceRef.type` | data-model.md:L169-177 | T007, T018, T028 | Cited. |
| `ResourceRef.featureId`, `.path` | data-model.md:L173-175 | none | C4. |
| `NotFound.type`, `.title`, `.resource` | data-model.md:L199-202 | none (generic) | C5. |
| `schemaVersion` (all carriers) | data-model.md:L17-27 | T007 (section only) | C5. T001 and T037 restate `^0\.[0-9]+$` and the exact `major.minor` rule consistently. |

No task-stated constraint contradicts data-model.md. T018's `u32`/`u64` sizing, T001's version pattern, T021's 200-character
threshold (250 seeded, 199 not flagged) and T037's `"1.0"`/`"0.2"` rejections all agree with their sources.

**Constitution Alignment Issues:** none found at MUST level.

- I: the port and stub use JSON imports and explicit stepping, with no timers (T041, T042), under the no-I/O gate.
- II: nothing parses Spec Kit files, and no host code is added.
- III: both sides plus a wire test are planned. Landing as one change is not stated: I7.
- VI: the existing `@moes-media/*` scope is kept, as the rename rule allows. Rust names follow mission 005.
- VIII: red tests are placed in `tests/` and red commits are planned for every phase. The tooling can't produce the
  required red evidence as the tasks describe it (U1, U2, U3): this is a feasibility gap, not a principle conflict.
- IX, X: review lenses and signed-off commits are present.

**Unmapped Tasks:** none. T006, T015, T017, T020, T026, T034, T039 and T046 are commit, check and gate steps of mapped
phases.

**Metrics:**

- Total Requirements: 31 (24 FR, 7 SC)
- Total Tasks: 46
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issue. The 8 HIGH findings should be resolved before `/speckit-implement`:
  - U1, U2, U3: the red/green evidence the tasks require cannot be produced as written. U2 (no vitest suite in the
    story test command) and the dependency side of U3 need an operator decision, because the fix lies in shared
    tooling, outside this mission's paths.
  - C1-C5: a single edit of T007 (and T018) that cites every constrained field as `data-model.md` `Entity.field`.
- MEDIUM: edit tasks.md for C6-C10, A1, I1 and I4, and edit research.md or plan.md for I3 and C9's row-VIII wording.
  I2 needs a spec amendment of SC-003 through the spec flow, with operator approval.
- LOW: I5 and I6 are documentation touch-ups. C11, I7, U4 and U5 are one-line additions to tasks.md.
- Suggested commands: edit tasks.md manually for U1, U3, C1-C10, A1, I1, I4, C11, I7, U4 and U5. Run /speckit-specify
  with refinement for I2 and I5. The operator decides on U2 and on the dependency part of U3.
