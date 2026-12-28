# Implementation Plan: Cut the cost of the hygiene proof leg without weakening the proof

**Branch**: `claude/op-027-proof-leg-time` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/027-hygiene-proof-leg-cost/spec.md` (triage 027, #164; spec approved
5e220d4)

## Summary

The leg's cost is CPU work that runs one plant at a time on a 4-vCPU runner (`research/measure-dee076e.md`): 26
`check-hygiene.mjs` scans of about 7 s each, and two `test:scripts` runs of about 46-52 s. Its ceiling is set by the
slowest test file, `architecture-gates.test.mjs`, at about 37 s. No planted run can be dropped or shortened
(FR-002), so the plan keeps every run as it is and stops running them one after another.

- **Phase 1 (evidence and guards):** the leg records, for the clean run and for each planted run, its duration, exit
  status and refusing stage (FR-001, FR-013). Planted runs are matched to plants by identity, not by count (FR-004).
  The refusing stage is read from a bash xtrace written to a separate file descriptor. The output that patterns are
  matched against stays byte for byte the command's own output (D3). The leg itself still runs one plant after
  another. This phase gives CI the per-run breakdown "before" figure on the same harness.
- **Phase 2 (speed):** with `--jobs N` (N > 1), the leg runs the clean run in the checkout, as today. The planted
  runs go to a pool of N pristine git worktrees of `HEAD` under the ignored `proof-output/worktrees/`. Each worker
  applies one plant, runs the exact `ciCommand`, restores the plant and proves its worktree is clean again before
  the next plant (D1, D2, D4).
  - A leg deadline kills every remaining process group and fails the leg, naming the unfinished plants, before the
    job timeout (FR-007, D5).
  - `ci.yml` passes `--jobs` from a new matrix field. Hygiene gets 4. Every other gate gets 1, which keeps today's
    in-place, one-after-another code path unchanged (D6).

The `check-hygiene.mjs` scan and `test:scripts` are not changed (D8, so FR-005 has nothing to cover).

Expected effect: 4 concurrent `check-hygiene` runs took 7.7 s, against 6.6 s for one (near-linear). The 25 cheap
plants then take about 50 s next to the two `test:scripts` runs. The leg should fall from about 282 s to about
100-130 s locally, and from about 336 s to about 130-170 s in CI. That leaves headroom under SC-001's 300 s for
#150's larger suite. The headroom figure is measured on a local merge with #150 (FR-011).

## Technical Context

**Language/Version**: Node.js 22 ESM (`package.json` engines and `.nvmrc` pin 22.22.2). The harness top level
imports Node built-ins only (`scripts/gate-proof.mjs` header): the hygiene and rust legs run with no workspace
install. Bash 5 runs each planted and clean command (D3).

**Primary Dependencies**: git (`worktree add --detach`, `worktree remove`, `status --porcelain`, `ls-files`,
`checkout HEAD --`) and bash. No new package. `yaml` and `ajv` stay the only fetched packages of the hygiene proof job.

**Storage**: per-plant worktrees under `proof-output/worktrees/` (git-ignored, inside the repository, so module
resolution from a worktree reaches the checkout's `node_modules/`; probe: `check-hygiene.mjs` exits 0 in such a
worktree with the locked fetch only). The proof fragment JSON grows a `runs` array.

**Testing**: `node --test` in `scripts/gate-proof/gate-proof.test.mjs`, already in `test:scripts`. Fixture
repositories (temporary git repositories with a tiny `plant.json` and shell commands) exercise the harness. Nothing
runs the real hygiene suite inside a unit test.

**Target Platform**: GitHub-hosted `ubuntu-24.04` (4 vCPU) for CI. Linux developer machines for
`gate-proof.mjs local`.

**Project Type**: CI proof harness (governance-security), not product code.

**Performance Goals**: SC-001: the hygiene leg takes at most 300 s at the final head on main, in each of at least two
CI runs. SC-004: per-leg fixed costs run once, and each plant causes exactly one planted run.

**Constraints**:
- FR-002 to FR-004: every planted run executes `ciCommand` byte for byte, on a tree holding exactly that plant.
- FR-006: no timeout raise, no new job or matrix entry, no install.
- FR-008: the checkout is left as found, with cleanup on signals.
- Other gates' legs keep today's behaviour (`--jobs 1`).

**Scale/Scope**: about 4 source files (`scripts/gate-proof.mjs`, `scripts/gate-proof/lib.mjs`,
`.github/workflows/ci.yml`, the record schema), 1 test file, `docs/ci.md`. Two phases.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I to VI (screens, boundaries, contracts, a11y, design system, naming) | CI harness only. No product, host, core or `contracts/` change. The record schema under `kitty-specs/.../contracts/` is the proof record's own schema; it gains an optional per-run array, and older records stay valid (D7). No FR-018 impact (triage 027). | Pass |
| VII Public-repository hygiene | Fixtures use generated strings and `example.invalid`. Log lines and fragments carry the sanitised run data the harness already sanitises (`sanitise`). Worktree paths are sanitised like `cwd`. | Pass |
| VIII Test-first, evidence-based acceptance | Each phase opens with a red commit holding only tests (D9), proven by `red.sh`, and `tdd-check.sh` judges it. Before and after CI figures are recorded (FR-011). | Pass |
| IX Independent review; the operator decides | The proof does not narrow (FR-002). Running plants concurrently changes when a run happens, not what it runs. Bash in place of sh (D3) is called out as fork F1 for the squad. `--jobs` for other gates stays 1. | Pass, F1 to confirm |
| X Signed-off, conventional commits | DCO and conventional commits. | Pass |

## Design decisions

See `research.md` for the reasoning and the rejected alternatives. In short:

- **D1 Worktree pool.** `--jobs N`, N > 1: one pristine worktree of `HEAD` per worker under
  `proof-output/worktrees/gp-pool-<pid>/w<k>`, registered for `cleanupWorktrees`. Workers take plants from one queue
  in `plant.json` order. The default N when `--jobs` is absent is 1.
- **D2 Precondition: a committed tree.** With N > 1 the leg first requires `git status --porcelain` to be empty in
  the checkout. Otherwise the clean run, done in the checkout, and the planted runs, done in worktrees of `HEAD`,
  would judge different trees. The CI checkout is clean after the locked fetch, because `node_modules/` is ignored.
  `docs/ci.md` already tells local users to commit first.
- **D3 Refusing stage without changing the command.** Each run is
  `bash -c <ciCommand>` with `BASH_XTRACEFD=3`, `-x`, and a fixed `PS4` marker. fd 3 is a separate pipe the harness
  reads apart from stdout and stderr. The refusing stage is the last `&&` stage the trace shows starting before the
  non-zero exit, mapped to its index in `ciCommand.split(' && ')`. The pattern match and the clean run's
  token-absence check read only stdout and stderr, as today. GitHub Actions runs the gating step with `bash -e {0}`,
  so bash is the shell CI uses; the harness uses `sh` today (fork F1).
- **D4 Restore and prove clean.** After each plant: `restorePlant` (unchanged), then `git status --porcelain` in that
  worktree must be empty, or the leg fails, naming the plant. This is today's `local`-only check, applied to every
  pool worktree.
- **D5 Deadline.** `--deadline-ms`, default 480 000 (8 min of the 10-minute job, leaving setup and upload time).
  Every run is spawned `detached` in its own process group. On the deadline the harness kills each live group
  (`process.kill(-pid, 'SIGKILL')`), and the leg fails with "deadline reached; unfinished: <patterns>". The same
  group kill serves SIGINT and SIGTERM (FR-008).
- **D6 CI wiring.** The `proof-leg` matrix `include` entries get `jobs:` (hygiene 4, every other gate 1). The leg
  step becomes `node scripts/gate-proof.mjs leg --gate ${{ matrix.gate }} --jobs ${{ matrix.jobs }} --out ...`. No
  timeout, job or matrix entry changes.
- **D7 Fragment and record.** The fragment gets
  `runs: [{ id, expectFailPattern?, exit, ms, refusingStage }]`. `id` is `"clean"` or the plant's 0-based index in
  `plant.json`. The existing fields keep their meaning: `plantedExit` is still the minimum, and `durationMs` is still
  the leg's wall time. The record schema accepts `runs` as optional, so older fragments remain valid. `PROOF.md`
  shows the slowest run per gate.
- **D8 No change to the gate's commands.** A faster `check-hygiene.mjs` (worker threads, or regex work) and a faster
  `test:scripts` (splitting `architecture-gates.test.mjs`, the 37 s critical path) are rejected for this mission.
  Each would change a merge gate's own code for a gain that D1 already delivers. They are filed as follow-ups.
- **D9 Test-first.** Phase 1 red: tests for the per-run breakdown, the refusing stage, identity matching (a run
  missing, duplicated or unknown) and the unchanged command bytes. Phase 2 red: tests for the pool (all plants run
  once, in isolation, with results keyed by identity), the precondition, restore-and-prove-clean, the deadline,
  signal cleanup, `--jobs 1` equals today's path, and the `ci.yml` wiring.

## Project Structure

### Documentation (this feature)

```text
specs/027-hygiene-proof-leg-cost/
├── spec.md
├── plan.md              # this file
├── research.md          # D1-D9 reasoning, alternatives, measurements
├── data-model.md        # fragment `runs`, run record, leg options
├── quickstart.md        # how to check the feature end to end
├── contracts/
│   └── leg-cli.md       # `gate-proof.mjs leg` options and log lines
├── research/            # local measurement at dee076e (evidence)
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
scripts/gate-proof.mjs                       # --jobs, --deadline-ms parsing; per-run log lines
scripts/gate-proof/lib.mjs                   # runLeg: runs[], identity match, bash+xtrace runner, pool, deadline
scripts/gate-proof/gate-proof.test.mjs       # the red tests of D9
kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json   # optional runs[]
.github/workflows/ci.yml                     # matrix `jobs`, leg step passes --jobs (phase 2)
docs/ci.md                                   # proof leg description, figures (FR-011, FR-012)
```

**Structure Decision**: everything stays in the existing harness. No new module unless `lib.mjs` grows past what one
reviewer reads comfortably. In that case the pool can go to `scripts/gate-proof/pool.mjs`, which imports Node
built-ins only.

## Phases

1. **Phase 1: per-run evidence and identity matching** (FR-001, FR-004, FR-013, FR-009). Still one plant after
   another. CI at this phase's head gives the "before" breakdown.
2. **Phase 2: worktree pool, deadline, CI wiring and docs** (FR-002, FR-003, FR-006, FR-007, FR-008, FR-011, FR-012).
   Ends with the FR-011 measurements: the local headroom run on a merge with `claude/tooling-story-test-suites` (SHA
   recorded), then CI runs at the final head.

## Complexity Tracking

No violations.

| Fork for the squad | Options |
|---|---|
| F1: shell for planted and clean runs | (a) bash with xtrace on fd 3, the shell GitHub uses for `run:` steps (plan default); (b) keep `sh` and record no refusing stage, which would need the spec changed; (c) keep `sh` and infer the stage from output markers (fragile). |
