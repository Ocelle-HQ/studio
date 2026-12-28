---
triage: 028
issues: [179, 180]
decision: mission
class: governance-security
areas: [security, ci-perf]
target: "hygiene-leg-cpu"
in_scope: [179, 180]
out_of_scope: []
semver: none
spec_prompt: "Mission per triage 028 for #179 and #180, on PR #178's pooled hygiene leg as baseline (start after #178 lands on main): phase 1 (#179) cuts the user+sys CPU of scripts/check-hygiene.mjs and its rule helpers with findings (set, text, printed order) and exit status identical for every tree and every CLI mode, proven by an equivalence check over the clean tree and every hygiene plant against the baseline scanner plus a control with one rule disabled that makes it fail; phase 2 (#180) re-measures test:scripts per file at the phase 1 head and shortens its critical path by regrouping the slowest test files or sharing their expensive setup, with the same test names and assertions (name diff plus a control that deletes one test); no hygiene rule, plant, test assertion, ci.yml job, matrix entry or timeout changes, no new dependency, no skipped or removed test and no new hygiene or supply-chain exception; test-first, CPU and CI leg time before and after recorded."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-28T22:54:45Z
---
# Triage 028: Cut the CPU of the pooled hygiene proof leg (check-hygiene scan, test:scripts critical path)

## Issues read

- **#179** "ci-perf: make check-hygiene.mjs faster with byte-identical findings". The text comes from the operator
  brief (the issue body, fetched read-only by the orchestrator). Comments, labels, parent, sub-issues and linked pull
  requests were not read in this session. Summary:
  - The `Gate: proof (hygiene)` leg runs the hygiene `ciCommand` on the clean tree and once per plant (29 plants at
    b9883493). 27 plants are refused by `scripts/check-hygiene.mjs`, so the scan runs about 28 times per leg.
  - PR #178 (mission 027, #164) pools the planted runs over 4 worktrees. The CI leg went from about 592 s to 341.6 s
    (job 162068801653). The leg is CPU-bound: a scan takes 17-40 s under contention in CI, against about 7 s alone.
  - Asked for: identical findings and exit status for any tree; measurably less CPU per clean-tree run (proposed:
    at least 40 % less user+sys on 4 vCPU, triage or operator sets the number); `ciCommand` unchanged; coverage still
    passes; no new runtime dependency. Candidate approaches (fewer regex passes, path/extension pre-filters, no
    repeated decoding, worker threads) are proposals only.
  - Acceptance: an equivalence test over the clean tree and every plant, with a control (one rule disabled) that makes
    it fail; the pooled leg proven; CPU before/after recorded; CI leg time from two runs before and after.
- **#180** "ci-perf: shorten the test:scripts critical path (split the slowest test files)". Same source and limits.
  Summary:
  - `test:scripts` runs twice in the leg (the clean run and `plant-hygiene-node-test`), about 280 s each in CI after
    #178 (clean run 281.9 s). They set the leg's critical path; the leg's floor is max(longest run, total CPU / 4).
  - Evidence cited (027 research R1, measured alone): `architecture-gates.test.mjs` 37.1 s,
    `architecture-evidence.test.mjs` 18.9 s, `scripts/hygiene` 7.8 s, `route-implementer.test.mjs` 7.8 s,
    `profile-scorecard.test.mjs` 7.4 s; total about 46 s alone.
  - Asked for: the same test cases (names and assertions) still run; only their grouping into files changes, or
    expensive setup is shared; the slowest file's wall time alone drops (proposed: architecture-gates under about
    15 s); `ciCommand` unchanged; no new dependency; no change to `node --test` concurrency.
  - Open decision in the issue: whether the target is per file, `test:scripts` wall time or the CI leg. The issue
    proposes the CI leg at 300 s or less together with #179, the original #164 SC-001 goal.
- **Operator note**: decide one mission, two missions or an op, and the sequencing; both use PR #178's pooled leg as
  baseline. Hard constraints: check-hygiene findings and exit status identical for every tree; no hygiene rule,
  plant, test assertion, ci.yml job, matrix entry or timeout changes; no new dependencies; no weakened gate, skipped
  or removed test, or new hygiene or supply-chain exception entry.
- Read while triaging: `.specify/memory/constitution.md` (IX "Quality and security standards are not relaxed without
  explicit operator approval"; "checks are never skipped or disabled to get a green run"; changes to governance and
  gates go through a governance-security pull request); `tooling/speckit/governance/classes.json`;
  `specs/027-hygiene-proof-leg-cost/research.md` (R1, R2, R6) and `triage/027-hygiene-proof-leg-cost.md` on the PR
  #178 branch; `package.json` (`test:scripts`, `test:story-flow`); `gates/plants/hygiene/plant.json`;
  `scripts/check-hygiene.mjs` (CLI modes); `scripts/gate-proof/lib.mjs` (`hygieneScan`);
  `tooling/speckit/bin/sync-check.mjs` (`TEST_LISTS`); `.github/workflows/ci.yml` (hygiene job, checkout);
  triage records 026 and 027.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #164, PR #178 (mission 027, branch `claude/op-027-proof-leg-time-r2`, head b9883493) | mission | prerequisite, baseline | Introduces the pooled leg (N = 4), per-run records and the hygiene deadline both issues measure against. Not on main yet. Its plan D8 and operator decision PLAN-CI-PERF-1-001 (a) left exactly these two changes out and amended SC-001 from 300 s to 480 s; this mission carries the 300 s goal. |
| 027 research R2 (pooled legs) | research | evidence | Locally the pooled leg (225 s at eb34b9d, 29 plants) sits within about 10-40 s of its CPU floor (700-740 CPU-s over 4 vCPU). Regrouping test files alone cannot move a CPU-bound leg much; CPU must drop. |
| 027 research R1 vs R2 serial breakdown | research | stale evidence | #180's per-file times were taken at dee076e, before #150 (58a9e14). After #150 one `test:scripts` run takes about 120-130 s alone (1399-1416 tests), not 46 s, so the slowest files today are not known. |
| triage 027 | triage | precedent | Same class and areas for a change to the same merge gate's proof leg. |
| `plant-hygiene-node-test` (`gates/plants/hygiene/plant.json`) | plant | constraint (#180) | Overlays `scripts/hygiene/hygiene.test.mjs` with `find: "test('token shapes with bodies are flagged', () => {"`. That anchor must stay in that file, or the plant breaks; plants must not change. |
| security-age plant on `package.json` | plant | constraint (#180) | Its overlay anchors on the `"storybook"` script line, not on `test:scripts`, so editing the `test:scripts` list leaves it intact. The spec must still check every plant's anchor after the change. |
| `hygieneScan` (`scripts/gate-proof/lib.mjs`) | tooling | constraint (#179) | Calls `check-hygiene.mjs --scan-dir <dir> --record <file>...`. Equivalence must cover every CLI mode (`--root`, `--list-allowed`, `--storybook-static`, `--scan-dir`, `--record`, `--stories-index`), not only the default scan. |
| `TEST_LISTS` (`tooling/speckit/bin/sync-check.mjs`) | tooling | constraint (#180) | Every tracked test file must be named in `test:scripts` or `test:story-flow`; new split files must be listed in `package.json`. Test files are not copied to `.specify/`, so no sync copy changes. |
| `.github/workflows/ci.yml` hygiene job | CI | constraint (#179) | `actions/checkout` sets no `fetch-depth`, so the job has no history. An equivalence test that reads the baseline scanner from git cannot run there. |

## Decision and class

**Decision: one `mission`, class `governance-security`, areas `[security, ci-perf]`, semver `none`, two phases:
phase 1 #179, then phase 2 #180.**

Why a mission and not an op:

- `classes.json` defines `governance-security` as a change to "the flow (tooling/speckit ...), ... hygiene rules ...
  or anything that decides what may merge". #179 rewrites the hygiene gate's scanner (`scripts/check-hygiene.mjs`,
  `scripts/hygiene/rules.mjs`). #180 reorganises the governance tooling's tests (`tooling/speckit/test/`) that run
  inside that gate. Both classes of op (`bounded-op`, `bug-fix`) are below the class floor this sets, and triage 027
  routed the same gate's proof leg the same way.
- Design questions are open (below): where the equivalence oracle runs and what it compares against, the CPU target,
  and the target for #180. That rules out an op.

Why one mission and not two:

- The two issues split one goal. #180's own open decision proposes a joint target (CI leg at 300 s or less together
  with #179), and 027 R2 shows the leg sits at its CPU floor. Only a joint measurement on one head can show whether
  the goal is met.
- They touch disjoint files (#179: `scripts/check-hygiene.mjs`, `scripts/hygiene/`; #180: `tooling/speckit/test/`,
  `package.json` `test:scripts`). As two phases of one mission, each gets its own implement, tdd-check, Andy review
  and phase review. That is 18 agent calls instead of about 30 for two missions, with the same lenses on each change.

Sequencing:

1. **Start after PR #178 lands on main.** Both baselines are #178's pooled leg, and #178 is not on main yet.
2. **Phase 1: #179 first.** Its outcome is deterministic and has a strict oracle (identical findings). It cuts about
   27 to 28 scans of CPU per leg, which also shortens the two `test:scripts` runs because they contend for the same
   4 vCPU. It does not depend on any test churn.
3. **Phase 2: #180 second, re-measured at the phase 1 head.** #180's per-file figures predate #150, so the phase first
   measures `test:scripts` per file alone and in the pooled mix at the phase 1 head, then sets the split. Regrouping
   alone does not lower CPU, so shared setup counts as much as splitting. This also keeps phase 1's new tests (which
   run inside `test:scripts`) in phase 2's baseline.

Not architectural (FR-018): no responsibility moves across the screen, shell, host or core boundary, no dependency
direction between units changes, and no `contracts/` file is touched.

Routing (`review-plan.mjs plan governance-security --areas security,ci-perf`): spec check, squad round 1
(correctness, security, fresh, ci-perf, architecture), refute, analysis after tasks, Andy post-task review, then per
phase implement (`tdd-check.sh`), Andy phase review and phase review (security, ci-perf), landing review and Andy
landing review. That is at least 15 agent calls for one phase plus 3 for the second, so 18 at minimum. TDD is
required.

Areas: `security` (the hygiene gate's code and the governance tests decide what may merge), `ci-perf` (the change
exists for the proof leg's wall time and must not let a skipped or weaker check count as success). Semver `none`:
CI and flow tooling only, no product or published surface.

**Alternative for the operator:** two missions, the same class and areas. #179 first, triaged by this record. #180
is triaged again after #179 lands, with fresh per-file figures. This lets #179 land sooner, at the cost of about 12
more agent calls and two CI measurements of a target they share.

## Scope

In scope:

- **#179, phase 1.** The performance of `scripts/check-hygiene.mjs` and its rule helpers under `scripts/hygiene/`.
  - Findings (same set, same text, same printed order) and exit status are identical to the baseline for every tree
    and every CLI mode.
  - A findings-equivalence check over the clean tree and every hygiene plant applied to a temporary checkout, against
    the baseline scanner. A control with one rule disabled makes the check fail.
  - CPU (user+sys, `/usr/bin/time`, clean tree, same machine) before and after.
- **#180, phase 2.** Shorten the `test:scripts` critical path.
  - Re-measure per-file wall times at the phase 1 head.
  - Regroup the slowest test files or share their expensive setup, and update the `package.json` `test:scripts` list
    so `sync-check.mjs` stays green.
  - The same test names and assertions: a name diff from `--test-reporter=spec` before and after, with a control that
    deletes one test and makes the comparison fail.
- **Both phases.** The pooled leg (`node scripts/gate-proof.mjs leg --gate hygiene --jobs 4`) is proven locally after
  each phase, and `node scripts/gate-proof.mjs coverage` passes. The CI leg time is recorded before and after from
  two CI runs.

Out of scope (the operator's hard constraints, which the spec carries as requirements):

- any change to a hygiene rule or finding, a plant, a test assertion, a ci.yml job, matrix entry or timeout, or the
  `ciCommand`;
- new dependencies; a new hygiene or supply-chain exception entry; a skipped, removed or weakened test or gate;
- `node --test` concurrency flags (#180 excludes them; any proposal is a separate operator decision);
- the gate-proof harness and the pool (mission 027).

## Risks and open questions

- **Q1 (spec, operator): the targets.** Proposed:
  - #179: at least 40 % less user+sys CPU for one clean-tree scan on 4 vCPU (the issue's number).
  - #180: the slowest test file's wall time, set after the phase 2 re-measurement. The issue's 15 s for
    architecture-gates predates #150.
  - Mission success: the CI `Gate: proof (hygiene)` leg at 300 s or less in two CI runs (#164's original SC-001).
    Fallback if the floor does not allow it: a recorded improvement against #178's 341.6 s, with the operator
    deciding whether the goal is met.
  The operator decides.
- **Q2 (plan): where the equivalence oracle runs.** A full equivalence over the clean tree plus 29 plants runs about
  60 scans (about 400 CPU-s at today's cost). Put inside `test:scripts`, it would lengthen the very leg this mission
  shortens. CI also checks out without history, so it cannot read a baseline scanner from git. `sync-check.mjs`
  requires every `*.test.mjs` to be listed in `test:scripts` or `test:story-flow`, and no ci.yml job may change.
  Options:
  - (a) A committed equivalence script (not a `*.test.mjs`), run as phase evidence against the baseline revision,
    plus cheap fixture-level equivalence tests in `test:scripts`.
  - (b) A frozen copy of the baseline scanner in fixtures. This adds a second copy of the gate's rules that must
    never drift.
  - (c) A `test:story-flow`-style list that CI does not run.
  Recommended: (a). The plan decides with the security and ci-perf lenses.
- **Q3 (plan): worker threads.** They lower a scan's wall time alone but not its CPU. In a pooled leg already at its
  CPU floor they add contention. Recommended: measure #179's success in user+sys CPU, not wall time, so worker
  threads do not count toward it.
- **Risk: a silently weaker scanner.** Path or extension pre-filters and merged regexes can drop a finding that no
  plant exercises. Equivalence over the plants alone does not prove equivalence for every tree. The spec should add
  targeted fixtures for each pre-filter boundary (binary and latin1 files, extension edge cases, files without an
  extension), and the security lens reviews them.
- **Risk: plant anchors (#180).** `plant-hygiene-node-test` anchors on a test in `scripts/hygiene/hygiene.test.mjs`.
  A split that moves that test breaks the plant, and plants must not change. Phase 2 should leave
  `scripts/hygiene/hygiene.test.mjs` intact, or at least keep that anchor in place.
- **Risk: splitting raises CPU.** Each new test file is another `node` process with its own module load and fixture
  setup. More files can lengthen a CPU-bound leg. Phase 2 records the pooled-leg CPU as well as per-file wall times.
- **Risk: concurrent work on `tooling/speckit/test/`.** 027 R6 named the risk of conflicts with other speckit tooling
  work. Phase 2 checks open branches touching those files when it starts.
- **Risk: CI noise.** Two CI runs per side may not separate a small gain from runner variance. The spec records the
  runner and the job IDs.
- Not verified: the comments, labels and links of #179 and #180, and whether PR #178 lands unchanged. Only the
  orchestrator's issue copies were read.
