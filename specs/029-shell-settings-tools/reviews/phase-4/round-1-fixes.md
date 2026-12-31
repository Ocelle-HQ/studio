# Phase 4 review round 1: fixes

Tested candidate: `ffdca1f5` (`test(029-shell-settings-tools): phase 4 review round 1 — intent sweep covers the
tools screen`).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-001 | fixed | none: the finding is a stale test, not a code defect; the test is strengthened in the fix commit (procedure step 3) | `packages/mission-shell/test/shell/intents.test.ts` (counts 45 pairs, 28 events, 10 hosting tags, 45 counted; five `studio-external-tools-screen` EXPECTATIONS entries asserting the `settingsIntent` host request or the `openDiagnostics` navigation); `packages/mission-shell/test/shell/helpers.ts` (`mountAt` forwards `settings` and `projectId`); `handoff-14.md` re-run item 17; `reviews/phase-4/evidence.md` § Amendments to tests |
| R1-01 | deferred: a note, not required for acceptance; changing the indicator's label is a rendering change the round did not require, and the reviewer did not measure the doubled name | none | `studio-external-tools-screen.ts:451` unchanged |
| R1-02 | deferred: a note, "None required"; the prefix gate matches R12 and constitution VI as written | none | `scripts/manifest-rules.mjs:14` unchanged |

## Checks on `ffdca1f5`

| Command | Result |
|---|---|
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 1019 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: svelte-check 0 errors, 0 warnings (covers `test/shell/intents.test.ts`) |
| `pnpm lint`, `pnpm lint:no-io`, `pnpm lint:data-driven`, `pnpm lint:styles` | pass |
| `pnpm manifest:check` | pass |
| `pnpm test:scripts` | pass: 1598, 0 fail |
| `node --test scripts/typings.test.mjs` | pass: 13 |
| `npm run hygiene` | pass: 0 findings |
| `vitest run --project unit test/shell/intents.test.ts` | not run: the `unit` project does not start in this container (Svelte plugin resolve error); a local-only configuration gets past that but the mounted shell then fails to load the absent `@spec-kitty/elements`. On `handoff-14.md` item 17 |
