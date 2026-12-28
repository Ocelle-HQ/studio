---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: d8110b4ca1666b67dd5cef69e2c37dfcf80c9751
head: a47ccd04acd8829f5e9a1e3d0ba2100cc49fec60
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
architecture_receipt: architecture-1.json
architecture_digest: sha256:661ed4ef3efa6d887cd08f4c90323ee6916f56fa2bb3a1477dbc706335563504
---

# Phase 2 review, round 1

The verdict is `changes_requested` for one reason: `tdd_check` is `fail`. No code change is required.

- The failure comes from three yaml-dependent hygiene tests. They fail the same way at base, at the red commit and at
  HEAD, because the tdd-check worktree has no `yaml` (#63).
- The operator accepted that gap in writing for phases 1-4 (approvals.md row 2026-12-27T21:53:42Z,
  `tdd-gap-phases-1-4 accept`), so I record no blocking row for it.
- `verdict.sh` refuses an approval while `tdd_check` is not `pass` or `exempt`. Accepting the phase under that gap is
  the operator's decision (constitution IX).

I found no blocking finding in the code, the tests or the evidence.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | note | scripts/hygiene/hygiene.test.mjs:886-890 | The new assertion checks only the prefix: the two `node` detectors, then ` && `, and no `pnpm` before them. data-model.md:58-60 says the command is "exactly" `... && pnpm test:scripts && pnpm test:terminology`. A plant command `<detectors> && pnpm hygiene && pnpm test:scripts` passes the test (my probe at a47ccd0). FR-013 (spec.md:420-423) is the prefix property, and that is what the test enforces. `gate-proof coverage` binds ci.yml to the single plant value. So the gap concerns only the tail of the command, not the security property. | None required. Optional: assert equality with the data-model command, test first. |
| ARCH-009 | note | README.md:491; docs/development-workflow.md:207 | (Andy) Two live descriptions of the hygiene gate no longer match its CI command. README.md line 491 says the gate runs "pnpm hygiene and pnpm test:scripts". docs/development-workflow.md line 207 says "The gate's CI command is unchanged". Neither is in plan Design 7/8's docs list. I confirmed both lines at a47ccd0. The phase 4 tasks (tasks.md:301 onward) do not name either file yet. | (Andy) Fold both lines into the phase 4 docs task (or a follow-up), describing the gate as the two node detectors before pnpm test:scripts and pnpm test:terminology. |
| ARCH-010 | note | .github/actions/node/action.yml:24-28 | (Andy) FR-013 is met for the gate step command. However, the hygiene job's setup runs pnpm/action-setup (pinned 73e46992, version 11.18.0, run_install false) before the gate step. It is expected to install pnpm outside the checkout, but this was not observed. I read the composite action: its other steps run no `pnpm` command when `install` is false, and `locked-fetch.mjs` spawns no pnpm. I could not inspect the action-setup source here either. | (Andy) Confirm at the landing review or in the phase 3 proof leg, from the action source or a CI log, that action-setup runs no pnpm command with the checkout as its working directory. |

## Contract fidelity

Phase commits: 16599a2 (T007, red) and 70f1c64 (T008, green). The rest are evidence and review commits (a999a21,
9070e87, 90d2def, a47ccd0).

- **FR-013 / R-06 / data-model `Hygiene plant.ciCommand`**:
  - The hygiene step `run` (.github/workflows/ci.yml:73) is exactly
    `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`.
  - All 23 hygiene plants carry the same command (gates/plants/hygiene/plant.json; one distinct value, asserted at
    hygiene.test.mjs:885).
  - The `package.json` `hygiene` script (line 20) is unchanged. It is byte-for-byte the two node commands, so local
    `pnpm hygiene` and `npm run hygiene` (constitution VII) keep their meaning.
- **The detectors run no pnpm**:
  - `scripts/check-hygiene.mjs` spawns only `git` (line 44).
  - `tooling/speckit/bin/sync-check.mjs` spawns nothing.
  - So no pnpmfile can load before the check, and `&&` stops the step before the first `pnpm` when the check fails.
- **The gate's exit status still means what it did.** The two failure-masking forms I tried are both refused by the
  new test (probes at a47ccd0 in a disposable worktree, not committed):
  - `<detectors>; pnpm ...`: test fails.
  - `<detectors> || true && pnpm ...`: test fails.
  - `pnpm exec <detectors> && ...`: test fails.
  - `<detectors> && pnpm hygiene && ...`: test passes (R1-01).
- **End to end** (same worktree, at a47ccd0):
  - Setup: a tracked `.pnpmfile.cjs` that writes a marker file outside the checkout when it loads, then the plant's
    `ciCommand` run with `sh -c`, as `scripts/gate-proof/lib.mjs:136` runs it.
  - Result: exit 1 and one `[security-age-exception] .pnpmfile.cjs` finding, and the marker was not written, so the
    hook never ran.
  - Andy's control at 90d2def showed the old `pnpm hygiene` command does load the hook.
- **Producers and consumers**:
  - The proof-leg job runs the plant `ciCommand` (lib.mjs:92, 107-109), so it follows the change.
  - `gate-proof coverage` compares the gating step's `run` with the plants' single `ciCommand` (lib.mjs:427-441) and
    passes.
  - The ci.yml header comment (lines 27-30) and docs/ci.md:376 state the same command.
  - The commit body of 70f1c64 records the other jobs' `pnpm install` residual as #139, as T008 requires.
- **Scope**: the diff touches only ci.yml, docs/ci.md, plant.json, hygiene.test.mjs, tasks.md (T007 and T008 ticked)
  and this phase's review evidence. Nothing outside phase 2 changed.

## Constitution and lenses

- **VII (public hygiene) and docs-hygiene lens**:
  - `node scripts/check-hygiene.mjs` reports 0 findings at a47ccd0.
  - The evidence logs contain no absolute home, temporary or root path (grep at a47ccd0, after the tdd-check
    rerun).
  - The new prose in ci.yml and docs/ci.md is plain and accurate.
  - Two older live lines lag (ARCH-009, note).
- **VIII (test first)**:
  - Red commit 16599a2 changes only `scripts/hygiene/hygiene.test.mjs`.
  - The `red.sh` worktree skips that file for want of `yaml` (#63, accepted gap). So the T007 failure is shown by
    red-phase-local.log, and I reproduced it myself: in a worktree at 16599a2 the test fails with
    `AssertionError ... 'pnpm hygiene && pnpm test:scripts && pnpm test:terminology'` (missing behaviour, not a setup
    error). The same test passes at 70f1c64.
- **IX**: accepting the phase under the accepted `tdd_check` gap is the operator's call.
- **X**: every commit since base has a DCO sign-off and a conventional subject.
- **Security lens**:
  - FR-013 holds for the gate step and every plant command.
  - The gate's secrets (`HYGIENE_FORBIDDEN_NAMES`, `HYGIENE_PRIVATE_REPOS`) are now first exposed to repository code
    only through the detectors, not through a pnpm hook.
  - Job permissions (`contents: read`), `persist-credentials: false` and the action pins are unchanged.
  - The other jobs' `pnpm install` residual is #139, operator-approved at the plan gate.
- **ci-perf lens**:
  - The gate runs the same work minus one `pnpm run` wrapper, and the plant count is unchanged.
  - The proof leg runs the same 23 commands, now stopping at `node scripts/check-hygiene.mjs` on a planted finding.
  - No gate is skipped or made optional.

## Test quality

- One test was changed: `the plant descriptor names the unique label and commits no token literal`
  (hygiene.test.mjs:827), with two assertions added at lines 886-890.
- The assertions read the committed `plant.json`, so they test observable configuration.
- They are unconditional, carry the command as their failure message, and fail for the right reason at the red
  commit.
- `git diff 16599a2..HEAD -- scripts/hygiene/hygiene.test.mjs` is empty: nothing was weakened after red.
- No `skip`/`only` was added, there is no scaffold commit, and there is no exemption.
- The US4 scenario for FR-013 (spec.md:301) is covered by this test together with `gate-proof coverage`.
  The proof-leg tamper proof (P1) arrives in phase 3.

## Checks run

All on candidate a47ccd04acd8829f5e9a1e3d0ba2100cc49fec60 (node v22.24.0, pnpm 11.18.0, main checkout with
dependencies):

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (rerun, since the recorded check judged 70f1c64) | `fail`: "tests fail at HEAD (exit 1)". The `not ok` lines at HEAD and on base are identical (the three yaml-dependent tests). hygiene.test.mjs was skipped in that worktree (#63). Accepted gap. |
| `node tooling/speckit/bin/sync-check.mjs && node scripts/check-hygiene.mjs` (= `npm run hygiene`) | exit 0, 0 findings |
| `npm run test:scripts` | exit 0, 748 pass, 0 fail, 0 skipped |
| `npm run test:terminology` | exit 0 |
| `node scripts/gate-proof.mjs coverage` | `coverage ok` |
| `node --test --test-name-pattern='unique label' scripts/hygiene/hygiene.test.mjs` at 16599a2 / 70f1c64 (worktree) | 1 fail (red) / 1 pass (green) |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | ready, 0 blocking, digest above |

Not run:

- The CI workflow and the hygiene proof leg (`node scripts/gate-proof.mjs leg --gate hygiene`): CI is not reachable
  from here. The leg's own change is the command string, covered above, and its new plants are phase 3.
- No Rust code changed, so the Rust checks do not apply.

## Earlier findings

None: this is round 1 of phase 2.
