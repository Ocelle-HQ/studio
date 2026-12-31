# Contract: exit mapping additions

Extends `specs/014-story-test-ts-suites/contracts/exit-mapping.md`. The worst suite decides (2 > 1 > 0); a not-run
record (FR-019) and a skipped integration tool contribute nothing; a run whose every suite is not run is 2 (empty
selection).

| Suite / tool | 0 | 1 | 2 |
|---|---|---|---|
| `desktop`, `dashboard-web`: root | — | — | manifest absent and selected by an owned path (FR-012 may count it); manifest present but not a pnpm workspace package; not run (no exit) when selected by a shared input only and absent |
| typecheck (`tsc --pretty false` for `desktop`, `svelte-check --output machine-verbose` for `dashboard-web`; fixed argv, plan D3) | no diagnostic other than suppressed ones | diagnostics only in `test/**`, none in the unresolved set (TS2307, TS2792, TS7016, TS2688, TS6053, TS2306) | an unresolved-set code; a diagnostic outside `test/**` (incl. `apps/desktop/e2e/**`) other than a suppressed one; tool exit not 0/1; unparsable output (the script check and the coverage check are suite-level, next row) |
| suite-level checks of `desktop` and `dashboard-web` (amended, Q1 (a)) | — | — | not a workspace member, the package script absent or different from the expected text (no tool of the suite runs); the typecheck not covering a test-root file (checked after the typecheck; the suite's other tools still run) |
| `desktop` typecheck suppression (FR-002) | an unresolved-set diagnostic naming an `@spec-kitty/*` specifier in a file under `packages/mission-ui/**`: no effect, recorded in `suppressed` | — | — |
| vitest tools of the new suites (`desktop.vitest`, `dashboard-web.unit`, `.integration`) | all ran and passed | a failed assertion, no file-level error | zero tests; no report; unparsable report; tool exit not 0/1 (FR-002); file-level error; resolution error; unhandled error; no reporter record |
| mission-shell `logic` | as 014 | as 014 | as 014 (its exits do not change, FR-013); only the `problems` entries are new |
| `dashboard-web.integration` | — (skipped, no file: no effect) | as vitest | file present and config absent; binary build failed; as vitest |
| `cargo` | as 014 | as 014 | as 014; changed input of a leg-only `studio-desktop` and neither the `studio-desktop` nor the `e2e-faults` leg ran; changed `e2e-faults` input (plan D8) and the `e2e-faults` leg did not run |
| `studio-desktop` leg | built and passed | a failing test binary | `xvfb-run` missing; webkit2gtk missing, no `build:minimal` script, `frontendDist` outside `apps/desktop`, `build:minimal` failed (any non-zero pnpm exit), bundle missing (each where the full prerequisites apply: leg-only in this tree, or leg-only neither here nor at the phase HEAD); `studio-stub` build failed; build error; any 014 cargo 2 |
| `e2e-faults` leg | as above | as above | as above, plus `--features` refused |

Problem strings (plan D3, data-model.md "Problem entry"): the vitest tools' closed list (FR-013: `no tests ran`,
`no report`, `could not start[: detail]`, `tool exit <code>`, `report could not be parsed`); svelte-check's unchanged
vocabulary (`tool exit <code>`, `no COMPLETED line in its output`, `<n> diagnostic lines could not be parsed`,
`COMPLETED counts <n> diagnostics, <m> parsed`, `tool exit 1 with no diagnostic`); the `tsc` vocabulary (`could not
start: tsc not found`, `<n> diagnostic lines could not be parsed`, `tool exit <code>`, `tool exit 1 with no
diagnostic`); the suite-level strings of `desktop` and `dashboard-web`, in the suite's `problems` (amended, Q1 (a)):
`could not start: no <script> script`, `could not start: typecheck script differs from the runner's fixed command`,
`could not start: typecheck does not cover <relative path>`, `could not start: not a pnpm workspace package`).

Log lines (fixed text, pinned by tests): `not run: package absent (selected by a shared input only)`;
`integration: skipped: no test/integration/**/*.test.ts`; `<file>: covered by the typecheck only; runtime assertions
did not run (dormant e2e, Playwright not run)`; `typecheck: suppressed <n> unresolved @spec-kitty/* diagnostics in
packages/mission-ui (FR-002)`; `studio-desktop: not leg-only in this tree; build:minimal and the webkit2gtk check
skipped`; `<leg>: opted in, but no changed path required it`; `cargo: studio-desktop is leg-only in this tree but not
at the phase HEAD; built without build:minimal (fails closed)`; `cargo: studio-desktop is leg-only and was not built
in this run; changes to the root manifests, the lockfile or its path dependencies are judged by CI`; `cargo: <path>:
input of studio-desktop; the studio-desktop leg did not run`; `cargo: <path>: compiled only with e2e-faults; the
e2e-faults leg did not run`.
