# Contract: the gate `studio-rules`

| Item | Value |
|---|---|
| Job id, gate id, plant directory | `studio-rules` |
| Gate step (`id: gate`) and `ciCommand` | `pnpm --filter @ocelle/studio-rules check` |
| `check` | `tsc --noEmit`, then the logic tests, then the browser tests; stops at the first that fails |
| Setup | `.github/actions/node` with `pnpm` and `install`, then `pnpm exec playwright install --only-shell chromium` |
| Limits | job 6 minutes, proof leg 8 minutes, `jobs: 1`, no deadline |
| Permissions | `contents: read`; no secret |

The browser step in the shared proof job runs only for this gate (`if: matrix.browser == 'true'`). The gate step itself
has no condition. `all.needs` and the proof-record schema name the gate.

**Plants**

| Plant | Fails in | Token |
|---|---|---|
| A story argument of a wrong type | type check | `plantRulesType` |
| `sameItem` always says "same" | logic tests | the name of the test "a changed text withholds every answer" |
| The mosaic keeps three columns at every width | browser tests | the name of the test "no story is wider than its window" |

A test run that finds no test fails: `node --test` is given the files by the package script, which refuses an empty list.

The dormant gates stay dormant; this gate is not a part of them and does not replace them.
