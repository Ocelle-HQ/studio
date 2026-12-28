# Squad round 1: fixes 3

This note covers the plan and design edits made after verify-2 (e914fee) and the plan gate (ffa4ee9), so that a
verify-3 pass can judge the current artifacts. None of these edits reopens a finding of squad round 1: no lens finding,
refute decision or verify-1/verify-2 row is changed, and the resolutions in fixes-1.md and fixes-2.md stand as written.

Each operator decision below was relayed by the orchestrator on 2026-12-21.

| Commit | Source | Resolution | Where |
|--------|--------|------------|-------|
| c3850c8 | analysis round 1 (report 0a11d47) | E1 (the story tooling cannot judge this feature's tests): decided: (a), operator decision that this feature depends on mission 014 (triage 014, branch `claude/tooling-story-test-suites`, studio#63) and that main is merged in before Phase 1, run by the lane orchestrator outside any delegated step (T001); the landing fold starts at phase 1's `base.sha` or a later remap commit. E3 follows from that decision: phase 3's real-files case stays in `community-templates.test.mjs`. G1: fixed, the spec gate was re-recorded at 3384d07 and is cited. I1: fixed, the spec was amended so first-party `package.yaml` and `package.json5` always fail (FR-001, US1 scope, Key Entities, SC-001); this carries out squad fix PLAN-SECURITY-1-003 and came after the spec gate. E2, E4, C1, T1 and T2: fixed | spec.md; plan.md row VIII, Risks "Main has moved", "Story tooling dependency", "Merge of main before Phase 1", "Contributor Covenant text"; research.md; data-model.md; tasks.md red evidence note, T001, T006, T010, T017, T020, T024, T029, Dependencies |
| this commit | analysis round 1 follow-up | "op 014" is now mission 014 (triage 014, decision mission, class `governance-security`, branch `claude/tooling-story-test-suites`, studio#63), headings included. The landing-fold base (phase 1's `base.sha`, or a later remap commit of a phase fold, named by its commit) must also appear in the PR body and the run summary (`summary.sh --commit`), since `/ocelle-land` does not read plan.md or tasks.md. The second merge of main, after triage 011 lands and before this branch lands, is `/ocelle-land` step 7's own merge of main, after the landing fold; it needs no exception, and no lane or implementer merges main a second time during the run | plan.md Technical Context, row VII, row VIII, Post-design re-check, Risks "Main has moved", "Story tooling dependency", "Merge of main before Phase 1", "Triage 011 is the remaining hygiene overlap"; research.md opening; tasks.md Organization, red evidence note, Prerequisite heading, T001, T027, Dependencies, Phase table, Implementation strategy step 0 |

spec.md, data-model.md, contracts/ and quickstart.md hold no "op 014" text, so this commit does not change them.
analysis-report.md is the record of the analysis at 0a11d47 and keeps its wording.
