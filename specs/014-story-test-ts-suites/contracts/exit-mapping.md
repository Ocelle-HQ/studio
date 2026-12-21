# Contract: runner exit mapping

Run result = worst over suites (2 > 1 > 0). Before any suite: `UNCOVERED` non-empty → 2; empty run set → 2;
`STORY_TEST_ONLY` dropping a required suite → 2.

| Suite / tool | 0 | 1 | 2 |
|---|---|---|---|
| node (per file) | `node --test` exit 0, hook log empty | non-zero, no syntax/module error, hook log empty, no "Cannot find package" | SyntaxError, ERR_MODULE_NOT_FOUND, "Cannot find package", hook log non-empty, probe SKIPPED |
| cargo | exit 0 | `test result: FAILED` | build error, other non-zero |
| svelte-check | `COMPLETED` with 0 diagnostics | ≥1 diagnostic, all in mission-shell `test/**/*.test.ts`, none in the unresolved set | unresolved-set code anywhere; diagnostic in a non-test file; no `COMPLETED`; tool exit ∉ {0,1} |
| vitest `logic` | `numFailedTests` 0, `numTotalTests` > 0, exit 0 | `numFailedTests` > 0, no file-level error | report missing; `numTotalTests` 0; a file `failed` with message and no assertions; non-zero exit with `numFailedTests` 0 |

Unresolved set: TS2307, TS2792, TS7016, TS2688, TS6053, TS2306. Each `svelte_only` file logs
`covered by svelte-check only; runtime assertions did not run (unit project dormant, #69)`.
