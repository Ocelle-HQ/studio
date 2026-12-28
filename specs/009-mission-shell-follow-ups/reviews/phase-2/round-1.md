---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: approved
base: fce310e698fb7516afc051d60582ab4211e21646
head: 9420a7cbb7db39c7e48eda31f48980b17d4c9808
tdd_check: pass
lenses: [a11y, docs-hygiene, svelte]
---

# Phase 2 review, round 1

Lenses from `node tooling/speckit/bin/review-plan.mjs phase 2` (exit 0): `a11y`, `docs-hygiene`, `svelte`. The tool
reports `frontend` and `ci-perf` as dropped areas for this phase. Architect Andy does not apply
(`architecture-check.sh required` prints `{"applicable":false}`).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | test-quality | svelte | packages/mission-shell/test/logic/chrome.test.ts:84-101 | The "not `error`" rows of spec US2 scenario 1 run only with data `ready`. The spec's example also names `loading`. Under a degraded state `effective()` maps a no-value slot to `error` (`shell-controller.ts:309-312`), so `loading` cannot occur on the degraded rows. On the `connecting` row it could, and no test covers it. The rule (`snapshot.ts:316-319`) leaves every non-`error` status unchanged, so nothing is wrong today. | None required. A `loading` sample on the non-degraded rows would pin "unchanged" more fully. |
| R1-02 | note | test-quality | svelte | packages/mission-shell/test/logic/chrome.test.ts:28 | The `refused` change builds its refusal with `as never`, which bypasses the port type. The test depends only on `kind: 'refused'`, so it still exercises the behaviour it claims to. | None required. |

No blocking findings.

## Contract fidelity

- **FR-005 / R4 (chrome rule in the snapshot):** `chromeState` (`snapshot.ts:309-319`) applies the rule: under
  `service-missing` or `contract-mismatch`, `error` becomes `ready` and the error text is empty, and any other status
  is unchanged. Under every other condition and `null`, the status is unchanged and the error text is
  `SHELL_COPY.chromeError` only on `error`. Both `case 'project'` (`:330-334`) and `case 'mission'` (`:339-343`) use
  it. `noProject` returns before the rule and keeps "No project is open." (spec table, row 7). This matches every row
  of the spec table and is the same as the deleted view derivation (old `MissionShell.svelte:101-105`).
- **SC-003 / US2 scenario 2:** `MissionShell.svelte:113-114` reads `snapshot.chrome.status` and
  `snapshot.chrome.errorMessage` directly. The three derived values are gone, and the view has no other change.
- **FR-006 / R5 / data-model "Banner episode":** `bannerEpisode` is per-client state
  (`shell-controller.ts:286-288`). `trackBannerEpisode` (`:347-355`) opens an episode only when none is open and
  records `dataLoaded({ destination, read: effective })`, which is the same read `build()` passes to `buildSnapshot`.
  The episode is kept across a switch between the two degraded conditions and closed whenever the condition leaves
  the set. `trackBannerEpisode` runs in `attach()` after the presenter exists (`:434`), in the presenter's `onChange`
  (`:424-427`, which also covers the grace timer and `setRefused`) and in `onState` (`:464`), always before `emit()`
  and never inside `build()`. `detach()` sets it to null (`:406`), so `setClient` and `destroy` end the episode. In
  `setClient`, `scheduler.setDisplayed([])` runs before `attach`, so client B's episode starts from empty slots.
  `buildSnapshot` uses `input.bannerDataLoaded ?? dataLoaded(input)` (`snapshot.ts:499`). An absent field keeps the
  old behaviour, as `data-model.md` specifies. The banner title and body still follow the current condition, and a
  host override is still passed through `bannerCopy` unchanged.
- `dataLoaded` is now exported with a narrowed `Pick<SnapshotInput, 'destination' | 'read'>` parameter. It is
  internal to the controller module pair, and the package entry points do not re-export it.
- **Docs (T019):** the passage at `README.md:149-154` and CP-1 A2 in `connection-presentation.md:25-35` were
  rewritten, not appended. Both now describe the episode choice, keeping it across navigation and a condition switch,
  and resetting it on recovery or `setClient`. The contract cites `studio#30`, which follows plan.md:143.

## Test quality

- **Red step:** red commit `48a5d7e` adds tests only (`chrome.test.ts`, `banner-latch.test.ts`, the
  `controller.test.ts:328` edit). In `red-phase.log`, svelte-check passes with 0 errors. The 9 failures are all
  assertion failures for the missing behaviour, with no setup, import or syntax errors: 4 degraded `data error` chrome
  rows (project and mission layouts), `controller.test.ts` `expected 'error' to be 'ready'`, and the navigation and
  condition-switch latch cases, both read modes.
- **No weakening:** `git diff 48a5d7e..HEAD -- packages/mission-shell/test` is empty.
- **Assertions:** every test asserts observable snapshot output. `chrome.test.ts` checks `toEqual` on status, error
  and condition, and the condition check catches a row whose setup did not reach that condition. `banner-latch.test.ts`
  compares the whole `connection.copy` from both `snapshot()` and the subscriber delivery, in unsubscribed and
  subscribed modes. No test is skipped, uses `only`, asserts conditionally or relies only on snapshots.
- **Coverage of the story:** all 8 rows of US2 scenario 1 are covered, with the degraded rows on both layouts, plus
  "no project open". Scenario 3 (navigation) and scenario 4 (recovery) are covered, as are the edge cases: condition
  switch after data loaded, `setClient` to a degraded client with nothing loaded, and host override. The `setClient`
  and recovery cases pass at red, as plan.md says. The mutation table in `evidence.md` (T020) shows each one failing
  under the planned mutation.
- **TDD check:** `tdd-check.json` recorded head `8873fa3`, not HEAD, so I reran `tdd-check.sh 2` on `9420a7c`:
  `status: pass`, red exit 1, final tests on base exit 1, head exit 0, no problems. The refreshed `tdd-check.json` and
  `check-*.log` files are committed with this review.
- No `scaffold.sha` exists.

## Checks run

All on candidate `9420a7cbb7db39c7e48eda31f48980b17d4c9808`, clean tree:

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | pass |
| `pnpm --filter @moes-media/mission-shell typecheck` | exit 0, svelte-check 0 errors 0 warnings |
| `pnpm --filter @moes-media/mission-shell test:logic` | exit 0, 17 files, 403 tests passed |
| `pnpm lint` | exit 0 |
| `pnpm lint:styles` | exit 0 |
| `pnpm lint:no-io` | exit 0 |
| `pnpm lint:data-driven` | exit 0 |
| `pnpm test:terminology` | exit 0 |
| `pnpm manifest:check` | exit 0 |
| `npm run hygiene` | exit 0, 0 findings, sync-check in sync |
| `pnpm typecheck` (workspace-wide) | exit 2 in `packages/mission-ui` only (`TS2307` on the removed `@spec-kitty/elements/custom-elements.json`). This is the dormant workspace typecheck gate (CI workflow comment above the mission-shell job, `gates/dormant.json`). Phase 2 does not touch `packages/mission-ui`. Not counted as a pass or as a check for this change. |

Not run: browser or rendered tests of the banner. The browser `unit` project is dormant, and the spec (US2 scenario 3,
R5 "What is not verified here") defers screen-reader verification to the Ocelle move (#9-#14). This review does not
claim that verification.

## Earlier findings

None: this is round 1 of phase 2.
