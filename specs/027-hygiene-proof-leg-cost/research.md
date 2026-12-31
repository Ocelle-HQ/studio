# Research: hygiene proof leg cost (mission 027)

All measurements were taken in the orchestrator's container (4 vCPU, Xeon 2.1 GHz, Node v22.24.0) at dee076e. The
setup matched the hygiene proof job: a locked fetch of `yaml` and `ajv`, and no workspace install.

## R1. Where the leg's time goes

See `research/measure-dee076e.md` for the full data.

- The clean run takes 52-58 s. `test:scripts` accounts for about 46 s of that and `check-hygiene.mjs` for about
  10.5 s.
- 25 plants are refused by `check-hygiene.mjs`, at 6.3-7.8 s each. One plant is refused by `test:scripts`
  (51.9 s), and one by `sync-check.mjs` (0.04 s).
- `check-hygiene.mjs` is CPU-bound regex work over about 3044 files. In the CPU profile, `pathFindings`, `scanText`,
  `privateHostCount`, `publicRepoLineFindings` and their regexes take most of the time. File reads take about
  0.7 s.
- The wall time of `test:scripts` is set by its slowest file, because `node --test` runs files concurrently. Measured
  alone, the slowest files are `architecture-gates.test.mjs` (37.1 s), `architecture-evidence.test.mjs` (18.9 s),
  `scripts/hygiene` (7.8 s), `route-implementer.test.mjs` (7.8 s) and `profile-scorecard.test.mjs` (7.4 s).

## R2. Concurrency headroom (D1)

- Four `check-hygiene.mjs` runs at once took 7.7 s wall (28.5 s user). One run alone took 6.6 s. The scaling is
  near-linear on 4 vCPU.
- `git worktree add --detach` of `HEAD` takes about 2 s here (0.36 s in the architecture lens's probe at c046af4).
- Worktree equivalence probe (squad round 1, PLAN-FRESH-1-003 (b)), at 084cb92: a disposable clone in the session
  scratchpad, the locked fetch of `yaml` and `ajv` only, `pnpm_config_verify_deps_before_run=false`, a worktree made
  by `git worktree add --detach proof-output/worktrees/<probe> HEAD`. In it, the full hygiene `ciCommand` run with
  `bash -e -c` exited 0 in 51.5 s wall (91.2 s user, 32.1 s sys). `test:scripts` passed 1063 of 1063 tests and
  `test:terminology` 13 of 13. None of the 27 plants' `expectFailPattern`s appeared in the output. Module resolution
  walks up from `proof-output/worktrees/...` to the checkout's `node_modules/`. The architecture lens probed the four
  stages one by one in a worktree at c046af4 with the same result. This equivalence is shown once, here, not per leg
  (plan D1).
- CPU budget (squad round 1, PLAN-CI-PERF-1-001 (a)). The pool changes the schedule, not the CPU work, so the leg's
  floor is total CPU / 4.

  | Item | CPU-s (user + sys) | Source |
  |---|---:|---|
  | one `check-hygiene.mjs` scan | about 7 | R1; lens probe at c046af4: 6.9 s real, 7.0 s user |
  | one `test:scripts` run | about 110 | lens probe at c046af4: 42.6 s real, 79.9 s user, 29.8 s sys (about 2.6 CPUs busy) |
  | full clean `ciCommand` in a worktree | about 123 | the probe above |
  | hygiene leg on main (26 scans, 2 `test:scripts`, the rest) | about 410-450 | sum of the above |

  - Main: the floor is about 105-115 s locally and, scaled by R1's CI/local ratio (336/282), about 125-135 s in CI.
  - #150's head: CI measured the serial leg at 365 002 ms and 589 387 ms (`research/measure-dee076e.md` § Reading).
    The extra 29-253 s of serial wall time comes from the two `test:scripts` runs. At about 2.6 CPUs that is roughly
    75-650 more CPU-s, so the CI floor is about 150-300 s before any contention or packing loss. At the slowest #150
    run observed, the floor alone reaches SC-001's 300 s. The pool cannot promise headroom for #150; the FR-011
    headroom measurement shows what is left, and plan D8's trigger decides whether a fork follows.
- Estimate for the hygiene leg on main with 4 workers:
  - The 25 cheap plants take about 7 rounds of about 8 s, so about 55 s.
  - They run alongside the clean run and the node-test plant. Those two are `test:scripts`-bound at about 50 s each,
    and they contend for the same CPU. `node --test` already runs `availableParallelism() - 1` = 3 file processes,
    so two `test:scripts` runs plus scans oversubscribe 4 vCPU.
  - The expected leg is about 100-130 s locally and about 130-170 s in CI, against about 282 s and about 336 s today.
    These figures leave out the contention of the mix, which was never measured with `test:scripts` in it.
- Concurrency accounting (plan D1): N counts every concurrent command stream, the clean run included. Worker 0 runs
  the clean run in the checkout and then plants; workers 1 to N-1 take plants from the start. The queue is
  `plant.json` order, because no plant field records a cost. In hygiene's `plant.json` the node-test plant is index
  2, so with N = 4 worker 3 takes it in the first round, beside the clean run.
- Pool-mix measurement (phase 2, T013), at f7f8960 (the phase 2 base; it holds main dffa390 and so #150, 58a9e14).
  Setup as the hygiene proof job: a disposable clone in the session scratchpad with only the locked fetch
  (`node .github/scripts/locked-fetch.mjs yaml ajv`) in `node_modules/`, no workspace install,
  `pnpm_config_verify_deps_before_run=false`, Node v22.24.0, a 4-vCPU container (Xeon 2.1 GHz) as uid 0, nothing else
  running. Phase 1's harness cannot pool yet, so a throwaway driver (not committed) drove the commands as plan D1
  schedules them: N worktrees of `HEAD` under `proof-output/worktrees/gp-pool-*`, the clean run in the checkout on
  worker 0 and then plants in `w0`, workers 1 to N-1 taking plants from the start, one queue in `plant.json` order,
  each plant applied with `applyPlant`, the exact `ciCommand` run as `bash -e -c`, then `restorePlant` and
  `git status --porcelain` in the worktree. Leg wall time counts from before the first `git worktree add` to after the
  last `git worktree remove`. CPU time is the user + sys time of every child; load is `/proc/loadavg` (1-minute)
  sampled every 5 s. One run per N, in the order 4, 3, 5.

  | N | Leg wall (ms) | Worktree setup (ms) | CPU (s) | Load mean / max | Clean run (ms) | Node-test plant: start / ms | 25 scan plants: ms min-max (mean), last end | Sum of run ms |
  |---:|---:|---:|---:|---|---:|---|---|---:|
  | 3 | 208 067 | 1 244 | 699.8 | 6.86 / 8.37 | 163 223 | 11 096 / 160 923 (worker 2, second round) | 9 460-15 428 (11 466), 206 847 | 610 843 |
  | 4 | **191 428** | 1 576 | 712.6 | 5.98 / 8.18 | 188 528 | 1 584 / 186 268 (worker 3, first round) | 10 626-20 105 (14 454), 188 451 | 736 206 |
  | 5 | 215 636 | 2 128 | 741.8 | 8.08 / 9.94 | 211 536 | 2 138 / 211 234 (worker 3, first round) | 11 069-25 759 (19 366), 171 588 | 907 094 |

  In every run all 27 planted runs exited 1 with their pattern matched, the clean run exited 0 with no token, and
  every worktree was clean after each restore. Reading:
  - The two `test:scripts` runs set the leg. Alone they take about 120-130 s each (the serial breakdown below); in the
    mix they take 160-211 s, because `node --test` already runs 3 file processes each and the scans contend with them.
  - N = 3 delays the node-test plant to the second round (worker 2 takes it after its first scan), and the last scans
    end with it, at about 207 s. N = 5 adds a fourth scan stream beside the two suites, which slows both suites to
    about 211 s. N = 4 starts the node-test plant beside the clean run and finishes the scans just as the suites end.
  - CPU is about 700-740 CPU-s for every N, so the floor is about 175-185 s on 4 vCPU; N = 4 is within about 10 s of
    it.
  - **N = 4 stays** (plan D6): it has the lowest leg wall time. plan.md, contracts/leg-cli.md and quickstart.md keep 4.
  - Plan D8 trigger: this head holds #150, and its pooled leg at N = 4 took 191 s locally, below the 250 s trigger.
    Scaled by R1's CI/local ratio (336/282) that is about 228 s in CI, inside SC-001's 300 s with little margin. This
    is not the FR-011 headroom figure (T022 measures it with the harness itself at the phase head) and not an SC-001
    figure (L2).
- Serial breakdown on the new harness (local), phase 1 head b26dd00 (plan D11; not the FR-011 Before figure).
  `node scripts/gate-proof.mjs leg --gate hygiene --out proof-output/frag1`, no `--jobs` (so `jobs` 1), on a 4-vCPU
  agent container as uid 0, with a full local install (not the locked fetch only). The base already holds #150
  (58a9e14), so `test:scripts` is #150's suite: 1399 tests. The first ~20 s of the clean run overlapped the phase's
  unit tests, `check-hygiene.mjs` and `sync-check.mjs` started beside it; every later run ran alone.

  | Run | Runs | ms | Refusing stage |
  |---|---:|---:|---|
  | clean | 1 | 129 247 | `-` (exit 0, every stage traced) |
  | `plant-hygiene-node-test` | 1 | 119 401 | 2 (`pnpm test:scripts`) |
  | the 25 scan plants | 25 | 243 190 (9 041 to 10 397 each, mean 9 728) | 1 (`node scripts/check-hygiene.mjs`) |
  | `extension story: scripts/verdict.sh differs` (sync plant) | 1 | 48 | 0 (`node tooling/speckit/bin/sync-check.mjs`) |
  | **leg** | 28 | sum 491 886; `durationMs` 492 534 | |

  The refusing stages equal `research/measure-dee076e.jsonl` for all 27 plants (same plants, patterns and stages).
  The two `test:scripts` runs now take about 120-130 s each, against about 46-52 s at dee076e (R1), and a scan about
  9.7 s against about 7 s. This serial figure is the input to phase 2's pool-mix measurement (T013), not an SC-001
  figure.

- Pooled leg on the new harness (local, phase 2, T021 and T022), at adf6d1f, the phase 2 implementation head (later
  phase 2 commits change only this file and tasks.md). It holds main dffa390 and so #150 (58a9e14); #150 was merged
  into this branch before phase 2, so the headroom is measured on the phase head itself, with no local merge
  (operator answer C). Setup as the hygiene proof job: a disposable clone with only the locked fetch of `yaml` and
  `ajv` in `node_modules/`, no workspace install, `pnpm_config_verify_deps_before_run=false`, Node v22.24.0, a 4-vCPU
  container as uid 0, nothing else running. Command:
  `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4 --out proof-output/frag4` (quickstart step 3), run twice.
  `test:scripts` is 1416 tests here (the phase's new tests included).

  | Run | Leg `durationMs` | Sum of run ms | Clean run: start / ms (worker 0) | Node-test plant: start / ms (worker 3) | 25 scan plants: ms min-max (mean), last end | Sync plant (ms) |
  |---|---:|---:|---|---|---|---:|
  | 1 | **211 938** | 747 045 | 1 884 / 209 270 | 1 897 / 209 744 | 10 322-14 611 (13 118), 170 600 | 85 |
  | 2 | **215 074** | 760 369 | 1 804 / 213 267 | 1 815 / 212 867 | 10 469-14 478 (13 366), 175 033 | 93 |

  - Both legs printed 28 run lines, the summary line and `proven`. The 27 plants' patterns and refusing stages equal
    `research/measure-dee076e.jsonl` (index 1 for 25 plants, 2 for `plant-hygiene-node-test`, 0 for the sync plant;
    0 differences in both runs), every planted run exited 1 with its pattern matched, and the clean run exited 0.
    Workers 1 and 2 took all 25 scans; worker 3 took the node-test plant in the first round. Afterwards
    `git status --porcelain` was empty and `git worktree list` showed only the checkout.
  - The leg is set by the two `test:scripts` runs (about 210 s each under contention); the scans end about 40 s
    before them. Against the serial breakdown at b26dd00 (492 534 ms, full install) the pooled leg is 57 % shorter.
  - **Headroom (FR-011, plan D8):** 211.9 s and 215.1 s locally on a head that holds #150, below the 250 s trigger, so
    no D8 fork is raised. By R1's CI/local ratio (336/282) that is about 252-256 s in CI, inside SC-001's 300 s by
    about 45 s; the CI figures are L1 and L2's.
  - Quickstart step 4 at adf6d1f (same clone): `--jobs 4 --deadline-ms 5000` exited 1 with
    `deadline reached; unfinished: clean, 0 'plant-hygiene-token', ...` (every run, as none had finished), and
    afterwards no `check-hygiene`, `test:scripts` or `node --test` process was left, `git status --porcelain` was empty
    and only the checkout was a worktree. `leg --gate rust --jobs 2` was refused with the contract message.
  - Quickstart step 5 at adf6d1f, in the agent checkout with a full local install (local mode needs the offline frozen
    install, so this is not the hygiene job's setup): `node scripts/gate-proof.mjs coverage` printed `coverage ok`, and
    `node scripts/gate-proof.mjs local` assembled a record of 11 gates, verdict pass, every gate entry with `runs` and
    `jobs: 1` (local mode runs every leg one plant after another; its hygiene leg took 546 224 ms there).

- Pooled leg after main 7b9f35a (#168, #74), at eb34b9d (the merge d2ecd5a plus the timeout restore; the harness is
  unchanged since adf6d1f). #74 adds 2 hygiene plants, so the leg has 29 plants and 30 runs; main's serial leg with
  #74 took 9 min 35 s in CI. Same setup as the T022 runs (disposable clone, locked fetch of `yaml` and `ajv` only, no
  workspace install, 4 vCPU, uid 0, nothing else running), quickstart step 3 with `--jobs 4`, one run:

  | Run | Leg `durationMs` | Sum of run ms | Clean run: start / ms (worker 0) | Node-test plant: start / ms (worker 3) | 27 scan plants: ms min-max (mean), last end | Sync plant (ms) |
  |---|---:|---:|---|---|---|---:|
  | 29 plants | **225 134** | 847 405 | 1 864 / 222 135 | 1 873 / 222 954 | 12 107-18 732 (14 897), 210 108 | 107 |

  - 30 run lines, the summary and `proven`. The 27 earlier plants' patterns and refusing stages equal
    `research/measure-dee076e.jsonl` (0 differences). The two new plants, 27 `[licence-field]
    packages/mission-shell/package.json` and 28 `[email-address] SECURITY.md`, are refused at stage 1
    (`check-hygiene.mjs`). Workers 1 and 2 took the 27 scans; the checkout was clean and only the checkout was a
    worktree afterwards.
  - 225.1 s is below plan D8's 250 s trigger: no fork. By R1's ratio (336/282) about 268 s in CI, inside SC-001's
    300 s by about 30 s. The scans now end about 12 s before the two `test:scripts` runs, so further plants start to
    lengthen the leg directly.
- **Post-#150 CI figures (FR-011, plan D8 trigger):** CI after #150 merged to main, at b9883493 (merge of origin/main
  fd58bb47), both proven with 30 runs at jobs 4:
  - run 1: 341 571 ms (job 162068801653);
  - run 2: 327 506 ms (run 52394937829 attempt 2, job 162092014520).
  - Both are over 300 s, so plan D8's trigger fired. The leg is CPU-bound in CI: about 1 260-1 320 s of run time across
    4 workers; the clean run takes 263-282 s. The serial post-#150 baseline in CI was about 592 s when cancelled (job
    161872978759); #68 and #74 ran serially in 9m21s and 9m35s. The CI estimates above (about 252-268 s) undershot.
  - Operator decision (2026-12-28, option A): SC-001 is amended to proven, at most 480 s (the hygiene
    `--deadline-ms`) and below the serial baseline; the 300 s goal moves to #179 (faster `check-hygiene.mjs`, identical
    findings) and #180 (split the `test:scripts` critical path). The SC-001 300 s mentions above are history.
  - L2 acceptance (SC-001 as amended, SC-002): both runs are at the final code and workflow head b9883493 (later
    commits change only review, record and docs files). Both are proven, at most 480 000 ms, and below the serial
    baseline. Every per-run line of both jobs is kept in `research/ci-b9883493-job-162068801653.log` and
    `research/ci-b9883493-job-162092014520.log`.
  - SC-002 check, by plant id and exact `expectFailPattern` (ARCH-008; `research/sc002-compare.mjs`, run as
    `node specs/027-hygiene-proof-leg-cost/research/sc002-compare.mjs`, no arguments: it reads every `ci-*.log` next to it):
    in both jobs the clean run exits 0, all 29 plants are refused, each run's pattern equals its plant's pattern, and
    the 27 plants of `measure-dee076e.jsonl` (ids 0-26) are refused at the stage recorded there (stage 1 for 25,
    stage 2 for `plant-hygiene-node-test`, stage 0 for the sync plant). The plants added since (#74): id 27
    `[licence-field] packages/mission-shell/package.json` and id 28 `[email-address] SECURITY.md`, each refused by
    its own pattern at stage 1 (`node scripts/check-hygiene.mjs`) in both jobs.
  - Final code head after merging main 8aa9eba (#72; no hygiene plant, `package.json` or `ci.yml` change): 9fa511d8,
    job 162158214490 (run 52421397094). Proven in 250 291 ms (summed 966 554 ms, clean run 224 941 ms), and the same
    SC-002 check passes (`research/ci-9fa511d8-job-162158214490.log`). The summed run time is about 25% below the
    two runs at b9883493, which points to runner variance. One run does not show the 300 s goal, which stays with
    #179/#180.
  - Second run at the final code head (landing receipt 1, ARCH-001): c615a3b6 differs from 9fa511d8 only in docs,
    research and review files. Job 162163808235 (run 52423068247) was proven in 301 104 ms (summed 1 160 470 ms,
    clean run 246 674 ms), at most 480 000 ms and below the 592 s serial baseline, and `sc002-compare.mjs` passes
    (`research/ci-c615a3b6-job-162163808235.log`). With job 162158214490, that makes the two L2 runs at the final
    code head. An earlier run at 2522232 (job 162162255865) was cancelled by a later push after 14 of 30 runs, so it
    is not counted. Each leg took a little longer than its summed run time divided by 4 (242-331 s across the four
    runs), so the floor varies with the runner, not a fixed 330 s (ARCH-002).
  - Third run at a7640e08 (docs and receipts after 9fa511d8): job 162168228601, proven in 344 212 ms (summed
    1 332 267 ms, clean run 273 760 ms). Its per-run lines are not committed. SonarCloud then flagged
    `lib.mjs:194` (S4036). The operator's fix changes harness code (phase 2 round 2), so L2's two runs move to the
    head after that fix.
  - L2 at the final code head 7bb778c7 (after the phase 2 review fixes 8d6f5ea5 and 9d3a5366, and the merge of main
    49948b7f, the crate rename specs/005, which adds plant id 29 `[old-crate-name] plant-hygiene-crate-name.txt`:
    30 plants, 31 runs). Both runs are of run 52602426456 at 09f346bb, which differs from 7bb778c7 only in
    `reviews/phase-2/operator-accepted.md` (a run at 7bb778c7 itself, 52602334685, was cancelled by that push). Job
    162771679052 (attempt 1): proven in 251 146 ms (summed 993 271 ms, clean run 214 551 ms). Job 162777905047
    (attempt 2): proven in 326 846 ms (summed 1 277 739 ms, clean run 255 932 ms). Both are at most 480 000 ms and
    below the 592 s serial baseline (SC-001 as amended). `sc002-compare.mjs`, which now reads each log's plant set at
    the log's own commit, passes for both (`research/ci-09f346bb-job-162771679052.log`,
    `research/ci-09f346bb-job-162777905047.log`): clean run exit 0, all 30 plants refused by their own pattern, ids
    0-26 at their dee076e stage, ids 27-29 at stage 1. These two runs replace the earlier pairs as L2's evidence.

**Decision**: use a pool of N pristine worktrees for hygiene, N = 4, fixed by the pool-mix measurement (T013).
**Rationale**: every planted run stays the exact command, on a tree holding only its own plant. Only the schedule
changes.
**Alternatives**:
- One worktree per plant: 27 checkouts of about 2 s each, about 27 times the disk, and nothing more is isolated,
  because a pool worktree is proven clean after each restore (D4).
- Copies of the checkout made with `cp -r`: slower, and they carry ignored files the gate never sees anyway.
- Containers: they need new tooling in the job, which FR-006 rules out.
- The clean run in a pool worktree as the first queue item: rejected by the operator (PLAN-FRESH-1-003, option (a)
  not chosen). The clean run stays in the checkout, as today.

## R3. Placement of the worktrees

- They go under `proof-output/worktrees/`, which `localGateRun` already uses. It is git-ignored.
- The pool base comes from `mkdtempSync(join(root, 'proof-output', 'worktrees', 'gp-pool-'))`, not from the PID, so a
  repeated PID (another PID namespace on a shared checkout, or a stale directory after SIGKILL) cannot make one leg
  remove another's worktrees.
- Module resolution reaches the checkout's `node_modules/`.
- The system temp dir was rejected. Resolution from there would not find `yaml` or `ajv`, so symlinking
  `node_modules/` into each worktree would be needed. `node_modules/` in `.gitignore` has a trailing slash, which
  does not match a symlink, so the symlink would show up as untracked and be scanned.
- Isolation property. The clean run runs in the checkout while planted worktrees exist beneath it (plan D1). It stays
  blind to them only because every hygiene stage ignores git-ignored paths:
  - `check-hygiene.mjs` enumerates with `git ls-files -co --exclude-standard`;
  - `scripts/terminology.mjs` walks only `packages/` and `crates/`;
  - `sync-check.mjs` walks named directories;
  - `test:scripts` passed with a planted worktree in place (architecture lens probe at c046af4: the full `ciCommand`
    in the clone root exited 0 with no token while `plant-hygiene-node-test` was applied in a worktree).

  A future stage that walks the filesystem from the root would see a planted tree. The failure is closed: the
  plant's token appears in the clean output and the leg fails. A D9 fixture shows this.

## R4. Refusing stage (D3, FR-013)

- With `&&`, each stage starts only if the previous one exited 0. The refusing stage is therefore the last stage
  that started.
- Bash's `BASH_XTRACEFD` sends the `set -x` trace to a chosen file descriptor. The harness opens fd 3 as a pipe of its
  own, so the trace never mixes with stdout or stderr.
- The trace settings cannot travel through the environment (squad round 1, PLAN-ARCHITECTURE-1-001):
  - Bash run as root does not import `PS4` from the environment. Probe (bash 5.2.21, uid 0):
    `env PS4='+gp+ ' BASH_XTRACEFD=3 bash -x -c 'true && bash -c "set -x; echo child" && false'` writes `+ true`,
    `+ bash -c ...`, `+ echo child` and `+ false` to fd 3, with no marker. As uid 65534 the marker appears. Agents
    and local containers often run as root; CI does not.
  - Exported `PS4` and `BASH_XTRACEFD` reach every nested bash, so a stage's own `set -x` child writes its trace,
    marker included, to fd 3 instead of its own stderr. The earlier claim that "nested commands cannot interfere" was
    wrong for bash children.
- So the harness passes them through a `BASH_ENV` file it writes (mode 0600, in a `mkdtemp` directory), and removes
  any inherited `PS4`, `BASH_XTRACEFD` and `BASH_ENV` from the run's environment. The file holds:

  ```bash
  PS4='+gate-proof-stage+ '
  BASH_XTRACEFD=3
  export -n PS4 BASH_XTRACEFD
  unset BASH_ENV
  set -x
  ```

  Probe (uid 0): fd 3 gets exactly `+gate-proof-stage+ true`, `+gate-proof-stage+ bash -c ...` and
  `+gate-proof-stage+ false`, and the child's trace stays on its stderr. Bash reads `BASH_ENV` for a non-interactive
  shell whatever the uid. Dropping only `PS4` would leave `BASH_XTRACEFD` inherited, which is not enough.
- fd 3 lines are untrusted: a descendant still holds fd 3 and could write to it. The harness counts only marker lines
  whose text equals a stage of `ciCommand.split(' && ')` exactly, in stage order. The refusing stage is the highest k
  such that stages 0 to k appear in that order.
- A planted run whose trace shows no stage fails the leg, naming the plant. A clean run that exits 0 must show every
  stage, which checks per leg that each hygiene stage traces verbatim. All four hygiene stages are simple commands
  (`node ...`, `pnpm ...`), whose xtrace text equals their source text.
- dash, Ubuntu's `sh`, has no `XTRACEFD`. Its trace would go to stderr, mixed with the output that patterns are
  matched against.
- GitHub runs a `run:` step without `shell:` as `bash -e {0}`, and `ci.yml` sets no default shell; coverage enforces
  that from phase 1 (R8). So bash is closer to what CI runs than today's `sh`.
- Scope (operator decision on PLAN-ARCHITECTURE-1-004, option (b)): the traced bash runner serves only the hygiene
  gate's clean and planted runs. `prepare`, overlay generators and `localGateRun`'s offline install keep `sh -c`
  without xtrace for every gate; their lines would otherwise mix into the stage trace. A failing `prepare` records
  `refusingStage: "prepare"`.

**Decision**: run the hygiene gate's clean and planted commands with bash, xtrace on fd 3, the trace settings in a
`BASH_ENV` file. Every other gate keeps `sh`.
**Fork F1** (operator, constitution IX): decided 2026-12-28, bash with xtrace for hygiene only
(PLAN-ARCHITECTURE-1-004 (b)).
**Alternatives**:
- Run the stages one by one as separate shells, as the measurement script did: rejected, because it replaces the
  command (FR-002).
- Infer the stage from output markers: rejected as fragile, because no stage guarantees a marker.
- Pass `PS4` and `BASH_XTRACEFD` through the environment: rejected, see above.
- Bash with xtrace for every gate (PLAN-ARCHITECTURE-1-004 (a)): not chosen by the operator.

## R5. Deadline and process groups (D5, FR-007, FR-008)

- `spawn('sh', ['-c', ...])` followed by `child.kill()` signals only the shell. `pnpm` and `node --test`
  grandchildren keep running.
- Spawning each run with `detached: true` makes it a process-group leader, and `process.kill(-pid, 'SIGKILL')` then
  ends the whole run. The traced runner (hygiene) spawns this way.
- The deadline has no default (operator decision on PLAN-ARCHITECTURE-1-002, option (b)). One default sized for
  hygiene would have killed legs that pass today inside their own timeout (contract at 374 s with 10 min, eslint once
  at 422 s with 12 min, `docs/ci.md`), and would never fire before cancellation for gates at or under 8 min.
- CI passes `--deadline-ms 480000` for hygiene only: its 10-minute timeout (600 000 ms) minus a 120 000 ms budget.
  The job spends about 30-60 s on checkout, Node setup and the fetch, plus the upload; the budget doubles that. A D9
  test reads `ci.yml` and keeps `deadline_ms` ≤ `timeout` × 60 000 − 120 000.
- The other gates' legs keep today's silent cancellation at their job timeout, which fails `all` closed. `local` mode
  runs without a deadline.
- Deadline tests run inside `test:scripts`, under the leg's heaviest load (PLAN-FRESH-1-005). Their fixtures never
  end on their own and they assert outcomes only (plan D9).

## R6. Why the gate's commands are left alone (D8)

- A faster `check-hygiene.mjs` changes the hygiene gate itself, which is security-relevant code on the merge path,
  and it would need a full findings-equivalence suite (FR-005).
- A faster `test:scripts` means splitting `architecture-gates.test.mjs`, which changes the set of test files (also
  FR-005) and belongs to the speckit tooling that #150 is changing right now. The risk of a conflict with #150 is
  high.
- D1 alone is expected to meet SC-001 on main (R2). It is not expected to buy headroom for #150's suite (R2, CPU
  budget). Both changes are filed as follow-up candidates and recorded in the feature summary. Plan D8's trigger
  raises a fork for the operator if the FR-011 headroom or post-#150 figure is too high (operator decision on
  PLAN-CI-PERF-1-001, option (a)).

## R7. Other gates

The other gates keep today's runner (`sh -c`, not detached, no xtrace), `--jobs 1` and no deadline (operator decisions
on PLAN-ARCHITECTURE-1-004 and -002, option (b)). Their legs only add the per-run log lines and the `runs` and `jobs`
fields, with `refusingStage: null`, which `assemble` then checks (FR-001, FR-009). `--jobs` > 1 and `--deadline-ms`
are refused for them. The workspace-install gates (eslint, contract, and others) would in any case need per-package
`node_modules` links inside each worktree, which only a `pnpm install` in that worktree creates. That is out of scope
(spec Assumptions).

## R8. Coverage of the default shell (D10)

- `coverageProblems` checks keys on the gating step only (`GATING_STEP_KEYS`, lib.mjs). A probe on the parsed real
  `ci.yml` (squad round 1, PLAN-SECURITY-1-001) found 0 problems after adding `jobs.hygiene.defaults.run.shell:
  'true {0}'`, and 0 after a workflow-level `defaults`. Such a default would turn the gating step into a no-op while
  coverage and the proof leg stay green.
- The gap predates this feature, but D3 makes "the gating step runs under `bash -e {0}`" a premise of the proof.
- Decision (operator, PLAN-SECURITY-1-001 (a)): phase 1 adds a red test and a coverage rule refusing `defaults.run`
  (`shell`, `working-directory`) at workflow level and on every gate job, and `container:` on a gate job. Today's
  `ci.yml` has none of them.
