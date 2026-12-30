---
verify: 3
input_digest: sha256:4f157ebab54329f6505ad46688c0e106bf4e1cc5b315fe4f33dc855c879c6758
---

# Squad round 1: verify 3

Checked against the artifacts at commit 6c6fe136. Since verify 2 (b1dc5220), the design files changed only in that
commit. It resolves the post-task analysis findings (analysis-report.md, 2ea015c2) and applies the operator's I1
decision, option (a). Fork rows are judged against the operator's choices in `refute.md`.

The changes in 6c6fe136 were checked for new contradictions:

- FR-004 is amended. `totals` needs a row in each FR-018 total, and the valid inventory fixtures together cover
  every FR-015 availability. The contract minimum list, the harness rule, D11 and quickstart § 2 all say the same.
  US3 scenario 6 still matches.
- New invalid fixtures: `capabilities-schema-version-2`, eight observation fixtures and `patch-reset-duplicate`.
  Their codes and paths match data-model (null optional, duplicate actions and reset duplicates →
  `invalid-value`), the duplicate-at-the-later-element rule and the FR-024 split.
- The intent group now has one valid and one invalid fixture per data-model intent, including
  `studio-open-setup-guidance`.
- Phases 2 to 4 now start with a signatures-only scaffold commit. The D6 module-graph check and the phase 4 negative
  boundary, mount-reference and `hostLabel` cases are guards. The positive control and the pinned exports stay red,
  because the scaffold neither exports the new modules nor wires `testing.ts`.
- Quickstart § 5 adds static SC-005 evidence. It touches no confirmed finding.

No row below is weakened.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-ARCHITECTURE-1-001 | resolved | research R4 and plan D6 name the side-effect-free deep path `@moes-media/mission-ui/src/contract/settings/index` for every Node consumer and keep the root re-export for screens. The D6 module-graph assertion (no `elements/`, `lit` or `@spec-kitty/*`) is still planned; 6c6fe136 only reclassifies it as a guard that passes against the phase 3 scaffold, which leaves the check in place. |
| PLAN-ARCHITECTURE-1-002 | resolved | Option (a). The guarded entry points stay in `src/settings/host-settings.ts`, outside the `{core,controller,intents}` glob. `core/host.ts` declares the members with `import type` only. The phase 4 scaffold adds that file with signatures only, so the layering is unchanged. |
| PLAN-ARCHITECTURE-1-003 | resolved | `pnpm lint:data-driven` is still in phases 3 and 4 and quickstart § 2. Constraints, D6 and D12 keep every settings literal in mission-ui `src/contract/settings/` without widening the allow-list. The new fixtures and quickstart § 5 add no shell literals. |
| PLAN-ARCHITECTURE-1-004 | resolved | Option (a). `src/shell.ts` re-exports the seven `safe*` entry points, `createLateResults` and the settings types, and `settings-surface.test.ts` pins them. The phase 4 scaffold leaves its new modules not yet exported, so the pinned exports stay red until green. |
| PLAN-ARCHITECTURE-1-005 | resolved | D12 still extends SHELL_BOUNDARY_PATTERNS with `**/settings-fixture` and `**/contracts/studio/**/*.json` and ignores `**/client/settings-fixture.ts`. eslint.config.mjs is in the phase 4 paths, and the graph-walk test stays as the second check. |
| PLAN-ARCHITECTURE-1-006 | resolved | Option (a). The pure `validateResult` is in `validate.rs` (phase 2) and `validate.ts` (phase 3). Both parity suites compare `expect.outcome`. 6c6fe136 adds no result fixture and does not change the `result:*` format. |
| PLAN-ARCHITECTURE-1-007 | resolved | Phase 3 and quickstart § 2 still use the mission-shell `typecheck` plus a scoped `tsc --noEmit` on `packages/mission-ui/src/contract/settings/*.ts`, and report the package-wide typecheck as not run (dormant). The constitution VIII row repeats that it is not relied on. |
| PLAN-ARCHITECTURE-1-008 | resolved | D14 still requires `mission_status_health` to name every variant of the three `#[non_exhaustive]` enums with no wildcard arm. `settings_health.rs` pins today's rows. Not touched by 6c6fe136. |
| PLAN-CONTRACT-1-002 | resolved | data-model § Host requests defines TestToolRequest and BrowseRequest. The contract keeps the `envelope`, `request:testTool` and `request:browseExecutable` fixture kinds with valid and invalid fixtures, and `result-test-tool-mismatch`. |
| PLAN-CONTRACT-1-004 | resolved | Contract § Decode order still checks a tagged union's discriminator first and runs uniqueness at the duplicate's key field. The new `observation-duplicate-action` and `patch-reset-duplicate` fixtures report at the later duplicate, which matches that rule and data-model (`actions` duplicate and `reset` duplicates → `invalid-value`). |
| PLAN-CONTRACT-1-005 | resolved | data-model § PreferencesSnapshot uses `unknown-field` under `application`, which matches the contract. `application` is optional and empty objects are omitted. The five snapshot fixtures are unchanged. |
| PLAN-CONTRACT-1-006 | resolved | No artifact contains `offerWith`. Contract § Fixture format, D11 and quickstart § 2 keep both harnesses strict. The new assertion (the valid inventory fixtures together cover every availability) is stated the same way in all three and in FR-004, so it adds no conflict. |
| PLAN-CONTRACT-1-007 | resolved | `schemaVersion` is valid when its numeric value is 1, and the canonical form writes `1`. `capabilities-schema-version-float` pins it. The new `capabilities-schema-version-2` (`invalid-value`, resolved to the empty set) matches data-model line 21 and spec § Edge Cases. |
| PLAN-CONTRACT-1-008 | resolved | plan D7, data-model § PreferencesSnapshot result rules and contract § Entry points step 6 make a missing `project` under a project binding `malformed-answer`. `result-snapshot-project-missing` pins it. |
| PLAN-CONTRACT-1-009 | resolved | R6 no longer says "all keys are ASCII". Contract step 3 requires code-point comparison in TypeScript, and the astral fixtures cover an object and a patch `set`. |
| PLAN-CORRECTNESS-1-003 | resolved | Contract § Decode order step 1 limits `malformed-patch` to the FR-024 causes. The fixtures for a wrong-typed `set` value, a bad `projectId` and a non-string `scope` remain. The new `patch-reset-duplicate` is `invalid-value`, matching data-model § PreferencesPatch, and FR-024 does not list reset duplicates as `malformed-patch`. |
| PLAN-CORRECTNESS-1-004 | resolved | D7, data-model § SettingsResult and contract step 6 make every failure code outside the host list `malformed-answer`. `result-read-cancelled` pins it. |
| PLAN-CORRECTNESS-1-006 | resolved | Phases 2 and 3 list FR-020 and SC-004 and name `dashboard-fixtures-carry-no-paths-or-mutations` in both parity suites. Quickstart § 2 still lists it. |
| PLAN-CORRECTNESS-1-007 | resolved | Option (b). The apply entry point takes a PatchDetail with no `projectId` and fills it from the envelope (D8 step 3, contract step 3, data-model § PatchDetail, spec FR-027). The new `intent-patch-theme` and the existing `intent-patch-with-project-id` (`malformed-patch`) match that shape. |
| PLAN-CORRECTNESS-1-008 | resolved | data-model § Late-result helper settles the entry whenever `accept` returns true, whatever the outcome. The duplicate-answer test includes a failure outcome. |
| PLAN-SECURITY-1-001 | resolved | Option (a). FR-030 and contract § Host enforcement keep the shell check advisory and require hosts to refuse with `not-permitted`, pinned by `result-test-not-permitted` and `result-apply-not-permitted`. Not touched by 6c6fe136. |
| PLAN-SECURITY-1-002 | resolved | Contract § Absolute location "Use of a location" still limits a location to the program path of a direct process start, names #76, 016 and 017, and leaves `.bat`/`.cmd` to #76. |
| PLAN-SECURITY-1-003 | resolved | Option (a). A host without `tools.edit-path` must omit the snapshot `device` and every observation `location`. D7's validator returns `malformed-answer` otherwise, pinned by the two `*-without-edit-path` result fixtures. |
| PLAN-SVELTE-1-004 | resolved | D12 and the contract table still give full signatures, with the host and the resolved capability set as explicit arguments and no module state. |
| PLAN-TESTABILITY-1-003 | resolved | Contract § Minimum fixture names keeps the "First error (multi-defect)" group, and D3 refers to it. |
| PLAN-TESTABILITY-1-004 | resolved | D12 keeps the positive control (`src/testing.ts` reaches the fixtures through `src/client/settings-fixture.ts`) in the phase 4 red set. The new scaffold adds `settings-fixture.ts` but does not export it or wire it into `testing.ts`, so the control is still red before phase 4. The negative assertion stays a guard. |
| PLAN-TESTABILITY-1-005 | resolved | D12 meets the mount half structurally, and `settings-surface.test.ts` pins the unchanged signatures and the absence of entry-point references, as a guard. The SC-003 evidence is still "logic tests pass unchanged; browser mount tests not run (#69)". |
| PLAN-TESTABILITY-1-007 | resolved | The plan's row 1 test still names absent, sync throw, async rejection, non-decoding value and each fixture set, each with the console spy and the unhandled-rejection check. Quickstart § 2 agrees. |
| PLAN-TESTABILITY-1-008 | resolved | D1 keeps the field-ownership table check in `settings-parity.test.ts` against an FR-022 list in the test and makes the published README the authority after phase 1. |
