# Phase 1 review round 1: fixes

Tested candidate: `bbd8e5520f0181f0c0dd2bc42fe576a01326e3c5`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | none: not a behaviour defect. The finding is about how the red evidence is laid out, so no red commit; no assertion changed. | `test/support/fake-settings-port.ts` removed. The fake port now lives in `packages/mission-shell/test/logic/settings-navigation.test.ts` and `packages/mission-shell/test/logic/settings-offer.test.ts`, and `settings-composition.test.ts` has its own `ALL_SECTIONS`. On base, the TS2307 for `src/controller/settings-port` now comes only from test files that are red on the scaffold. `tdd-check.sh 1` on the candidate gives `status: pass`, no problems (final tests on base exit 2, counted as module red; on scaffold exit 1; head exit 0). This role may not write `tdd-check.json`, so the orchestrator re-runs and commits it. |
| R1-02 | deferred: note only. `copy.ts` and the test helper go into the Touches list or the evidence at the next design edit, which the implement role does not own. The helper no longer exists after R1-01. | — | — |
| R1-03 | deferred: note only. The `data-model.md` amendment (`null` for pending) is a design edit at the next design pass. | — | — |
| ARCH-001 | deferred: note only. Andy asks for no code change; the plan's Touches list or the data model records it at the next design edit. | — | — |

## Checks on the candidate

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | pass (output not committed here, see R1-01) |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: 0 errors, 0 warnings |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 28 files, 685 tests |
| `pnpm lint` | pass |
| `pnpm lint:no-io`, `lint:data-driven`, `lint:styles`, `manifest:check` | pass |
| `npm run hygiene` | pass: 0 findings |
