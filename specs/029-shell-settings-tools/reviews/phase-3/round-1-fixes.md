# Phase 3, review round 1: fixes

Tested candidate: `cabf2a73` (fix commit). No red commit for this round: every finding is test quality or
documentation, and the code already behaves as the spec asks, so a new test cannot fail on the phase head (`red.sh`
records only exit 1). As round 1 allows for test-quality findings, each new case is shown red against a mutation of the
branch it covers. The mutations were applied one at a time to `src/settings/external-tools.ts` and reverted after each
run, with the unmutated control green: `mutation-fix-1.log`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | Mutation "R1-01 projectChanged keeps accepted tests" (`acceptedTest.clear()` removed from `projectChanged`): the new case fails, 1 of 158 | `settings-tools-session.test.ts` "an Apply of a location tested under the old project is refused; a new available test under the new project allows it (FR-018)". It tests `/opt/git` available under `project-1`, then `projectChanged('project-2')`. The Apply for `/opt/git` makes no `applyPreferencesPatch` call and leaves the view unchanged. Positive control: a new available test under `project-2` (envelope checked), after which the same Apply is sent and placed. |
| R1-02 | fixed | Green additions; each is red against a mutation of its branch (`mutation-fix-1.log`): snapshot guard dropped (4 fail), snapshot notice removed (5), later-inventory notice removed (4), later-inventory announced (4), first-inventory not error (8), rescan notice kind (5), rescan not announced (5), browse not on row / not announced / as notice (5 each), patch failure not on row / not announced / keys swapped (20 each), patch failure issues reads (18) | `settings-tools-intents.test.ts`, new describe "every code a host can cause, per request kind". browse × {not-permitted, not-available, host-failed, malformed-answer}; apply × those plus the five patch validation codes; reset × the same nine; rescan × the four. Each case asserts row vs notice placement, the announcement, and no reads. `settings-tools-session.test.ts`: the later-inventory notice and the snapshot notice now run over all four host codes and also assert no announcement and untouched rows (the earlier single-code assertions are kept). A new case covers an inventory error followed by a snapshot failure (each of the four codes); the notice stays `read-inventory`. The first-inventory error case and the test-kind cases already covered all four codes. `cancelled` is browse-only and was already covered. |
| R1-03 | fixed | Mutations "R1-03 a refused relative candidate does not count as a newer test" and "R1-03 a successful apply keeps the accepted test": one new case fails for each | The rules are kept and recorded in data-model.md "Session transitions" ("Shell Apply check"), which derives them from FR-018 and FR-023: a failed test of the draft revokes Apply, and a successful apply clears the draft. Tests are in `settings-tools-intents.test.ts` "the shell's Apply check": "a relative candidate refused by the decode is a newer failed test ..." and "a successful apply uses up the accepted test ...", each with a positive control. |
| ARCH-001 | fixed | none (documentation) | data-model.md: the SettingsPort table now has a `toolsRoute(tool)` row, plus a paragraph on the optional External tools members (the real session implements every one), and "Session transitions" now has a `toolsRoute(tool)` entry. |
| ARCH-002 | fixed | Mutation "ARCH-002 a settings literal planted in external-tools.ts": the scan fails | `settings-module-graph.test.ts` gets a new describe, "settings literals: the External tools modules spell none". It scans `settings/{external-tools,subjects,session}.ts` and `controller/settings-port.ts` with the vocabulary and scanner of 030's surface test (copied; 030's test is not amended). The allow-list holds the view words `test`, `browse`, `unknown` and `kind`, and a planted positive control is included. |

## Checks on `cabf2a73`

| Command | Result |
|---|---|
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 34 files, 850 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: svelte-check 0 errors, 0 warnings |
| `pnpm lint` / `lint:no-io` / `lint:data-driven` / `manifest:check` | pass (exit 0 each) |
| `npm run hygiene` | pass: 0 findings, sync-check in sync |
| `tooling/speckit/bin/scope-check.sh implement 4f15e33a` | ok, nothing outside |
