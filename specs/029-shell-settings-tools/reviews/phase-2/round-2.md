---
phase: 2
round: 2
reviewer: reviewer-renata
verdict: approved
base: 29f7a9d46230ccd89843c108c5643ee9b972a45f
head: 555cd8198c62d8dd2ddd1ad55dbddc0391ad4c9a
tdd_check: pass
lenses: [svelte, lit, a11y, visual]
architecture_receipt: architecture-2.json
architecture_digest: sha256:350a2dec942340a096aae18ef8e03b00299d2614b72004429c19e60789a5ec99
---

# Phase 2 review, round 2

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-002 | note | contract-fidelity | architecture | packages/mission-shell/src/ui/focus-return.ts:105 | (Andy) The content-focus trigger is any destination change while already in Settings, not only a section switch. It also fires on a tool-segment change inside one section (Back, Forward, a host route) and on the FR-033 step from the provisional to the resolved destination. R5, the data model, T017 and the operator note say "a section switch". | (Andy) Either narrow the trigger to a change of section, with a logic test for each excluded case, or state in data-model.md and handoff-14.md item 15 that every settings-internal destination change moves focus to the content region. Not blocking. |
| R2-01 | note | a11y | a11y | packages/mission-shell/src/ui/focus-return.ts:104; packages/mission-shell/src/controller/shell-controller.ts:426,674-676,690-692 | Adds to ARCH-002. The provisional step cannot follow entry by the Settings action, because `actionMounted` requires a resolved, non-empty offer (shell-controller.ts:426). It can follow entry by a host-set route or a deep link received before the offer resolves, and only when the resolution changes the destination. Then focus moves to the content region on what is in effect an entry. No requirement forbids that. FR-005 and FR-032 govern the return point and the close, and the return point recorded at entry is kept (focus-return.ts:100-103 runs before the plan). The code comment "Entry from outside moves no focus" (line 104) is therefore broader than the code. | Settle this together with ARCH-002, when the trigger is narrowed or documented. |
| R2-02 | note | test-quality | svelte | packages/mission-shell/test/shell/settings-focus-return.test.ts:152-168; packages/mission-shell/test/logic/settings-focus-plan.test.ts:41-48 | The fix red commit `cc1863cc` changes two assertions that the phase red commit `e8c63b77` made ("moves no focus"). The operator's ARCH-001 decision requires this change. Each replacement is stricter: it asserts the content move and one `focusContent()` call, and the shell case also asserts that the record survives and the later close restores the action. No test file changed after `cc1863cc` (`git diff cc1863cc..HEAD -- packages/mission-shell/test` is empty). | None. |

## Contract fidelity

- **ARCH-001 remediation (R5, PLAN-A11Y-1-001, operator decision `architecture-1-decision.md`, option (a)):**
  `focusPlan` answers `'content'` for `withinSettings` (focus-return.ts:25-29), and its return type narrows to
  `FocusTarget = 'recorded' | 'content'`. `'none'` is now only the result of `restore` when nothing was planned
  (`FocusMove`). In `observe`, a settings snapshot first updates or keeps the record and then plans the content region
  when `moved && wasInSettings` (focus-return.ts:99-106). So the record taken at entry survives a section switch, and
  the later close restores it (FR-005), as the shell test proves. Entry from outside plans nothing, because
  `wasInSettings` is false. The one exception is the provisional step (R2-01). A snapshot that keeps the same settings
  route plans nothing, because a non-move does not reset or set `planned`. That case is tested.
- **R1-01 (move order against the frame's overlay focus):** `restoreAfterRender` (focus-return.ts:151-155) awaits
  the view flush, then reads `frame?.updateComplete` and awaits it, then calls `restore()`. The frame's update is read
  after the flush, so it is the Lit update scheduled by the property set in that flush. `hostUpdated` runs
  `syncDrawer`/`syncFlyout` in that update, as receipt 2 also reads it, so the content move lands after the frame
  focuses the hamburger or toggle. `MissionShell.svelte:61` uses it for every snapshot. `restore` makes the move
  once, so the extra calls are no-ops. The mounted-frame order still has no executing check here. It stays on
  `handoff-14.md` item 15, now worded for the drawer and flyout cases, under the operator's written exception.
- **Artifact alignment:** T017 (tasks.md:372-374), data-model § Focus return (lines 139-143) and `handoff-14.md`
  item 15 now say content focus on a section switch, and the data model gives the `updateComplete` timing.
  research.md R5 "Pure part" still lists the old signature, but its prose already says content focus for a section
  switch (receipt 2, sequencing limit). I raise nothing here.
- **Scope of the fix round:** `git diff --stat 1d051826..HEAD` touches only `focus-return.ts`, `MissionShell.svelte`,
  the two focus test files, T017, the data model, `handoff-14.md` item 15 and review evidence. Nothing changed in the
  frame, the contracts, the controller or the manifest. The round-1 findings on the overlay rule, the sidebar, the
  action and compatibility stand unchanged.
- **Tasks:** T015, T051 and T016 to T025 stay ticked with their work present (round 1). T017's text matches the
  remediated behaviour.

## Test quality

- The fix red `cc1863cc` holds only the two test files. `red-fix-1.log` / `check-red-fix-1.log` record exit 1 for the
  right reasons: `expected 'none' to be 'content'` for the focus-plan table and the section-switch rig, and
  `restoreAfterRender is not a function` for the two order tests. These are missing behaviour, not setup errors.
  `red-commits` has the `fix-1` entry.
- The new tests assert observable outcomes: the `restore()` result, the count of `focusContent()` calls, and
  `document.activeElement`. The `restoreAfterRender` order test uses deferred promises and checks the call log at each
  stage, so a version that restores before the frame update fails it. The no-frame case is covered too. There is no
  `skip`, `only`, conditional assertion or snapshot-only assertion.
- Test edits after a red commit: see R2-02 (mandated, stricter, with a stated reason).

## Checks run

All checks ran on candidate `555cd8198c62d8dd2ddd1ad55dbddc0391ad4c9a`. Only the TDD check's own logs were modified
in the tree while they ran, and no source file was. Node v22.24.0, pnpm 11.18.0.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (the committed `tdd-check.json` named head `da17f0e4`, not HEAD). A first run hit the 30-minute background limit and was stopped. I re-ran it to completion. The logs committed here come from the complete run, redacted with `redact-sandbox-paths.sh`. | pass, `problems: []`, head `555cd819`, head_exit 0, scaffold exit 1, base exit 2 counted only for missing modules, red `phase` and `fix-1` each exit 1 |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass, 732 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass, svelte-check 0 errors, 0 warnings |
| `pnpm lint` | pass |
| `pnpm lint:no-io` | pass |
| `pnpm lint:data-driven` | pass |
| `pnpm lint:styles` | pass |
| `pnpm manifest:check` | pass (manifest gate ok, `elements.d.ts` current) |
| `pnpm test:scripts` | pass, 1591 tests, 0 fail |
| `npm run hygiene` | pass, sync-check in sync, 0 findings |
| quickstart `vitest run --project unit` for the three `test/shell/settings-*` files | **not run** as written: the package-local config fails with `Missing "./internal/init-operations" specifier in "svelte" package`, the same failure that round 1 and evidence.md report |
| the same three files with a temporary config at the repository root (`resolve.dedupe: ['svelte']`, Playwright `executablePath` set to the installed headless shell). I deleted the config after the run and never committed it. | pass, 3 files, 39 tests. Supplementary only; the `unit` gate is dormant |
| frame tests §§ A to C, mounted-shell items 12 to 19 of `handoff-14.md` (including the item 15 focus order), Storybook and visual | **not run**: `sk-mission-shell` imports the absent `@spec-kitty/elements`, and the `unit-tests`, `storybook-build` and `visual` gates are dormant. The operator accepted this in writing (plan Complexity Tracking, option b; sunset #14). |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | ready, blocking 0, operator_required 0, digest as in the frontmatter |

## Earlier findings

- **ARCH-001 (blocking): resolved.** Section switches now plan and make the content move. The proof is
  focus-return.ts:25-29 and :105, MissionShell.svelte:61, and the tests settings-focus-plan.test.ts:41-127 and
  settings-focus-return.test.ts:152-168 (red on `cc1863cc`, green on HEAD). T017, the data model and `handoff-14.md`
  item 15 are aligned. Architecture receipt 2 confirms it and holds no blocking finding.
- R1-01 (note): handled by `restoreAfterRender`, see Contract fidelity. R1-02 and R1-03 (notes): unchanged, nothing
  was required.
