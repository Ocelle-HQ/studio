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
- `git worktree add --detach` of `HEAD` takes about 2 s. In that worktree, `check-hygiene.mjs` exits 0 with the
  locked fetch only, because module resolution walks up from `proof-output/worktrees/...` to the checkout's
  `node_modules/`. Running it there took 7.2 s.
- Estimate for the hygiene leg with 4 workers:
  - The 25 cheap plants take about 7 rounds of about 8 s, so about 55 s.
  - They run alongside the clean run and the node-test plant. Those two are `test:scripts`-bound at about 50 s each,
    and they contend for the same CPU.
  - Total CPU work is about 450 CPU-seconds, so the floor on 4 vCPU is about 115 s. The expected leg is about
    100-130 s locally and about 130-170 s in CI, against about 282 s and about 336 s today.

**Decision**: use a pool of N pristine worktrees, with `--jobs 4` for hygiene.
**Rationale**: every planted run stays the exact command, on a tree holding only its own plant. Only the schedule
changes.
**Alternatives**:
- One worktree per plant: 27 checkouts of about 2 s each, about 27 times the disk, and nothing more is isolated,
  because a pool worktree is proven clean after each restore (D4).
- Copies of the checkout made with `cp -r`: slower, and they carry ignored files the gate never sees anyway.
- Containers: they need new tooling in the job, which FR-006 rules out.

## R3. Placement of the worktrees

- They go under `proof-output/worktrees/`, which `localGateRun` already uses. It is git-ignored, so the clean run's
  `check-hygiene.mjs` in the checkout never sees them: `ls-files -co --exclude-standard` skips them.
- Module resolution reaches the checkout's `node_modules/`.
- The system temp dir was rejected. Resolution from there would not find `yaml` or `ajv`, so symlinking
  `node_modules/` into each worktree would be needed. `node_modules/` in `.gitignore` has a trailing slash, which
  does not match a symlink, so the symlink would show up as untracked and be scanned.

## R4. Refusing stage (D3, FR-013)

- With `&&`, each stage starts only if the previous one exited 0. The refusing stage is therefore the last stage
  that started.
- Bash's `BASH_XTRACEFD` sends the `set -x` trace to a chosen file descriptor. The harness opens fd 3 as a pipe of its
  own, so the trace never mixes with stdout or stderr.
- A fixed `PS4` marker, for example `+gate-proof-stage+ `, starts each trace line. The harness matches each trace
  line's command against `ciCommand.split(' && ')` in order. Any nested commands in the trace come from the stages'
  own subprocesses: pnpm runs scripts with `sh`, not bash, so they do not inherit xtrace. They are ignored, because
  only exact stage matches count.
- dash, Ubuntu's `sh`, has no `XTRACEFD`. Its trace would go to stderr, mixed with the output that patterns are
  matched against.
- GitHub runs a `run:` step without `shell:` as `bash -e {0}`, and `ci.yml` sets no default shell. So bash is closer
  to what CI runs than today's `sh`.

**Decision**: run the clean and planted commands with bash, xtrace on fd 3 and a fixed `PS4`.
**Fork F1** (operator, constitution IX): the switch from `sh` to bash.
**Alternatives**:
- Run the stages one by one as separate shells, as the measurement script did: rejected, because it replaces the
  command (FR-002).
- Infer the stage from output markers: rejected as fragile, because no stage guarantees a marker.

## R5. Deadline and process groups (D5, FR-007, FR-008)

- `spawn('sh', ['-c', ...])` followed by `child.kill()` signals only the shell. `pnpm` and `node --test`
  grandchildren keep running.
- Spawning each run with `detached: true` makes it a process-group leader, and `process.kill(-pid, 'SIGKILL')` then
  ends the whole run.
- The default deadline is 480 s. The 10-minute job also spends about 30-60 s on checkout, Node setup and the fetch,
  plus the upload.

## R6. Why the gate's commands are left alone (D8)

- A faster `check-hygiene.mjs` changes the hygiene gate itself, which is security-relevant code on the merge path,
  and it would need a full findings-equivalence suite (FR-005).
- A faster `test:scripts` means splitting `architecture-gates.test.mjs`, which changes the set of test files (also
  FR-005) and belongs to the speckit tooling that #150 is changing right now. The risk of a conflict with #150 is
  high.
- D1 alone is expected to meet SC-001 (R2). Both changes are filed as follow-up candidates and recorded in the
  feature summary.

## R7. Other gates

`--jobs 1` (the default) keeps today's in-place, one-after-another path for every other gate. The workspace-install
gates (eslint, contract, and others) would need per-package `node_modules` links inside each worktree, which only a
`pnpm install` in that worktree creates. That is out of scope (spec Assumptions).
