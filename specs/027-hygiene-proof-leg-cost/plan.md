# Implementation Plan: Cut the cost of the hygiene proof leg without weakening the proof

**Branch**: `claude/op-027-proof-leg-time` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/027-hygiene-proof-leg-cost/spec.md` (triage 027, #164; spec approved
5e220d4). Squad round 1 fixes and the operator's fork decisions of 2026-12-28 are applied
(`reviews/plan/round-1/refute.md`).

## Summary

The leg's cost is CPU work that runs one plant at a time on a 4-vCPU runner (`research/measure-dee076e.md`): 26
`check-hygiene.mjs` scans of about 7 s each, and two `test:scripts` runs of about 46-52 s. Its ceiling is set by the
slowest test file, `architecture-gates.test.mjs`, at about 37 s. No planted run can be dropped or shortened
(FR-002), so the plan keeps every run as it is and stops running them one after another.

- **Phase 1 (evidence and guards):** every leg records, for the clean run and for each planted run, its duration,
  start offset, worker and exit status (FR-001). Planted runs are matched to plants by identity, not by count, in the
  leg and again in `assemble` (FR-004, FR-009). The hygiene leg alone also records each planted run's refusing stage
  (FR-013), read from a bash xtrace written to a separate file descriptor. The output that patterns are matched
  against stays byte for byte the command's own output (D3). Every other gate keeps today's `sh` runner exactly.
  Coverage starts refusing a workflow or job default shell (D10). The leg still runs one plant after another. CI at
  this phase's head gives the "serial breakdown on the new harness", not the FR-011 "Before" figure (D11).
- **Phase 2 (speed):** for the hygiene leg, with `--jobs N` (N > 1), the leg runs N command streams at once. The clean
  run stays in the checkout, as today, and starts together with the first plants. The planted runs go to a pool of
  pristine git worktrees of `HEAD` under the ignored `proof-output/worktrees/`. Each worker applies one plant, runs
  the exact `ciCommand`, restores the plant and proves its worktree is clean again before the next plant (D1, D2, D4).
  - A leg deadline, given only for hygiene, kills every remaining process group and fails the leg, naming the
    unfinished plants, before the job timeout (FR-007, D5).
  - `ci.yml` passes `--jobs` from a new matrix field, and `--deadline-ms` for hygiene only. Hygiene gets 4 jobs
    (unless phase 2's pool-mix measurement fixes another N, which then replaces 4 here, in D6, the contract and the
    quickstart).
    Every other gate gets 1 and no deadline, and keeps today's runner (D6).

The `check-hygiene.mjs` scan and `test:scripts` are not changed (D8, so FR-005 has nothing to cover).

Expected effect on main: 4 concurrent `check-hygiene` runs took 7.7 s, against 6.6 s for one (near-linear). The 25
cheap plants then take about 50 s next to the two `test:scripts` runs. The leg should fall from about 282 s to about
100-130 s locally, and from about 336 s to about 130-170 s in CI. These figures are extrapolated from a measurement
without `test:scripts` in the mix; phase 2 opens by measuring the full pool mix (research.md § R2).

The pool changes the schedule, not the CPU work, so the leg cannot go below total CPU / 4. On #150's head the CI
floor alone is about 150-300 s (research.md § R2, CPU budget), so this plan does not claim headroom for #150's
suite. The FR-011 headroom measurement shows how much is left. If it shows too little (D8, trigger), a fork for the
operator decides whether a CPU reduction follows.

## Technical Context

**Language/Version**: Node.js 22 ESM (`package.json` engines and `.nvmrc` pin 22.22.2). The harness top level
imports Node built-ins only (`scripts/gate-proof.mjs` header): the hygiene and rust legs run with no workspace
install. Bash 5 runs the hygiene gate's clean and planted commands (D3); every other gate keeps `sh`.

**Primary Dependencies**: git (`worktree add --detach`, `worktree remove`, `status --porcelain`, `ls-files`,
`checkout HEAD --`) and bash. No new package. `yaml` and `ajv` stay the only fetched packages of the hygiene proof job.

**Storage**: pool worktrees under `proof-output/worktrees/` (git-ignored, inside the repository, so module
resolution from a worktree reaches the checkout's `node_modules/`; probe in research.md § R2: the full hygiene
`ciCommand` exits 0 in such a worktree with the locked fetch only). The proof fragment JSON gains the required
`runs` and `jobs` fields (D7).

**Testing**: `node --test` in `scripts/gate-proof/gate-proof.test.mjs`, already in `test:scripts`. Fixture
repositories (temporary git repositories with a tiny `plant.json` and shell commands) exercise the harness. Nothing
runs the real hygiene suite inside a unit test. These tests run inside the hygiene gate and twice per hygiene leg, so
they follow D9's rules (no wall-clock assertions).

**Target Platform**: GitHub-hosted `ubuntu-24.04` (4 vCPU, non-root runner user) for CI. Linux developer machines
and agent containers (often uid 0) for `gate-proof.mjs local` and the quickstart.

**Project Type**: CI proof harness (governance-security), not product code.

**Performance Goals**: SC-001: the hygiene leg is proven and takes at most 480 s (the hygiene `--deadline-ms`) at the
final head on main, in each of at least two CI runs, and less than the serial post-#150 baseline (about 592 s,
cancelled). The original 300 s goal moved to #179/#180 (D8, operator decision on the trigger). SC-004: per-leg fixed costs run once, and each plant causes exactly one planted run.

**Constraints**:
- FR-002 to FR-004: every planted run executes `ciCommand` byte for byte, on a tree holding exactly that plant.
- FR-006: no timeout raise, no new job or matrix entry, no install.
- FR-008: the checkout is left as found, with cleanup on signals.
- Other gates' legs keep today's runner (`sh -c`, not detached, no xtrace), `--jobs 1` and no deadline. Their only
  change is that the leg logs and records each run (FR-001) and `assemble` checks those runs (D7).

**Scale/Scope**: about 4 source files (`scripts/gate-proof.mjs`, `scripts/gate-proof/lib.mjs`,
`.github/workflows/ci.yml`, the record schema), 1 test file, `docs/ci.md`. Two phases.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I to VI (screens, boundaries, contracts, a11y, design system, naming) | CI harness only. No product, host, core or `contracts/` change. The record schema under `kitty-specs/.../contracts/` is the proof record's own schema; its gate entries gain the required `runs` and `jobs` (D7). No proof record or `PROOF.md` is committed (records are rebuilt from fresh fragments each CI run), so no older record has to stay valid. No FR-018 impact (triage 027). | Pass |
| VII Public-repository hygiene | Fixtures use generated strings and `example.invalid`. Log lines and fragments carry the sanitised run data the harness already sanitises (`sanitise`). Worktree and trace-file paths are sanitised like `cwd`. Quickstart and docs use repository-relative paths only (`proof-output/...`). | Pass |
| VIII Test-first, evidence-based acceptance | Each phase opens with a red commit holding only tests (D9), proven by `red.sh`, and `tdd-check.sh` judges it. Before and after CI figures are recorded as FR-011 names them (D11). | Pass |
| IX Independent review; the operator decides | The proof does not narrow (FR-002). Running plants concurrently changes when a run happens, not what it runs. The forks were decided by the operator on 2026-12-28: bash with xtrace for hygiene only (F1, PLAN-ARCHITECTURE-1-004 (b)); a deadline for hygiene only (PLAN-ARCHITECTURE-1-002 (b)); no CPU reduction in this mission (PLAN-CI-PERF-1-001 (a)); the clean run stays in the checkout (PLAN-FRESH-1-003 (b)); coverage enforces the default shell (PLAN-SECURITY-1-001 (a)). A short headroom result opens a new fork (D8), it does not widen scope by itself. | Pass |
| X Signed-off, conventional commits | DCO and conventional commits. | Pass |

## Design decisions

See `research.md` for the reasoning and the rejected alternatives. In short:

- **D1 Worktree pool (hygiene, phase 2).** `--jobs N`, N > 1. N counts every concurrent command stream, the clean
  run included, so at most N commands run at once.
  - The leg creates N pristine worktrees of `HEAD`, `w0` to `w<N-1>`, once, under a base made by
    `mkdtempSync(join(root, 'proof-output', 'worktrees', 'gp-pool-'))` and registered for `cleanupWorktrees`.
  - Worker 0 runs the clean run in the checkout first, then takes plants in `w0`. Workers 1 to N-1 take plants in
    their worktrees from the start. So the clean run runs concurrently with the first N-1 plants.
  - Workers take plants from one queue in `plant.json` order. No plant field records a cost, and the spec keeps the
    plant entity unchanged, so the harness does not reorder. With hygiene's `plant.json` and N = 4, the expensive
    `plant-hygiene-node-test` (index 2) is taken in the first round by worker 3 (research.md § R2).
  - The clean run in the checkout and the planted runs in worktrees judge equivalent trees because of D2 and of the
    one-off probe in research.md § R2 (the full `ciCommand` exits 0 in a pool worktree). That equivalence is shown
    once, not per leg (operator decision on PLAN-FRESH-1-003, option (b)).
  - A concurrent clean run stays blind to the planted worktrees only because every hygiene stage enumerates files
    through git (ignored paths skipped) or through named directories (research.md § R3). If a stage ever walked the
    filesystem from the root, the plant's token would show in the clean output and the leg would fail closed.
  - The default N when `--jobs` is absent is 1. `--jobs` > 1 is refused for a gate without the stage-traced runner
    (D3).
- **D2 Precondition: a committed tree.** With N > 1 the leg first requires `git status --porcelain` to be empty in
  the checkout. Otherwise the clean run, done in the checkout, and the planted runs, done in worktrees of `HEAD`,
  would judge different trees. The CI checkout is clean after the locked fetch, because `node_modules/` is ignored.
  `docs/ci.md` already tells local users to commit first.
- **D3 Refusing stage without changing the command (hygiene only).** `lib.mjs` holds
  `STAGE_TRACED_GATES = new Set(['hygiene'])`, used by `leg` and by `local` alike (operator decision on
  PLAN-ARCHITECTURE-1-004, option (b)).
  - For a traced gate, the clean and planted `ciCommand` run as `/bin/bash -c <ciCommand>`, a fixed path rather than a
    `PATH` lookup, spawned `detached` in their own process group, with fd 3 a separate pipe the harness reads apart
    from stdout and stderr. The run's environment, `PATH` included, is unchanged for the `ciCommand` itself
    (reviews/phase-2/round-2.md OP-01).
  - Once per leg, before the pool starts any run, the leg probes `/bin/bash`'s version. Below 4.1 (no
    `BASH_XTRACEFD`), or with no usable `/bin/bash`, it refuses the leg with "stage tracing needs bash 4.1 or later
    at /bin/bash (found X.Y)" (or "found none") before any run starts, so a traced planted run still never records a
    null stage (reviews/phase-2/round-2.md OP-02).
  - The trace settings do not travel through the environment, because bash run as root ignores an inherited `PS4`,
    and exported trace variables reach every nested bash (research.md § R4). The harness removes any inherited
    `PS4`, `BASH_XTRACEFD` and `BASH_ENV` from the run's environment and sets `BASH_ENV` to a file it writes once per
    leg, mode 0600, under `mkdtempSync(join(tmpdir(), 'gp-trace-'))`. The file sets `PS4='+gate-proof-stage+ '` and
    `BASH_XTRACEFD=3` as shell variables, runs `export -n PS4 BASH_XTRACEFD`, `unset BASH_ENV`, then `set -x`. It is
    removed when the leg ends, on success, failure or a signal.
  - fd 3 lines are untrusted. Only lines that start with the marker count. The stages are
    `ciCommand.split(' && ')`. The refusing stage is the highest k such that stages 0 to k appear, in that order, as
    marker lines whose text equals the stage exactly. Lines out of order or matching no stage are ignored.
  - A planted run of a traced gate whose trace shows no stage fails the leg, naming the plant. A clean run of a
    traced gate that exits 0 must show every stage in order, or the leg fails ("clean run trace shows <k> of <n>
    stages"). This checks, per leg, that every hygiene stage traces verbatim (all four are simple commands today).
  - `prepare`, overlay generators and `localGateRun`'s offline install keep `sh -c` without xtrace, for every gate. A
    planted run whose `prepare` fails records `refusingStage: "prepare"`, and its `prepare` result is the run's
    result, as today.
  - Every other gate keeps today's `run()` (`sh -c`, not detached, no fd 3) for its clean and planted runs, and
    records `refusingStage: null`.
  - The pattern match and the clean run's token-absence check read only stdout and stderr, as today. GitHub Actions
    runs the gating step with `bash -e {0}`, and coverage now enforces that no default shell overrides it (D10).
- **D4 Restore and prove clean.** After each plant: `restorePlant` (unchanged), then `git status --porcelain` in that
  worktree must be empty, or the leg fails, naming the plant. This is today's `local`-only check, applied to every
  pool worktree.
- **D5 Deadline (hygiene only).** `--deadline-ms M` has no default; without it the leg has no deadline (operator
  decision on PLAN-ARCHITECTURE-1-002, option (b)). It is refused for a gate without the stage-traced runner (D3).
  - When given, the deadline counts from leg start. On reaching it the harness kills each live run's process group
    (`process.kill(-pid, 'SIGKILL')`), and the leg fails with "deadline reached; unfinished: <ids and patterns>". The
    same group kill serves SIGINT and SIGTERM (FR-008).
  - CI passes it for hygiene only: 480 000 ms = the 10-minute timeout (600 000 ms) minus a 120 000 ms budget for
    checkout, Node setup, the locked fetch and the upload (research.md § R5). A D9 test binds it to the matrix
    `timeout`.
  - The other gates' legs keep today's silent cancellation at their job timeout, which fails `all` closed. `local`
    mode passes no deadline.
- **D6 CI wiring.** The `proof-leg` matrix `include` entries get `jobs:` (hygiene 4, every other gate 1) and
  `deadline_ms:` (hygiene `480000`, every other gate `''`), as the two lines after `install` in each entry, so the
  existing layout test of the supply-chain entry (`scripts/hygiene/supply-chain-gate.test.mjs`) keeps matching.
  Hygiene's 4 is the default: the pool-mix measurement at the start of phase 2 keeps it unless another N gives a
  lower leg wall time, and a different N is written here, in contracts/leg-cli.md § CI and in quickstart step 3 in
  the same commit (tasks.md T013). The leg step becomes
  `node scripts/gate-proof.mjs leg --gate ${{ matrix.gate }} --jobs ${{ matrix.jobs }}` followed by
  `--deadline-ms ${{ matrix.deadline_ms }}` only when `deadline_ms` is not empty, then `--out ...`. No timeout, job
  or matrix entry changes.
- **D7 Fragment and record.** Every gate's fragment gets `runs` and `jobs`, both required by the record schema, and
  `assemble` checks them (data-model.md § Proof fragment).
  - Clean run item: `id` `"clean"`, `exit` integer, `ms` integer ≥ 0, `startMs` integer ≥ 0, `worker` integer ≥ 0,
    `refusingStage` integer ≥ 0 or `null`. All required; `additionalProperties: false`.
  - Planted run item: `id` integer ≥ 0, `expectFailPattern` string, `exit` integer, `ms` integer ≥ 0, `startMs`
    integer ≥ 0, `worker` integer ≥ 0, `refusingStage` integer ≥ 0, `"prepare"` or `null`, `matched` boolean. All
    required; `additionalProperties: false`.
  - Gate entry: `runs` array of those items (`oneOf` the two shapes), `jobs` integer from 1 to 32.
  - `assemble` (through `invariantOk` or a sibling check) refuses a gate unless, against `loadPlants` in the checkout,
    it has exactly one `clean` run with exit 0, and one run per plant index with exit ≥ 1, `matched: true` and that
    plant's `expectFailPattern`, and no other run. For a traced gate, each planted run's `refusingStage` must not be
    `null`.
  - The existing fields keep their meaning: `plantedExit` is still the minimum, and `durationMs` is still the leg's
    wall time. With `jobs` > 1, a run's `ms` is contended wall time; per-run cost comparisons use `--jobs 1` figures.
    `PROOF.md` shows the slowest run per gate, labelled as contended wall time when `jobs` > 1.
- **D8 No change to the gate's commands.** A faster `check-hygiene.mjs` (worker threads, or regex work) and a faster
  `test:scripts` (splitting `architecture-gates.test.mjs`, the 37 s critical path) are rejected for this mission
  (operator decision on PLAN-CI-PERF-1-001, option (a)). Each would change a merge gate's own code. They are filed as
  follow-ups.
  - Trigger: if the FR-011 headroom measurement on the local merge with #150 takes more than 250 s (about 300 s in CI,
    by R1's CI/local ratio of 336/282), or if the FR-011 CI run after #150 lands on main takes more than 300 s, the
    feature summary records the figure and raises a fork for the operator: bring a CPU reduction (D8's candidates)
    into a follow-up mission now, or accept the figure. The plan does not choose.
  - Trigger fired. CI after #150 merged to main, at b9883493 (merge of origin/main fd58bb47): 341 571 ms in run 1
    (job 162068801653) and 327 506 ms in run 2 (run 52394937829 attempt 2, job 162092014520), both proven with 30
    runs at jobs 4. The leg is CPU-bound in CI: about 1 260-1 320 s of run time across 4 workers, and the clean run
    alone takes 263-282 s. The serial post-#150 baseline in CI was about 592 s when cancelled (job 161872978759);
    #68 and #74 ran serially in 9m21s and 9m35s.
  - Operator decision (2026-12-28, option A): accept the figure. SC-001 becomes: proven and at most 480 s (the
    hygiene `--deadline-ms`, 600 s timeout minus 120 s) in each of two CI runs at the final head, and below the
    serial post-#150 baseline. The 300 s goal moves to follow-ups for D8's candidates: a faster `check-hygiene.mjs`
    with identical findings (#179) and splitting the `test:scripts` critical path (#180). No code changes.
- **D9 Test-first.** All in `scripts/gate-proof/gate-proof.test.mjs`. Rules for every test: deadline fixtures run a
  command that never ends on its own (for example `sleep 600`) and assert only outcomes (the message names the plant,
  no process of the run's group is left). Fixtures that must finish get no deadline. No test asserts a wall-clock
  bound or races a short command against a short deadline.
  - Phase 1 red:
    - per-run breakdown: `runs` has one clean entry and one entry per plant with `exit`, `ms`, `startMs`, `worker`;
      the log has one line per run and the summary line (contracts/leg-cli.md);
    - refusing stage on a traced fixture gate: the last-started stage, `"prepare"` for a failing `prepare`, a planted
      run with no traced stage fails naming the plant, a clean run with a missing stage fails;
    - trace robustness: a hostile `PS4`, `BASH_XTRACEFD` and `BASH_ENV` in the parent environment change nothing; a
      stage that runs `bash -c 'set -x; echo child'` leaves the child's trace on its own stderr, unchanged, and adds no
      marker line; when the tests run as root the stage is still found (the BASH_ENV path is uid-independent);
    - trace cleanup (FR-008): after a traced leg that ends proven, one that fails, and one stopped by SIGINT or
      SIGTERM (sent once a marker file shows the run started), the run's process group is gone and no `gp-trace-`
      entry is left under the leg's `TMPDIR`;
    - an untraced fixture gate still runs through `sh -c`, records `refusingStage: null`, and `prepare` and generators
      keep `sh` without xtrace;
    - identity matching in the leg and in `assemble`: a run missing, duplicated or unknown, and a wrong
      `expectFailPattern`, each fail naming the plant or run; `assemble` refuses a fragment without `runs` or `jobs`,
      accepts one with both, and refuses an unknown run key; `renderProofMd` shows each gate's slowest run, labelled
      as contended wall time when `jobs` > 1 and not otherwise;
    - the command bytes the runner receives equal `ciCommand`;
    - the default (`--jobs 1`) path, with no `--jobs` option yet: same plants, same order (`plant.json`), runs in place in the checkout, same exits and matches
      as before the change;
    - coverage refuses `defaults.run` (`shell` or `working-directory`) at workflow level and on any gate job, and
      `container:` on a gate job (D10).
  - Phase 2 red:
    - the pool: all plants run exactly once, each in isolation, results keyed by identity, queue in `plant.json`
      order, at most N concurrent commands with the clean run counted, worker 0 runs the clean run first;
    - the precondition (D2), restore-and-prove-clean (D4), and pool base names from `mkdtempSync` under
      `proof-output/worktrees/` removed on every exit path;
    - a fixture whose clean command walks the filesystem from the root while a pool worktree holds its plant
      (ordered by a marker file, not by time) makes the leg fail with the token-in-clean-output problem (D1, R3);
    - fixed costs once (SC-004): a leg with `--jobs N` adds exactly N worktrees and creates exactly one trace file,
      and one more plant in the fixture adds exactly one run and nothing else; a pooled leg's excerpt, log lines and
      problems hold no pool base or trace directory path (Constitution Check VII);
    - the deadline kills every live group and names the unfinished plants; a leg without `--deadline-ms` arms no
      deadline (the option parses to none and the fixture leg completes every run); `--deadline-ms` and `--jobs` > 1
      are refused for an untraced gate; an unfinished clean run is named `clean` in the deadline message;
    - option values: `--jobs` outside 1 to 32 or not an integer, and `--deadline-ms` not an integer > 0, are refused
      with the contracts/leg-cli.md messages; the bounds 1, 32 and 1 are accepted (data-model.md Leg options);
    - SIGINT and SIGTERM stop every run's group and remove the worktrees and the trace file;
    - the `ci.yml` wiring: each `include` entry has `jobs`; hygiene's `deadline_ms` is at most `timeout` × 60 000
      minus 120 000; every other entry's `deadline_ms` is empty; the leg step passes `--jobs` and passes
      `--deadline-ms` only when set.
- **D10 Coverage enforces the default shell (phase 1).** `coverageProblems` refuses `defaults.run` with `shell` or
  `working-directory` at workflow level and on every gate job, and `container:` on a gate job (a gate job is a job
  holding a gating step that coverage checks). So the premise of D3, "the gating step runs
  under the runner's default `bash -e {0}`", is enforced, not assumed (operator decision on PLAN-SECURITY-1-001,
  option (a)). Today's `ci.yml` sets none of these, so the rule changes no verdict on main.
- **D11 FR-011 figures.**
  - Before: the push-to-main CI run at the feature's base, recorded before phase 1 starts with its run id, job id
    and `hygiene proven` ms. If that run has no passing hygiene leg, the figure in `docs/ci.md` stands: 336 385 ms,
    run 52222116959 (at fa8e368).
  - Phase 1 head: labelled "serial breakdown on the new harness". It is not the Before figure.
  - Headroom: the local measurement on a merge with `claude/tooling-story-test-suites`, SHA recorded (D8 trigger).
  - At landing, in this order, so the acceptance runs are taken at the head that merges:
    1. After #150 lands on main: if #150 is on main before this feature merges, merge main first; the resulting
       head is the final head, and the two acceptance runs below are also the post-#150 CI figure (D8 trigger:
       over 300 s raises the fork; it fired and the operator amended SC-001 to at most 480 s, see D8). Otherwise file the non-blocking follow-up named in
       approvals.md (SPEC-2-01).
    2. After (acceptance): two CI runs at that final head on main's head, leg duration and per-run breakdown
       (SC-001), recorded in `docs/ci.md`, research.md § R2 and the feature summary.

## Project Structure

### Documentation (this feature)

```text
specs/027-hygiene-proof-leg-cost/
├── spec.md
├── plan.md              # this file
├── research.md          # D1-D11 reasoning, alternatives, measurements
├── data-model.md        # fragment `runs` and `jobs`, run record, leg options
├── quickstart.md        # how to check the feature end to end
├── contracts/
│   └── leg-cli.md       # `gate-proof.mjs leg` options and log lines
├── research/            # local measurement at dee076e (evidence)
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
scripts/gate-proof.mjs                       # --jobs, --deadline-ms parsing and refusals; per-run and summary log lines
scripts/gate-proof/lib.mjs                   # runLeg: runs[], identity match, traced bash runner (hygiene), pool, deadline;
                                             # assemble/invariantOk run checks; coverage default-shell rule (D10)
scripts/gate-proof/gate-proof.test.mjs       # the red tests of D9
kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json   # required runs[] and jobs (D7)
.github/workflows/ci.yml                     # matrix `jobs` and `deadline_ms`, leg step flags (phase 2)
docs/ci.md                                   # proof leg description, figures (FR-011, FR-012)
```

**Structure Decision**: everything stays in the existing harness. No new module unless `lib.mjs` grows past what one
reviewer reads comfortably. In that case the pool can go to `scripts/gate-proof/pool.mjs`, which imports Node
built-ins only.

## Phases

0. **Before phase 1:** record the FR-011 Before figure (D11).
1. **Phase 1: per-run evidence, identity matching, traced runner for hygiene, coverage rule** (FR-001, FR-004,
   FR-009, FR-013). Red tests first (D9 phase 1). Still one plant after another. Changes `scripts/gate-proof.mjs`,
   `scripts/gate-proof/lib.mjs`, `scripts/gate-proof/gate-proof.test.mjs` and the record schema. CI at this phase's
   head gives the serial breakdown on the new harness.
2. **Phase 2: worktree pool, deadline, CI wiring and docs** (FR-002, FR-003, FR-006, FR-007, FR-008, FR-011,
   FR-012).
   - It opens with the local pool-mix measurement (the clean run and the node-test plant together with the scans,
     for N = 3, 4 and 5) recorded in research.md § R2, which fixes N for hygiene.
   - Red tests first (D9 phase 2), then `scripts/gate-proof/lib.mjs`, `scripts/gate-proof.mjs`,
     `.github/workflows/ci.yml` and `docs/ci.md`.
   - It ends with the FR-011 measurements (D11): the local headroom run on a merge with
     `claude/tooling-story-test-suites` (SHA recorded); then, at landing, main merged first if #150 is on it, and
     the two CI runs at the resulting final head (which are the post-#150 CI figure when #150 is in it). A figure
     past the D8 trigger raises the fork named there.

## Complexity Tracking

No violations.

| Fork | Decision |
|---|---|
| F1: shell for planted and clean runs | Decided 2026-12-28 (PLAN-ARCHITECTURE-1-004 (b)): bash with xtrace on fd 3 for the hygiene gate only; every other gate keeps `sh` and records no refusing stage. |
| Deadline scope | Decided 2026-12-28 (PLAN-ARCHITECTURE-1-002 (b)): no default; CI passes it for hygiene only, bound to its timeout. |
| CPU reduction | Decided 2026-12-28 (PLAN-CI-PERF-1-001 (a)): out of scope; D8's trigger raises a new fork. |
| Where the clean run runs | Decided 2026-12-28 (PLAN-FRESH-1-003 (b)): in the checkout, concurrent with the pool; worktree equivalence shown once by probe. |
| Default-shell coverage | Decided 2026-12-28 (PLAN-SECURITY-1-001 (a)): in scope, phase 1 (D10). |
