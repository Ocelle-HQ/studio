# Phase 4 evidence: External tools screen and its wiring

Phase base: `0171f7d0e0441a85afa2cf9df7dbe789ca3a7c6f` (`base.sha`, phase 3 approved). Scaffold: `e2e837c4`
(`scaffold.sh 4`: `recorded` true, `tests_touched` false). Red commit: `00a3e19b`. Implementation: `e914810f`.

## T041: red

`red.sh 4 phase` on `00a3e19b`: `tests_only` true, `red` true, `recorded` true, exit 1 (`red-phase.log`). Run set:
node and mission-shell.

- node: `scripts/check-manifest.test.mjs` exit 1, on its assertions (`StudioX: event 'studio-x' must start with
  'sk-'`: the scaffold's `eventPrefixProblem` still accepts only `sk-`); `scripts/typings.test.mjs` exit 1, on its
  assertions (the amended counts: 16 elements, 45 event pairs, 28 distinct intents; the scaffold declares no event).
  Every other node file exits 0.
- logic: `external-tools-row.test.ts`, `external-tools-copy.test.ts`, `external-tools-manifest.test.ts`,
  `settings-intent-table.test.ts` and `settings-module-graph.test.ts` exit 1, on the scaffold's `not implemented`
  throws (the allowed scaffold form) or on their assertions (no manifest events, no table entry, the scaffold modules'
  imports). No module, syntax or setup error; every other logic file exits 0.
- svelte-check: red by test-located diagnostics only (TS2339: the scaffold element declares only `status`; TS2339 and
  TS2322 in `settings-intent-table.test.ts`: no `studio-external-tools-screen` entry in the table). No diagnostic
  outside `packages/mission-shell/test/`.

Additional red (supplementary, not recorded by `red.sh`): the five T046 files, run on the red commit's tree with the
local configuration below: 5 files, 77 tests, 76 failed, 1 passed (the registration control: the scaffold element
is defined). The failures are assertion failures (no rows, no controls, no events), not load errors.

## Amendments to tests

- `scripts/typings.test.mjs` (pre-existing, amended in the red commit, FR-004 kind 1): its pinned counts (15 to 16
  elements, 40 to 45 event pairs, 23 to 28 distinct intents, 15 to 16 declarations) and its tag pattern
  (`(?:sk|studio)-`). This amendment is not in research R13's table of amended files; it is noted in the red
  commit's body and here for the review.
- Two red tests replaced by stricter ones in `e914810f` (procedure step 6, reasons in the commit body):
  `studio-external-tools-screen.events.test.ts` (the positive control expected an inner `ocelle-button-activate` to
  reach the document, contrary to the contract's "every `ocelle-*` event is stopped at the render root"; it now
  dispatches from the host, and a new test asserts the inner event is stopped), and
  `studio-external-tools-screen.a11y.test.ts` (the button names were read from the inner control's text, a `<slot>`,
  always empty; `buttonName` now asserts the inner control has no `aria-label` and holds the default slot, then reads
  the slotted text).
- `packages/mission-shell/test/shell/intents.test.ts` (pre-existing, amended in review round 1 fix `ffdca1f5`,
  FR-004 kind 1, ARCH-001): its non-vacuity counts (40 to 45 pairs, 23 to 28 distinct events, 9 to 10 hosting tags,
  40 to 45 counted entries) and one EXPECTATIONS entry per `studio-external-tools-screen` pair (mounted at
  `/settings/tools` over the recorded settings fixture host: the four forwarded intents each send exactly one
  settings request through `settingsIntent`; `studio-open-diagnostics` sends none and navigates to
  `/settings/diagnostics/git` through `openDiagnostics`). `test/shell/helpers.ts` `mountAt` now forwards the
  `settings` and `projectId` options. The sweep runs only in the dormant `unit` project: here it is type-checked by
  svelte-check (0 errors); a run with a local-only configuration stops at the absent `@spec-kitty/elements` that
  `sk-mission-shell` imports. It is named in `handoff-14.md` re-run item 17.

## Deviation: the scaffold's `status` property

T053 asks for a scaffold element with no properties. With none, the generated typing
(`HTMLAttributes<HTMLElement> & {}`) fails lint `no-redundant-type-constituents`, so the scaffold declares the one
property `status` (recorded in the scaffold commit's body).

## T047: checks on the phase head

Tested candidate: `e914810f` (`feat(029-shell-settings-tools): phase 4 — external tools screen and its wiring`).

| Check (quickstart, CI-gated) | Result on `e914810f` |
|---|---|
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 38 files, 1019 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: 0 errors, 0 warnings |
| `pnpm lint` | pass |
| `pnpm lint:no-io` | pass |
| `pnpm lint:data-driven` | pass |
| `pnpm lint:styles` | pass |
| `pnpm manifest:check` | pass (manifest gate ok; `elements.d.ts` current) |
| `pnpm test:scripts` | pass: 1598 tests (with `scripts/check-manifest.test.mjs`, now listed, and the extended `scripts/settings-story-catalogue.test.mjs`, 6 tests) |
| `npm run hygiene` | pass: 0 findings |
| `node --test scripts/typings.test.mjs` | pass: 13 tests |

The root `pnpm typecheck` (`pnpm -r typecheck`) also runs mission-ui's `tsc`. That `tsc` fails only on TS2307 in
`packages/mission-ui/test/drift-part-selectors.test.ts` and `packages/mission-ui/test/wp-part-selectors.test.ts`.
Both import `@spec-kitty/elements/custom-elements.json`, which is absent in this container. This phase changes
neither file. With those two lines excluded, mission-ui type-checks clean (its stories included).

SC-008 diff (quickstart § Diff check): merge base with `origin/main` `650f6fc8a14ddf4d0241255f8a35c1b4977e75a1`;
`git diff --name-only 650f6fc8a14ddf4d0241255f8a35c1b4977e75a1...HEAD -- contracts/ packages/mission-ui/src/contract/
packages/mission-shell/src/core/host.ts` prints nothing (empty, as expected).

Data-driven allow-list (T044): no change to `eslint.data-driven.config.mjs`. The row model, copy table and element
reach every gated word through the 030 constants (`SOURCE_KINDS`, `AVAILABILITIES`, `SCOPES`, `CAPABILITIES`,
`ACTIONS`, `TOOL_IDS`, `REASONS`, `DECODE_CODES`, `IMPACTS`) by array destructuring, and `pnpm lint:data-driven`
passes.

## Supplementary browser run (T046; not red evidence)

Quickstart's phase 4 command (`pnpm --filter @moes-media/mission-shell exec vitest run --project unit` with the five
`studio-external-tools-screen.*.test.ts` files) does not start in this container, for the reason phase 2 records:
the `unit` project's Svelte plugin output needs `svelte/internal/init-operations`, which mission-shell's pinned svelte
does not export, and the installed Playwright browser build differs from the one Playwright asks for. It is
reported **not run**.

The five files were run instead with a local-only Vitest config (not committed). It uses the same browser setup
file (`test/setup/browser.ts`), Playwright Chromium with `executablePath` set to the installed headless shell, and no
Svelte plugin (these files load no Svelte component). It runs from `packages/mission-shell`. Results:

- on the red commit's tree: 5 files, 77 tests, 76 failed, 1 passed (above);
- on `e914810f`: 5 files, 78 tests, 78 passed (render, states, editing, a11y with the dashboard tab-through of 0
  mutating or probing controls (SC-004), and events).

## Not run

The following are reported **not run**, with the reason "`sk-mission-shell` imports the absent
`@spec-kitty/elements`; `unit-tests` gate dormant; on #14's re-run list":

- the mounted-shell External tools flows: the element inside `MissionShell.svelte` with the settings session. The
  controller and intent-table parts are covered by `settings-intent-table.test.ts`, which passes.

Story review, SC-004 measured in the dashboard stories (SET-S-12, SET-S-26: 0 focusable mutating or probing
controls) and visual baselines are also **not run**, with the reason "`storybook-build` and `visual` dormant;
`pnpm storybook` cannot start". `scripts/settings-story-catalogue.test.mjs` passes on the catalogue of SET-S-01 to
SET-S-15 and SET-S-20 to SET-S-27 (23 stories under two titles).

This list goes to the orchestrator for #14's re-run list. The lane cannot write to GitHub.

## Pull request: exceptions

Constitution VIII (and IV interaction tests): the frame behaviour changes of T009 (the `settings` layout of
`sk-mission-shell`) and T021 (the settings flyout toggle and the public `focusContent()`) have no test in this
mission.

- Their tests (formerly T048 and T049, now removed) are stated, with their assertions, in `handoff-14.md` §§ A to C,
  for #14 to write and run.
- Rationale: `@spec-kitty/elements` is absent, so no file that loads `sk-mission-shell` can run, and the
  `unit-tests` gate is dormant. Also, the story tooling gives `packages/mission-ui/test/*.test.ts` no runner, so
  writing those tests in a phase range would make `story-test.sh` exit 2 for `red.sh` and `tdd-check.sh`.
- Approval: the operator's decision on analysis finding C1. The first decision was option c (tasks-gate row of
  2026-12-30 in `approvals.md`, `human:MOES-Media`: scope T009 and T021, sunset #14). The operator then amended it
  to option b: the tests go to #14 as text in its re-run list (tasks-gate row of 2026-12-31, `human:MOES-Media`).
- Sunset: the exception ends when #14 has written and run every test of `handoff-14.md` §§ A to C (and its re-run
  list), on `sk-mission-shell` with `@spec-kitty/elements` back or on `ocelle-app-shell`.

## Notes for the review

- The live region speaks frame by frame (`requestAnimationFrame`): it clears for one frame, shows the text, and waits
  one more frame before the next text. Timers are banned in a screen (NFR-005, `lint:no-io`).
- `src/intents/table.ts` checks with a type-level assertion (`toolsIntentNames`) that the screen's entry keys are
  030 `IntentName`s. A nested `satisfies` would have lost the contextual typing of the entries' parameters.
- `openDiagnostics` navigates only when the settings port decodes the detail and the offer includes `diagnostics`.
  The four other intents go to `port.intent` undecoded.
- `MissionShell.svelte` renders the element in place of the section placeholder while `snapshot.settings.tools` is
  present. Every other destination keeps `<Screen>`.
- `scope-check.sh implement` reports `specs/029-shell-settings-tools/reviews/phase-4/route.json` as outside the
  implement scope. That file comes from the orchestrator's routing commit `0b5797dd`, which precedes this lane's
  commits; this lane did not touch it.
