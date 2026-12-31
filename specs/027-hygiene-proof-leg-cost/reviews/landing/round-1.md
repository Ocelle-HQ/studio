---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: fd58bb4702750180a011483a6d47224806d19d6d
head: b9883493ac4378de5370a8d13faea6626aa45c1b
tdd_check: pass
lenses: [security, ci-perf]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD`. `origin/main` is at fd58bb4, which is also the merge
base. HEAD b988349 merges fd58bb4 into the branch. Since the phase 2 head (620b65a), the branch adds only review,
summary and gate records and the merge. The merge brings no change to the harness, `ci.yml`, the schema or
`docs/ci.md`. It does bring two more hygiene plants (29 in all), which the leg handles generically. Class
`governance-security`, lenses security and ci-perf (`review-plan.mjs current`). This is a fresh second opinion on
correctness and fail-closed behaviour, contract compatibility, the two lenses and test quality.

The substantive change:

- `scripts/gate-proof/lib.mjs`: the traced bash runner for hygiene, run records, `runProblems` (identity matching,
  shared by `runLeg` and `assemble`), `legOptions`, the worktree pool, the deadline and the D10 coverage rule.
- `scripts/gate-proof.mjs`: the per-run log lines, the summary line and the option parsing.
- The record schema (`runs` and `jobs` now required).
- The `ci.yml` `proof-leg` matrix: `jobs` and `deadline_ms`, and hygiene's timeout back to 10.
- `docs/ci.md` and the tests.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | security | security | scripts/gate-proof/lib.mjs:194, 226 | Every process in a traced run inherits fd 3: bash, node, pnpm and any test. `tracedStage` counts any in-order marker line, so a descendant can write `+gate-proof-stage+ <stage>` to fd 3 and push the recorded `refusingStage` to a later stage. I checked this with a disposable probe: a grandchild `sh` writing to `>&3` reached the trace pipe. The pass/fail verdict does not depend on it. The leg still needs a non-zero exit and the pattern in stdout or stderr, and the clean run must still exit 0 without any plant token. Only the SC-002 stage evidence could be forged, and only by code already in the tree under proof. Plan D3 calls fd 3 lines untrusted but rejects only lines that are out of order or match no stage. | None for this PR. Record it as a known limit of the stage evidence; a later hardening could keep fd 3 away from the stages' children. |
| L1-02 | note | other | ci-perf | scripts/gate-proof/lib.mjs:127, 308, 459, 514 | The deadline (FR-007, D5) kills only the traced runs in `live`. A plant's `prepare` (line 127) and its overlay generators (line 308) run through the untraced `run()`, which the deadline neither tracks nor kills. The timer is armed in `legRuns` (line 514), after `makePool` (line 459), so it does not count from leg start as D5 says, and a hung `git worktree add` is not covered. If a hygiene generator or `git worktree add` hung, the leg would end in the job's silent cancellation, which still fails `all` closed, not in the named failure FR-007 asks for. Today hygiene has 19 generator overlays and no `prepare`. Generators are short `sh` writers. Pool creation took a few seconds in my run, well inside the 120 s budget. | None for this PR. A follow-up could put generators and `prepare` of traced gates under the deadline, and arm the timer at `t0`. |
| L1-03 | note | other | ci-perf | specs/027-hygiene-proof-leg-cost/tasks.md:322-340; docs/ci.md (FR-011 placeholders) | There are no CI results for this head. SC-001 (two CI hygiene leg runs ≤ 300 s at the final head) and the CI half of SC-002 belong to the orchestrator's landing tasks L1 and L2, which come after this review. `docs/ci.md` still holds their "to be filled at landing" placeholders. This approval rests on local evidence: one pooled leg of 198.6 s, all 29 plants refused, the 27 original plants with the same refusing stages as `research/measure-dee076e.jsonl`, and the deadline path checked. It does not cover SC-001. | The orchestrator records L1 and L2 (two CI runs at the final head, leg duration and per-run breakdown) and fills the `docs/ci.md` placeholders before the handoff. A CI figure over 300 s fails SC-001 and raises plan D8's fork. |

## Contract fidelity

- **FR-002 (exact command, one plant per tree):** traced runs spawn `bash -c <ciCommand>` with the plant's own
  `ciCommand` (lib.mjs:194, through `runPrepared` and `commandOf`). Plants run in the checkout with `--jobs 1`, or one
  at a time per pool worktree of HEAD. After each restore the worktree must give an empty `git status --porcelain`,
  or the leg fails and names the plant (D4). Coverage still binds `ciCommand` to the gating step. No stage is
  skipped: the xtrace is added through `BASH_ENV`, and `&&` short-circuiting is the gate's own behaviour.
- **FR-003 (clean run):** the clean run stays in the checkout. For a traced gate that exits 0, every stage must
  appear in order in its trace. The token-absence check reads stdout and stderr only. D2's committed-tree
  precondition holds in CI: `node_modules/` and `proof-output/` are ignored (`.gitignore:53, 59`).
- **FR-004, FR-009 (identity, fail closed):** `runProblems` matches runs by plant index and pattern. It names a
  missing, duplicated or unknown run, a wrong pattern, exit 0, a non-integer exit, an unmatched run and an
  out-of-range or absent refusing stage. `assemble` runs it against the checkout's plants, on top of the schema
  (`additionalProperties: false`, `oneOf` run shapes) and `invariantOk`. When `loadPlants` throws in `assemble`, the
  run checks skip that gate. That gap stays closed: `coverageCheck` returns that same `loadPlants` error as a
  coverage problem, and a dormant gate's fragment fails the fragment-id comparison. My boundary probes (string `exit`
  and `matched`, string id `"0"`, `null` entries, exit 1.5) all fail closed, through `runProblems` or the schema.
- **FR-006:** the hygiene timeout goes from 15, the #168 stopgap, back to 10. There is no new job or matrix entry and
  no install. `DEADLINE_MS` goes through `env:` and `${DEADLINE_MS:+...}`, not through inline expression
  interpolation. `--jobs ${{ matrix.jobs }}` comes from static matrix literals.
- **FR-007, FR-008:** the deadline and the signal paths kill whole process groups (`process.kill(-pid)`). Pool
  worktrees and the trace directory are removed in `finally` and by `cleanupWorktrees` on signal and exit. See L1-02
  for the untraced sub-steps.
- **FR-013, contracts/leg-cli.md:** the log lines, the summary line and the problem texts match the contract. Other
  gates keep `sh -c`, `refusingStage: null`, and refuse `--jobs > 1` and `--deadline-ms`, in `legOptions` and again
  in `runLeg`.
- **Security lens:** the trace file is mode 0600, in a `mkdtemp` directory. Inherited `PS4`, `BASH_XTRACEFD` and
  `BASH_ENV` are dropped. `BASH_ENV` unsets itself, and the trace variables are not exported, so nested shells get no
  trace. Pool and trace paths are hidden from excerpts and problems. D10 now enforces the `bash -e {0}` premise
  through coverage. No secrets, pins or permissions change.
- **ci-perf lens:** no required check changes. `all` still needs every proof-leg job. A deadline failure is a red
  leg, never a skip. The new summary line reports the sum against the leg time: in my local run, 752.9 s summed
  against a 198.6 s leg.

## Test quality

- I read the tests added in `scripts/gate-proof/gate-proof.test.mjs` (77 tests). Neither phase changed the test file
  after its red commit: `git diff bda3c0e..ef01346` and `git diff bf7af94..620b65a` on the test file are both empty.
- The tests assert observable outcomes: records, messages, process groups gone, trace and pool directories removed,
  `ci.yml` wiring. No test asserts a wall-clock bound. Deadline fixtures use commands that never end on their own.
  Ordering uses marker files. I found no skip, `only`, conditional assertion or assertion-free test.
- Every acceptance scenario of US1 to US3 and the edge cases (prepare, created directories, a hanging run, signals,
  root walk) have a test.
- The phase 2 red record keeps only bf7af94, an earlier round's R1-02 note. The red log of b4b2c13 stays in history
  at 4fba48e, and the final tests fail on each phase's base (`final_tests_on_base_exit: 1` in both re-runs below).

## Checks run

All checks ran on candidate b9883493ac4378de5370a8d13faea6626aa45c1b.

| Check | Result |
|---|---|
| `node --test scripts/gate-proof/gate-proof.test.mjs` | pass, 77/77 |
| `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4 --deadline-ms 480000` (the CI invocation, local, 4 vCPU) | pass, details below |
| `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4 --deadline-ms 20000` (deadline path) | exit 1 as expected, details below |
| `node scripts/gate-proof.mjs coverage` | pass, `coverage ok` |
| `npm run hygiene` | pass, 0 findings, sync-check in sync |
| `.specify/extensions/story/scripts/tdd-check.sh 1` (disposable worktree, nothing committed) | `pass` |
| `.specify/extensions/story/scripts/tdd-check.sh 2` (disposable worktree, nothing committed) | `pass` |
| CI for this head (proof legs, `all`, the two SC-001 timing runs) | not run: not available yet; see L1-03 |

- **Pooled leg:** exit 0, `hygiene proven (clean 0, planted 1, 198640 ms)`. The leg recorded 30 runs, and its clean
  run executed the exact hygiene `ciCommand`, so `sync-check`, `check-hygiene`, `pnpm test:scripts` and
  `pnpm test:terminology` all passed at this head. All 29 plants were refused with their patterns. Refusing stages:
  27 at stage 1, one at stage 0 (sync-check plant), one at stage 2 (node-test plant). All 27 plants of the base
  measurement keep their recorded stage. Afterwards the checkout was clean, with no pool worktree and no
  `gp-trace-` directory left.
- **Deadline path:** exit 1, `deadline reached; unfinished: clean, 2 'plant-hygiene-node-test', 3 ...`. No process,
  worktree or trace directory was left.
- **`tdd-check.sh` re-runs:** both phases report `head_exit 0`, `final_tests_on_base_exit 1` and no problems. Phase 1
  base is e2411e4, red commit bda3c0e. Phase 2 base is 11d6794, red commit bf7af94. An earlier attempt of mine
  exported `SPECIFY_FEATURE_DIRECTORY` into the test environment. That env var leaked into fixture tests and made
  them fail, so I discarded that attempt and re-ran both phases with `.specify/feature.json` instead.

## Earlier findings

This is the first landing round. The phase rounds (phase-1 round-1, phase-2 round-1) were approved with notes only.
The phase-2 architecture finding ARCH-001 was overruled by the operator (`reviews/phase-2/architecture-1-decision.md`).
