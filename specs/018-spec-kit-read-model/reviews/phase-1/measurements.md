# Phase 1 measurements

Local environment for the local entries: 4 vCPU Linux cloud container, running as `root`, Node v22.24.0, pnpm 11.18.0,
the pinned Rust toolchain 1.98.1, pnpm store and cargo cache warm, 2026-12-31.

## T016: base figures (main at the phase-1 base)

The phase-1 base is the merge of main at `ab9a9b1`; its main parent is `dbef07a`. Main's CI run of that commit:
`CI` run 53047290640 (push to main, success). Read with `gh run view 53047290640 --json jobs` (GET only).

| Figure | Step | Job |
|---|---|---|
| `contract` gate step (`pnpm contract:check && pnpm test:contract`) | 173 s | 198 s |
| `contract` proof leg (`Run the gate proof leg`, 11 plants) | 450 s | 477 s |
| `mission-shell` gate step | 7 s | 30 s |
| `mission-shell` proof leg | 36 s | 62 s |
| `rust` gate step | 99 s | 116 s |
| `rust` proof leg | 136 s | 159 s |
| `all` (workflow wall clock, first job start to last job end; information only, issue #233) | - | 502 s |

Budgets (plan.md Technical Context): the contract gate step may grow by at most 20 s over 173 s, the contract proof
leg by at most 70 s over 450 s.

## T016: the branch figures

The branch's pull-request CI run: `CI` run 53061263108 at `12a4ccd` (PR #126), all 24 jobs succeeded. The figures were
relayed by the orchestrator (review round 1, R1-01); the implementer did not read the run itself.

| Figure | Base (run 53047290640, `dbef07a`) | Branch (run 53061263108, `12a4ccd`) | Growth | Budget | Within |
|---|---|---|---|---|---|
| `contract` gate step (`pnpm contract:check && pnpm test:contract`) | 173 s | 177 s | +4 s | +20 s | yes |
| `contract` proof leg (`proof (contract)`, 14 plants) | 450 s | 401 s | -49 s | +70 s | yes |

No budget is exceeded, so nothing stops the phase for the operator. The proof leg ran faster than on main even with
three more plants; CI runner variance is the likely cause, and the figure is recorded as read. `all` is not a stop
condition (issue #233).

Local figures at `562da16`, for orientation only (a different machine from CI):

| Run | Time |
|---|---|
| `node scripts/spec-kit-contract/check.mjs` | 0.9 s, `spec-kit-contract: validated 54 documents` |
| `node --test scripts/spec-kit-contract/*.test.mjs` (80 tests) | 6.4 s |
| `pnpm contract:check && pnpm test:contract` (395 tests) | 142 s |
| `node scripts/gate-proof.mjs local --only contract` (14 plants, 3 of them new) | leg 320 s, `contract ok (planted exit 1)` |

The Spec Kit additions to the gate step are about 7 s locally (the check and its tests), inside the +20 s budget if CI
scales the same way. Each new plant stops inside `contract:check`, before `test:contract`.

## T016: the other checks

- `pnpm contract:generate`: git clean afterwards.
- `pnpm contract:check && pnpm test:contract`: exit 0; `spec-kit-contract: validated 54 documents`.
- `pnpm contract:drift`: in sync, and no `contracts/spec-kit/` path in its output (FR-008).
- `pnpm hygiene`: 0 findings.
- `node scripts/gate-proof.mjs local --only contract`: ok.
- `pnpm lint`, `pnpm lint:no-io`, `pnpm lint:data-driven`, mission-shell `typecheck` (svelte-check): clean.

**Resolved by T015a.** The 44 terminology findings (the two generated files under `packages/*/src/contract/` carry the
read model's vocabulary) were escalated, and the operator chose option A: the C-009 exception of 018 research R18
(`SPEC_KIT_UPSTREAM_TERM_PATHS` in `scripts/terminology.mjs`, commits `36ba063` red, `56cd8c9` fix, `73500e7` README).

## T016: the local checks rerun after T015a

At `73500e7`, same environment as above, 2027-01-01:

- `pnpm contract:generate`: exit 0, git clean afterwards.
- `pnpm contract:check && pnpm test:contract`: exit 0, `spec-kit-contract: validated 54 documents`, 395 tests pass,
  144 s.
- `pnpm contract:drift`: exit 0, in sync (204 files match PIN.json), no `contracts/spec-kit/` path in its output
  (FR-008).
- `pnpm hygiene` and `npm run -s hygiene`: sync-check in sync, 0 findings.
- `pnpm test:scripts && pnpm test:terminology`: exit 0; 1624 and 15 tests pass; `terminology: 304 file(s) scanned, 0
  finding(s)`.
- `node scripts/gate-proof.mjs local --only contract`: `contract ok (planted exit 1, 322700 ms)`, 326 s wall clock.

**Closed (T016, review round 1 R1-01):** the branch's pull-request CI figures (run 53061263108 at `12a4ccd`) are in
§ "T016: the branch figures": contract gate step 177 s (+4 s over 173 s, budget +20 s) and contract proof leg 401 s
(-49 s from 450 s, budget +70 s). Both are within budget.
