---
verify: 3
input_digest: sha256:af1455b45ee4672b7d878c8d8b4a099028f8957fd51486e4b108c3fb9b34ac80
---

# Squad round 1: verify 3

Re-check of every confirmed finding after `fixes-3.md`, which addressed the tasks analysis findings and the
operator's C1 decision (option c), not squad findings. The design artifacts changed in contracts/external-tools-screen.md,
data-model.md, plan.md, quickstart.md and research.md; spec.md is unchanged. Each row below was judged against the
artifacts as they are now. None of the fixes-3 changes reopens a finding or contradicts a chosen fork option.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CORRECTNESS-1-001 | resolved | Unchanged since verify 2: FR-004 and SC-003 allow exactly three kinds of amendment, and R13 gives each row its kind. Plan phase 1 still lists the R13 amendments to `routes.test.ts` and `entry.test.ts`. fixes-3 adds no new amendment. |
| PLAN-CORRECTNESS-1-002 | resolved | R1's deep-path rule and `settings-module-graph.test.ts` (runtime edges only, with planted controls) are unchanged. `Announcement.observation` is a 030 type and is imported type-only, so it adds no runtime edge (fixes-3 notes). |
| PLAN-CORRECTNESS-1-003 | resolved | Fork (a) is unchanged: `ShellOptions.projectId`, `setClient(client, route?, projectId?)`, and project open means `client !== null`. No `ShellHost` member is added. |
| PLAN-CORRECTNESS-1-004 | resolved | Fork (a) is unchanged: the spec's FR-005, FR-032 and SC-002 name the element focused at entry, with the content-region fallback, recorded at the token change (R5). |
| PLAN-CORRECTNESS-1-005 | resolved | Fork (a) is unchanged: FR-005 and FR-032 say "main content region", and phase 2 makes `focusContent()` public. fixes-3 adds that its frame test is written in the phase 2 red commit and reported "not run" (Complexity Tracking). |
| PLAN-CORRECTNESS-1-006 | resolved | The pure results for non-canonical settings routes (the `'landing'` and `'section'` markers) are unchanged in R3, data-model and the settings-routes contract. |
| PLAN-CORRECTNESS-1-007 | resolved | A tool segment that fails the syntax still resolves like an unknown id: the section, no tool and one replace (settings-routes contract). |
| PLAN-CORRECTNESS-1-008 | resolved | `RowState.applied` and the element's rule (clear the draft, stay in Custom) are unchanged in data-model and the contract. |
| PLAN-CORRECTNESS-1-009 | resolved | The full `projectChanged(binding)` transition is unchanged in data-model. |
| PLAN-CORRECTNESS-1-010 | resolved | The bounded ordered `announcements` list is unchanged. fixes-3 only replaces `status?: string` with `observation?: ToolObservation` in `Announcement`, and the speak-by-`seq` rule still holds. |
| PLAN-CORRECTNESS-1-011 | resolved | `enterTools` still resets announcements, `RowState`, `notice` and the `expandSeq` baseline, and the element counters start at 0 (data-model). |
| PLAN-CORRECTNESS-1-012 | resolved | There is still no `studio-open-setup-guidance` entry or manifest event. The new `intentDetail` action list (`test`, `browse`, `apply`, `reset`, `rescan`, `open-diagnostics`) does not include it (contract § Events). |
| PLAN-CORRECTNESS-1-013 | resolved | contracts/external-tools-screen.md § Copy now also holds the status-key table, the viewing-impact sentences, leads and causes, and the files-only sentence. data-model § Copy names the same single owner, `external-tools-copy.ts`, and the shell passes no label (data-model `Announcement`). |
| PLAN-CORRECTNESS-1-014 | resolved | The amendments to FR-022, FR-023 and FR-039 in spec.md are unchanged (spec.md is not modified by fixes-3). |
| PLAN-CORRECTNESS-1-015 | resolved | Fork (c) is unchanged: the back item is a link activated with Enter, and the Settings action a button activated with Enter and Space (plan Constitution Check V). |
| PLAN-CORRECTNESS-1-016 | resolved | SC-006 is still split: "SC-006 (data)" in phase 3 and "SC-006 (rendering)" in phase 4. |
| PLAN-CORRECTNESS-1-017 | resolved | `packages/mission-ui/CHANGELOG.md` is still created in phase 1 (plan phase 1 Touches "(new)", R6). Phases 2 and 4 add entries. |
| PLAN-TESTABILITY-1-001 | resolved | Fork (a) holds. The decisive logic is in pure modules with mission-shell `test/logic/` red tests. fixes-3 moves more of it there: `intentDetail` payloads and the status, impact and files-only copy are now asserted in the Node row and copy tests. Browser files are written in the red commits as supplementary red that `red.sh` does not record. |
| PLAN-TESTABILITY-1-002 | resolved | Fork (a) holds. There is still no stand-in for `@spec-kitty/elements`, and frame-level clauses are reported "not run" and placed on #14's re-run list. The frame tests that C1 adds (T048, T049) are also reported "not run" with the same reason. Their writing is covered by an operator exception recorded in Complexity Tracking (scope, rationale, approval, sunset), so the fork's "not run" treatment is unchanged. |
| PLAN-TESTABILITY-1-004 | resolved | R9's split of SC-005 and SC-009 between the session and the row model or copy is unchanged. |
| PLAN-TESTABILITY-1-005 | resolved | Phase 4 still claims the element sides of FR-023, FR-038 (copy), FR-041 and FR-018's reset reaction, with named red tests. Its copy test now also covers status keys and viewing-impact text. |
| PLAN-TESTABILITY-1-006 | resolved | `settings-composition.test.ts` still composes the real session and controller on the fixture and controllable hosts (phases 1 and 3). The controllable host is now complete in phase 1 (R10). |
| PLAN-TESTABILITY-1-007 | resolved | SC-008 is not a Node test. Each phase review records the diff against the real merge base (plan Phases intro, quickstart). |
| PLAN-SVELTE-1-003 | resolved | The session is still created in `MissionShell.svelte`, and the R2 guard names that one edge. `mount.ts` only forwards `projectId`. |
| PLAN-SVELTE-1-005 | resolved | data-model names `settingsIntent`, `openDiagnostics` and the `HostingTag` member. Plan phase 4 now places `HostingTag` in `src/intents/table.ts`, where the type is defined today (`bind-intents.ts` imports it from `../intents/table`), and keeps the commands in `controller/shell-controller.ts`. |
| PLAN-SVELTE-1-006 | resolved | The places where intent names may be spelled are unchanged (dispatch sites pinned by a manifest test, `INTENT_TABLE` keys with `satisfies`, generated typings). `intentDetail` builds details from 030's constants, and the event names stay at the dispatch sites. |
| PLAN-SVELTE-1-007 | resolved | View types are still declared in `external-tools-types.ts`, imported type-only by the deep path and exported from `src/index.ts` in phase 4. `Announcement.observation` uses 030's `ToolObservation` type. |
| PLAN-LIT-1-001 | resolved | Fork (a) is unchanged: the gate accepts `studio-` and keeps the literal-name rule, with plants in `check-manifest.test.mjs`. R12's data-driven check moves to the phase 1 entry check (T001). Any allow-list entry still lands with the files it covers (phase 4 Touches lists `eslint.data-driven.config.mjs`). |
| PLAN-LIT-1-002 | resolved | Every `ocelle-*` event is still stopped at the render root (contract § Events, unchanged line). |
| PLAN-LIT-1-003 | resolved | The draft still follows the native `input` event, and Test and Apply read the host's current value. |
| PLAN-LIT-1-005 | resolved | The element still uses element-local synthetic `fixtures.ts`, and there is no mission-ui to mission-shell edge (Constitution Check II). |
| PLAN-LIT-1-007 | resolved | The browse rule (`browseIssuedAt`, Custom with an unchanged revision) is still in `external-tools-row.ts` and tested in Node. |
| PLAN-LIT-1-008 | resolved | `ocelle-disclosure-toggle` still sets `expanded`, closes the other rows and is stopped. |
| PLAN-A11Y-1-001 | resolved | Settings navigation still closes the controller-owned drawer and flyout and moves focus, tested by `settings-overlays.test.ts` in phase 2. |
| PLAN-A11Y-1-002 | resolved | The settings flyout toggle in R6 is unchanged. Its frame test is now written in `sk-mission-shell-overlays.test.ts` in the phase 2 red commit and reported "not run", which is consistent with fork F6 = a. |
| PLAN-A11Y-1-003 | resolved | `busy` versus `disabled` and the focus rules after results are unchanged (data-model rules, row-model test). |
| PLAN-A11Y-1-004 | resolved | Loading `tokens.css` in the browser test setups, with marker and outline assertions, is unchanged (phase 2 Touches `test/setup/browser.ts`, `package.json`). |
| PLAN-A11Y-1-005 | resolved | The explicit light and dark cases are unchanged, and an unrun theme is reported "not run". |
| PLAN-A11Y-1-006 | resolved | The single polite live region is unchanged. The announcement texts now take their label from `observation`, which changes no channel. |
| PLAN-A11Y-1-009 | resolved | The single `<nav aria-label="Settings">` and the heading-labelled lists are unchanged. The phase 1 frame test asserts "no landmark of its own" for layout `settings`, which is consistent. |
| PLAN-VISUAL-1-001 | resolved | Fork (b) is unchanged: the untested-draft story is seeded from data (SET-S-09), and the tested state is covered by interaction tests. |
| PLAN-VISUAL-1-003 | resolved | Fork (a) is unchanged: story review is reported "not run", and the walkthrough is not evidence (quickstart, R9). SC-004 measured in the dashboard stories is also reported "not run" for the same story reason. |
| PLAN-VISUAL-1-004 | resolved | Element stories still render in `shellFrame` with layout `settings` and `vw-*` tags, and `shell-frame.ts` is in phase 2 Touches. |
| PLAN-VISUAL-1-005 | resolved | The 11 `shell-*` baselines are still listed as knowingly invalidated (R14, Constitution Check IV). |
| PLAN-VISUAL-1-006 | resolved | The `SET-S-nn` ids and `settings-story-catalogue.test.mjs` in `test:scripts` are unchanged. |
| PLAN-ARCHITECTURE-1-002 | resolved | Phase 1 still touches `MissionShell.svelte`, `navigation.ts`, `shell-types.ts`, `sk-mission-shell`, the manifest and `elements.d.ts`, and it now also touches the frame test file. The quickstart typecheck is unchanged. |
| PLAN-ARCHITECTURE-1-003 | resolved | The element typings, `INTENT_TABLE` entries, `HostingTag` and the forwarding commands all still land in phase 4 (plan order note). |
| PLAN-ARCHITECTURE-1-005 | resolved | The exemption of settings destinations from null-client coercion is unchanged (R4, settings-routes step 3, plan phase 1 tests). |
| PLAN-ARCHITECTURE-1-009 | resolved | `pnpm-lock.yaml` is still in phase 2. The residual that Ocelle attributes are not type-checked is still in Risks and R6. |
