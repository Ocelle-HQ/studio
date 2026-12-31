# Phase 1, review round 1: fixes

Tested candidate: `931d9033f05281deff492f109ad0185c85c05490` (svelte-check 0 errors, `test:logic` 15 files / 368 tests,
`pnpm lint`, `pnpm lint:styles`, `npm run hygiene` 0 findings).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | `64c87df` (`red-commits` line `fix-1`, log `red-fix-1.log`): `packages/mission-shell/test/logic/intent-types.test.ts`, describe "detail field reads (the read sites of FR-003)". `@ts-expect-error` reads of a field missing from one member of a synthetic union, of `path` on `SkArtifactRetryLoadDetail` and of `wpId`/`missionId` on `RetryLoadDetail`, each with a positive twin through `member`. Red for TS2578 on every `@ts-expect-error` (the old accessor accepted the reads) plus TS2459/TS2305 and a run-time TypeError, because `field`, `text` and `member` were not exported | `packages/mission-shell/src/controller/shell-controller.ts`: `DetailKey<D>` is now `keyof D & string` (not distributive, so only the keys all members share). The new `member(detail, target)` narrows a union detail on `target` before a member's own field is read. `retryWorkPackage` reads `missionId`/`wpId` from the narrowed Work Package members, and `retryArtifact` reads `path` from the `content` member only. `field`/`text`/`member` are exported for the type tests only and are not in `index.ts` or `shell.ts`. The doc comments on `IntentCommands` and on the accessors now say what the code guarantees |
| R1-02 | fixed (note) | same red commit: the "a name that is not a field of the detail is rejected at the read" case | The new read-site tests pin the accessor. Setting the name parameter back to `string` now gives 8 svelte-check errors, and setting `DetailKey` back to the distributive form gives 7 (both mutations were tried in the working tree and not committed) |

## Probes (working tree only, never committed)

- `path` renamed to `pathRenamed` in `SkOpenArtifactDetail`: svelte-check now fails in `shell-controller.ts` (the
  `openArtifact` read) as well as in the producer and the two tests.
- `wpId` renamed in `DetailRetryDetail` only: svelte-check fails in `shell-controller.ts` (the `retryWorkPackage` read),
  in `mission-ui/src/logic/wp-retry.ts` and in `intent-types.test.ts`.

## Behaviour note

An Artifact `listing` retry no longer looks at a `path` field, because that member has no `path`. A malformed listing
detail that carries an invalid extra `path` now retries the listing; before, it was dropped. Every valid detail
behaves as before, and no existing test changed.
