# Contract: the gate `studio-rules`

| Item | Value |
|---|---|
| Job id, gate id, plant directory | `studio-rules` |
| Gate step (`id: gate`) and `ciCommand` | `pnpm --filter @ocelle/studio-rules check` |
| `check` | `tsc --noEmit`, the logic tests, `layout.test.mjs`, the other browser tests; stops at the first that fails |
| Setup | `.github/actions/node` with `pnpm` and `install`, then `pnpm exec playwright install --only-shell chromium` |
| Goals in CI | gate step at most 2.5 minutes; proof leg with setup at most 6 minutes |
| Limits | job and leg timeout: about twice the measured time, set in phase 6; `jobs: 1`, no deadline |
| Permissions | `contents: read`; no secret |

The browser step in the shared proof job runs only for this gate (`if: matrix.browser == 'true'`). The gate step itself
has no condition. `all.needs` and the proof-record schema name the gate.

The revision of the browser is fixed by the pinned Playwright version. Its bytes are not checked against a hash: a file
that was swapped at the source would run in the gate and in its proof. Accepted by the operator on 2026-12-30;
`docs/ci.md` says so.

**Plants**

| Plant | Fails in | Token, printed only by the failure |
|---|---|---|
| A story argument of a wrong type | type check | `plantRulesType` |
| `sameItem` always says "same" (`src/logic/differences.ts`) | logic tests | `plant check: an answer was offered for a changed state` |
| The mosaic keeps three columns at every width (`mosaic-layout.ts`) | `layout.test.mjs` | `plant check: wrong number of columns` |

The last two are messages of assertions. The names of tests are no tokens: `node --test` prints them also when a test
passes, and the proof refuses a token in the clean output. A proof by the width check would not work: a grid with three
narrow columns is never wider than the window.

Before phase 6 ends, `node scripts/gate-proof.mjs leg --gate studio-rules` passes locally. Its time, the time of `check`
at the end of phases 3 and 5, and the machine are recorded with the phase.

A test run that finds no test fails: `node --test` is given the files by the package script, which refuses an empty
list.

The dormant gates stay dormant; this gate is not a part of them and does not replace them.
