# Squad round 1: fixes 1

Confirmed `fix` rows applied and the operator's fork decisions from `refute.md` (commit 01f8e1d6) carried out: F1
PLAN-CORRECTNESS-1-003 = a, F2 PLAN-CORRECTNESS-1-004 = a, F3 PLAN-CORRECTNESS-1-005 = a, F4 PLAN-CORRECTNESS-1-015 =
c, F5 PLAN-TESTABILITY-1-001 = a, F6 PLAN-TESTABILITY-1-002 = a (no stand-in or mock package for
`@spec-kitty/elements`), F7 PLAN-LIT-1-001 = a, F8 PLAN-VISUAL-1-001 = b, F9 PLAN-VISUAL-1-003 = a. The plan's "Spec
deltas" (research R11: SPEC-3-01 = b and the spec check 3 notes) are applied to `spec.md`. Duplicates and the refuted
row are covered by their primary rows. Phases were reordered (1 routes, 2 frame, 3 session, 4 element and wiring).

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-001 | fixed | spec FR-004, SC-003; research R2, R13; plan D1, D2, Phase 1; contracts/shell-options.md (`settingsPort` controller-only, `Omit<…, 'afterRender' \| 'settingsPort'>`) |
| PLAN-CORRECTNESS-1-002 | fixed | research R1 (deep path for all Node code, module-graph test); plan Technical Context, Constraints, Phases 1, 3, 4; data-model intro |
| PLAN-CORRECTNESS-1-003 | decided: (a) | research R4; plan D3, D4, Phase 1; data-model § Controller options and project state, SettingsPort; contracts/shell-options.md (`projectId`, `setClient(…, projectId?)`), settings-routes.md step 2; spec Assumptions |
| PLAN-CORRECTNESS-1-004 | decided: (a) | spec US1 narrative and AS1, FR-005, SC-002; research R5; plan D5; data-model § Focus return |
| PLAN-CORRECTNESS-1-005 | decided: (a) | spec US1 AS1, FR-005, FR-032; research R5, R6 (public `focusContent()`, changelog); plan D5, Phase 2 |
| PLAN-CORRECTNESS-1-006 | fixed | research R3; contracts/settings-routes.md (pure result column, `parseRoute`); data-model § Destination (`NormalisedRoute.settings`) |
| PLAN-CORRECTNESS-1-007 | fixed | research R3; contracts/settings-routes.md (invalid tool segment row) |
| PLAN-CORRECTNESS-1-008 | fixed | data-model § RowState (`applied`), element rules; contracts/external-tools-screen.md; research R7 |
| PLAN-CORRECTNESS-1-009 | fixed | data-model § Session transitions (`projectChanged`) |
| PLAN-CORRECTNESS-1-010 | fixed | data-model § ExternalToolsView (`announcements` list); contracts/external-tools-screen.md; research R7 |
| PLAN-CORRECTNESS-1-011 | fixed | data-model § Session transitions (`enterTools` resets), element-internal state; research R7 |
| PLAN-CORRECTNESS-1-012 | fixed | research R12; plan D11; data-model § Intent commands; contracts/external-tools-screen.md § Events; Phase 4 manifest test |
| PLAN-CORRECTNESS-1-013 | fixed | contracts/external-tools-screen.md § Copy; data-model § Copy (owner `src/logic/external-tools-copy.ts`) |
| PLAN-CORRECTNESS-1-014 | fixed | spec FR-022, FR-023, FR-039, Assumptions; research R11 |
| PLAN-CORRECTNESS-1-015 | decided: (c) | spec FR-031; research R6; plan D6 |
| PLAN-CORRECTNESS-1-016 | fixed | research R9 (SC-006 split); plan Phases 3 and 4 |
| PLAN-CORRECTNESS-1-017 | fixed | research R6 (`packages/mission-ui/CHANGELOG.md`); plan Phases 1, 2, 4 |
| PLAN-TESTABILITY-1-001 | decided: (a) | research R7 (pure modules), R9; plan D7, D13, Phases (Node red evidence per phase); data-model § Element-internal row state |
| PLAN-TESTABILITY-1-002 | decided: (a) | research R9 (frame-free supplementary tests, "not run" list, no stand-in); plan D13, Phase 2, Risks; quickstart |
| PLAN-TESTABILITY-1-004 | fixed | research R9 (SC-005 and SC-009 split); plan Phases 3 and 4 |
| PLAN-TESTABILITY-1-005 | fixed | plan Phase 4 (element-side FR-023, FR-038, FR-041, FR-018 reset with named red tests); Phase 3 keeps the session side |
| PLAN-TESTABILITY-1-006 | fixed | research R9; plan D2, Phases 1 and 3 (`settings-composition.test.ts`) |
| PLAN-TESTABILITY-1-007 | fixed | research R9; plan Phases; quickstart § Diff check (real base sha, recorded per phase review) |
| PLAN-SVELTE-1-003 | fixed | research R2 (session created in `MissionShell.svelte`, guard edge), R13; plan D2, Phase 1 |
| PLAN-SVELTE-1-005 | fixed | data-model § Intent commands; plan Phase 4 (`controller/shell-controller.ts`) |
| PLAN-SVELTE-1-006 | fixed | research R12; plan Constraints, D12; contracts/external-tools-screen.md § Events |
| PLAN-SVELTE-1-007 | fixed | data-model intro, § Copy; research R7; contracts/external-tools-screen.md intro; plan Phase 3 (`src/logic/external-tools-types.ts`), Phase 4 (`src/index.ts`) |
| PLAN-LIT-1-001 | decided: (a) | research R12 (`check-manifest.mjs` accepts `studio-`, plant test, literal pin test, data-driven check); plan D12, Phase 4 |
| PLAN-LIT-1-002 | fixed | research R7; contracts/external-tools-screen.md § Events, rules; plan Phase 4 supplementary test |
| PLAN-LIT-1-003 | fixed | research R7; data-model § Element-internal row state; contracts/external-tools-screen.md rules |
| PLAN-LIT-1-005 | fixed | research R7 (element-local `fixtures.ts`); contracts/external-tools-screen.md § Stories |
| PLAN-LIT-1-007 | fixed | research R8 (browse rule moved to the element); data-model `browseIssuedAt` and rules; plan D8, Phase 4 |
| PLAN-LIT-1-008 | fixed | research R7; data-model `expanded`; contracts/external-tools-screen.md rules; plan Phase 4 supplementary test |
| PLAN-A11Y-1-001 | fixed | research R5; data-model § Transitions (settings navigation); plan D6, Phase 2 (`settings-overlays.test.ts`) |
| PLAN-A11Y-1-002 | fixed | research R6 (settings flyout toggle); plan D6, Phase 2 (frame change; keyboard test "not run" with reason, #14 re-run list) |
| PLAN-A11Y-1-003 | fixed | research R7; data-model rules; contracts/external-tools-screen.md rules (busy, disabled, focus after results); plan Phase 4 |
| PLAN-A11Y-1-004 | fixed | research R6 (`@ocelle/tokens`, browser test setups; Storybook and hosts recorded out of scope); plan Phase 2, Risks |
| PLAN-A11Y-1-005 | fixed | research R9, R14 (light and dark browser cases, story-level light decorator); contracts/external-tools-screen.md § Stories (toolbar sentence removed) |
| PLAN-A11Y-1-006 | fixed | research R7; contracts/external-tools-screen.md rules; plan Phase 4 supplementary test |
| PLAN-A11Y-1-009 | fixed | research R6 (one `nav aria-label="Settings"`, labelled lists, level-2 headings, project name); data-model `projectName`; plan Phase 2 |
| PLAN-VISUAL-1-001 | decided: (b) | spec FR-027; contracts/external-tools-screen.md § Stories (SET-S-09 seeded from data, tested state by tests); data-model browse rule |
| PLAN-VISUAL-1-003 | decided: (a) | research R9; plan D13; quickstart (walkthrough removed, story review "not run") |
| PLAN-VISUAL-1-004 | fixed | research R14; contracts/external-tools-screen.md § Stories (`shellFrame`, width tags); plan Phase 2 (`shell-frame.ts`) |
| PLAN-VISUAL-1-005 | fixed | research R14 (11 `shell-*` baselines); plan Risks, Phase 2; quickstart |
| PLAN-VISUAL-1-006 | fixed | research R14; contracts/external-tools-screen.md and shell-options.md story ids; plan Phases 2 and 4 (`scripts/settings-story-catalogue.test.mjs`, `test:scripts`); quickstart |
| PLAN-ARCHITECTURE-1-002 | fixed | plan Phase 1 (`MissionShell.svelte`, `navigation.ts`, `ShellLayout`, manifest, typings); quickstart (typecheck) |
| PLAN-ARCHITECTURE-1-003 | fixed | plan Phase 4 (typings with table entries, `HostingTag`, commands), phase order note |
| PLAN-ARCHITECTURE-1-005 | fixed | research R4; contracts/settings-routes.md step 3; data-model § Transitions; plan D3, Phase 1 |
| PLAN-ARCHITECTURE-1-009 | fixed | plan Phase 2 (`pnpm-lock.yaml`), Risks (untyped Ocelle markup) |
