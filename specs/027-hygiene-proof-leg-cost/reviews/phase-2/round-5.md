---
phase: 2
round: 5
reviewer: reviewer-renata
verdict: approved
base: 11d67945b32344644460827b69a030e5dbc1da55
head: 71330f341a6a163d942250356053c40b5c473b56
tdd_check: pass
lenses: [security, ci-perf, svelte]
architecture_receipt: architecture-3.json
architecture_digest: sha256:e557d8b4b9f699a1b237d6361c8bd1eead1bbc948f6e1d3cbc14b610c95b0b82
---

# Phase 2 review, round 5

This is round 2 of review batch 2 (the operator chose "more-rounds" at the end of batch 1). Round 4 was the operator's
recovery round: it reviewed the older candidate 3a498851 and bound `architecture-2.json`. This round reviews the
current HEAD `71330f34`, binds the current receipt `architecture-3.json` and decides the phase.

`architecture-check.sh phase-status 2` at HEAD gives `architecture-3.json` (receipt head e25a713b; HEAD only adds
the receipt), with `ready:true`, `blocking:0`, `operator_required:0`, `overruled:[]`, `remediate:[]` and the digest
above (exit 0). The receipt has no blocking finding. Its two notes are copied below.

The change since the last reviewed candidate (3a498851) touches one code file,
`scripts/gate-proof/gate-proof.test.mjs` (the `POOL_GATE` fixture, 9d3a5366). The other changes are design and
review text:
- `plan.md` D3 and `contracts/leg-cli.md` (ce59fbe7), re-approved in a4555942.
- The analysis report, approvals and review records.
- The merge of main dc10f5d1. It brought only feature 008's landing records.

`git diff --quiet 3a49885 HEAD` succeeds for `scripts/gate-proof/lib.mjs`, `scripts/gate-proof.mjs`, `docs`,
`.github`, `packages`, `crates`, `apps`, `contracts` and `vendor`.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-002 | note | boundary-io | architecture | scripts/gate-proof/lib.mjs `run()`, `runPrepared` and the leg deadline timer | (Andy, carried from receipts 1 and 2) The deadline kills only the leg's live traced runs. A plant's prepare runs through run() (sh -c, not in the live set, not a process group), so a hanging prepare would outlive --deadline-ms until the job timeout. No hygiene plant has a prepare today. | (Andy) Either register prepare children with the deadline (spawned detached, killed by group), or have loadPlants or runProblems refuse a prepare on a stage-traced gate, with a test. |
| ARCH-003 | note | docs-hygiene | architecture | specs/027-hygiene-proof-leg-cost/tasks.md:306 (T022); research.md:115 | (Andy, carried from receipts 1 and 2) T022 still describes a throwaway local merge with origin/claude/tooling-story-test-suites, while research.md R2 measured the phase head (which holds #150, 58a9e14) and cites 'operator answer C', which has no committed record. | (Andy) Have tasks.md T022 or research.md say that #150 is on the phase head through main, so the headroom figure is the phase-head leg, and cite the operator answer only through a committed record. |

I found no blocking finding of my own.

## Contract fidelity

- **ARCH-001 of receipt 2 (contract and plan behind the code): resolved by ce59fbe7.**
  - `contracts/leg-cli.md:54-56` lists `stage tracing needs bash 4.1 or later at /bin/bash (found <X.Y>)`, or
    `(found none)`, for a traced gate only.
  - That is the string `bashVersionProblem` builds in `scripts/gate-proof/lib.mjs:205-208` from `MIN_BASH` and
    `TRACED_BASH = '/bin/bash'` (line 188). A missing or unreadable `/bin/bash` returns `null`, which maps to `none`.
  - `plan.md` D3 (lines 124-131) says `/bin/bash -c <ciCommand>`, a fixed path with PATH unchanged, and a probe once
    per leg before any run. That matches `runLeg`.
  - Both cite round-2.md OP-01 and OP-02. The producer (lib.mjs) and the documented contract now agree.
- **The OP-03 fixture (round 3) is tested against the real runner, not just its own comment.** In `legRuns`
  `plantRun` (`lib.mjs:585-607`), `onRun(record, ...)` prints the plant's run line. `restorePlant(dir, written,
  created)` then runs in the `finally` of the same step, after the plant's process has exited.
  - `restorePlant` puts a tracked target back with `git checkout HEAD` and removes an untracked one.
  - Either way, `flag-1.txt` no longer holds the exact line `planted`. The `grep -qx` fails, or exits 2 on a missing
    file, so the loop ends.
  - Plant 0 therefore cannot exit, and so cannot be printed, before plant 1's run line. There is no race against
    plant 1's exit and no dependence on wall-clock time (plan D9).
  - `$RUN.dir-1` is written to a temp file and renamed into place, so plant 0 never reads a partial path. With
    `N = 3`, the first three commands wait until three are held at once. Plants 0 and 1 therefore run on different
    workers, which avoids a self-wait.
  - The loop is still bounded (600 × 0.05 s). If it times out, the ordering assertion fails visibly rather than
    passing vacuously.
- The leg itself (`lib.mjs`, `gate-proof.mjs`) is byte-identical to the candidate round 4 reviewed. My round-4
  boundary cases for the probe (4.10 and 05.0 accepted; 3.99, "", 4.1x and null refused) still apply unchanged.

## Test quality

- `git diff 9239be34..HEAD -- scripts/gate-proof/gate-proof.test.mjs` (since the last red commit, `fix-2`) holds only
  the `POOL_GATE` fixture and its doc comment.
  - No assertion was added, removed or loosened.
  - No skip, only or todo was added.
  - The assertion `ended.indexOf(1) < ended.indexOf(0)` is unchanged.
  - The fixture's wait condition is stricter than before: it waits for the restore, which comes after the print,
    rather than for a marker touched before plant 1 exits.
- No red commit for OP-03 is acceptable. It is a race in the test fixture, not a behaviour defect, and the old
  fixture failed only sometimes. `round-3-fixes.md` records the race reproduced with a delayed plant 1 (failing
  every time on the old fixture, passing on the new). Andy's receipt 3 repeated that probe independently: 3 of 3
  failures on the old fixture, 5 of 5 passes on the new.
- Red evidence for the phase stands as round 4 described it:
  - `red-phase.log` and `red-fix-2.log` are both exit 1, for the right reasons.
  - The final tests fail on base (exit 1).
- The limit carried from round 4 still applies: no real `/bin/bash` older than 4.1 was run end to end. The fake-version
  seam covers the decision, and the real-probe test covers reading the version.

## Checks run

Node v22.24.0. Every check ran at candidate `71330f341a6a163d942250356053c40b5c473b56`. The full suites ran in a
disposable detached worktree (removed afterwards) with the main checkout's `node_modules` linked. I ran the package
scripts' own commands directly with `node`.

| Command | Candidate | Result |
|---------|-----------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (re-run, because the committed `tdd-check.json` was for 2c78fa42) | 71330f34 | status `pass`. Red `phase` bf7af947 exit 1, red `fix-2` 9239be34 exit 1, final tests on base exit 1 (counted 1), head exit 0, no problems. The first attempt was stopped by my tool's 30-minute background limit before its head run and wrote no JSON. Its leftover worktree was removed, and the full re-run above is the one recorded, with fresh `check-*.log` files |
| `test:scripts` command line from package.json | 71330f34 | 3 of 3 full runs exit 0; 1554 tests, 1554 pass, 0 fail, 0 skipped, 0 todo each |
| `node --test --test-name-pattern=pool scripts/gate-proof` | 71330f34 | 8 of 8 runs pass (9 tests each) |
| `hygiene` (`node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs`) | 71330f34 | exit 0; in sync; 0 findings |
| `npx eslint scripts/gate-proof` | 71330f34 | exit 0 |
| `node scripts/gate-proof.mjs coverage` | 71330f34 | exit 0, `coverage ok` |
| `svelte-check --tsconfig ./tsconfig.json --fail-on-warnings` in packages/mission-shell (svelte lens) | 71330f34 | 743 files, 0 errors, 0 warnings |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | 71330f34 | receipt 3, ready, blocking 0, digest bound above (exit 0) |
| pooled hygiene leg (`--jobs 4`), CI and SonarCloud on the pushed head | — | not run. These are landing steps (tasks.md "At landing" L1, L2), not phase gates, and need the pushed head |

Lenses:
- **security:**
  - Since round 4's candidate there is no change to secrets, pins, workflow permissions, triggers or `ci.yml`.
  - The traced runner stays a fixed `/bin/bash` path.
  - The test fixture writes only inside the test's own scratch directories.
- **ci-perf:**
  - The fixture change removes a flake from `test:scripts`, which the hygiene gate and proof leg both run.
  - It adds no wall-clock wait: the 0.05 s poll ends as soon as plant 1 is restored.
- **svelte:**
  - The only Svelte paths in base..HEAD come from the merge of main (ffdf0fac, feature 009). They are not this
    phase's work.
  - svelte-check is clean on them.

## Earlier findings

Round 4:

- **ARCH-001: resolved.** ce59fbe7 updates `contracts/leg-cli.md:54-56` and `plan.md` D3:124-131 (see Contract
  fidelity). Plan re-approved in a4555942. Andy's receipt 3 confirms it (topic `compatibility`). No red is needed,
  because the change is docs only.
- **R4-01 (OP-03 race not fixed at 3a49885): resolved at HEAD.** The `POOL_GATE` fixture in 9d3a5366 waits for plant
  1's restore (see Contract fidelity). The test passed in 3 of 3 full `test:scripts` runs, in 8 of 8 pool-only runs
  and in the tdd-check head run. The assertion is unchanged since red.
- ARCH-002 and ARCH-003 were notes and are still open notes (carried above, non-blocking).
