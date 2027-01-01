---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: bcc3fa2c09d96ee0b0e051256b4942b8880feb5a
head: 789caa6d86c39b07d10f7981ea1a635554b19dfe
tdd_check: pass
lenses: [svelte, lit, a11y]
architecture_receipt: architecture-1.json
architecture_digest: sha256:76c09b93c9462ee52bc4980d8cca6fa931ed04ac641eaa4553ac85527906d318
---

# Phase 3 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | test-quality | svelte | packages/mission-shell/src/settings/external-tools.ts:481; packages/mission-shell/test/logic/settings-tools-session.test.ts:304 | data-model "Session transitions" (projectChanged sets `acceptedTest[tool] = null`) and T027 ("`projectChanged` clearing accepted tests") feed the shell's Apply check (FR-018). No test covers that check after a project change. The case "clears accepted tests, ..." asserts only `rows[GIT].test` is null. Mutation run in a disposable worktree: deleting `acceptedTest.clear()` at line 481 leaves all 111 tests of the phase files and `settings-composition.test.ts` green. With that mutation, an Apply intent for the location tested under the old project still sends a device patch. | Add a red-first case: test `/opt/git` available under `project-1`, call `projectChanged('project-2')`, fire the Apply intent for `/opt/git`, then assert no `applyPreferencesPatch` call and an unchanged view. Add a positive control: after a new available test under `project-2`, the same Apply is sent. The case must fail with the line above removed. |
| R1-02 | blocking | test-quality | a11y | packages/mission-shell/test/logic/settings-tools-intents.test.ts:407-470; packages/mission-shell/test/logic/settings-tools-session.test.ts:223-262 | SC-009 (claimed by this phase as "SC-009 placement") asks for a test per failure code a host can answer, per request kind it applies to, that asserts the FR-038 presentation. The session tests cover the inventory error state (4 codes) and test (4 codes). They cover apply only for validation codes and `host-failed` (line 394), reset only for `not-available`, browse for `cancelled`/`not-permitted`, rescan for `host-failed`, the snapshot notice for `not-permitted`/`host-failed`, and the later-read inventory notice for `host-failed`. Missing: apply x {`not-permitted`, `not-available`, `malformed-answer`}; reset x {`not-permitted`, `host-failed`, `malformed-answer`, patch validation codes}; browse x {`not-available`, `host-failed`, `malformed-answer`}; rescan x {`not-permitted`, `not-available`, `malformed-answer`}; snapshot x {`not-available`, `malformed-answer`}; the inventory notice for the other codes. Also untested is the data-model rule that with `status: 'error'` the notice is the error state's text (external-tools.ts:283): changing that line so a later snapshot failure overwrites the inventory error notice leaves every test green (mutation run). | Parametrise the placement cases over every request kind x every code that kind can answer, asserting row versus notice versus error state and the announcement (FR-022). Add a case where the inventory read fails and then the snapshot read fails, asserting the notice stays `read-inventory`. Red evidence: each new case must fail against a mutation of the branch it covers. A green-only addition is acceptable for cases the current code already satisfies, if the fix note shows the mutation that each one detects. |
| R1-03 | note | contract-fidelity | svelte | packages/mission-shell/src/settings/external-tools.ts:302-303, :422 | Two shell Apply-check rules go beyond the spec and are untested (mutations survive). (1) A decode-refused relative candidate counts as a "newer test" and revokes an earlier accepted test, although FR-018 speaks of a newer test *issued*, and none is issued. (2) A successful apply deletes the accepted test, so re-applying the same location needs a new test. Both are stricter than FR-018 and harmless, but undocumented. | Either record both rules in data-model "Session transitions" and test them, or drop them. Not blocking. |
| ARCH-001 | note | docs-hygiene | architecture | packages/mission-shell/src/controller/settings-port.ts | (Andy) The implemented SettingsPort differs from data-model's table: optional External tools members and an extra `toolsRoute(tool)`, recorded only in evidence.md. | (Andy) Record `toolsRoute(tool)` and the optional-member rule in data-model.md's SettingsPort table and Session transitions. |
| ARCH-002 | note | boundary-io | architecture | packages/mission-shell/src/settings/ | (Andy) The "settings literals only from contract/settings/" constraint has no executing check over the new src/settings modules; today they comply. | (Andy) Add a 029-owned literal scan with an explicit allow-list and a planted positive control, or state in plan.md that review alone enforces it for these files. |

## Contract fidelity

- **Decode first (FR-020)**: `intent()` decodes with 030's `decodeIntentPayload` before any capability lookup (external-tools.ts:496-500). Only a `studio-tool-test` with a custom, non-absolute location becomes `invalid-value` (test) on the row, with no request (293-307). Every other decode failure returns silently. This order matches data-model "Session transitions". The relative-candidate refusal is shown even on a host without `tools.test`. That follows the documented order (decode, then capability) and sends no host request (SC-004 holds).
- **Refusals (FR-024, OQ-1)**: test and browse check `offerAction` on the shown row. A patch maps to exactly one device-scope location field (`patchTarget`, 134-146) and checks `offerAction` for `set-custom-path` / `reset-to-automatic`. 030's wrapper adds its own `tools.edit-path` guard (host-settings.ts:144). A patch of any other field is refused. Rescan needs `tools.scan`.
- **Apply check (FR-018)**: `applyAllowed` (378-387) requires the latest accepted test to be custom, available, of the exact location and the newest issued for the tool, and `patchPending` false (394). Mutations of the issue-order and `patchPending` conditions are detected by the tests. R1-01 covers the project-change part.
- **FR-036**: inventory reads and rescans use separate subjects (subjects.ts:14-16). `shownOrder` ignores older answers but still ends their own pending state (243-250), and that is mutation-tested. A failure of the newest-issued request leaves the older one eligible to show, which is consistent with "the inventory now shown".
- **FR-035 / SPEC-3-05**: `enter` resets the visit and keeps `patchPending`. `leave` ends the visit. Answers are settled by `late.accept` before the visit check, so after-visit answers settle without showing. A device patch clears `patchPending` in any visit (404-411). Re-reads follow a successful apply or reset (424). A project change clears project-bound state and re-reads under the new binding. The controller's `syncToolsVisit` (shell-controller.ts) enters only when not pending, leaves on any other destination, calls `projectChanged` on a binding change and `toolsRoute` on in-section tool changes. The snapshot carries `tools` only during the visit.
- **FR-041**: `expandSeq` is reset on entry, set on the first accepted inventory, and bumped on in-section route changes after it.
- **Late-result helper**: subjects are 030's names; browse and patch are issued project-independent; tests, reads and rescan are project-bound (`bound()`). `late-results.ts` accept rule (3)/(4) drops old-binding answers after a project change.
- **SC-008**: `git diff --name-only 650f6fc8a14ddf4d0241255f8a35c1b4977e75a1...HEAD -- contracts/ packages/mission-ui/src/contract/ packages/mission-shell/src/core/host.ts` prints nothing (run on 789caa6d).
- **Tasks**: T026, T052, T027-T035 are ticked and present. Changed files equal the phase's Touches list plus tasks.md and the phase evidence. `settings-controllable.ts` is untouched. 030's `settings-surface.test.ts` is unchanged and passes. No `src/controller/**` file contains a 030 guard text (`contract/settings`, `host-settings`, `late-results`, `settings-fixture`, `createLateResults`, the settings `safe*` names).
- **Lenses**: *svelte*: no `.svelte` file changed. The shell does no I/O of its own; it reaches the host only through 030's guarded wrappers with the injected `ShellHost` (no timers, storage or clock in `src/settings`). svelte-check is clean. The intent-table wiring is phase 4. *lit*: mission-ui gains only `src/logic/external-tools-types.ts`, which holds types only (no runtime declaration; its sole import is `import type`). No element, event or story changes in this phase. *a11y*: announcements are data (keys, tool, code, observation, no label), capped at 16, `seq` increasing across the mount and emptied on entry. Cancelled browse, superseded and after-visit answers are not announced (tested). Per-kind failure placement is R1-02. The Kiblet rule is not touched by this phase.

## Test quality

- Red commit `89f24497` changes test files only. `red-phase.log` shows 74 failures, all `AssertionError`s against the inert scaffold (refusal tests carry positive controls). Scaffold `71e29e52` adds signatures, neutral values and `not implemented` throws, with no test file. `tdd-check.json` (re-run by me on 789caa6d) shows the final tests fail against the scaffold (exit 1) and against the base (missing modules, counted 1).
- Test change after red: `settings-tools-intents.test.ts` OQ-1 case (`git diff 89f24497..HEAD`). The replacement keeps every assertion and adds two (the rows list `set-custom-path` and `reset-to-automatic`), so the refusal is the capability's. The reason is given in the commit body of `2f56fb54`. It is stricter, so accepted.
- No `skip`/`only`/`todo`, snapshot-only assertions, conditional assertions or swallowed errors in the phase's test files (grep).
- Mutation probes in a disposable worktree (not committed) against `settings-tools-*.test.ts` plus `settings-composition.test.ts`, 111 tests. Detected: older-inventory ignore, newest-test condition, `patchPending` gate, rescan pending end, re-reads after patch, repeat-test refusal, after-visit patch, cancelled browse, announcement cap, reads waiting for capabilities. Survived: `acceptedTest.clear()` on project change (R1-01), the error-state notice guard (R1-02), the relative-candidate bump and the post-apply delete (R1-03), and the notice clear after a successful read. The last is not specified as a rule, so it is not a finding. Disabling the `stale`/`capability-missing` silence also survives. Neither code can reach the session: 030's `hostMayAnswer` forbids both from a host, and the session pre-checks the same capability set the wrapper does. So this is not a finding.

## Checks run

All on candidate `789caa6d86c39b07d10f7981ea1a635554b19dfe` (clean worktree; the source tree is identical to `a518c980`, the commits since add review evidence only):

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 3` | pass (head 789caa6d, problems []) |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 806 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: svelte-check 0 errors, 0 warnings |
| `pnpm lint` | pass |
| `pnpm lint:no-io` | pass |
| `pnpm lint:data-driven` | pass |
| `pnpm lint:styles` | pass |
| `pnpm manifest:check` | pass |
| `pnpm test:scripts` | pass: 1591, 0 fail |
| `npm run hygiene` | pass: 0 findings, sync-check in sync |
| `tooling/speckit/bin/architecture-check.sh phase-status 3` | exit 0, ready, 0 blocking, digest bound above |
| Browser, frame, Storybook, visual projects | not run: this phase has no supplementary or frame test (plan.md Phases row 3), and no UI changes |

## Earlier findings

None: this is round 1 of phase 3.
