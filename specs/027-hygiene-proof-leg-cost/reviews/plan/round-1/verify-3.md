---
verify: 3
input_digest: sha256:7af54d828df920216e958ba374f784c4afe04b708fb24797cc11d2f530b8bb3a
---

# Squad round 1: verify 3

Re-verified at ce59fbe7 (the artifacts changed after verify 2: research.md § R2 gained the L2 acceptance and SC-002
records, and ce59fbe7 brought plan.md § D3 and contracts/leg-cli.md § Exit status in line with the phase 2 round 2
operator round, reviews/phase-2/round-2.md OP-01 and OP-02). The traced runner is now `/bin/bash -c <ciCommand>`, a
fixed path, with the run's environment (`PATH` included) unchanged for the command, and the leg probes `/bin/bash`
once before the pool starts and refuses below bash 4.1 or with no usable `/bin/bash`, a refusal the contract now
lists. This narrows how bash is found without changing any decision below: research.md § R4's BASH_ENV delivery
needs `BASH_XTRACEFD` (bash 4.1), which the probe now guarantees, and the refusal comes before any run, so a traced
planted run still never records a null stage. The research.md § R2 additions record CI runs and leave no row's
claim true again.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-ARCHITECTURE-1-001 | resolved | plan.md § D3 (now `/bin/bash -c`, version-probed before the pool) and research.md § R4 still deliver PS4 and BASH_XTRACEFD through the harness-written `BASH_ENV` file (`export -n PS4 BASH_XTRACEFD`, `unset BASH_ENV`, `set -x`), and strip inherited `PS4`, `BASH_XTRACEFD` and `BASH_ENV` (data-model.md § Trace environment file). A planted run with no traced stage fails, naming the plant (data-model.md § Run record; contracts/leg-cli.md § Exit status). D9 keeps the hostile-env, nested `set -x` and root tests and adds trace-file cleanup. |
| PLAN-ARCHITECTURE-1-002 | resolved | Option (b) holds: `--deadline-ms` has no default (data-model.md § Leg options). CI passes 480000 for hygiene only and `''` for every other gate (plan.md § D5, § D6; contracts/leg-cli.md § CI). FR-007 and § Edge Cases scope it. D9 tests the ci.yml bound and that a leg without `--deadline-ms` arms no deadline. Amended SC-001 (at most 480 s) quotes this same hygiene deadline, consistently. |
| PLAN-ARCHITECTURE-1-003 | resolved | plan.md § D7 types both run shapes (`matched`, `startMs`, `worker` included; all required; additionalProperties false) and `jobs` (1 to 32, required), matching data-model.md § Run record and § Proof fragment. § Source Code names the schema change, and D9 has the assemble accept/refuse tests. |
| PLAN-ARCHITECTURE-1-004 | resolved | Option (b) holds: `STAGE_TRACED_GATES = new Set(['hygiene'])` (plan.md § D3). The `/bin/bash` probe and its refusal apply to a traced gate only (contracts/leg-cli.md § Exit status). Other gates keep `sh -c` with `refusingStage: null`. `prepare`, generators and the offline install keep `sh`. A failed `prepare` records `"prepare"` (data-model.md, contract log line). D9 states what the default `--jobs 1` path test asserts (same plants, `plant.json` order, in place, same exits and matches). Complexity Tracking records F1. |
| PLAN-ARCHITECTURE-1-005 | resolved | plan.md § D1 states that the clean run runs concurrently with the first N-1 plants and why it stays blind. research.md § R3 records the git-ignored-path property. D9 phase 2 keeps the marker-ordered filesystem-walking fixture. |
| PLAN-CI-PERF-1-001 | resolved | Option (a): research.md § R2 has the CPU budget and floors, plus the T013 pool-mix measurement (N = 3, 4, 5). plan.md § Summary makes no headroom claim. D8 states the trigger and now records that it fired on the post-#150 CI figures (341 571 ms, 327 506 ms) and the operator's decision (option A: SC-001 amended, the 300 s goal moved to #179/#180). The scope stays as decided: no CPU reduction in this feature. Spec, plan § Performance Goals, D11, quickstart step 9 and research § R2 agree, and the earlier 300 s mentions in research.md are marked as history. |
| PLAN-CI-PERF-1-002 | resolved | `startMs` and `worker` are in data-model.md § Run record, plan.md § D7 and the contract log lines, along with the summary line showing the sum of run ms beside the leg duration. The contract and data-model.md state that pooled `ms` is contended wall time and that per-run comparisons use `--jobs 1` figures. |
| PLAN-CI-PERF-1-005 | resolved | plan.md § D1, data-model.md § Leg options and research.md § R2 state that N counts the clean run and that the queue is in `plant.json` order, with the reason. research.md § R2 records the measured choice: N = 4 had the lowest leg wall time (191 428 ms vs 208 067 and 215 636). |
| PLAN-CORRECTNESS-1-004 | resolved | plan.md § D11 names the base CI run (or 336 385 ms, run 52222116959) as Before and labels the phase 1 head "serial breakdown on the new harness". The landing order covers the post-#150 CI re-measurement or the SPEC-2-01 follow-up. quickstart steps 0, 8 and 9 match, and step 9 now quotes the amended SC-001. |
| PLAN-CORRECTNESS-1-006 | resolved | contracts/leg-cli.md says "up to the first three words" and gives one example per hygiene stage. |
| PLAN-FRESH-1-003 | resolved | Option (b) holds: the clean run runs in the checkout, concurrent with the pool (plan.md § D1, § Summary). research.md § R2 records the full-ciCommand worktree probe at 084cb92, and Complexity Tracking records the decision. |
| PLAN-FRESH-1-005 | resolved | plan.md § D9 requires that deadline fixtures never end on their own (`sleep 600`), that tests assert outcomes only, that fixtures which must finish get no deadline, and that no test asserts a wall-clock bound. § Technical Context and research.md § R5 repeat the rule. |
| PLAN-SECURITY-1-001 | resolved | Option (a): plan.md § D10 has the phase 1 coverage rule for `defaults.run` (`shell`, `working-directory`) and `container:`. D3, research.md § R4 and § R8 record that coverage enforces the premise. D9 has the red test, and quickstart step 5 checks it. |
| PLAN-SECURITY-1-003 | resolved | `runs` and `jobs` are required (plan.md § D7, data-model.md § Proof fragment). The leg and `assemble` validate them against `loadPlants`, with the problem texts now listed in contracts/leg-cli.md § Exit status. D9 has the missing, duplicated and unknown tests. No "older records stay valid" reasoning remains: data-model.md says that no older record must stay valid. |
| PLAN-SECURITY-1-004 | resolved | plan.md § D1, data-model.md § Pool worktree and research.md § R3 use `mkdtempSync(join(root, 'proof-output', 'worktrees', 'gp-pool-'))`, registered for `cleanupWorktrees`. No PID-named base remains. |
| PLAN-SECURITY-1-005 | resolved | quickstart.md steps 2 and 3 and research.md use `proof-output/frag1` and `proof-output/frag4`. A grep for home, temporary or user absolute paths in the design artifacts finds none. |
