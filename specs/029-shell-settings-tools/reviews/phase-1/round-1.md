---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 7576bd924ea52e5bc0a58784d40288011873cd83
head: 066a4fc26ca21ed88a01039ed6097b932bc28b73
tdd_check: fail
lenses: [svelte, lit, a11y]
architecture_receipt: architecture-1.json
architecture_digest: sha256:6f9a21a3225d15212d1eb7e232ee74f96b1f58dd8c5f4dac6d04e547b69c84ba
---

# Phase 1 review, round 1

Lenses from `node tooling/speckit/bin/review-plan.mjs phase 1`: `svelte`, `lit`, `a11y` (area `visual` dropped by
the plan; stack lenses `lit` and `svelte`). No `lenses=` input.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | red-first | svelte | specs/029-shell-settings-tools/reviews/phase-1/tdd-check.json:1 | `tdd-check.sh 1` re-run on HEAD `066a4fc2` gives `status: fail`, as the earlier run on `5f270555` did. Its one problem: "final tests on base: unusable red evidence (exit 2, expected assertion exit 1): mission-shell svelte_check: packages/mission-shell/test/support/fake-settings-port.ts is not red on the scaffold (no failed assertion and no test-located diagnostic in it)". The helper `test/support/fake-settings-port.ts` (added in the red commit `d1a5e8e8`) gets TS2307 on base because it imports `src/controller/settings-port`, a module the phase adds. The base judge (`tooling/speckit/bin/story-suites.mjs:381-399`) accepts such a module error only from a file that is red on the scaffold, and a helper with no assertions never is. The five test files and the two R13 pins are red on the scaffold for the right reasons (`check-final-tests-on-scaffold.log` lines 75-79 and 97-106: assertions and test-located diagnostics, no file-level error), so this is a defect in how the evidence is laid out, not a missing test. The gate still fails, though, and step 3 makes that blocking. | Make `.specify/extensions/story/scripts/tdd-check.sh 1` give `pass` on the candidate. The implementer can pick the way: for example, stop the helper from being a TS2307 casualty on base (move the fake port into the test files that use it: `settings-navigation`, `settings-offer`, `settings-composition`), or get the story tooling changed to judge `test/support/**` helpers, or get the operator to accept this gap in writing. Then commit the fresh `tdd-check.json`. |
| R1-02 | note | scope | svelte | packages/mission-shell/src/ui/copy.ts:29 | The phase changed `src/ui/copy.ts` (section names and the placeholder text) and added `test/support/fake-settings-port.ts`, and neither is in the phase's Touches list. `evidence.md` "Notes for the review" explains `core/displayed.ts` but leaves out `copy.ts`. Both changes are reasonable: the placeholder copy is FR-011's static text, and the helper is test support. | Name both in the Touches list or the evidence at the next design edit (this overlaps ARCH-001). |
| R1-03 | note | contract-fidelity | svelte | packages/mission-shell/src/controller/settings-port.ts:22 | `SettingsPort.offer` and `ShellSnapshot.settings.offer` use `null` for pending, while `data-model.md` ("SettingsPort", "Controller settings state") writes `'pending'`. The meaning is the same. The comment and the evidence give the reason: the data-driven gate reserves that word. The data model was not amended. | Bring `data-model.md` in line with `null` at the next design edit. |
| ARCH-001 | note | scope | architecture | packages/mission-shell/src/core/displayed.ts:98 | (Andy) `core/displayed.ts` and `src/ui/copy.ts` changed outside the phase 1 Touches list. `displayed.ts` adds a policy read of the project slot while a settings destination is shown, where `data-model.md` says `projectName` comes from "the existing project chrome read" (the settings chrome itself reads nothing). | (Andy) No code change is needed for phase 1. At the next design edit, record the added settings project read (and `copy.ts`) in the plan's Touches list or the data model, so later phases and #14 see it. |

## Contract fidelity

- **Routes (FR-001 to FR-003, `contracts/settings-routes.md`).** `core/routes.ts` `parseSettings` follows the table
  row by row:
  - canonical sections, and tools or diagnostics with an optional tool, parse to themselves;
  - a tool segment that fails `^[a-z][a-z0-9-]{0,63}$` gives the section with marker `section`;
  - an unknown section, an extra segment, an empty segment or trailing slash, bad percent-encoding, or a tool on a
    section that takes none gives the provisional `{ settings, general }` with marker `landing`;
  - percent-encoded forms decode and are non-canonical;
  - routes outside `/settings` keep their old path (`parseDecoded`).

  `isValidDestination` holds the section and tool rules, and `formatRoute` is the inverse. I read the boundary cases
  in the code: `/settings/tools/git/` (empty segment, landing), `/settings/general/x` (tool on a section that takes
  none, landing), `/%73ettings/tools` (decodes, non-canonical) and a 64-character tool (accepted). Each matches the
  contract.
- **Resolution order (controller).** `reconcile`, `navigate`, `applyHostRoute` and `offerChanged` apply the order the
  contract gives: syntax, then the wait while `offer() === null` (provisional settings destination, no notification),
  then the null-client exemption (`coerce` excepts `settings`), then membership (`isKnownTool`), then the offer
  (landing section; the default destination when the offer is empty), then notification. Each case notifies as
  required:
  - a canonical host route: none;
  - a coercion: one replace;
  - a user move: a push;
  - a waiting shell navigation: a push once the offer resolves;
  - a waiting host route: a replace only when it falls back.

  The re-entrant `setRoute` from `routeChanged` re-selects the same destination and sends no second notification.
- **Return point (FR-005, FR-032).** `show()` records `{ destination, token: ++n }` on every arrival from outside
  (navigate, host route, intent, Forward) and clears it on every arrival outside. `closeSettings` pushes to the return
  point, or to the default destination (`/projects` for a null client on the desktop). `closeLabel` and `closeRoute`
  follow the close target. `setClient` clears the return point and keeps a settings destination, re-resolved for the
  new client's offer (FR-008, the edge case of a project closing while a project section is shown).
- **Offer (FR-007, FR-008, FR-011).** `settings/sections.ts` matches the data model's section-to-capability table:
  the capabilities come from 030's `CAPABILITIES` through the deep contract path, project sections need a client, and
  every section except External tools needs `inDevelopment`. `session.ts` reads capabilities once through
  `safeCapabilities` and calls the offer listeners once. `actionMounted` holds only for a resolved, non-empty offer.
  Without a port the offer is empty.
- **Options (`contracts/shell-options.md`).** `ShellOptions` gains `settings` and `projectId`, `setClient` gains a
  trailing optional `projectId` (mount, MissionShell and the controller), and `settingsPort` is controller-only. The
  R13 amendments are exactly the six `evidence.md` lists, of FR-004 kinds 1 and 2. 030's `settings-surface.test.ts` is
  unchanged and passes.
- **Frame (FR-012; `handoff-14.md` § A, read only, since the operator's option b hands its tests to #14):**
  - Item 1: `renderHead`, `renderSectionNav` and `renderFooter` return `nothing` in layout `settings`; the icon column
    is an empty `div` with no nav items; `showRail` and the drawer strip need layout `mission`.
  - Item 2: no `<nav aria-label="Section navigation">` is rendered in `settings` at any tier.
  - Item 3: the sidebar, flyout and drawer keep the `sidebar-section` slot.
  - Item 4: `sidebarLabel('settings')` is "Settings sidebar" for all three.
  - The drawer keeps its close button, and unknown layout values still fall back to `project`.
  - `custom-elements.json` and the new `CHANGELOG.md` record the additive value.
  - `src/generated/elements.d.ts` refers to `ShellLayout` by type, so it did not need regenerating
    (`manifest:check` passes).
- **Boundary.** The controller imports the port with `import type` only, and `settings-port.ts` holds none of the
  texts the 030 guard scans for. The deep contract path appears only in `src/settings/**` and
  `src/client/settings-controllable.ts`. `eslint.config.mjs` adds `**/settings-controllable` to
  `SHELL_BOUNDARY_PATTERNS`. SC-008: the diff over `contracts/`, `packages/mission-ui/src/contract/` and
  `core/host.ts` is empty, as `evidence.md` and Andy's receipt both record.
- **Lenses.**
  - svelte: runes (`$props`, `$derived`, `untrack`); the session is created and destroyed beside the controller; the
    shell does no I/O except through the host port and 030's guarded entry point; svelte-check is clean.
  - lit: additive layout value; no new event; no hand-rolled primitive; no story is due in this phase.
  - a11y: no empty landmark in the settings layout; the placeholder is a `section` labelled by its heading.
  - The frame's keyboard and focus behaviour cannot be tested here; that gap is the operator-approved exception
    (`approvals.md` rows of 2026-12-31, plan Complexity Tracking, sunset #14) and is not a finding.

## Test quality

- **Red step.** The red commit `d1a5e8e8` contains tests only, and `red-phase.log` shows its tests failing against the
  scaffold `23f5c97c`. Each failure is an assertion (`the snapshot carries the settings state: expected undefined to be
  defined`, the table and offer expectations, the route grammar), or a test-located svelte-check diagnostic for the
  R13 pins. No failure is a module or syntax error.
- **Scaffold.** It adds signatures only: types, an empty table, a session that offers nothing, and a controllable host
  whose methods do nothing. It adds no behaviour and no test file. The final tests fail against it (exit 1).
- **Changes after red.** `git diff d1a5e8e8..HEAD -- packages/mission-shell/test/` touches one assertion. In
  `settings-module-graph.test.ts:125-126`, `toBeGreaterThanOrEqual(7)` was replaced by exact equality with the six
  runtime contract modules, with a comment giving the reason. This is stricter, which is allowed. No test was
  skipped, deleted or loosened.
- **Test patterns.** The new tests have no `skip`, `only` or `todo`, no snapshot-only assertions, no conditional
  assertions and no swallowed errors. The one `if` in `settings-navigation.test.ts:52` is rig wiring, and its output is
  asserted in full (`shownAtCall`). The two `throw`s in `settings-composition.test.ts` are guards that fail the test.
  The fake port is a stand-in for the session; the assertions are on the controller's snapshot and on the host's
  `routeChanged` calls, not on the fake.
- **Coverage.**
  - US1 AS1-AS4, AS6, AS7: enter from every destination and from the picker; close by the back item and by the
    toggle; Back and Forward; deep link with no return point; synchronous callback.
  - US2 AS1-AS7: round trip; landing marker; unknown and syntactically invalid tool; capabilities absent, throwing or
    malformed; mission service offline; held then granted or empty.
  - FR-008: offer change on `setClient`. FR-011: the in-development switch. FR-033: the wait, resolved once.
  - The controllable host: every member held, released, rejected and reordered; each FR-038 code; a three-row
    inventory that 030 decodes.
  - The module graph walk, with planted type-only and runtime controls.
  - Focus restore and the rendered frame are phase 2 and #14 work, as the plan says.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `066a4fc26ca21ed88a01039ed6097b932bc28b73` | **fail**: one problem (R1-01). Red commit exit 1, final tests on scaffold exit 1, head exit 0. |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | `066a4fc26ca21ed88a01039ed6097b932bc28b73` | ready, blocking 0, operator_required 0, digest `sha256:6f9a21a3…69c84ba` |
| `pnpm --filter @moes-media/mission-shell test:logic` | `066a4fc26ca21ed88a01039ed6097b932bc28b73` | pass: 28 files, 685 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | `066a4fc26ca21ed88a01039ed6097b932bc28b73` | pass: svelte-check 0 errors, 0 warnings |
| `pnpm lint` | `066a4fc26ca21ed88a01039ed6097b932bc28b73` | pass |
| `pnpm lint:no-io` | `066a4fc26ca21ed88a01039ed6097b932bc28b73` | pass |
| `pnpm lint:data-driven` | `066a4fc26ca21ed88a01039ed6097b932bc28b73` | pass |
| `pnpm lint:styles` | `066a4fc26ca21ed88a01039ed6097b932bc28b73` | pass |
| `pnpm manifest:check` | `066a4fc26ca21ed88a01039ed6097b932bc28b73` | pass |
| `pnpm test:scripts` | `066a4fc26ca21ed88a01039ed6097b932bc28b73` | pass: 1586 tests, 0 fail |
| `npm run hygiene` | `066a4fc26ca21ed88a01039ed6097b932bc28b73` | pass: 0 findings (spec kit copies in sync) |
| browser `unit` project (`test/shell/entry.test.ts` runtime assertions) | — | not run: `sk-mission-shell` imports the absent `@spec-kitty/elements`, and the `unit-tests` gate is dormant. The type pins in that file are covered by svelte-check, which passed. |
| `settings` layout frame tests (`handoff-14.md` § A) | — | not run: not written in this mission (operator option b, accepted in writing in `approvals.md`). Reviewed by reading only (Contract fidelity, Frame). |
| storybook and visual | — | not run: the `storybook-build` and `visual` gates are dormant. The phase adds no story. |

## Earlier findings

None: this is round 1.
