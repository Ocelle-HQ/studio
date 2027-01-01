# Phase 1 evidence: Settings routes and navigation

Phase base: `7576bd924ea52e5bc0a58784d40288011873cd83` (`base.sha`, the merge of `main` with mission 030).

## T001: landed 030 against research R1, R12 and R13

030 squash commit on `main`: `650f6fc8a14ddf4d0241255f8a35c1b4977e75a1 feat(settings): tool vocabulary contract and
shell settings surface (#73) (#199)`.

| R1 item | Landed | Result |
|---|---|---|
| Entry points | `src/settings/host-settings.ts` exports `safeCapabilities`, `safeReadToolInventory`, `safeReadPreferences`, `safeTestTool`, `safeBrowseExecutable`, `safeApplyPreferencesPatch`, `safeRescanTools`; `src/core/late-results.ts` exports `createLateResults`; all re-exported from `src/shell.ts` | same |
| Types | `SettingsResult`, `RequestEnvelope`, `PatchDetail`, `TestToolRequest`, `BrowseRequest`, `CapabilitySet` (deep contract path) and `LateResults` (`core/late-results`), type-only in `src/shell.ts` | same |
| Vocabulary | `packages/mission-ui/src/contract/settings/index.ts` re-exports constants, types, decoders and rules: `decodeIntentPayload`, `viewingImpact`, `inventoryTotals`, `offerAction`, `offeredActions`, `isAbsoluteLocation` present; the mission-ui root re-exports the vocabulary (`export * from './contract/settings/index.js'`) | same |
| Capability names | `CAPABILITIES` = `settings.read`, `settings.write`, `tools.observe`, `tools.scan`, `tools.test`, `tools.browse`, `tools.edit-path`, `diagnostics.read` | same |
| Intent names | `INTENT_NAMES` = the six `studio-` intents (`studio-settings-patch`, `studio-tool-test`, `studio-tool-browse`, `studio-tools-rescan`, `studio-open-setup-guidance`, `studio-open-diagnostics`) | same |
| Tool ids | `TOOL_IDS` = `git`, `spec-kitty`, `mission-status`, `specify` | same |
| Testing entry | `src/testing.ts` exports `createSettingsFixtureHost` and `settingsFixtures` | same |
| Fixture-host options | `SettingsFixtureHostOptions` has one member, `capabilities` (a capability fixture name or any list of names; default `desktop`) | same (SPEC-3-02's capability option exists) |
| OQ-1 check order | `safeApplyPreferencesPatch`: `settings.write` → member present → decode the detail (`decodePatchDetail`) → fill the project id → `validatePatch` → a location field needs `tools.edit-path` (`capability-missing`) → host call → `validateResult` | same |
| Project-bound subjects | `LateResults.issue(subject, binding)` takes `ProjectBinding` (`{ projectBound: false }` or `{ projectBound: true, projectId? }`); `accept(subject, result, currentProject)` checks the echoed id against the recorded binding and, for project-bound entries, the current project | same |
| Guard form | `test/logic/settings-surface.test.ts` "SC-003 (mount half)" reads every file of `src/Shell.svelte`, `src/ui/**` and `src/controller/**` and fails on the text `safeCapabilities`, `safeReadPreferences`, `safeApplyPreferencesPatch`, `safeReadToolInventory`, `safeTestTool`, `safeBrowseExecutable`, `safeRescanTools`, `createLateResults`, `host-settings`, `late-results`, `settings-fixture` or `contract/settings` | same: matches by text, as R2 and R13 state; the design keeps it green with no amendment |
| Data-driven gate | `eslint.data-driven.config.mjs` has no settings selector (the guard file says so, architecture note ARCH-013) | same: the intent literals need no allow-list entry (R12) |
| R12 manifest gate | `scripts/check-manifest.mjs` still accepts only `sk-` events | same (phase 4 extracts and widens it) |
| R13 pins | `test/logic/routes.test.ts` "covers every screen" and "assigns the layout of each screen"; `test/shell/entry.test.ts` `Destination['screen']`, `MountedShell` literal, `keyof ShellOptions` (seven keys) and the `Omit<ShellControllerOptions, 'afterRender'>` equality | same |

FR-026 inputs from 030's fixtures:

- Failure codes: the fixture host answers only `not-permitted` (a request its declared capabilities do not grant) and
  `host-failed` (a test of a tool absent from inventory-desktop). `capability-missing` follows from a capability set
  without the capability. `not-available`, `malformed-answer`, `cancelled` and the FR-024 patch codes are not answered
  by the fixture host (030 has them only as result documents): `createControllableSettingsHost` supplies them (T012,
  research R10). `stale` comes from the late-result helper, and `invalid-value` (test) from the shell's own decode;
  neither is a host answer.
- Inventory with fewer than four rows: `settingsFixtures` has `inventory-partial` (2 rows) and `inventory-running`
  (3 rows), but the fixture host always answers inventory-desktop or inventory-dashboard (4 rows):
  `createControllableSettingsHost` answers an inventory with rows dropped (T012).

No difference needs a 030 contract addition (FR-030): the phase proceeds.

## T007: research R13 amendments (red commit)

Each is one of FR-004's three kinds; this phase uses kinds 1 and 2 only. Every other assertion of the two files is
unchanged, and 030's `test/logic/settings-surface.test.ts` gets no amendment.

| File | Assertion | Amendment | Kind |
|---|---|---|---|
| `packages/mission-shell/test/logic/routes.test.ts` | "covers every screen": `Object.keys(LAYOUT).sort()` | equals the seven screens plus `settings` (the `ROWS` set and its count stay) | 1 |
| `packages/mission-shell/test/logic/routes.test.ts` | "assigns the layout of each screen" | the literal gains `settings: 'settings'` | 1 |
| `packages/mission-shell/test/shell/entry.test.ts` | `Destination['screen']` union | gains `'settings'` | 1 |
| `packages/mission-shell/test/shell/entry.test.ts` | `MountedShell` literal `setClient(client, route?)` | `setClient(client, route?, projectId?)` | 2 |
| `packages/mission-shell/test/shell/entry.test.ts` | `keyof ShellOptions` is seven keys | nine keys: plus `settings` and `projectId` | 1 |
| `packages/mission-shell/test/shell/entry.test.ts` | `ShellOptions` equals `Omit<ShellControllerOptions, 'afterRender'>`, both ways | `Omit<ShellControllerOptions, 'afterRender' \| 'settingsPort'>`, both ways | 1 (the excluded set) |

## T008: frame tests not written here

The `settings` layout frame tests for T009 are not written in this mission: they are `handoff-14.md` § A (operator
option b, plan Complexity Tracking). Reported "not run": "`sk-mission-shell` imports the absent `@spec-kitty/elements`;
`unit-tests` gate dormant; on #14's re-run list".

## T014: phase head checks

Tested candidate: `762f55a5` (`feat(029-shell-settings-tools): phase 1 — settings routes and navigation`). Red
commit: `d1a5e8e8` (`red.sh 1 phase`: `tests_only` true, `red` true, `recorded` true, exit 1; `red-phase.log`: the five
new files and the two R13-amended pins fail on assertions or test-located svelte-check diagnostics against the scaffold
`23f5c97c`, with no module or syntax error).

| Check (quickstart, CI-gated) | Result on `762f55a5` |
|---|---|
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 28 files, 685 tests (030's `settings-surface.test.ts` unamended and passing) |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: 0 errors, 0 warnings |
| `pnpm lint` | pass |
| `pnpm lint:no-io` | pass |
| `pnpm lint:data-driven` | pass |
| `pnpm lint:styles` | pass |
| `pnpm manifest:check` | pass (manifest gate ok; `elements.d.ts` current) |
| `pnpm test:scripts` | pass: 1586 tests |
| `npm run hygiene` | pass: 0 findings |

R13 amendments: listed above (T007); no other pre-existing test changed.

SC-008 diff (quickstart § Diff check): merge base with `origin/main` `650f6fc8a14ddf4d0241255f8a35c1b4977e75a1`;
`git diff --name-only 650f6fc8a14ddf4d0241255f8a35c1b4977e75a1...HEAD -- contracts/ packages/mission-ui/src/contract/
packages/mission-shell/src/core/host.ts` prints nothing (empty, as expected).

Not run, with the reason "`sk-mission-shell` imports the absent `@spec-kitty/elements`; `unit-tests` gate dormant; on
#14's re-run list":

- the `settings` layout frame tests (`handoff-14.md` § A, items 1 to 4): not written in this mission (operator option
  b); the frame diff of T009 is for the phase review to read against § A;
- the runtime assertions of `packages/mission-shell/test/shell/entry.test.ts` (browser `unit` project): its R13 type
  pins are checked by svelte-check, which passes.

Story review and visual baselines: not run ("`storybook-build` and `visual` dormant; `pnpm storybook` cannot start");
this phase adds no story.

Notes for the review:

- `packages/mission-shell/src/core/displayed.ts` is not in the phase's Touches list: the widened `Destination` union
  makes its exhaustive switch need a `settings` case (the project read only, for `snapshot.settings.projectName`).
- The port's and the snapshot's pending offer is `null`, not the data model's string value: the data-driven gate
  reserves that word (S1b.1). The meaning is unchanged.
