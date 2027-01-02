---
phase: 4
round: 2
reviewer: reviewer-renata
verdict: approved
base: bac036558b0e6db50cd7d021ce332b07469e7e6f
head: 3c6b638c6a4cd221c2ca665539220eae46e29761
tdd_check: pass
lenses: [contract, frontend, ci-perf, docs-hygiene, lit, svelte]
---

# Phase 4 review, round 2

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | contract-fidelity | contract | packages/mission-shell/src/client/spec-kit/port.ts:123 | R1-03 is still open. `specKitConnectionStateAfter` is on the `.` entry, but contracts/client-port.md § Where each piece lives does not list it. The fix note leaves the contract edit to the plan owner, which matches the implementer's role. | Optional planner follow-up: add the row to contracts/client-port.md. |
| R2-02 | note | other | ci-perf | docs/ci.md:304 | The CI figures come from the orchestrator's relay (runs 53161172421, 53166888725 and 53167496003). I did not observe them myself. In every run the `contract` step is +59 to +80 s over its +20 s budget. T051 stopped the phase for the operator as tasks.md requires. The operator's decision is recorded as `approvals.md` row `budget` \| `option-a` (cfa141b, candidate ba1fe98, relayed like the plan and tasks gates before it). `proof (contract)` is within its budget at -11 s. The per-test analysis in docs/ci.md agrees with the relayed figures. | None. |

## Contract fidelity

Since round 1's candidate ac70c0a, the only code change is `packages/mission-shell/test/logic/spec-kit/support.ts`.
`git diff ac70c0a..HEAD` outside `specs/` and `docs/` touches no other file. So round 1's contract review (the port,
the lists, the stub, the envelope probes, T038a, the entries and the plant) still covers the production code unchanged.

- **support.ts (R1-01 fix).** It no longer imports `src/client/spec-kit/port` or `stub`. `SpecKitReadOp` now comes from
  the generated `operations`, as `Exclude<keyof operations, 'streamChanges'>`. `read` is typed structurally against
  `SpecKitReader` and returns `ReturnType<S[Op]>`. `valueOf` infers the ok value. The runtime bodies do the same thing
  as before.
- **Type probe** (a disposable worktree at HEAD, removed afterwards and never committed). A throwaway test file
  asserted with `Expect<Equal<…>>`, under svelte-check, that:
  - the helper's `SpecKitReadOp` equals the port's;
  - `read(createSpecKitStub(), op)` has exactly the type `Promise<SpecKitResult<op>>` for `getFeature`,
    `getDocumentContent` and `listWorkflowRuns`;
  - `valueOf` of those results gives exactly `SpecKitOk<op>`.

  svelte-check reported 0 errors. A negative control (expecting `SpecKitOk<'getTasks'>` for `getFeature`) reported
  the expected error. So the tests get the same types they had before the fix.
- **Lenses.** The frontend, svelte and lit lenses find nothing new: no screen, element, component or shell I/O
  changed. For docs-hygiene, the new `docs/ci.md` section and the fix note are plain and accurate. They contain no
  sandbox paths or private references, and `pnpm hygiene` reports 0 findings. For ci-perf, see R2-02.

## Test quality

- `git diff db856df..HEAD` over the phase's test files changes only `support.ts`. That file is a helper with no
  assertions, and its change only narrows imports and types (see the probe above). No test, assertion or expected
  value was changed, weakened or skipped after the red commit.
- The rerun of `tdd-check.sh 4` at HEAD reports `pass` with no problems:
  - red commit db856df exits 1;
  - the final tests on base exit 2, counted as red, because the only reasons are test files that import phase modules
    missing at base, and `support.ts` is no longer one of them;
  - the final tests on scaffold f5d6e5d exit 1;
  - head exits 0.
- Round 1's findings on test coverage and assertion strength still hold.

## Checks run

All of these ran on candidate `3c6b638c6a4cd221c2ca665539220eae46e29761` (the tree was clean apart from the rerun
tdd-check evidence).

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 4` | pass (head 3c6b638, `problems: []`) |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass |
| `pnpm lint` | pass |
| `pnpm lint:no-io`, `pnpm test:no-io` | pass |
| `pnpm lint:data-driven` | pass |
| `pnpm contract:generate`, then `git status` | pass (no change outside the tdd-check evidence) |
| `pnpm contract:check` | pass |
| `pnpm test:contract` | pass (466 tests) |
| `pnpm hygiene` | pass |
| `pnpm test:scripts` | pass (1633 tests) |
| `pnpm test:terminology` | pass |
| `node scripts/gate-proof.mjs local --only mission-shell` | pass (the plant trips: planted exit 1) |
| `cargo fmt/clippy/test` | not run: phase 4 changes no Rust, and review-plan drops the `rust-host` area |
| CI for phase 4's commits | not observed by the reviewer. The orchestrator relayed 24/24 green with SonarCloud OK in runs 53161172421 (ac70c0a), 53166888725 (9dccb40) and 53167496003 (ba1fe98). None of them ran at 3c6b638, but the commits after 8c78a4f change only docs and evidence. |

## Earlier findings

- **R1-01: resolved.** `support.ts` no longer imports modules that are missing at base (the 8c78a4f diff). The
  `tdd-check.sh 4` rerun at HEAD reports `pass`. The fix note's reason for having no red test holds, because only
  helper types changed and the probe shows the types are identical.
- **R1-02: resolved.** T051 is ticked (`tasks.md`, T051). `docs/ci.md` records the phase-4 contract step and
  proof-leg times with their growth against the budgets. The overrun went to the operator, who accepted it
  (`approvals.md` `budget` \| `option-a`). I reran T051's checks myself at HEAD, and all of them pass.
- R1-03 was a note and is carried as R2-01.
