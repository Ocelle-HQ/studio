---
phase: 3
round: 2
reviewer: reviewer-renata
verdict: approved
base: bcc3fa2c09d96ee0b0e051256b4942b8880feb5a
head: 9905e81e3d8d87f4a43e9720701180b62e6f8316
tdd_check: pass
lenses: [svelte, lit, a11y]
architecture_receipt: architecture-2.json
architecture_digest: sha256:1d95d5cc0bf75b9baa7f24a71a51c7373db87b15a0072f239c2878e060a67c88
---

# Phase 3 review, round 2

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|

No findings. Architect Andy's receipt 2 has no findings (0 blocking, nothing overruled).

## Contract fidelity

- The source tree has not changed since round 1. `git diff --name-only 789caa6d..HEAD` lists three mission-shell test
  files, `data-model.md` and phase-3 review evidence only. The round 1 contract analysis therefore still holds for
  `src/`.
- **data-model.md** (cabf2a73) now matches the code. The SettingsPort table has a `toolsRoute(tool)` row. A new
  paragraph says the External tools members are optional and that `createSettingsSession` implements all of them.
  "Session transitions" now covers `toolsRoute` and the "Shell Apply check". That entry records the two rules that
  round 1 flagged as undocumented in R1-03: a decode-refused relative candidate takes an issue order
  (external-tools.ts:302-303), and a successful apply deletes the accepted test (external-tools.ts:422). It derives
  both from FR-018 and FR-023. The documented semantics match the code.
- **ARCH-002 literal scan** (settings-module-graph.test.ts:168-254) takes its vocabulary from every string value and
  key of mission-ui's `contract/settings` exports and scans the four External tools modules, skipping comments. Its
  allow-list holds the four view words named in data-model, and a planted positive control checks that the scan can
  fail. Boundary probe: one of my mutations put the literal `'not-available'` into external-tools.ts, and the scan
  failed (`settings/external-tools.ts spells no settings literal`). The limit Andy recorded still applies: the scan
  sees only literals, so a value built by concatenation would pass. That is review-level, as for 030's surface test,
  so it is not a finding.
- **SC-008**: `git diff --name-only 650f6fc8a14ddf4d0241255f8a35c1b4977e75a1...HEAD -- contracts/ packages/mission-ui/src/contract/ packages/mission-shell/src/core/host.ts`
  prints nothing (run on 9905e81e).
- **Tasks**: T026, T052 and T027-T035 are ticked. Since round 1, no file outside the phase's tests, its data-model
  documentation and its review evidence has changed.
- **Lenses**: *svelte*: no `.svelte` file or `src/` file has changed since round 1. The session still does no I/O of
  its own, and svelte-check is clean. *lit*: mission-ui is unchanged since round 1. *a11y*: the new cases assert the
  FR-022 announcement for each request kind and each code: exactly one announcement with key, tool and code for row
  failures and rescan, and none for the later-inventory and snapshot notices.

## Test quality

- `tdd-check.json`: I re-ran `.specify/extensions/story/scripts/tdd-check.sh 3` on 9905e81e because the committed
  file was for 855879cb. Result: status `pass`, problems `[]`. Red commit `89f24497` has exit 1. The final tests fail
  on the scaffold (exit 1) and on the base (missing modules, counted 1). The head exits 0.
- Changes to tests after red (`git diff 4f15e33a..cabf2a73`) only add or tighten:
  - Two single-code cases in `settings-tools-session.test.ts` became `it.each(HOST_CODES)`. Each keeps its earlier
    assertion and adds assertions on `rows` and `announcements` (plus `before` not null).
  - Nothing was removed, skipped or loosened.
  - A grep for `skip`/`only`/`todo` in the phase test files finds nothing.
- Round 1 accepted these additions without a red commit, as green additions shown red against mutations. My own
  mutation probes ran in a disposable worktree of 9905e81e (removed afterwards) against the five phase test files.
  The unmutated control passes all 158 tests. Detected:
  - `acceptedTest.clear()` removed from `projectChanged` (line 481): 1 fails.
  - The snapshot notice guard `status !== 'error'` dropped (line 283): 4 fail.
  - The relative-candidate issue-order bump removed (302-303): 1 fails.
  - `acceptedTest.delete` after a successful apply removed (422): 1 fails.
  - The rescan notice kind forced to `read-inventory` (256): 5 fail.
  - `not-permitted` treated as silent: browse, apply, reset, test and the inventory and snapshot cases fail.
  - `malformed-answer` treated as silent: every request kind's case fails.
  - A patch `not-available` made silent (425): the apply and reset cases fail.
- The new assertions check observable view state and host calls (`rec.count`, envelope `projectId`). None depends
  on a condition, and none asserts only on a mock. The R1-01 case has a positive control under `project-2`, and so
  do both R1-03 cases.

## Checks run

All checks ran on candidate `9905e81e3d8d87f4a43e9720701180b62e6f8316`, a clean tree apart from the tdd-check
evidence that this round rewrote:

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 3` | pass (head 9905e81e, problems []) |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 34 files, 850 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: svelte-check 0 errors, 0 warnings |
| `pnpm lint` | pass |
| `pnpm lint:no-io` | pass |
| `pnpm lint:data-driven` | pass |
| `pnpm lint:styles` | pass |
| `pnpm manifest:check` | pass |
| `pnpm test:scripts` | pass: 1591, 0 fail |
| `npm run hygiene` | pass: 0 findings, sync-check in sync |
| `tooling/speckit/bin/architecture-check.sh phase-status 3` | exit 0, ready, 0 blocking, digest bound above |
| Browser, frame, Storybook, visual projects | not run: plan.md Phases row 3 has no supplementary or frame test, and no UI file changed |

## Earlier findings

- **R1-01** (blocking): resolved. `settings-tools-session.test.ts` adds "an Apply of a location tested under the old
  project is refused; ...". It fails when line 481 `acceptedTest.clear()` is removed (my probe: 1 failed). Its
  positive control checks that the new test's envelope is `project-2`.
- **R1-02** (blocking): resolved. `settings-tools-intents.test.ts` adds "every code a host can cause, per request
  kind", which covers:
  - browse x 4 host codes;
  - apply x 9 (the host codes plus the patch validation codes);
  - reset x 9;
  - rescan x 4.

  The later-inventory and snapshot notice cases now run over all four host codes. A new case covers an inventory
  error followed by a snapshot failure for each of the four codes, and it fails when the guard at line 283 is
  dropped (my probe: 4 failed). Test and first-inventory placement already covered the four codes in round 1.
- **R1-03** (note): resolved. The rules are documented in data-model "Shell Apply check" and tested, and each
  mutation is detected.
- **ARCH-001**, **ARCH-002** (notes): resolved. ARCH-001 by the data-model SettingsPort row, the optional-member
  paragraph and the `toolsRoute` transition. ARCH-002 by the literal scan with its positive control. Receipt 2
  confirms both.
- No behavioural fix was made in this round (no `src/` change), so no `fix-1` red commit is required.
