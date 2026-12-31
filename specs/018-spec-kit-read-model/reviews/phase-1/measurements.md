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

Not recorded yet. They come from the branch's pull-request CI run, and the branch has not been pushed in this phase
(the implementer does not push). The orchestrator records them, and their growth over the figures above, after the
push.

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

**Open, escalated.** `pnpm test:terminology` and `scripts/terminology.test.mjs` (both run by the `hygiene` CI gate)
fail: the C-009 rule forbids the word "feature" in `packages/*/src` (and in `crates/*/src` and `tests`), and the two
generated files this phase adds under `packages/*/src/contract/` carry the read model's own vocabulary
(`FeatureSummary`, `featureId`, `listFeatures`, the resource types `feature` and `feature-list`): 44 findings. The
spec, data-model.md and the plan's paths require both the names and the locations, so this needs an operator decision
(for example a scoped C-009 exception for Spec Kit read-model files, which would also cover phase 2's
`crates/studio-core/src/spec_kit.rs` and phase 4's port), not a change made in this phase.
