---
analyzed_at: 2027-01-01T14:30:35Z
input_digest: sha256:196564b4b0f2def3466205afdf9e52a366b4c25e33fb34a2b87f91cb91c69214
critical: 0
high: 1
medium: 2
low: 6
coverage: 100
---

## Specification Analysis Report

Feature: `specs/018-spec-kit-read-model`, analysis 7, at `bf210cd`. Since analysis 6 (`7a46472`), six commits have
changed the analysed artifacts:

- `73500e7` (T015a);
- `ac6792e` (T016 ticked);
- `6e14186` (phase 2);
- `d36a2bf` (the phase 3 opening fixes: C12, U9, principle II, I14, A1);
- `250a90f` and `f8d64e4` (phase 3);
- `bf210cd` (T038a and research R19, the generated union tags).

`6a34ce4` merged origin/main into the branch between phase 3 and phase 4. spec.md, plan.md, tasks.md, research.md,
data-model.md, contracts/, quickstart.md, approvals.md and the constitution were all loaded again. The following
were also read:

- `scripts/spec-kit-contract/generate.mjs` (L18-47, L116-158);
- the 8 discriminated schemas under `contracts/spec-kit/read-model/schemas/`;
- `packages/mission-ui/src/contract/spec-kit.types.generated.ts`;
- `scripts/terminology.mjs` (L16-23);
- `tooling/speckit/bin/story-suites.mjs` (L86-103);
- `reviews/phase-3/red-phase.log`;
- `packages/mission-shell/src/testing.ts` and `test/port-coverage.test.ts`;
- `contracts/spec-kit/README.md` and the read-model CHANGELOG;
- the output of `tooling/speckit/bin/review-plan.mjs phase 4`.

No `before_analyze` or `after_analyze` hook is registered in `.specify/extensions.yml`.

**T038a's facts, checked against the tree:** they hold. There are 8 discriminated unions, and their `$ref` counts add
up to 25 branches. The generated file has 23 "discriminator enum property added" comments and 2 "enum property
replaced" comments, and `DocumentContentText.encoding` is `"DocumentContentText"`. `SPEC_KIT_LAYOUT.schemas`,
`SPEC_KIT_FILES.types` and `generateTypesSource` exist. `test:contract`'s glob includes
`scripts/spec-kit-contract/*.test.mjs`, and `wiring.test.mjs` asserts it (L26-27). The types file is listed in
`SPEC_KIT_UPSTREAM_TERM_PATHS`, and the terminology rule does not scan `scripts/`. One pointer is wrong: the suite
named in I16.

**Analysis 6 findings, checked against the current artifacts:**

- **C12, U9:** resolved by `d36a2bf`. R11 now has the per-situation table and hand edits E1 to E5, and E5 grows
  `raw/unknown-content/specs/001-starter-log/research.md` past the cap. T031 and T032 cite them. Phase 3's review
  checked them (reviews/phase-3/round-1.md R1-08).
- **I14:** resolved (plan.md:L142, L200). R19 has since made L142 stale again (I15).
- **A1:** resolved. SC-006 now reads "every commit that lands (the squash commit) and on every phase's final commit"
  (spec.md:L337-338). That weakens an approved acceptance criterion, and no spec re-approval row records it (CA2).
- **CA1:** mostly resolved. approvals.md:L13 records the `c009-exception` option-A row with the operator's id. One
  part is still open: no landing step repeats R18 in the PR description. It stays as LOW.
- **I5, U10:** unchanged (LOW).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I17 | Inconsistency | HIGH | tasks.md:L560-563 (T043), L597-598 (T049); packages/mission-shell/src/testing.ts:L7-13; packages/mission-shell/test/port-coverage.test.ts:L268-271; merge `6a34ce4` (main's `b94215e`, 029) | New. T043 says the `./testing` entry exports exactly `['createFixtureClient', 'createSettingsFixtureHost', 'createSpecKitStub', 'settingsFixtures']`, and T049's README row gives the same four names. Since main was merged, `src/testing.ts` also exports `createControllableSettingsHost` (L13). After T048, `Object.keys(testing)` therefore returns five names, and the test T043 prescribes fails at green for a reason that has nothing to do with 018. As written, phase 4 cannot pass T051. T043's explanation ("Mission 030 added two exports") is also out of date: there are now three such exports. | Before phase 4's red commit, list five names in T043 and in T049's README row (the four plus `createControllableSettingsHost`), and correct the explanation of where they come from. T048's "the only entry changes" stays true. |
| CA2 | Constitution | MEDIUM | approvals.md:L7-15; spec.md:L28-31, L337-338 (`d36a2bf`); plan.md:L84-87, L107, L315-327 (`d36a2bf`, `bf210cd`); research.md R11, R19 (L647-668); tasks.md:L473-527 (T038a), L564, L569, L633; constitution VIII, IX | New. **Pending the re-approval gate.** The last approvals are: spec at `52634aa`, plan at `722ecfa`, tasks at `f93c793`. Since then, `d36a2bf` changed the spec (SC-006 weakened from "every commit of this mission"; principle II wording) and the plan. `bf210cd` added T038a, R19 and a new phase-4 scope that includes `generate.mjs`, a test and the generated types. The operator's decisions (A1, principle II, R19 option A) are recorded only as "relayed by orchestrator". No approvals.md row carries the operator's id (VIII), and IX requires explicit operator approval to weaken a quality standard such as SC-006. No approved design contradicts a MUST principle, so this finding is not CRITICAL. | At the re-approval gate, the operator records spec, plan and tasks rows with `tooling/speckit/bin/record-gate.sh`. The notes name SC-006 (A1), principle II and R19 option A (T038a). CA2 closes when those rows exist. |
| I18 | Inconsistency | MEDIUM | tasks.md:L650 ("Never: merge main mid-run"); merge `6a34ce4` (213 paths changed from `ceb26e8`); approvals.md:L12 (drift-main row for `58dc211` only); untracked reviews/phase-4/base.sha (`ceb26e8`); routing record `128d2b5`; plan.md:L208-227 (R16) | New. origin/main was merged after phase 3 was approved and after phase 4's routing record. tasks.md forbids that merge. The only record is "Merge confirmed by orchestrator session…" in the commit body. There is no approvals.md row like the earlier drift-main row. Two effects follow. Phase 4's base (`ceb26e8`) comes before the merge, so `review-plan.mjs phase 4` reports about 100 of main's 029 files (settings, mission-ui elements, `pnpm-lock.yaml`) as phase-4 paths, with the areas that go with them. Main's changes to `packages/mission-shell` also reach the paths that plan R16 lists as shared with 009 only. I17 is one result. | The operator decides whether the merge stands and records it, as a drift-main row or a recorded exception to tasks.md:L650. Before `red.sh 4`, take phase 4's base and routing again after the merge, so that the path set and the lenses cover only 018's work. Add main's 029 to R16 where it touches 018's shared paths. |
| CA1 | Constitution | LOW | research.md:L628-629 ("the pull request description repeats this block"); tasks.md:L52; constitution § Governance | Reduced from MEDIUM. The operator's id is now recorded (approvals.md:L13). § Governance still requires the exception "recorded in the pull request" with scope, rationale and sunset, and no task or landing step says who repeats R18's Exception record in the PR description, or when. | Add it to the landing checklist: the PR description repeats R18's Exception record. CA1 closes at landing. |
| I16 | Inconsistency | LOW | tasks.md:L507-510 (T038a: "records it (the `contract` suite of `story-test.sh`)"); tooling/speckit/bin/story-suites.mjs:L88-103; reviews/phase-3/red-phase.log:L4026-4834 | New. `story-suites.mjs` puts only `scripts/contract/*.test.mjs` in the `contract` suite. Every `scripts/spec-kit-contract/*.test.mjs` runs in the `node` suite, as phase 3's red log shows (`story-test: node: scripts/spec-kit-contract/check.test.mjs`). The new test will still run and be recorded; only the pointer for the phase-4 reviewer is wrong. | Change it to "the `node` suite". |
| U13 | Underspecification | LOW | tasks.md:L511-518 (T038a "copy the input in memory"); scripts/spec-kit-contract/generate.mjs:L153-158; contracts/spec-kit/read-model/schemas/ChangeEvent.yaml (and 7 others) | New. `generateTypesSource` passes openapi-typescript a file URL, and openapi-typescript resolves the relative `$ref`s of 8 separate schema files itself. T038a does not say what "the input" copied in memory is, or how the external `./<Branch>.yaml` references are resolved in it. The outcome constraints make the result checkable: component names and refs unchanged, and a diff limited to the 25 tag sites and their JSDoc. | Name the mechanism in T038a, or state that any mechanism is acceptable if it meets those outcome constraints and the byte comparison. |
| I15 | Inconsistency | LOW | plan.md:L142 (`# R1–R18`), L176 (`# one per script + wiring.test.mjs + layout.test.mjs`), L127-132; research.md:L644-645; tasks.md:L11 ("R1 to R19"); approvals.md:L13 | New. The plan's documentation tree gives R1-R18, but R19 exists. The scripts tree comment does not mention `discriminator.test.mjs`. Plan L132 and research L644-645 still say that the operator's id for R18 "is recorded … at the re-approval gate", but that row now exists (L13). The Constitution Check has no re-check entry for R19, where III still reads Pass. Nothing depends on these passages. | At the next plan edit: R1-R19; add `discriminator.test.mjs` to the L176 comment; use the past tense and cite approvals.md:L13; add a one-line III re-check for R19. |
| I5 | Inconsistency | LOW | spec.md:L302-306 (Key Entities); data-model.md:L95; contracts/stage-derivation.md:L13-18 | Open since analysis 1. The spec's Document kinds omit `quickstart`, and its Evidence kinds omit `section-present`. | Align them at the next spec edit. |
| U10 | Underspecification | LOW | data-model.md:L91-109, L214-229; tasks.md T032 | Open since analysis 3. No coherence rule ties `DocumentRef.size` to `DocumentContent.size` for the same file. | Add a coherence rule with a red case, or state why the sizes may differ. |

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
| FR-012 stub-serves-and-scripts | Yes | T041, T047, T032 | T032 done (C12 resolved) |
| FR-012a typed-failures-hold-break | Yes | T041, T042, T047 | |
| FR-013 no-io | Yes | T046, T047, T051 | |
| FR-014 existing-consumers-unchanged | Yes | T043, T048, T051 | I17 (T043's list) |
| FR-015 generated-corpus-provenance | Yes | T031, T033, T038 | done (U9 resolved) |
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

Since analysis 6, data-model.md has changed in one line only: L48, which now says "version file" and sets no
constraint. T038a cites no data-model field. It takes its expected tag literals from the schema YAML, and those match
the discriminator fields data-model.md defines (`ChangeEvent.kind`, `ResourceRef.type`, `DocumentContent.encoding`,
the `state` tags). T032 now names the raw file behind the truncated `DocumentContent`, and it agrees with
`DocumentContent.truncated`/`.size` and the 262144-byte cap.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `DocumentContent.truncated`, `.size`, `.text`, `.encoding` | data-model.md:L102-109 | T008, T032 (tasks.md:L403-410) | Cited and consistent. The E5 raw file is 300854 bytes, and the fixture carries the first 262144 bytes (phase-3 review R1-08). T038a fixes `encoding`'s generated literal (`utf-8`/`binary`). |
| `ChangeEvent.seq`, `.kind`; `ResourceRef.type` | data-model.md:L158-178 | T008, T021, T032 | Cited and consistent. T038a makes the generated `kind` and `type` literals equal the `const`s. |
| All other fields | data-model.md:L17-203 | T008, T021, T042 | Cited; no contradiction. |

No task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:**

- **CA2 (MEDIUM, pending the gate):** the spec, plan and tasks changed after their last approval rows. One of the
  changes weakens SC-006, which IX covers. The operator's decisions have no row with the operator's id (VIII).
- **CA1 (LOW):** R18 still has to be repeated in the PR description (§ Governance).
- III: T038a brings the generated frontend types into line with the wire, which the Rust structs and ajv already
  follow. Schema, bundle and Rust stay the same, and a test pins the TypeScript literals. This agrees with III.
  `review-plan.mjs phase 4` classes the phase as `cross-runtime-contract` and applies the contract and frontend
  lenses. It drops rust-host, as it did for phase 1 (no Rust path).
- VII: SC-006 now matches VII's "every commit that lands", with phase ends added.
- VIII: T038a's test goes into the tests-only red commit and fails on assertions at both the base and the scaffold.
  I16 concerns only the name of the suite.
- I, II (amended wording cited correctly), IX, X: no conflict.

**Unmapped Tasks:** none. T038a maps to FR-007, FR-010 and R19 (tasks.md:L673), and T015a maps to VII and R18.

**Metrics:**

- Total Requirements: 31 (24 FR, 7 SC)
- Total Tasks: 53 (T001-T051, T015a, T038a; 39 done, all of phases 1 to 3)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There is no CRITICAL finding. **I17 (HIGH) must be fixed before phase 4's red commit (T044).** Edit tasks.md by
  hand: T043's exact `./testing` list and T049's README row become five names, with `createControllableSettingsHost`.
- **I18:** the operator decides whether merge `6a34ce4` stands and records it with `tooling/speckit/bin/record-gate.sh`
  (drift-main) or as an exception to tasks.md:L650. Phase 4's base and routing are then taken again after the merge,
  before `red.sh 4`.
- **CA2:** at the re-approval gate, the operator records spec, plan and tasks rows with
  `tooling/speckit/bin/record-gate.sh`. The notes name SC-006 (A1), principle II and R19/T038a.
- LOW, do not block: I16 and U13 (T038a wording) with the I17 edit. I15 at the next plan edit, and I5 at the next
  spec edit. U10 needs one coherence rule. CA1 is settled at landing (the PR description repeats R18).
- Suggested commands:
  - edit tasks.md by hand (T043, T049, T038a) for I17, I16 and U13;
  - the operator runs `tooling/speckit/bin/record-gate.sh` for I18 and CA2;
  - run `/speckit-squad-analyze` again after the tasks.md edits.
