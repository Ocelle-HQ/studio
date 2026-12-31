---
verify: 2
input_digest: sha256:c553d40e69a7417b14b63ec09c22227967c7170f13602c852989db504d600ff5
---

# Squad round 1: verify 2

Checked against the artifacts at commit 1d8c7841. That commit applies the operator's answer to OQ-1 from the plan gate
(approvals.md, 2026-12-30T13:03:15Z). Since fixes 1 (60b32550), the design files changed only in that commit. It adds
one apply-only check: a patch that sets or resets a `tools.<tool id>.customLocation` field, when the capabilities lack
`tools.edit-path`, gets `capability-missing` and the host is not called. That check is contract § Entry points step 4,
plan D8 step 4, spec FR-027, FR-028, FR-030 and US5 scenario 13, and the data-model intent table. The contract steps
after it are renumbered 5 to 7. The rows below use the new numbers. Fork rows are judged against the operator's
choices in `refute.md` (commit 08e7b8ef).

The OQ-1 change was checked for new contradictions. Spec, plan, contract, data-model and quickstart agree on the order
(capability, member, patch validation, location capability, host call) and on the code (`capability-missing`, a shell
code that D7's validator still rejects from a host). No artifact cross-references the old contract step numbers. The
check reads only the decoded, valid patch's field names, which data-model § PreferencesPatch defines. Plan line 398
still says "checks only `settings.write`", but only as the quoted original question under "The question as asked",
below the recorded answer. That is history, not a contradiction. The host rule in FR-030 and contract § Host
enforcement is unchanged, so the shell check stays advisory.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-ARCHITECTURE-1-001 | resolved | research R4 and plan D6 no longer say the logic project already imports mission-ui values. They name the side-effect-free deep path `@moes-media/mission-ui/src/contract/settings/index` (the C-002 precedent) for every Node consumer and keep the root re-export for screens. D6 adds the module-graph assertion (no `elements/`, `lit` or `@spec-kitty/*`). Unchanged by 1d8c7841. |
| PLAN-ARCHITECTURE-1-002 | resolved | Option (a). The guarded entry points live in `src/settings/host-settings.ts`, outside the `{core,controller,intents}` glob of eslint.config.mjs:481. `core/host.ts` declares the members with `import type` only. The new step 4 adds logic only to that module and needs no import in core. |
| PLAN-ARCHITECTURE-1-003 | resolved | `pnpm lint:data-driven` is in phases 3 and 4 and quickstart § 2. Constraints, D6 and D12 keep every settings literal in mission-ui `src/contract/settings/` (allow-listed) without widening the allow-list. The new check uses the capability name `tools.edit-path` and the field pattern, so it falls under that rule (exported constants). |
| PLAN-ARCHITECTURE-1-004 | resolved | Option (a). `src/shell.ts` re-exports the seven `safe*` entry points, `createLateResults` and the settings types, and `settings-surface.test.ts` pins them. The apply signature is unchanged by 1d8c7841. |
| PLAN-ARCHITECTURE-1-005 | resolved | D12 extends SHELL_BOUNDARY_PATTERNS with `**/settings-fixture` and `**/contracts/studio/**/*.json` and ignores `**/client/settings-fixture.ts`. eslint.config.mjs is in the phase 4 paths, and the graph-walk test stays as the second check. |
| PLAN-ARCHITECTURE-1-006 | resolved | Option (a). The pure `validateResult(entryPoint, capabilities, issued, request, answer)` is in `validate.rs` (phase 2) and `validate.ts` (phase 3). Both parity suites compare `expect.outcome`, and the `result:*` format defines `input` and `expect.outcome`. The new step 4 runs before the host call and is not a validator rule, so the fixture format is unaffected. |
| PLAN-ARCHITECTURE-1-007 | resolved | Phase 3 and quickstart § 2 use the mission-shell `typecheck` plus a scoped `tsc --noEmit` on `packages/mission-ui/src/contract/settings/*.ts`, and report the package-wide typecheck as not run (dormant). The nit from verify 1 about the scoped `tsc` options list remains, but nothing contradicts it. |
| PLAN-ARCHITECTURE-1-008 | resolved | D14 requires `mission_status_health` to name every variant of the three `#[non_exhaustive]` enums with no wildcard arm, as the totality evidence. `settings_health.rs` pins today's rows. |
| PLAN-CONTRACT-1-002 | resolved | data-model § Host requests defines TestToolRequest and BrowseRequest (no `schemaVersion`). The contract has the `envelope`, `request:testTool` and `request:browseExecutable` fixture kinds with valid and invalid fixtures, and `result-test-tool-mismatch`. |
| PLAN-CONTRACT-1-004 | resolved | Contract § Decode order checks a tagged union's discriminator first and runs uniqueness at the duplicate's key field. Fixtures cover bad discriminators, foreign keys and `first-error-duplicate-then-bad`. |
| PLAN-CONTRACT-1-005 | resolved | data-model § PreferencesSnapshot uses `unknown-field` under `application`, which matches the contract. It states that `application` is optional and that empty objects are omitted. Five snapshot fixtures pin these rules. |
| PLAN-CONTRACT-1-006 | resolved | No artifact contains `offerWith`. D11 and contract § Fixture format make both harnesses strict (unknown keys, the `name` stem, canonical or code plus path, capability fixture references, the minimum-list assertion). |
| PLAN-CONTRACT-1-007 | resolved | `schemaVersion` is valid when its numeric value is 1 (Rust compares the f64 value), and the canonical form writes `1`. `capabilities-schema-version-float` pins it. |
| PLAN-CONTRACT-1-008 | resolved | plan D7, data-model § PreferencesSnapshot result rules and contract § Entry points step 6 (formerly 5) make a missing `project` under a project binding `malformed-answer`. `result-snapshot-project-missing` pins it. |
| PLAN-CONTRACT-1-009 | resolved | R6 drops "all keys are ASCII". Contract step 3 requires code-point comparison in TypeScript, and the astral fixtures cover an object and a patch `set`. |
| PLAN-CORRECTNESS-1-003 | resolved | Contract § Decode order step 1 limits `malformed-patch` to the FR-024 causes. A wrong-typed `set` value is `invalid-value`, a bad `projectId` is `invalid-scope`, and a non-string `scope` is `malformed-patch`. Fixtures pin each. |
| PLAN-CORRECTNESS-1-004 | resolved | D7, data-model § SettingsResult and contract step 6 (formerly 5) make every failure code outside the host list `malformed-answer`, including the shell's own codes. `capability-missing` from step 4 is a shell code, so this stays consistent. `result-read-cancelled` pins it. |
| PLAN-CORRECTNESS-1-006 | resolved | Phases 2 and 3 list FR-020 and SC-004 and name `dashboard-fixtures-carry-no-paths-or-mutations` in both parity suites. |
| PLAN-CORRECTNESS-1-007 | resolved | Option (b). The apply entry point takes a PatchDetail with no `projectId` and fills it from the envelope before validation (D8 step 3, contract step 3, data-model § PatchDetail, spec FR-027). The new step 4 runs on the filled patch and does not reopen the identity path. |
| PLAN-CORRECTNESS-1-008 | resolved | data-model § Late-result helper settles the entry whenever `accept` returns true, whatever the outcome. The duplicate-answer test includes a failure outcome. |
| PLAN-SECURITY-1-001 | resolved | Option (a). FR-030 and contract § Host enforcement make the shell check advisory and require hosts to refuse with `not-permitted`, pinned by `result-test-not-permitted` and `result-apply-not-permitted`. OQ-1 is now answered (yes). The shell also refuses a `customLocation` patch without `tools.edit-path`, which matches the host rule on the same field and leaves the host as the authority. |
| PLAN-SECURITY-1-002 | resolved | Contract § Absolute location "Use of a location" limits a location to the program path of a direct process start (no shell, splitting, expansion or command line), names #76, 016 and 017, and leaves `.bat`/`.cmd` to #76. |
| PLAN-SECURITY-1-003 | resolved | Option (a). A host without `tools.edit-path` must omit the snapshot `device` and every observation `location`. D7's validator returns `malformed-answer` otherwise, pinned by the two `*-without-edit-path` result fixtures. Unchanged, and consistent with the new outbound check. |
| PLAN-SVELTE-1-004 | resolved | D12 and the contract table give full signatures, with the host and the resolved capability set as explicit arguments and no module state. The step 4 check reads the `capabilities` argument, so it needs no new state. |
| PLAN-TESTABILITY-1-003 | resolved | Contract § Minimum fixture names has the "First error (multi-defect)" group, and D3 refers to it. |
| PLAN-TESTABILITY-1-004 | resolved | D12 gives `settings-boundary.test.ts` a positive control that is red before phase 4 (`src/testing.ts` reaches the fixtures through `src/client/settings-fixture.ts`) and keeps the negative assertion as a guard outside the red set. |
| PLAN-TESTABILITY-1-005 | resolved | D12 meets the mount half structurally, and `settings-surface.test.ts` pins the unchanged signatures and the absence of entry-point references in `Shell.svelte`, `src/ui/**` and `src/controller/**`. The SC-003 evidence is recorded as "logic tests pass unchanged; browser mount tests not run (#69)". |
| PLAN-TESTABILITY-1-007 | resolved | The plan's row 1 test names absent, sync throw, async rejection, non-decoding value and each fixture set, each with the console spy and the unhandled-rejection check. Quickstart § 2 agrees. |
| PLAN-TESTABILITY-1-008 | resolved | D1 adds the field-ownership table check to `settings-parity.test.ts` against an FR-022 list in the test and makes the published README the authority after phase 1. |
