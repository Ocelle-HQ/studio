# Phase 1 evidence: Typed surface

Supplementary record (tasks.md T005, T010). The red evidence proper is `red-commits` and `red-phase.log`, written by
`red.sh`. Paths are redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`.

## T000: story-test.sh at the merged commit

Run at `36d1f6e` (the merge of main, `base.sha`) in a fresh worktree, after `story-setup.sh`, with
`STORY_TEST_ONLY=mission-shell`. Both mission-shell suites run and pass; the runner exits 0.

```text
story-test: override STORY_TEST_ONLY=mission-shell honoured (restricts the run set to: mission-shell)
story-test: run set: mission-shell
story-test: mission-shell: svelte-check --tsconfig ./tsconfig.json --fail-on-warnings --output machine-verbose
story-test: mission-shell: vitest run --project logic --reporter=json --reporter=story-vitest-reporter.mjs
story-test: mission-shell: svelte-check: exit 0
story-test: mission-shell: logic: exit 0
story-test: mission-shell: exit 0
```

## T005: the gate at the red commit

`pnpm --filter @moes-media/mission-shell typecheck` at the red commit `66eb602` exits 1:
`svelte-check found 52 errors and 0 warnings in 2 files`. Every error is the missing behaviour:

- `test/shell/entry.test.ts` (2): `shell.MountedShell` is not exported (TS2724, lines 38 and 44).
- `test/logic/intent-types.test.ts` (50): for each of the 25 detail-consuming `IntentCommands` methods, the
  `@ts-expect-error` on the wrong-field call is unused (TS2578), because the parameter is still `unknown`, and the
  parameter equality with the screen's detail type fails with `Actual: unknown` (TS2344).
- The `ShellOptions` exact-keys and mutual-equality checks and the typed binding samples raise nothing: they are
  regression guards, green before the change (research R2), as planned.

`pnpm --filter @moes-media/mission-shell test:logic` at the same commit passes (15 files, 363 tests): the new
`intent-types.test.ts` only constructs at run time.

Per-file summary of the diagnostics:

```text
test/logic/intent-types.test.ts:40  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:44  Error: Type 'ShellNavigateDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:51  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:55  Error: Type 'TreeToggleDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:62  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:66  Error: Type 'ToggleDrawerDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:73  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:77  Error: Type 'ToggleFlyoutDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:86  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:90  Error: Type 'SkOpenMissionDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:97  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:101  Error: Type 'SkViewArtifactsDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:110  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:114  Error: Type 'SkSelectArtifactDetail | SkOpenArtifactDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:121  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:125  Error: Type 'SkSelectWorkPackageDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:132  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:136  Error: Type 'SkOpenLinkDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:145  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:149  Error: Type 'SkSearchDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:156  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:160  Error: Type 'SkFilterChangeDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:167  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:171  Error: Type 'SkLoadMoreDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:178  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:182  Error: Type 'SkLoadMoreDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:191  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:195  Error: Type 'RetryLoadDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:202  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:206  Error: Type 'SkArtifactRetryDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:213  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:217  Error: Type 'DriftRetryDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:224  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:228  Error: Type 'OpsPageRetryDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:235  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:239  Error: Type 'RetryLoadDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:246  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:250  Error: Type 'RetryLoadDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:259  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:263  Error: Type 'SkSelectFindingDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:270  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:274  Error: Type 'SkRescanDriftDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:281  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:285  Error: Type 'SkCopyCommandDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:294  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:298  Error: Type 'SkOpenProjectDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:305  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:309  Error: Type 'SkBrowseFolderDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/logic/intent-types.test.ts:316  Error: Unused '@ts-expect-error' directive.
test/logic/intent-types.test.ts:320  Error: Type 'SkConfirmOpenProjectDetail' does not satisfy the constraint '"Expected: ..., Actual: unknown"'.
test/shell/entry.test.ts:38  Error: '"<tmp>/packages/mission-shell/src/shell"' has no exported member named 'MountedShell'. Did you mean 'mountShell'?
test/shell/entry.test.ts:44  Error: '"<tmp>/packages/mission-shell/src/shell"' has no exported member named 'MountedShell'. Did you mean 'mountShell'?
```

## T010: gates and rename probes after the typing

Gates on the implementation tree (before the phase commit):

```text
svelte-check found 0 errors and 0 warnings
 Test Files  15 passed (15)
      Tests  363 passed (363)
lint exit=0
lint:styles exit=0
```

(`pnpm --filter @moes-media/mission-shell typecheck`, `pnpm --filter @moes-media/mission-shell test:logic`,
`pnpm lint`, `pnpm lint:styles`.)

### Probe 1: `query` in `SkSearchDetail`

`packages/mission-ui/src/elements/sk-missions-screen/sk-missions-screen.ts:51` renamed locally to `queryRenamed`,
then `pnpm --filter @moes-media/mission-shell typecheck`: exit 1, then undone (`git checkout -- <file>`). It fails in
`src/controller/shell-controller.ts` (the typed read `text(d, 'query')`) as well as in `intent-types.test.ts` and
`binding.test.ts`:

```text
svelte-check found 5 errors and 0 warnings in 5 files
packages/mission-shell/../mission-ui/src/elements/sk-missions-screen/sk-missions-screen.ts:290:38 Error: Object literal may only specify known properties, and 'query' does not exist in type 'SkSearchDetail'.
packages/mission-shell/src/controller/shell-controller.ts:663:48 Error: Argument of type '"query"' is not assignable to parameter of type '"queryRenamed"'.
packages/mission-shell/test/binding.test.ts:115:20 Error: Object literal may only specify known properties, and 'query' does not exist in type 'SkSearchDetail'.
packages/mission-shell/test/logic/intent-types.test.ts:142:38 Error: Object literal may only specify known properties, and 'query' does not exist in type 'SkSearchDetail'.
packages/mission-shell/test/shell/intents.test.ts:132:45 Error: Object literal may only specify known properties, and 'query' does not exist in type 'SkSearchDetail'.
```

### Probe 2: `filter` in `SkFilterChangeDetail`

`packages/mission-ui/src/elements/sk-filter-toggle-group/sk-filter-toggle-group.ts:12` renamed locally to
`filterRenamed`, then the same typecheck: exit 1, then undone. It fails in `src/controller/shell-controller.ts` (the
typed read `text(d, 'filter')`) as well as in `intent-types.test.ts` and `binding.test.ts`:

```text
svelte-check found 7 errors and 0 warnings in 6 files
packages/mission-shell/../mission-ui/src/elements/sk-filter-toggle-group/sk-filter-toggle-group.ts:104:44 Error: Object literal may only specify known properties, and 'filter' does not exist in type 'SkFilterChangeDetail'.
packages/mission-shell/../mission-ui/src/elements/sk-missions-screen/sk-missions-screen.ts:280:32 Error: Property 'filter' does not exist on type 'SkFilterChangeDetail'.
packages/mission-shell/src/controller/shell-controller.ts:664:55 Error: Argument of type '"filter"' is not assignable to parameter of type '"filterRenamed"'.
packages/mission-shell/test/binding.test.ts:117:27 Error: Object literal may only specify known properties, and 'filter' does not exist in type 'SkFilterChangeDetail'.
packages/mission-shell/test/logic/intent-types.test.ts:153:44 Error: Object literal may only specify known properties, and 'filter' does not exist in type 'SkFilterChangeDetail'.
packages/mission-shell/test/shell/intents.test.ts:144:52 Error: Object literal may only specify known properties, and 'filter' does not exist in type 'SkFilterChangeDetail'.
packages/mission-shell/test/shell/intents.test.ts:150:56 Error: Object literal may only specify known properties, and 'filter' does not exist in type 'SkFilterChangeDetail'.
```
