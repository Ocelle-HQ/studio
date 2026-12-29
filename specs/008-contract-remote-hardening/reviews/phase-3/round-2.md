---
phase: 3
round: 2
reviewer: reviewer-renata
verdict: approved
base: 446ebe7656618e7b371ea9d85d0346554ea42a72
head: 2b1cc7d7589f359247b01572f862bc4e90142514
tdd_check: pass
lenses: [security, contract, ci-perf, docs-hygiene]
---

# Phase 3 review, round 2

Candidate: HEAD 2b1cc7d. Its code is the same as 1999c4b (the R1-01 fix). f959b7c adds the fix note and 2b1cc7d adds
the red/green evidence. The committed `tdd-check.json` recorded head f959b7c rather than HEAD, so I ran
`tdd-check.sh 3` again on 2b1cc7d. This round commits that run's output.

Since round 1 (0846cd7), the only code change is `scripts/contract/cli.test.mjs:56-60`. Everything else round 1
reviewed is unchanged, so its contract-fidelity findings still hold.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | boundary-io | contract | scripts/contract/update.mjs:36-42 | Carried from R1-02: a repeated flag such as `--core-sha` is read from its first occurrence, and later values are silently ignored. This matches the existing `--sha`/`--from-repo` behaviour, and the contract does not require a refusal. | None required. |

## Contract fidelity

- R1-01 fix (`scripts/contract/cli.test.mjs:56-60`): the `childEnv` helper is gone. `run` now builds
  `const env = { ...process.env, GIT_ALLOW_PROTOCOL: 'file', CONTRACT_CORE_URL: NO_CORE, ...overrides }` and passes it
  as `env`. That gives the same defaults and the same precedence for per-call overrides as before, so tests still
  cannot reach the real Spec Kitty core (research R4, PLAN-CI-PERF-1-001). The spawn guard
  (`tooling/speckit/test/story-test-exit.test.mjs`) is unchanged, and the diff since 0846cd7 does not touch it.
- No other source, contract, docs or plant file changed since round 1. Round 1's mapping of C8 `coreSha`, `buildPin`,
  update ordering and refusals, `ancestryOnMain`/`readCoreFromRepo`, lane-weights, the PIN.json re-pin, the plant and
  the docs still applies to this candidate.
- Security lens: the change only renames a test helper's environment construction. It adds no secrets, no network
  target and no new output.
- Tasks: T015-T030 are ticked (unchanged since round 1). Since round 1 the fix touched only the test helper and this
  phase's review directory.

## Test quality

- `git diff 5448b1c..HEAD -- '*.test.mjs'` shows two changes. One is the `run` helper refactor above, which is
  equivalent in behaviour and changes no assertion. The other is the unused rest parameter removed from `seam` in
  `update.test.mjs` (a lint fix, already seen in round 1). No test was weakened, skipped or deleted.
- The fix has no separate `fix-1` red commit. That is acceptable: the fix is not behavioural. It corrects a test helper,
  and the red evidence is the spawn-guard test that was already in the tree. It failed at 0846cd7 (reproduced in round
  1: 1 pass, 1 fail) and passes at 2b1cc7d (2 pass).
- Red evidence from round 1 still stands: the red commit 5448b1c fails (exit 1) and the final tests fail on base
  (exit 1).

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (three full test runs) | 2b1cc7d | **pass**: red commit 5448b1c exit 1, final tests on base exit 1, `head_exit 0`, no problems |
| `node --test --test-name-pattern="spawn guard" tooling/speckit/test/story-test-exit.test.mjs` | 2b1cc7d | pass (2/2) |
| `pnpm test:contract` | 2b1cc7d | pass (286/286) |
| `pnpm contract:check` | 2b1cc7d | pass |
| `pnpm lint` | 2b1cc7d | pass |
| `npm run hygiene` | 2b1cc7d | pass (0 findings; sync-check in sync) |
| `tooling/speckit/bin/architecture-check.sh required` | 2b1cc7d | `{"applicable":false}`: no Architect Andy receipt applies |
| `node scripts/gate-proof.mjs leg --gate contract` | 2b1cc7d | pass: `contract proven (clean 0, planted 1)` |

## Earlier findings

- R1-01 (blocking): **resolved**. The child environment is now spread from `process.env` in a local `env` at the spawn
  site (`scripts/contract/cli.test.mjs:57-58`). The spawn-guard test passes at 2b1cc7d, and the full run at HEAD is
  green (`tdd-check.json`: `status pass`, `head_exit 0`). That full run also covers the dependent failure at
  `tooling/speckit/test/tdd-check.test.mjs:193`.
- R1-02 (note): deferred, as the fix note says; carried as R2-01.
