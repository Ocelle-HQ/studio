---
phase: 2
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: 11d67945b32344644460827b69a030e5dbc1da55
head: 3a4988518f68bfb38de3335ac99cb28fb750576c
tdd_check: pass
lenses: [security, ci-perf, svelte]
architecture_receipt: architecture-2.json
architecture_digest: sha256:35a1fa2bc6eb014beb575777cccdddce119b4a7417ed361e5f4b7f8219ddf8f3
---

# Phase 2 review, round 4

Round 4 opens review batch 2 (the operator chose "more-rounds" at the end of batch 1). It is the operator's recovery
for `architecture-check.sh phase-input 2` exit 3 ("stale partial architecture round": no reviewer-renata round bound
`architecture-2.json`). As the operator directed, this round reviews the phase at the round-2 fix candidate
`3a4988518f68bfb38de3335ac99cb28fb750576c`, where `architecture-2.json` is current, and binds that receipt. It does
not review the later commits (the ARCH-001 plan and contract remediation ce59fbe7, the plan re-approval a455594, the
merge of main dc10f5d1, the round-3 fix 9d3a5366). Round 5, at the current HEAD, binds receipt 3 and decides the
phase.

`architecture-check.sh phase-status 2 --head 3a49885` prints receipt 2 with `ready:false`, `blocking:1`,
`overruled:[]`, `remediate:[]` and the digest above (exit 2: the receipt is blocking). Its blocking finding ARCH-001
is copied below without re-judging it.

The code under review since the last reviewed code (round 1 at 620b65a, operator round 2 at a7640e0) is
`scripts/gate-proof/lib.mjs`, `scripts/gate-proof/gate-proof.test.mjs` and `docs/ci.md` (red 9239be34, fix
8d6f5ea5, fix record 9d3f23dd, red/green evidence 3a498851). 79b71e7d (research scripts, SonarCloud S8707 and S4036)
is the landing commit the operator round placed outside this phase, so I did not review it as phase work.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-001 | blocking | contract-fidelity | architecture | specs/027-hygiene-proof-leg-cost/contracts/leg-cli.md:37-55; specs/027-hygiene-proof-leg-cost/plan.md:124 | (Andy) The leg now emits a problem the approved CLI contract does not name, and the plan describes a different runner. contracts/leg-cli.md's 'Exit status' does not list 'stage tracing needs bash 4.1 or later at /bin/bash (found X.Y)' or 'found none', and plan.md D3 still says the traced runner is 'bash -c <ciCommand>' with no version precondition. The behaviour itself is the operator's decision (round-2.md OP-01, OP-02); only the design artifacts lag behind it. | (Andy) Planner Pim adds the refusal, with 'found none', to leg-cli.md's exit-status list and updates plan.md D3 to '/bin/bash -c <ciCommand>' (a fixed path, PATH unchanged), with the bash 4.1 probe before any run, citing round-2.md. No code change. |
| R4-01 | blocking | test-quality | ci-perf | scripts/gate-proof/gate-proof.test.mjs (`POOL_GATE`, pool ordering test) | Round 3's OP-03 is not resolved at this candidate. The pool test's fixture race, which failed 1 of 4 full `pnpm test:scripts` runs after the merge of main, is still in the tree at 3a49885: plant 0 can end before plant 1's restore. The fix (9d3a5366) comes after this candidate. It passed here once (1554/1554), but a single green run does not show the race is gone. | None at this head. Round 5 must verify the OP-03 fix at the current HEAD. |
| ARCH-002 | note | boundary-io | architecture | scripts/gate-proof/lib.mjs `run()` and the leg deadline timer | (Andy, carried from receipt 1) The deadline kills only the leg's live traced runs. A plant's prepare runs through run() (sh -c, not in the live set, not a process group), so a hanging prepare would outlive --deadline-ms until the job timeout. No hygiene plant has a prepare today. | (Andy) Either register prepare children with the deadline (spawned detached, killed by group), or have loadPlants or runProblems refuse a prepare on a stage-traced gate, with a test. |
| ARCH-003 | note | docs-hygiene | architecture | specs/027-hygiene-proof-leg-cost/tasks.md:305 (T022); research.md:115 | (Andy, carried from receipt 1) T022 still describes a throwaway local merge with origin/claude/tooling-story-test-suites, while research.md R2 measured the phase head (which holds #150, 58a9e14) and cites 'operator answer C', which has no committed record. | (Andy) Have tasks.md T022 or research.md say that #150 is on the phase head through main, so the headroom figure is the phase-head leg, and cite the operator answer only through a committed record. |

## Contract fidelity

- **OP-01 (round 2): runner is `/bin/bash`.** `lib.mjs` `TRACED_BASH = '/bin/bash'` is spawned by `runTraced`. The
  run's environment is the parent's, minus `TRACE_VARS` and plus `BASH_ENV`, so `PATH` still reaches the ciCommand.
  The spawn error now names the path. The operator's requirement is met in code. `docs/ci.md` was updated. The plan
  and contract were not, which is ARCH-001.
- **OP-02 (round 2): probe before any run.** `runLeg` probes only for a gate in `STAGE_TRACED_GATES`, after the
  untraced `--jobs`/`--deadline-ms` refusal and before the D2 clean check, the pool, the trace file and any run. It
  returns `{ fragment: null, problems: [..] }`, so the leg fails closed. `probeBashVersion` strips the trace
  variables, uses a 10 s timeout, and returns `null` on a non-zero exit or unparsable output. That maps to
  "found none", so the leg fails closed and is not skipped. The `probeBash` seam is not reachable from the CLI:
  `scripts/gate-proof.mjs` calls `runLeg` without it, so leg and local mode always use the real probe.
- **Boundary challenge (my own cases, disposable script outside the repository, not committed).** I called `runLeg`
  with fake versions against a copy of the hygiene plant.json:
  - `4.10` and `05.0` pass the probe and reach the next check (the clean-checkout refusal). The comparison is
    numeric, not lexical.
  - `3.99` is refused with "found 3.99".
  - `""`, `4.1x` and `null` are refused with "found none".

  The rule matches the operator's text: below 4.1 the leg is refused, and an unreadable version is refused too.
- No traced planted run can record a null stage: `runProblems` is unchanged.
- The untraced `run()` (`sh -c` by PATH) is untouched. The operator round puts it out of scope as a follow-up.

## Test quality

- Red commit 9239be34 (tests only, `red-commits` label `fix-2`). `red-fix-2.log` shows 10 failures (tests 54 to 63),
  each for the right reason:
  - The argv test sees `bash`, not `/bin/bash`.
  - The PATH-without-bash leg fails with `cannot start bash: spawn bash ENOENT`.
  - The `probeBashVersion` export is missing.
  - The refusal tests get no refusal.
  - The 4.1, 5.2 and 10.0 tests fail on `probed === 1`, because there is no probe yet.
  - The untraced never-probes guard passes in red, as a guard should.
- `git diff 9239be34..3a49885 -- scripts/gate-proof/gate-proof.test.mjs` is empty. No test was weakened after red.
- The assertions are on observable behaviour:
  - The exact problem text.
  - `fragment === null`.
  - No `onRun` call.
  - No `started` marker and no plant applied.
  - Exactly one probe per leg.
  - The refusing stages `[null, 1]` for a leg whose PATH holds only `sh`, `touch` and `git`.
  - The real probe equals `/bin/bash`'s own `BASH_VERSINFO`.

  There are no skips, no conditional assertions and no assertions on mocks of the unit. The 2.05 case covers the
  old-major path.
- Limit (also Andy's): no real `/bin/bash` older than 4.1 was run end to end. The fake-version seam covers the
  decision, and the real-probe test covers reading the version.

## Checks run

All checks ran in a disposable detached worktree at candidate `3a4988518f68bfb38de3335ac99cb28fb750576c` (Node
v22.24.0). The worktree's `node_modules` was the main checkout's (`pnpm-lock.yaml` and all `package.json` are
identical between the candidate and HEAD). `pnpm <script>` aborted there on pnpm's deps-status check (no TTY to purge
the linked modules dir). So I ran the package scripts' own commands directly with `node`.

| Command | Candidate | Result |
|---------|-----------|--------|
| `test:scripts` command line from package.json (`node --test scripts/hygiene scripts/gate-proof ...`) | 3a49885 | exit 0; 1554 tests, 1554 pass, 0 fail, 0 skipped, 0 todo |
| `hygiene` (`node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs`) | 3a49885 | exit 0; in sync; 0 findings |
| `npx eslint scripts/gate-proof` | 3a49885 | exit 0 |
| `node scripts/gate-proof.mjs coverage` | 3a49885 | exit 0, `coverage ok` |
| `svelte-check --tsconfig ./tsconfig.json --fail-on-warnings` in packages/mission-shell (svelte lens) | run in the main checkout; `packages/` tree is 501f682 at both 3a49885 and HEAD, so identical content | 0 errors, 0 warnings |
| `architecture-check.sh phase-status 2 --head 3a49885` | 3a49885 | receipt 2, blocking 1, digest bound above (exit 2, blocking receipt) |
| tdd-check (`tdd-check.json` as committed at 3a49885) | 9d3f23dd (only review evidence differs from 3a49885) | status pass; red `phase` exit 1, red `fix-2` exit 1, final tests on base exit 1, head exit 0, no problems. I did not re-run it: the working-tree `tdd-check.json` belongs to the later head 2c78fa42, which round 5 reviews |
| pooled hygiene leg (`--jobs 4`, about 4 min), CI, SonarCloud on this head | — | not run: CI and the landing L2 runs are landing steps, not phase gates. SonarCloud's S4036 status is for the pushed head |

Lenses:
- **security:** no secret, pin, workflow permission or trigger changes. `ci.yml` is unchanged since round 1. The
  runner path is now fixed rather than looked up on PATH, which closes S4036.
- **ci-perf:** the probe is one short `spawnSync` per traced leg, and a bad bash fails before any run.
- **svelte:** the only Svelte paths in the base..head diff come from the merge of main (ffdf0fac, feature 009). They
  are not this phase's work, and svelte-check is clean on them.

## Earlier findings

Round 3 (operator round, `human:MOES-Media`):

- **OP-03 (pool test fixture race): not resolved at this candidate.** The fix commit 9d3a5366 and its record
  2c78fa42 come after 3a49885. Carried as R4-01 for round 5 to verify at the current HEAD.

Round 2 (operator round), whose fix is this candidate:

- **OP-01: resolved.** `runTraced` spawns `/bin/bash`, and the run's PATH is unchanged. Red test: the
  PATH-without-bash leg and the argv assertion `['/bin/bash', '-c', ci]`, both failing in `red-fix-2.log`.
- **OP-02: resolved in code.** The probe runs before any run, below 4.1 the leg is refused naming the cause, and
  "found none" when the version cannot be read. Red tests listed above. The design artifacts lag behind the code
  (ARCH-001).
