---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: approved
base: e2411e4fc78baa84f5406c17ecd80022fbb1fe92
head: ef01346220b63da06ed8e4e703ba12f983cfa061
tdd_check: pass
lenses: [security, ci-perf]
architecture_receipt: architecture-1.json
architecture_digest: sha256:49254674bbeaff75a5f10016d68d6592ccfbc32f8bb397b8e588fd75d4080608
---

# Phase 1 review, round 1

Change under review: `git diff e2411e4..ef01346`. Source and test changes are in `scripts/gate-proof.mjs`,
`scripts/gate-proof/lib.mjs`, `scripts/gate-proof/gate-proof.test.mjs` and
`kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`. The rest is research.md § R2,
the task ticks in tasks.md, and the evidence under `reviews/phase-1/`. Lenses come from
`review-plan.mjs phase 1` (class governance-security, areas security and ci-perf, no stack lens). Architect Andy's
receipt `architecture-1.json` (phase-status: ready, blocking 0, overruled none) has no findings, so no `ARCH` rows
are copied.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | other | ci-perf | specs/027-hygiene-proof-leg-cost/research.md:64-81; .github/workflows/ci.yml:278-279 | The serial hygiene leg now takes 492 s locally (research.md R2). My run at this head took 516 s. R1's CI/local ratio (336/282) puts that at roughly 590-615 s in CI, against the leg job's 10-minute `timeout`, before setup time is counted. The pushed phase-1 head's hygiene proof leg (tasks.md checkpoint, plan D11 "Phase 1 head") may therefore be cancelled at its timeout. The cause is #150's larger `test:scripts` suite, already in the base. This phase is not the cause: its new tests add about 2 s per `test:scripts` run (check-head.log). | None for this phase. The orchestrator should expect that the phase-1 head's CI serial breakdown may time out and fail `all` closed. Phase 2 (pool) is the planned remedy. |
| R1-02 | note | contract-fidelity | security | scripts/gate-proof/lib.mjs:353-391 | `runProblems` and the schema accept a traced planted run whose integer `refusingStage` is past the last stage (a probe with 99 gave no problem). data-model.md does not list a stage bound among the validation rules, so this is not a weaker rule than the contract. It is only a gap a later hardening could close. | None required. |
| R1-03 | note | test-quality | security | scripts/gate-proof/gate-proof.test.mjs (T004 block); scripts/gate-proof/lib.mjs:462 | T004 asks that a missing, duplicated or unknown run, a wrong pattern, an exit 0 and an unmatched run each fail "in runLeg's validation and in assemble". The tests call `runProblems` directly and through `assemble`. `runLeg` reaches the same function by the one call at lib.mjs:462, and a real leg cannot produce those fragments. The shared validator covers the requirement. | None required. |
| R1-04 | note | other | security | scripts/gate-proof/lib.mjs:457-458, 462 | A planted run that exits 0 or is not matched is reported twice: once by the existing messages (`planted run of '<p>' exited 0`, `token '<p>' not found in planted output`) and once in the contract text from `runProblems`. This is redundant but harmless, and both fail closed. | Optional: drop the older duplicate messages in a later phase. |

No blocking findings.

## Contract fidelity

- **FR-001 / data-model.md Run record, Proof fragment.** `legRuns` builds one record per run with exactly the keys
  of `CLEAN_RUN_KEYS` and `PLANTED_RUN_KEYS` (lib.mjs:340-341). It sorts them with `runOrder` (clean first, then
  ascending id) before the fragment is written, and sets `jobs: 1`. `ms` includes `prepare` (`runPrepared`). A
  failing `prepare` is flagged and recorded as `"prepare"`. The schema adds `runs` and `jobs` as required, with
  `$defs.cleanRun` and `$defs.plantedRun` (`oneOf`, each `additionalProperties: false`). The two branches cannot
  both match, because `id` is either `const "clean"` or an integer. Field types and bounds match data-model.md.
- **contracts/leg-cli.md log lines.** `runLine` (gate-proof.mjs:54) prints the clean and planted formats. A null
  stage prints `-`, `prepare` prints `(prepare)`, and the stage head is the first three words. Each line is
  sanitised and printed when its run ends, through `onRun`. The summary line comes before the unchanged `proven`
  line. On a failing leg the completed run lines come before the problems on stderr, because `fail` prints only
  after `runLeg` returns.
- **Plan D3 traced runner.** Only gates in `STAGE_TRACED_GATES = {'hygiene'}` use `runTraced`. It spawns
  `bash -c <ciCommand>` detached, with fd 3 a separate pipe. Inherited `PS4`, `BASH_XTRACEFD` and `BASH_ENV` are
  removed, and `BASH_ENV` points at a 0600 file in a `mkdtemp` `gp-trace-` directory. The file sets the trace
  variables unexported, runs `unset BASH_ENV`, then `set -x`. Pattern matching and the token-absence check read
  stdout and stderr only. `tracedStage` counts only marker lines that equal the next stage exactly, in order. A
  nested trace changes the marker's first character (`++…`), so it never matches. `prepare`, generators and every
  untraced gate keep `run()` (`sh -c`). The trace directory is removed in `runLeg`'s `finally` and by
  `cleanupWorktrees -> removeTraceDirs` on SIGINT, SIGTERM and exit. `killChildren` kills each traced group by
  `-pid`. A clean run that exits 0 without every stage traced fails ("clean run trace shows k of n stages"). A
  traced planted run with no stage fails ("no refusing stage in the trace of plant N").
- **Plan D7 / FR-004, FR-009 identity checks.** `runProblems` is the one validator, used by `runLeg` and by
  `assemble` against `loadPlants` of the checkout, with the `<gate>: ` prefix in `assemble`. It covers every
  data-model.md validation bullet with the contract texts. I challenged it with my own cases in a disposable
  worktree (since removed, nothing committed): `jobs` 33, `"1"` and `null` are refused, and `jobs` absent gives
  `jobs missing`. `runs` that is not an array gives `runs missing`. A planted `exit` of -1 or `"1"` is refused, and
  so is `matched` `"true"`. A `null` run gives `unknown run undefined`. A string or fractional id is refused as
  unknown, and its plant is then reported missing. A missing clean run is refused, and so is an extra key on the
  clean run. A traced planted run without `refusingStage` is refused. An untraced gate with all-null stages and a
  traced `"prepare"` stage are accepted. Only the stage upper bound is open, which the contract does not require
  (R1-02).
- **Plan D10 coverage.** `coverageProblems` refuses workflow-level `defaults.run.shell` and
  `defaults.run.working-directory`, the same on every gate job (`jobIds`, lib.mjs:605), and `container:` on a gate
  job. `node scripts/gate-proof.mjs coverage` on the real `ci.yml` prints `coverage ok`.
- **PROOF.md.** `renderProofMd` adds a "Slowest run" column, labelled contended wall time only when `jobs` > 1.
- **Plan D8 / FR-005.** `git diff --quiet $(git merge-base origin/main HEAD) HEAD -- scripts/check-hygiene.mjs`
  succeeds, and the `test:scripts` entry of `package.json` is unchanged, so FR-005 stays vacuous.
- **Scope.** All of T001 to T012 is ticked and the work is present. No path outside the phase's tasks changed. There
  is no `ci.yml`, timeout, job or matrix change (FR-006 holds for phase 1).
- **Security lens.** There is no new dependency and no new fetched package, and the harness imports Node built-ins
  plus the existing `yaml` and `ajv`. The trace file is 0600 in a 0700 `mkdtemp` directory and removed on every
  exit path. Fixture strings are generated. Run lines are sanitised. D10 closes a way to change what a gating step's
  exit status means. Nothing narrows what may merge: every planted run still runs `ciCommand` byte for byte, which
  is tested for both runners through `/proc/<ppid>/cmdline`.
- **ci-perf lens.** The new tests cost about 2 s per `test:scripts` run, and that suite runs in the hygiene gate and
  twice per hygiene leg. There are no wall-clock assertions: signals are ordered by marker files, and the polls
  only bound a broken run. The leg's serial cost is a concern for the phase-1 head in CI (R1-01), but this phase
  did not cause it.

## Test quality

- The red commit bda3c0e holds tests only (`git show --stat`: the test file alone). red-phase.log shows 21 failures,
  all `ERR_ASSERTION`. 18 are new tests failing on a missing `runs` array, a missing `STAGE_TRACED_GATES` or
  `runProblems` export, missing problems or missing coverage messages. 3 are existing assemble tests failing because
  the base schema refuses `runs` and `jobs`, as T006 expects. None is a setup or import error: seams are read
  through `import * as lib` and asserted to exist.
- `git diff bda3c0e..HEAD -- scripts/gate-proof/gate-proof.test.mjs` is empty, so no test was weakened, skipped or
  loosened after red.
- Every test asserts observable behaviour: fragment contents, exact stdout lines, merged stream order, process
  groups in `/proc`, `gp-trace-` entries under a test-owned `TMPDIR`, runner command lines, and problem texts. None
  uses `skip`, `only` or a uid skip, and none relies on snapshots or swallowed errors. The `catch` blocks only clean
  up.
- Coverage of the phase's scenarios: US1 AS1 to AS3 (per-run lines, fragment, failing-leg order); US3 AS2, AS4 and
  AS5 (missing, duplicated, swapped and unknown runs); AS3 (command bytes, both runners); the trace error paths
  (no stage, missing stage, hostile environment, nested `set -x`); cleanup after a proven leg, a failing leg,
  SIGINT and SIGTERM; and D10 for both the workflow and gate jobs.
- No scaffold commit exists for this phase.

## Checks run

All on candidate `ef01346220b63da06ed8e4e703ba12f983cfa061` (HEAD). The only uncommitted changes in the tree were
the regenerated, redacted tdd-check evidence files committed with this review.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run: the committed tdd-check.json recorded head f1ff563) | pass; red exit 1, final tests on base exit 1, head exit 0, no problems |
| `node --test scripts/gate-proof` | pass, 77/77 |
| `pnpm test:scripts` (`pnpm_config_verify_deps_before_run=false`, existing local install, not the locked fetch only) | pass, 1399/1399 |
| `node scripts/check-hygiene.mjs` (the hygiene gate) | pass, 0 findings |
| `node tooling/speckit/bin/sync-check.mjs` | pass, exit 0 |
| `node scripts/gate-proof.mjs coverage` | pass, `coverage ok` |
| `node --test scripts/hygiene/supply-chain-gate.test.mjs` (other schema reader) | pass, 6/6 |
| `node scripts/gate-proof.mjs leg --gate hygiene --out proof-output/review-r1` (quickstart step 2, no `--jobs`) | pass: 28 run lines, summary `runs 28, sum 515214 ms, jobs 1, leg 515872 ms`, `proven`. The refusing stages and patterns of all 27 plants equal `research/measure-dee076e.jsonl` (0 differences) |
| D8 check (`git diff --quiet <merge-base> HEAD -- scripts/check-hygiene.mjs`; `test:scripts` entry) | pass, both unchanged |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | ready, blocking 0, digest bound above |

Not run: `cargo fmt`, `clippy` and `cargo test`. No Rust changed. CI on the pushed phase head is the orchestrator's
step (see R1-01).

## Earlier findings

None: this is round 1.
