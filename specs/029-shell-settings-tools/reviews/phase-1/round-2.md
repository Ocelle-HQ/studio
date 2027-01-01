---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: approved
base: 7576bd924ea52e5bc0a58784d40288011873cd83
head: fd237bc3723d92796068ecdd2b0e0bcf3cd58988
tdd_check: pass
lenses: [svelte, lit, a11y]
architecture_receipt: architecture-2.json
architecture_digest: sha256:fa64f49c013170444bb08c8971dfe704cc1bb7d4769991ce93cba48ecaebb663
---

# Phase 1 review, round 2

Lenses from `node tooling/speckit/bin/review-plan.mjs phase 1`: `svelte`, `lit`, `a11y` (area `visual` dropped by
the plan; stack lenses `lit` and `svelte`). No `lenses=` input.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | scope | svelte | specs/029-shell-settings-tools/reviews/phase-1/round-1-fixes.md:8 | The round 1 notes R1-02 (`copy.ts` outside the Touches list), R1-03 (`data-model.md` still writes `'pending'` where the code uses `null`) and ARCH-001 are deferred to the next design edit, as the fix note says. They stay open; none blocks phase 1. | Amend the plan's Touches list and `data-model.md` at the next design edit. |
| R2-02 | note | test-quality | svelte | packages/mission-shell/test/logic/settings-navigation.test.ts:21 | The fake `SettingsPort` is now a verbatim copy in `settings-navigation.test.ts:21-77` and `settings-offer.test.ts:19-75`. That is the price of the R1-01 fix: the red evidence on base can only count a missing module in a test file that is red on the scaffold. Andy's `sequencing` topic says the same for phases 2 and 3. | None for phase 1. A later phase may move the fake back into `test/support/` once `src/controller/settings-port.ts` exists on that phase's base. |

No `ARCH` row: `architecture-2.json` has no findings, and `phase-status 1` reports blocking 0, overruled [],
remediate [].

## Contract fidelity

The source is unchanged since round 1: `git diff 066a4fc2..HEAD -- packages/*/src eslint.config.mjs contracts crates
apps` is empty. The changes since round 1 are `bbd8e552` (tests only), `7f00db14` (the fix note), `f8177a98` (the
red/green evidence) and `fd237bc3` (Andy's receipt). Everything the round 1 review found in Contract fidelity (routes,
resolution order, return point, offer, options, frame, boundary, lenses) therefore still holds for this head; I did not
re-derive it. The round 1 exception for the frame's keyboard and focus behaviour (operator-approved in `approvals.md`,
sunset #14) is unchanged and is not a finding.

## Test quality

- **The R1-01 move.** `bbd8e552` deletes `test/support/fake-settings-port.ts` and pastes its body verbatim into
  `settings-navigation.test.ts` and `settings-offer.test.ts`; `settings-composition.test.ts` gets its own
  `ALL_SECTIONS` with the same six sections in the same order. I compared the removed and added lines: the
  `fakeSettingsPort` body, the `FakeSettingsPort` interface and `PROJECT_SECTIONS` are identical; only `export` was
  dropped. `grep -rn fake-settings-port packages/` finds no remaining importer.
- **Changes after red.** `git diff d1a5e8e8..HEAD -- packages/mission-shell/test` still changes exactly one assertion,
  the round 1 tightening in `settings-module-graph.test.ts` (`>= 7` became exact equality with the six runtime contract
  modules, with a reason). No `expect`, `it`, `skip`, `only` or `todo` line was added or removed by the fix.
- **Red evidence.** The fresh `tdd-check.json` (head `fd237bc3`) shows the red commit `d1a5e8e8` exit 1, the final
  tests on the scaffold exit 1, the head exit 0, and the final tests on base exit 2, counted as module red. The missing
  modules are now reported only from `settings-composition`, `settings-navigation` and `settings-offer`, the three test
  files that are red on the scaffold for assertion reasons (round 1, Test quality). No helper file is a casualty any
  more.
- Coverage, scaffold and test patterns are as round 1 found them; the fix touched none of them.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `fd237bc3723d92796068ecdd2b0e0bcf3cd58988` | pass: problems [], red exit 1, scaffold exit 1, head exit 0, base exit 2 counted as module red. The committed `tdd-check.json` was for `7f00db14`, so I re-ran it on HEAD and commit its output here. |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | `fd237bc3723d92796068ecdd2b0e0bcf3cd58988` | ready, blocking 0, operator_required 0, overruled [], remediate [], digest `sha256:fa64f49c…cbb663` |
| `pnpm --filter @moes-media/mission-shell test:logic` | `fd237bc3723d92796068ecdd2b0e0bcf3cd58988` | pass: 685 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | `fd237bc3723d92796068ecdd2b0e0bcf3cd58988` | pass: svelte-check 0 errors, 0 warnings |
| `pnpm lint` | `fd237bc3723d92796068ecdd2b0e0bcf3cd58988` | pass |
| `pnpm lint:no-io` | `fd237bc3723d92796068ecdd2b0e0bcf3cd58988` | pass |
| `pnpm lint:data-driven` | `fd237bc3723d92796068ecdd2b0e0bcf3cd58988` | pass |
| `pnpm lint:styles` | `fd237bc3723d92796068ecdd2b0e0bcf3cd58988` | pass |
| `pnpm manifest:check` | `fd237bc3723d92796068ecdd2b0e0bcf3cd58988` | pass (manifest gate ok, typings current) |
| `pnpm test:scripts` | `fd237bc3723d92796068ecdd2b0e0bcf3cd58988` | pass: 1586 tests, 0 fail |
| `npm run hygiene` | `fd237bc3723d92796068ecdd2b0e0bcf3cd58988` | pass: spec kit copies in sync, 0 findings |
| browser `unit` project (`test/shell/entry.test.ts` runtime assertions) | — | not run: `sk-mission-shell` imports the absent `@spec-kitty/elements`, and the `unit-tests` gate is dormant. The type pins in that file are covered by svelte-check, which passed. |
| `settings` layout frame tests (`handoff-14.md` § A) | — | not run: not written in this mission (operator option b, accepted in writing in `approvals.md`). |
| storybook and visual | — | not run: the `storybook-build` and `visual` gates are dormant. The phase adds no story. |

## Earlier findings

- **R1-01 (blocking): resolved.** The helper is gone, the fake port lives in the two test files that use it, and
  `tdd-check.sh 1` on HEAD `fd237bc3` gives `status: pass` with no problems (Checks run). No `fix-1` red commit is due:
  the finding was about how the red evidence was laid out, not about behaviour, and no source file changed
  (`git diff 066a4fc2..HEAD -- packages/*/src` is empty).
- R1-02, R1-03, ARCH-001 (notes): deferred to the next design edit; carried as R2-01.
