---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: approved
base: 11d67945b32344644460827b69a030e5dbc1da55
head: 620b65ab67210e372de3a1aab793b4baf5a748c3
tdd_check: pass
lenses: [security, ci-perf]
architecture_receipt: architecture-1.json
architecture_digest: sha256:30e22e5efc3aa11a03d660d73560c443e990cfc8f86f4b1beb7d55b47678e405
---

# Phase 2 review, round 1

Change under review: `git diff 11d6794..620b65a`. The phase's own source and test changes are in
`scripts/gate-proof/lib.mjs`, `scripts/gate-proof.mjs`, `scripts/gate-proof/gate-proof.test.mjs`,
`.github/workflows/ci.yml` and `docs/ci.md`. The rest is research.md § R2, the task ticks in tasks.md, the evidence
under `reviews/phase-2/`, and the files that arrive through the merge of main 7b9f35a (d2ecd5a: #74 community files
and licence check, #168 timeout stopgap). Those merged files are not this phase's work, and I did not review them as
such. Lenses come from `review-plan.mjs phase 2`: class governance-security, areas security and ci-perf, no stack
lens. Architect Andy's receipt `architecture-1.json` (`phase-status 2`: ready, blocking 0, overruled `ARCH-001`,
remediate none). ARCH-001 is overruled by the operator (architecture-1-decision.md), so it is not copied as a blocker.
Andy's two notes are copied as notes.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | contract-fidelity | security | scripts/gate-proof/lib.mjs:419-422, 514 | `legOptions` accepts any `--deadline-ms` matching `^\d+$` and greater than 0, as the contract says. Node's `setTimeout` does not support delays above 2147483647 ms: it sets them to 1 ms with a `TimeoutOverflowWarning` (my probe: `2147483648` fired after 2 ms). So `--deadline-ms 2147483648` or more is accepted and then reports "deadline reached" at once, against data-model.md's "when given and reached". It fails closed, and CI passes 480000. | Optional: cap `--deadline-ms` at 2147483647 in `legOptions` with the contract message, or document the bound. |
| R1-02 | note | red-first | security | specs/027-hygiene-proof-leg-cost/reviews/phase-2/red-commits:1 | `red-commits` names only bf7af94, the 2-line timeout test. The record of the phase's main red commit b4b2c13 (4fba48e) was replaced at 22c7ac6, because `red.sh` keeps one line per label. The evidence still holds. b4b2c13 changes tests only (gate-proof.test.mjs). Its red log (`git show 4fba48e:.../red-phase.log`) has exactly 17 `not ok`, all `ERR_ASSERTION` on the new tests. The tdd check runs the final tests on base and gets exit 1. | None for this phase. For the workflow: a second red under one label hides the first record in history. A distinct label, or appending instead of replacing, would keep both. |
| R1-03 | note | contract-fidelity | ci-perf | scripts/gate-proof/lib.mjs:307-308 | ARCH-002 covers `prepare`, which runs through `run()` outside the deadline's live set. Overlay `generator` commands run through `run()` as well. Unlike `prepare`, hygiene plants use them today (for example plant 0). They are one-line `node -e writeFileSync` commands, so a hang is unlikely. If one did hang, the leg would end at the job timeout, which fails `all` closed. | Optional: the remedy for ARCH-002 should cover generators too. |
| ARCH-002 | note | contract-fidelity | architecture | scripts/gate-proof/lib.mjs runPrepared, run(), legRuns deadline timer | (Andy) The deadline kills only the leg's live traced runs. A plant's prepare runs through run() (sh -c, not in the live set, not a process group), so a hanging prepare would outlive --deadline-ms until the job timeout. No hygiene plant has a prepare today. | (Andy) Register prepare children with the deadline (spawned detached, killed by group), or refuse a prepare on a stage-traced gate, with a test. |
| ARCH-003 | note | docs-hygiene | architecture | specs/027-hygiene-proof-leg-cost/tasks.md T022; research.md R2 | (Andy) T022 was measured on the phase head, not on the throwaway local merge with origin/claude/tooling-story-test-suites. #150 (58a9e14) is an ancestor of the head, so the evidence is equivalent, but tasks.md still describes the merge. | (Andy) Have tasks.md T022 or research.md say that #150 is on the phase head through main, and cite the operator answer only through a committed record. (The operator's decision on ARCH-001, architecture-1-decision.md, now records "T022 on head (answer C)".) |

No blocking findings.

## Contract fidelity

- **Leg options (contracts/leg-cli.md, data-model.md Leg options).** `legOptions` (lib.mjs:411) gives the defaults
  `jobs 1` and no deadline. It refuses `--jobs` outside the 1-32 integers and `--deadline-ms` that is not an integer
  > 0, with the contract texts. It refuses `--jobs` > 1 and `--deadline-ms` for a gate without the stage-traced
  runner. `runLeg` repeats the checks for library callers. My probe: `0`, `33`, `2.5`, `x`, `+4`, `0x4`, `1e1`, `''`,
  `' 4'` and `'4 '` are refused; `1`, `32`, `04` and `032` are accepted; `rust --jobs 1` is accepted; `--deadline-ms`
  `1.0` and `-0` are refused. See R1-01 for the upper bound. `gate-proof.mjs leg` gets the value of an option given
  without one as `''`, so it is refused rather than dropped.
- **Pool (plan D1, D2, D4; data-model.md Pool worktree).** D2: with `jobs` > 1, `git status --porcelain` must be empty
  before anything runs (lib.mjs:452). `makePool` registers the base in `activeWorktrees` before the first
  `git worktree add`, under `mkdtempSync(proof-output/worktrees/gp-pool-)`, and makes `w0..w(N-1)` once. Worker 0
  runs the clean run in `cwd`, then plants in `w0`. Workers 1 to N-1 take plants from one queue in `plant.json` order,
  so at most N commands run at once. D4: after each restore in a worktree, `git status --porcelain` must be empty, or
  the leg fails with `worktree not clean after restoring plant <id>` and that worker stops. A worktree starts clean,
  and every restore is checked, so "clean before each plant" holds too. Remaining plants that are not run surface as
  `run missing` problems, so the leg fails closed. `removePool` runs in `finally`; `cleanupWorktrees` iterates `wts`
  on the signal path. `--jobs 1` keeps `dirs = [cwd]`, the phase 1 in-place path.
- **Deadline (plan D5, FR-007).** The timer marks `state.deadline`, SIGKILLs the process group of every live traced
  run (`-pid`), and the runner refuses to start new runs. A killed run is not recorded and stays in `pending`. The
  leg returns `fragment: null` with `deadline reached; unfinished: ...`, sorted `clean` first and then by ascending
  id, so `assemble` cannot get a fragment from a leg the deadline cut short. If the deadline fires after the last run
  but before the timer is cleared, the leg still fails, with an empty list (fail closed). Gaps outside the live set:
  ARCH-002 (prepare) and R1-03 (generators). FR-007's other gates keep today's behaviour: their deadline is refused
  and CI passes `''`.
- **Run checks (R1-02 of phase 1).** `runProblems` now requires a traced planted run's `refusingStage` to be
  `'prepare'` or an integer index below the number of `ciCommand` stages. The stage count uses the same
  `split(' && ')` as `stagesOf`. My probe: 0 and 1 pass; 2, -1, 1.5, `'1'` and `true` are refused; `'prepare'` passes.
  `assemble` uses the same function, so producer and consumer agree. The duplicate messages of phase 1's R1-04 are
  removed: the leg now reports only the contract wording.
- **Sanitising (constitution VII).** Excerpts use each run's `ctxIn(dir)` (the worktree path folded to `<repo>`) and
  `hideTrace`. The clean-run tail uses the checkout ctx (worktree paths appear as `<repo>/proof-output/worktrees/...`).
  The worktree-add error is sanitised. The new problems carry no paths. The test covers the success and the failure
  case.
- **CI wiring (plan D6, FR-006, FR-012).** Each of the 11 `include` entries gets `jobs` and `deadline_ms` as the two
  lines after `install` (hygiene 4 and 480000, every other gate 1 and `''`). The step passes the deadline through
  `env: DEADLINE_MS` and `${DEADLINE_MS:+...}`, not by interpolating it into the script. `matrix.jobs` comes from the
  static matrix. 480000 <= 10 × 60000 − 120000. Relative to base, no timeout, job or matrix entry changes: main's #168
  stopgap (15) is restored to 10 in eb34b9d, as FR-006 requires, and the test pins it. The `ci.yml` and
  `gate-proof.mjs` headers describe `--jobs` and `--deadline-ms`.
- **D8.** `git diff --quiet 7b9f35a HEAD -- scripts/check-hygiene.mjs package.json` succeeds.
- **Docs (T020).** docs/ci.md describes the per-run lines, the traced runner, the pool, the deadline and the coverage
  rule. It also has the FR-011 Before figure, the L1/L2 placeholders, the `--jobs 4` local command with "commit
  first", and the `local --ref` caveat (ARCH-006).
- **Tasks.** T013 to T022 are ticked and their work is present: research.md R2 has the N = 3/4/5 table and the T021,
  T022 and 29-plant figures; there is no `pool.mjs` (optional). For T022, the operator's decision on ARCH-001 accepts
  the measurement on the phase head ("answer C"). SC-002's application to the 29-plant set is the operator's ARCH-001
  decision, not re-judged here.

## Test quality

- The red commit b4b2c13 changes tests only. All 17 of its failing tests failed with `ERR_ASSERTION` on missing
  behaviour (for example `hygiene jobs undefined`, `the clean and the planted run started`, the `legOptions` export
  check); none failed on setup. bf7af94 changes tests only (+2 lines), and its log at the current record fails on the
  timeout assertion.
- `git diff b4b2c13..HEAD -- scripts/gate-proof/gate-proof.test.mjs` adds one assertion (hygiene timeout 10) and
  changes nothing else: nothing was weakened, skipped or loosened. The merge of main did not touch the file.
- The tests assert observable behaviour, through the CLI child process or the exported functions. They use marker
  files instead of wall-clock bounds: the overlap counter shows exactly N at once, `LATE0` forces an out-of-order
  finish, and `startMs` monotonicity shows the queue order. There are no conditional assertions, `skip` or `only`,
  and every bounded poll is followed by an assertion. They cover:
  - every T014/T015/T016 bullet: isolation and identity, sort order, queue order, the concurrency bound, clean on
    worker 0 first, D2, D4 naming the plant, pool removal on success, failure and signals, and the filesystem-walk
    fail-closed case;
  - SC-004: exactly N `worktree add` through a logging `git` wrapper, one `gp-trace-` entry, and k+1 plants giving
    one more run;
  - sanitised paths;
  - the deadline in place and pooled (the unfinished `clean` included), with no process left (checked by an env tag
    in `/proc`);
  - every refused and accepted option value, and the untraced-gate refusal;
  - SIGINT and SIGTERM killing both groups and removing the pool and the trace file;
  - the ci.yml wiring, by running the step with a stand-in `node`.
- No `scaffold.sha` in this phase.

## Checks run

All on candidate `620b65ab67210e372de3a1aab793b4baf5a748c3`, Node v22.24.0, in the agent checkout (the tree differed
from HEAD only by the four tdd-check evidence files under `reviews/phase-2/`, which are committed with this review).

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (the recorded `tdd-check.json` was for 6290f11, not HEAD) | `pass`; head 620b65a; final tests on base exit 1 (counted 1); head exit 0; the node run set at head, 64 of 64 files, 0 failures (check-head.log) |
| `node --test scripts/gate-proof` | 94 tests, 94 pass, 0 fail |
| `pnpm test:scripts` | 1544 tests, 1544 pass, 0 fail |
| `npm run hygiene` | exit 0, `hygiene: 0 finding(s)` |
| `node tooling/speckit/bin/sync-check.mjs` | exit 0, in sync |
| `node scripts/gate-proof.mjs coverage` | exit 0, `coverage ok` |
| Quickstart step 3: `leg --gate hygiene --jobs 4 --deadline-ms 480000`, in a disposable worktree of HEAD with the repository `node_modules` linked in and `pnpm_config_verify_deps_before_run=false` (as ci.yml sets for the job) | exit 0; 30 run lines, `runs 30, sum 771733 ms, jobs 4, leg 205420 ms`, `proven`; refusing stages: 27 at 1, 1 at 0 (sync plant), 1 at 2 (node-test plant); afterwards a clean status, no pool base, no added worktree. A first attempt without `pnpm_config_verify_deps_before_run=false` failed in the clean run with pnpm's deps check (`ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`). That was my setup's fault, not the harness's, and it is not counted. |
| Quickstart step 4: same worktree, `--jobs 4 --deadline-ms 5000`; `leg --gate rust --jobs 2` | exit 1 with `deadline reached; unfinished: clean, 0 'plant-hygiene-token', ...`. No `check-hygiene`, `test:scripts` or `node --test` process was left, the status was clean and only the pre-existing worktrees were left. The rust leg was refused with the contract message. |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | ready, blocking 0, overruled ARCH-001, digest as in the frontmatter |
| `git diff --quiet 7b9f35a HEAD -- scripts/check-hygiene.mjs package.json` (D8) | succeeds |
| CI on the pushed head (SC-001, L1, L2) | not run: no CI run of this head exists yet. These are landing steps (tasks.md L1, L2), not phase 2 gates. |

## Earlier findings

This is round 1 for phase 2, so there are no earlier rounds. Phase 1's notes R1-02 (stage range) and R1-04
(duplicate messages) are resolved in this phase, with red tests 61 to 63 in b4b2c13 and their implementation in
adf6d1f.
