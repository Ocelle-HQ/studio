---
triage: 027
issues: [164]
decision: mission
class: governance-security
areas: [security, ci-perf]
target: "hygiene-proof-leg-cost"
in_scope: [164]
out_of_scope: [150]
semver: none
spec_prompt: "Mission per triage 027 for #164: cut the per-plant cost of the Gate: proof (hygiene) leg (scripts/gate-proof.mjs leg --gate hygiene, gates/plants/hygiene/plant.json, 27 plants run one after another, each with the full ciCommand) without weakening the proof; first measure in CI where the time goes per plant (clean run, each planted run, and which plants reach pnpm test:scripts past the && chain), then choose a design that keeps every plant refused by the hygiene gate with its expectFailPattern, keeps the clean run passing the exact ci.yml command, keeps coverage binding plant ciCommand to ci.yml, drops no plant and does not raise the 10-minute job timeout; test-first, with before and after CI timings recorded."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-28T15:09:26Z
---
# Triage 027: The hygiene proof leg repeats test:scripts per plant

## Issues read

- **#164** "ci-perf: hygiene proof leg repeats test:scripts per plant". The text comes from the operator brief and a
  later correction from the orchestrator. This session cannot reach `gh`/`gh api`, so comments, labels, parent,
  sub-issues and linked pull requests were not read. Summary:
  - CI's `Gate: proof (hygiene)` job runs `node scripts/gate-proof.mjs leg --gate hygiene` (job timeout 10 min)
    over 27 planted cases. According to the issue, each planted run repeats the full `test:scripts` suite.
  - Leg durations: about 205 s on main before #162 and about 336 s after it (main's latest run is 52231039747 on
    dee076e). On PR #150 (mission 014): job 161727040198 at a1dd3c7 took about 9.5 min, job 161746573234 at 1e62c37
    took 365002 ms, and job 161806339634 at 4c6e631 logged
    `gate-proof: hygiene proven (clean 0, planted 1, 589387 ms)`. The operator brief says that run hit the 10-minute
    job timeout. The log line shows the leg itself finished, so setup plus the leg ran into the limit. PR #150 grows
    `test:scripts` to 1381 tests.
  - Goal: cut the per-plant cost without weakening the proof. Every plant must still show that the hygiene gate
    refuses it, and the clean run must still pass. Measure in CI before and after.
  - Constraints: do not fix it by raising the job timeout, do not drop plants, keep CI lean.
- Read while triaging: `.specify/memory/constitution.md` (IX "Quality and security standards are not relaxed without
  explicit operator approval"; X "checks are never skipped or disabled"; quality gates: "every gate job ... each
  proven by its plant"; the governance tooling's tests "run inside the hygiene gate");
  `tooling/speckit/governance/classes.json`; `scripts/gate-proof.mjs`; `scripts/gate-proof/lib.mjs` (`loadPlants`,
  `runLeg`, `coverageProblems`); `gates/plants/hygiene/plant.json`; `.github/workflows/ci.yml` (`hygiene` job,
  `proof-leg` matrix); `package.json` (`test:scripts`); `scripts/check-hygiene.mjs` (exit code); triage records 015,
  022 and 026; `git show dee076e --stat`.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| `scripts/gate-proof/lib.mjs` `runLeg` | tooling | fix site | Runs the clean run, then each of the 27 plants one after another, each with the gate's full `ciCommand` (`sync-check.mjs && check-hygiene.mjs && pnpm test:scripts && pnpm test:terminology`). |
| `loadPlants` (lib.mjs:99) | tooling | constraint | Refuses a plant that sets its own `command`: "the proof runs ciCommand, exactly as CI does". Any design that runs less than the full command for a plant changes this invariant. |
| `coverageProblems` (lib.mjs:363) | tooling | constraint | Binds each plant's `ciCommand` to the `run:` of the gate step in `ci.yml`. It must stay green and keep its meaning. |
| `gates/plants/hygiene/plant.json` | config | fix site | 27 plants. Most are refused by `sync-check.mjs` or `check-hygiene.mjs`. At least `plant-hygiene-node-test` and `plant-caret-pin` (which only `scripts/hygiene/hygiene.test.mjs` names) need `test:scripts` to be refused. |
| #162 (dee076e, mission 022) | merged PR | cause (growth) | Raised the hygiene plants from 23 to 27 and added tests. The leg went from about 205 s to about 336 s. |
| #150 (mission 014) | open PR | evidence, conflict risk | Grows `test:scripts` to 1381 tests and changes `tooling/speckit`. Its runs show the leg at 365 s to 589 s. It may land during this work, and the work must be measured again on top of it. Not folded: mission 014 has a different purpose. |
| triage 015 | triage | context | Guard that every `*.test.mjs` in the `test:scripts` directory entry points is imported. A design that splits or filters `test:scripts` must keep that guard meaningful. |
| `ci.yml` `hygiene` job (timeout 5) | CI | neighbour | Runs the same command once. Not the subject here, but it grows with `test:scripts` too. |

## Decision and class

**Decision: `mission`, class `governance-security`, areas `[security, ci-perf]`, semver `none`.**

- `classes.json` puts CI security and "anything that decides what may merge" under `governance-security`. The proof
  leg is a required check (`all` needs `proof-leg`), and the fix changes how the harness proves that the hygiene gate
  refuses each plant. The profile also routes changes to tooling, CI and hygiene to this class.
- The design question is open. Each candidate trades proof strength against cost differently, and some of them
  change the `loadPlants` invariant above:
  (a) run plants in parallel in isolated worktrees, with the full command unchanged;
  (b) record per plant which stage of the `&&` chain refuses it and assert that, while still running the full
      command for plants that only the tests refuse (this needs a harness change and a new plant field);
  (c) group plants that are refused by the detectors into fewer planted runs, while keeping each plant's own
      refusal visible (this risks masking one plant with another);
  (d) make `test:scripts` itself cheaper (for example by running files concurrently), which helps both the `hygiene`
      job and the leg.
  The operator's constraints (no timeout raise, no dropped plants, the proof not weakened) mean the spec must choose
  between these options and the operator must approve the choice.
- The premise needs measuring first. `check-hygiene.mjs` exits non-zero on a finding, and `&&` short-circuits, so
  plants that the detectors refuse should never reach `test:scripts`. Yet the four plants #162 added (all refused by
  `check-hygiene.mjs`) added about 131 s, roughly 33 s each. Either the detectors are slow, the clean run grew, or
  the issue's diagnosis is incomplete. The fix depends on which, so this is not one bounded change with a known
  shape.

Nothing here is architectural in the FR-018 sense: no responsibility crosses the screen, shell, host or core
boundary, no dependency direction between units changes, and no `contracts/` file is touched.

Routing (`review-plan.mjs plan governance-security --areas security,ci-perf`): spec check, squad round 1
(correctness, security, fresh, ci-perf, architecture), refute, analysis, Andy post-task review, implement with
`tdd-check.sh`, Andy phase review, phase review (security, ci-perf), landing review and Andy landing review. That is
at least 15 agent calls for one phase, plus 3 for each extra phase. TDD is required.

Areas: `security` (the proof of a required gate, and the invariant that the proof runs what CI runs), `ci-perf` (job
duration and timeout headroom). Semver `none`: CI and flow tooling only.

**Lighter alternative for the operator:** `op`, class `bounded-op`, areas `[security, ci-perf]`, but only if the
operator names the design up front (for example option (a), with the full command unchanged per plant). That removes
the open design question and leaves the `loadPlants` invariant alone. The measurement step would still come first
inside the op.

## Scope

In scope (#164):

- Measurement in CI before the change: the clean run, each planted run, and the stage of the `&&` chain that refuses
  each plant. The fragment or the job log may carry per-plant timings, as long as the hygiene scan of the proof
  record stays green.
- One design (see above) in `scripts/gate-proof/lib.mjs` and/or `scripts/gate-proof.mjs`, with
  `gates/plants/hygiene/plant.json` and `.github/workflows/ci.yml` only as needed. The proof keeps these properties:
  every one of the 27 plants is refused with its `expectFailPattern`; the clean run passes the exact `ci.yml`
  command; no plant token appears in the clean output; `coverage` still binds plant `ciCommand` to `ci.yml`;
  restore leaves the worktree clean.
- Tests first in `scripts/gate-proof/gate-proof.test.mjs`. The proof must still fail when a plant is not refused,
  when a token is missing from the planted output, and when the clean run fails, whatever the new execution shape.
- Measurement in CI after the change, recorded on main's head and, if it has landed, on top of #150.
- `docs/ci.md` where it describes the proof leg.

Out of scope: raising any job timeout; removing, merging away or making dormant any hygiene plant; changing what
the hygiene gate detects; the proof legs of other gates (they may reuse the harness change, but they are not tuned
here); mission 014's (#150) content.

## Risks and open questions

- **Q1 (spec, operator): which design?** See options (a) to (d). Recommended: measure first. Then prefer (a) or
  (d), which keep "the proof runs ciCommand exactly as CI does" intact. Choose (b) or (c) only with explicit
  operator approval, because they narrow what a planted run executes (constitution IX: standards are not relaxed
  without explicit operator approval).
- **Q2: is the diagnosis right?** The `&&` chain should stop detector-refused plants before `test:scripts`. The
  measurement must show where the 336 s to 589 s actually goes before a design is chosen.
- **Risk: weakened proof.** Parallel or grouped runs can hide one plant behind another, or share state between
  plants (untracked files, edits to `hygiene.test.mjs`). The tests and the security lens must cover isolation.
- **Risk: runner resources.** Parallel runs on `ubuntu-24.04` share CPU and memory. Lean CI means no larger runner
  and no extra job fan-out without a reason.
- **Risk: moving target.** #150 may land mid-work, grow `test:scripts` and change `tooling/speckit`. Rebase, then
  measure again.
- Not verified: #164's comments, labels and links, and PR #150's branch (GitHub cannot be reached from this
  session). The CI figures are as relayed by the orchestrator. Record 025 is reserved by another lane.
