---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 36d1f6e488cc9c6972f0bf6623385892fee55690
head: 7a7429f1b3517aaf9e8fb9c0258e412e6e7b686d
tdd_check: pass
lenses: [a11y, docs-hygiene, svelte]
---

# Phase 1 review, round 1

Lenses come from `node tooling/speckit/bin/review-plan.mjs phase 1` (class `feature`; approved areas `frontend` and
`ci-perf` dropped because none of their paths match the phase; stack lens `svelte`). Architect Andy does not apply
(`architecture-check.sh required` prints `{"applicable":false}`).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | contract-fidelity | svelte | packages/mission-shell/src/controller/shell-controller.ts:168-169, :611-614 | T008 and research R1 require every field read to be tied to the detail type "so that renaming a field in a screen's exported detail type is a type error in `shell-controller.ts` itself". `DetailKey<D>` is distributive (`D extends unknown ? keyof D & string : never`), so for a union detail any field name that one member has is accepted for all members. Reproduced in a disposable worktree: renaming `path` to `pathRenamed` in `SkOpenArtifactDetail` (`packages/mission-ui/src/elements/sk-work-package-screen/sk-work-package-screen.ts:85`) gives svelte-check errors only in the producer (`sk-work-package-screen.ts:299`), `test/logic/intent-types.test.ts:106` and `test/shell/intents.test.ts:198`, and none in `shell-controller.ts`: `openArtifact` keeps compiling `text(d, 'path')` because `SkSelectArtifactDetail` still has `path`. After a complete rename (producer and tests updated, as a rename PR like Studio #6 does) the controller would read `undefined` from `sk-open-artifact` and silently stop navigating: the silent run-time breakage this phase exists to remove. The same gap covers every field shared by members of the other union details (`RetryLoadDetail`, `SkArtifactRetryDetail`, for example `target` or `missionId` renamed in one member only). The doc comments at :87-90 and :170-174 claim the stronger guarantee. A non-distributive `keyof D` alone is not the remedy: it rejects the member-specific reads at :627, :628 and :639 (checked). | Make each read site reject a field renamed in any member of the detail union it reads from, for example by reading member-specific fields only after narrowing on the discriminant (`target`) and requiring the name of a non-narrowed read to be in every member; the mechanism is the implementer's. Add a red type test first that fails on the current accessor, for example a `@ts-expect-error` read of a field present in only one member of a synthetic or real union. Make the comments at :87-90 and :170-174 describe what the code guarantees. |
| R1-02 | note | test-quality | svelte | packages/mission-shell/test/logic/intent-types.test.ts:1-322 | The negative cases check the parameter type (excess-property errors on the call), not the read sites. A mutation that sets the `field` and `text` name parameter back to `string` (:175, :179) leaves svelte-check at 0 errors, so the read-site half of FR-003 is proven only by the one-off T010 probes in `evidence.md`, as research R1 "Proof" allows. The red test asked for in R1-01 would also pin the accessor against this regression. | None required beyond R1-01. |

## Contract fidelity

- FR-001 (`ShellOptions` declared, exact keys): `packages/mission-shell/src/ui/options.ts:10-21` is an interface with
  exactly `client`, `host?`, `mode`, `route?`, `scheduler?`, `clock?`, `copy?`, not derived by `Omit`. The exact-keys
  guard and the mutual equality with `Omit<ShellControllerOptions, 'afterRender'>` are at
  `test/shell/entry.test.ts:47-49`. Met.
- FR-002 (`MountedShell` exported and listed): `src/shell.ts:7` re-exports the type; `src/ui/mount.ts:19` removes the
  private duplicate in favour of `Pick<MountedShell, ...>`; README surface table row at `README.md:34` lists it. The
  literal shape check and the `ReturnType` tie are at `entry.test.ts:38-44`. Met.
- FR-003 (typed intent details): every detail-consuming `IntentCommands` method takes the screen's exported detail
  type (`shell-controller.ts:94-121`); producers and consumers agree, because `INTENT_TABLE` handlers are typed by
  `MissionUiIntents` through `satisfies IntentTableShape` (`src/intents/table.ts`) and svelte-check passes. The
  run-time `IntentLookup` and the table are unchanged, as planned. The read-site half is weaker than R1 for union
  details: R1-01.
- FR-004 (typed binding samples): `test/binding.test.ts:115-117` uses `satisfies` with the three detail types; the
  T010 probes and my own `cursor` probe show svelte-check failing at the sample. Type-checked only; not counted as
  run-time evidence (spec Edge Cases).
- FR-010 (self-checking control removed): `test/binding.test.ts:86-87` removes it and names Studio #9 to Studio #14.
  Met.
- SC-001: my probe renaming `cursor` in `SkLoadMoreDetail` fails in `shell-controller.ts:665` and `:666`, in
  `binding.test.ts:116` and in `intent-types.test.ts`, which agrees with the recorded `query` and `filter` probes. The
  `SkOpenArtifactDetail.path` probe fails the gate (producer and tests) but not in the controller: R1-01.
- Tasks: T000 to T010 are ticked and their work is present; the changed files are exactly the phase's Touches list
  plus the phase's review evidence and `tasks.md`.
- Constitution: I (no I/O added), VII (hygiene 0 findings; evidence redacted, no sandbox paths found in
  `reviews/phase-1/`), VIII (red commit `66eb602` contains tests only and was recorded by `red.sh`), X (all phase
  commits signed off, conventional subjects). II to VI do not apply to a types-only change.
- Lenses: `a11y`: no markup, focus, keyboard or styling change in this phase; nothing to judge. `docs-hygiene`: the
  README row and code comments are accurate apart from the over-claim in R1-01; issue references use `Studio #N`.
  `svelte`: svelte-check clean, intent table still maps every event, no I/O in the shell.

## Test quality

- Red step: `red-phase.log` and `check-red-phase.log` fail for the missing behaviour only: TS2724 (no exported member
  `MountedShell`) in `entry.test.ts`, and TS2578 (unused `@ts-expect-error`) plus TS2344 (`Actual: unknown`) for each
  of the 25 detail-consuming commands in `intent-types.test.ts`. No setup error.
- `git diff 66eb602..HEAD -- packages/mission-shell/test` is empty: no test changed after the red commit.
- Every `@ts-expect-error` in `intent-types.test.ts` has a positive twin and a parameter-equality assertion; no
  `skip`, `only`, conditional assertion or swallowed error. The `ShellOptions` guards are regression guards (green at
  red), as research R2 plans.
- US1 scenarios 1, 2 and 4 have type tests; scenario 3 is covered for the parameters, and for the reads only by the
  probes (R1-02) and imperfectly for unions (R1-01).
- No `scaffold.sha` for this phase.

## Checks run

All on candidate `7a7429f1b3517aaf9e8fb9c0258e412e6e7b686d` (clean tree apart from the re-run check files).

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run: the recorded `tdd-check.json` named `7825056`, not HEAD) | pass; red `66eb602` exit 1, final tests on base exit 1, head exit 0, no problems |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass, svelte-check 0 errors, 0 warnings |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass, 15 files, 363 tests |
| `pnpm lint` | pass, exit 0 |
| `pnpm lint:styles` | pass, exit 0 |
| `npm run hygiene` | pass, 0 findings, sync-check in sync |
| Rename probes in a disposable worktree (`cursor` in `SkLoadMoreDetail`; `path` in `SkOpenArtifactDetail`; accessor variants), never committed | evidence for R1-01 and R1-02 above |
| Browser `unit` project, `visual`, `storybook-build` | not run: dormant gates; the spec requires none of them for this phase |

## Earlier findings

None: this is round 1.
