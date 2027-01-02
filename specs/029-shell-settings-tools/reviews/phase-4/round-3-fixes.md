# Phase 4 review round 3: fixes

Tested candidate: `dcd6399e` (`fix(029-shell-settings-tools): phase 4 review round 3 OP-03, the scripts list guard
counts manifest:check`). Red commit: `5f03f83e` (`red.sh 4 fix-3`: `tests_only` true, `red` true, `recorded` true,
exit 1, `red-fix-3.log`). Fix commits: `58aa909a` (OP-03), `262812ad` (OP-01, OP-02), `dcd6399e` (OP-03 guard).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed | none: this is a test refactor with no behaviour change, so the round asks for equivalence instead of red (below) | `packages/mission-shell/test/logic/support/settings-literals.ts` (`settingsVocabulary`, `stringLiterals`; used by `settings-module-graph.test.ts` and the pre-existing `settings-surface.test.ts`, which held the other copy of the duplicated block), `support/fake-settings-port.ts` (`settings-offer`, `settings-navigation`), `support/settings-tools.ts` (host recorder, `view`, intent details; `settings-tools-intents`, `-session`, `-stale`) |
| OP-02 | fixed | none: this is a test refactor with no behaviour change, so the round asks for equivalence instead of red (below) | `packages/mission-shell/test/shell/studio-external-tools-screen.fixture.ts` (the ready view, `screenMounter` with `firstRender` or `settle`, `root`, `must`, `rowOf`, `controlOf`, `text`) used by the five `studio-external-tools-screen.*.test.ts`; `settings-focus-return.test.ts`: the two content-region fallbacks are one `it.each` table with the same titles. `test/shell/helpers.ts` is unchanged: it imports `mountShell`, whose shell registers Ocelle elements of its own, which would make the screen's registration test vacuous (research R9). The shared screen setup therefore goes only into the screen fixture module. |
| OP-03 | fixed | `5f03f83e`: `scripts/hygiene/entry-points.test.mjs`, two tests: every bare package a `test:scripts` file reaches is fetched by the hygiene job (red: `scripts/manifest-rules.mjs -> typescript`); the manifest rules test runs in `manifest:check` (red). A positive control for the import walk passes. | `package.json` (`scripts/check-manifest.test.mjs` moved from `test:scripts` to the end of `manifest:check`, as the provenance note records), `docs/ci.md` manifest row; `tooling/speckit/test/story-test-lists.test.mjs` amended (below) |

## OP-01, OP-02: equivalence

No assertion was added, removed or loosened. No `src/` file changed.

- **Inventories and assertion counts.** The 13 files (the 12 named in the round plus `settings-surface.test.ts`) were
  run before (`1a8a789c`) and after (`262812ad`). The run used a local-only Vitest config, not committed: the `logic`
  project in Node, and the `unit` files in Playwright Chromium (the installed headless shell) with
  `test/setup/browser.ts`. A setup file stored `expect.getState().assertionCalls` in each test's meta, and the JSON
  reporter wrote it out. `round-3-equivalence-before.tsv` and `round-3-equivalence-after.tsv` hold one row per test:
  file, suite path and title, status, and executed assertions. The two files are byte-identical: 257 tests, all
  passed.

  | File | Tests | Executed assertions | `expect(` in source before/after |
  |---|---|---|---|
  | logic/settings-module-graph | 13 | 53 | 34/34 |
  | logic/settings-navigation | 22 | 233 | 107/107 |
  | logic/settings-offer | 10 | 47 | 35/35 |
  | logic/settings-surface | 13 | 96 | 14/14 |
  | logic/settings-tools-intents | 55 | 308 | 136/136 |
  | logic/settings-tools-session | 36 | 203 | 128/128 |
  | logic/settings-tools-stale | 15 | 58 | 49/49 |
  | shell/settings-focus-return | 15 | 33 | 33/31 (two tests became one `it.each` body; the executed count is the same) |
  | shell/…screen.a11y | 11 | 59 | 34/34 |
  | shell/…screen.editing | 12 | 55 | 36/36 |
  | shell/…screen.events | 15 | 33 | 28/28 |
  | shell/…screen.render | 28 | 67 | 40/40 |
  | shell/…screen.states | 12 | 49 | 37/37 |

  The new support modules hold no `expect`. Every `expect` inside a helper, such as `released` and `settingsOf`,
  stays in its test file.
- **Behaviour notes.** `settings-tools-stale` now records calls through the shared `recorded`, which also keeps the
  request argument. The file uses only `member` to count calls. The `capabilities` getter and the member presence
  read `controllable.host` at call time, as before. `render` and `states` keep their one-update mount
  (`firstRender`), and `events`, `a11y` and `editing` keep their three-step `settle`. Each file keeps its own `live`
  list and its own `afterEach`. The element module is imported, so registered, by the fixture module. `events` and
  `states` no longer import it directly.
- **Mutation probes**, one or more for each new helper, each run against the files that use the helper and then
  reverted:

  | Helper | Mutation | Result |
  |---|---|---|
  | `settingsVocabulary` | object keys not collected | 1 of 26 fail |
  | `stringLiterals` | template text before `${` dropped | 1 of 26 fail |
  | `fakeSettingsPort` offer | project sections kept with no project open | 2 of 32 fail |
  | `fakeSettingsPort.resolve` | offer listeners not called | 3 of 32 fail |
  | `recorded` | no call recorded | 27 of 106 fail |
  | `recorded().intentCalls` | always empty | 1 of 55 fail |
  | `view` | rows emptied | 56 of 106 fail |
  | `testDetail` | candidate always automatic | 38 of 106 fail |
  | `browseDetail` | wrong tool | 11 of 70 fail |
  | `applyDetail` | empty `set` | 27 of 106 fail |
  | `resetDetail` | empty `reset` | 12 of 55 fail |
  | `RESCAN` | wrong schema version | 12 of 106 fail |
  | `READY` | inventory null | 42 of 78 fail |
  | `apply` (in `screenMounter`) | `rows` not set | 3 of 78 fail |
  | `screenMounter` | element not appended | 65 of 78 fail |
  | `settle` | returns at once | 2 of 38 fail |
  | `must` | returns null instead of throwing | 30 of 78 fail |
  | `rowOf` | always the git row | 2 of 78 fail |
  | `controlOf` | any control | 13 of 78 fail |
  | `text` | always empty | 14 of 78 fail |
  | `root` | wrong root | 64 of 78 fail |
  | focus-return table | each row's `unfocus` a no-op | 1 of 15 fail (each row) |

  Three probes survived, and they show what the moved code already did before this round. Dropping `firstRender`'s
  waits, or `settle`'s macrotask and second update alone, fails nothing in the render and states files, whose
  assertions do not depend on the extra wait. Not pushing to `live` changes only clean-up. Collapsing whitespace in
  `text` is redundant for the rendered text.
- **Duplication.** A local `jscpd` scan (min 100 tokens) of `packages/mission-shell/test/logic` and `test/shell` finds
  no clone in any file this round touched. The four clones it reports are in files outside 029 (`props`, `intents`,
  `host`, `controller-recording`/`refresh-policy`). SonarCloud's gate is measured on the pull request after a push,
  and this lane does not push.

## OP-03: the amended guard

The provenance note records the agreed fix: move `scripts/check-manifest.test.mjs` out of `test:scripts` onto the
end of `manifest:check`. This conflicts with
`tooling/speckit/test/story-test-lists.test.mjs`, a pre-existing test. It required every top-level scripts test file
to be in exactly one of `test:scripts` and `test:scripts:dormant`. `dcd6399e` makes the `node --test` step of
`manifest:check` the third list, so each file still runs in exactly one place. The test also now requires that any
file named in that step is a tracked scripts test. Probes: with the file listed in both `test:scripts` and
`manifest:check` the test fails, and with it in neither the test fails. The test title changed to name the third
list. The review decides whether this amendment stands.

## Checks

| Command | Result |
|---|---|
| `pnpm --filter @moes-media/mission-shell test:logic` | pass, on `262812ad` |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: svelte-check 0 errors, 0 warnings, on `262812ad` |
| `pnpm lint`, `pnpm lint:no-io`, `pnpm lint:data-driven`, `pnpm lint:styles` | pass, on `262812ad`; the two changed `.mjs` test files linted again on `dcd6399e` |
| `pnpm manifest:check` (now runs the manifest rules test) | pass |
| `node tooling/speckit/bin/sync-check.mjs`, `node scripts/check-hygiene.mjs` | pass, on `dcd6399e` |
| `pnpm test:scripts` | pass on `dcd6399e`: 1631 pass, 0 fail. On `262812ad` it failed only on the guard that `dcd6399e` amends |
| `pnpm test:terminology` | pass |
| the five screen files and `settings-focus-return.test.ts` (`unit`) | pass: 78 + 15 tests, with the local-only config above. The `unit` project does not start in this container (see `evidence.md`) |
| SonarCloud quality gate on #230 | not run here: it needs a push |
