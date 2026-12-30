# Squad round 1: fixes 1

Applies the 29 confirmed fixes and the operator's eleven fork decisions (all (a), commit 456d01a0, relayed by the
orchestrator) from `refute.md`. Duplicates are resolved through the row they duplicate. A new fact found while fixing
(the R4 self-test is not run by any story suite) is open question O-1 in `plan.md`.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-003 | fixed | plan Technical Context, D6, D10, § Evidence, Project Structure (`elements.d.ts`), § Phases; quickstart § 4 |
| PLAN-CORRECTNESS-1-004 | fixed | plan D12 § Sheet modules, § Evidence phase 1, Project Structure, § Phases 1 and G2/G6/G7 |
| PLAN-CORRECTNESS-1-005 | fixed | research § R7 (Drift families, E-14, Drift E-18); plan D7 (E-14, not E-01); quickstart § 6 |
| PLAN-CORRECTNESS-1-006 | fixed | plan D4 and Project Structure (`token-gaps.md`); research § R3; research § R7 (phase 4); data-model § Token gap record |
| PLAN-TESTABILITY-1-003 | fixed | plan D2 retired-selector guard, Scale/Scope (86 files, 84 lines); registration.md § Guards; quickstart § 3 |
| PLAN-TESTABILITY-1-004 | fixed | ocelle-mapping § Rewrite table and § Listed changes; spec Edge Cases; plan D13 |
| PLAN-TESTABILITY-1-005 | fixed | plan D4 § Never listable; data-model § Listed test; spec Edge Cases |
| PLAN-TESTABILITY-1-006 | fixed | plan D5 § Asserted observable; ocelle-mapping `sk-notice` row and § Rewrite table |
| PLAN-TESTABILITY-1-007 | fixed | plan D2 (what each guard proves, expected sets, minimum file count, planted defects); registration.md § Guards |
| PLAN-TESTABILITY-1-008 | fixed | plan D9 (each assertion in its group's red, regression checks declared), § Phases G1-G7 |
| PLAN-FRESH-1-002 | decided: (a) | plan D7 § Static rows, D11, Complexity Tracking; spec FR-004; ocelle-mapping § Gaps (#202), § Action-row slots |
| PLAN-FRESH-1-006 | fixed | plan D8 per-rule decisions; ocelle-mapping `sk-form-input` and `sk-metric` rows; spec Edge Cases |
| PLAN-LIT-1-002 | fixed | plan D7 action-row rule; ocelle-mapping § Action-row slots (red test per row kind, G5) |
| PLAN-LIT-1-005 | fixed | plan D7 E-29 markup (slotted text, no `title`), D9 long text (inert state); ocelle-mapping `sk-pill-tag` row |
| PLAN-SVELTE-1-001 | fixed | plan § Phases G2 (`banners.test.ts:202`, `:224` with positive control) and phase 3 (`props.test.ts:189`), Scale/Scope, Project Structure; research § R5 |
| PLAN-SVELTE-1-002 | decided: (a) | plan D5 (table line byte-identical, render-time mapping, host role keeps politeness), § Phases 3; spec FR-018, US4 AS1; research § R5, R6 |
| PLAN-SVELTE-1-003 | fixed | plan § Phases 3, Project Structure (`standalone-registration.test.ts`, shell-local helper); registration.md § Guards |
| PLAN-FRONTEND-1-001 | decided: (a) | plan D11 § R4 allowlist, § Phases G2 and G6, Constitution Check IX, Project Structure (`gates/markdown-lint.selftest.ts`); research § R7; plan O-1 |
| PLAN-FRONTEND-1-002 | fixed | research § R7 completed; plan D11 (kept grants name a live selector, `classOnly` deleted with the last use) |
| PLAN-FRONTEND-1-003 | fixed | plan D11, § Evidence phase 4, § Phases 4, Project Structure (`scripts/stylelint-exceptions.test.mjs`) |
| PLAN-FRONTEND-1-005 | fixed | plan D12 (lint messages, prefixes kept), Project Structure (`eslint-rules/index.mjs`); research § R7 |
| PLAN-FRONTEND-1-006 | fixed | plan D10 (`pnpm build-storybook`, `pnpm typecheck`, `pnpm test`); quickstart § 5 |
| PLAN-A11Y-1-001 | decided: (a) | spec FR-015, FR-019, SC-006, US5, Background; plan D7, D13; ocelle-mapping § Listed changes, segmented-choice, board and lane rows |
| PLAN-A11Y-1-002 | fixed | plan D7 action-row rule; ocelle-mapping § Action-row slots (`reference` mapped per use, board card name) |
| PLAN-A11Y-1-003 | fixed | plan D7 status indicator; ocelle-mapping `sk-status-indicator` row |
| PLAN-A11Y-1-004 | decided: (a) | spec FR-009, FR-022, US2 AS1, Background; plan D7, D11, D12, § Phases G7; ocelle-mapping `sk-breadcrumbs` row and § Gaps (#201) |
| PLAN-A11Y-1-005 | decided: (a) | plan D7 sidebar, D13; ocelle-mapping `sk-context-sidebar` row and § Listed changes; spec FR-019 |
| PLAN-A11Y-1-006 | fixed | plan D9 Studio-owned focus rules (G1); research § R3; quickstart § 6 |
| PLAN-A11Y-1-007 | decided: (a) | plan D4, D9 contrast; data-model § Listed test (blocking token gap); spec Edge Cases |
| PLAN-A11Y-1-010 | fixed | plan D9 icon-only names and focus walk (G2 on); ocelle-mapping § Icon-only and compact buttons |
| PLAN-VISUAL-1-001 | decided: (a) | plan D3, § Phases 1, Project Structure (`preview-head.html`); registration.md rule 6; spec Edge Cases |
| PLAN-VISUAL-1-002 | decided: (a) | plan D2 Storybook theme global, D9, § Phases 1; registration.md rule 6; spec Edge Cases |
| PLAN-VISUAL-1-003 | decided: (a) | plan D10; ocelle-mapping § Hand-offs (#17) |
| PLAN-VISUAL-1-004 | fixed | plan D2 static guard covers stories and retired tags; registration.md § Guards |
| PLAN-VISUAL-1-005 | fixed | plan D9 per-theme contrast assertion on named text |
| PLAN-ARCHITECTURE-1-001 | decided: (a) | plan § Phases step 0 (032 interface, to be checked against 032's plan before phase 1), F1 row; research § R4 |
| PLAN-ARCHITECTURE-1-002 | fixed | plan § Evidence (scaffold commits, one recorded red, `red-G<n>.md`), Complexity Tracking; data-model § Group red evidence |
| PLAN-ARCHITECTURE-1-003 | fixed | plan D6 (stops, widened audits); ocelle-mapping § Events; spec Edge Cases |
| PLAN-ARCHITECTURE-1-005 | fixed | plan D2 lint guards, shell twin under `test/logic/`; registration.md rule 4 and § Guards |
| PLAN-ARCHITECTURE-1-007 | fixed | plan Complexity Tracking (judging rule), D4; data-model § Token gap record hand-off |
