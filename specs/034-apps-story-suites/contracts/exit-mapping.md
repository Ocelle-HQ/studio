# Contract: exit mapping additions

Extends `specs/014-story-test-ts-suites/contracts/exit-mapping.md`. The worst suite decides (2 > 1 > 0); a not-run
record (FR-019) contributes nothing; a run whose every suite is not run is 2 (empty selection).

| Suite / tool | 0 | 1 | 2 |
|---|---|---|---|
| `desktop`, `dashboard-web`: root | — | — | manifest absent and selected by an owned path (FR-012 may count it); not run (no exit) when selected by a shared input only |
| typecheck (`tsc --pretty false`, `svelte-check --output machine-verbose`) | no diagnostic | diagnostics only in `test/**`, none in the unresolved set (TS2307, TS2792, TS7016, TS2688, TS6053, TS2306) | an unresolved-set code; a diagnostic outside `test/**` (incl. `apps/desktop/e2e/**`); unsupported script; tool exit not 0/1; unparsable output |
| vitest tools (`desktop.vitest`, `dashboard-web.unit`, `.integration`, mission-shell `logic`) | all ran and passed | a failed assertion, no file-level error | zero tests; no report; unparsable report; tool exit not 0/1 with no failed test; file-level error; resolution error; unhandled error; no reporter record |
| `dashboard-web.integration` | — (skipped, no file: no effect) | as vitest | file present and config absent; binary build failed; as vitest |
| `cargo` | as 014 | as 014 | as 014; changed input of a leg-only `studio-desktop` and the leg did not run; changed feature-only file and `e2e-faults` did not run |
| `studio-desktop` leg | built and passed | a failing test binary | webkit2gtk missing; `build:minimal` failed; bundle missing; build error; any 014 cargo 2 |
| `e2e-faults` leg | as above | as above | as above, plus `xvfb-run` missing; `--features` refused |

Problem strings (only these, FR-013): `no tests ran`, `no report`, `could not start[: detail]`, `tool exit <code>`,
`report could not be parsed`.

Log lines (fixed text, pinned by tests): `not run: package absent (selected by a shared input only)`;
`integration: skipped: no test/integration/**/*.test.ts`; `<file>: covered by the typecheck only; runtime assertions
did not run (dormant e2e, Playwright not run)`; `studio-desktop: not leg-only in this tree; build:minimal and the
webkit2gtk check skipped`; `cargo: studio-desktop is leg-only in this tree but not at the phase HEAD; built without
build:minimal (fails closed)`; `cargo: <path>: input of studio-desktop; the studio-desktop leg did not run`;
`cargo: <path>: compiled only with e2e-faults; the e2e-faults leg did not run`.
