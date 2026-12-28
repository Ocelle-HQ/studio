# Squad round 1: fixes 3

This note covers the plan and design edits made after verify-2 (e631fbf), so that a verify-3 pass can judge the current
artifacts. None of these edits reopens a finding of squad round 1: no lens finding, refute decision or verify-1/verify-2
row is changed, and the resolutions in fixes-1.md and fixes-2.md stand as written.

Each operator decision below was relayed by the orchestrator on 2026-12-21.

| Commit | Source | Resolution | Where |
|--------|--------|------------|-------|
| 0f58e68 | analysis round 1 (report 1627a2c) | I1 (the story tooling does not run the mission-shell suites): decided: (a), operator decision that mission 014 (triage 014, branch `claude/tooling-story-test-suites`) lands first. I2–I5 and C1 of that report: fixed | plan.md row VII, row VIII, Risks "Story tooling dependency", Complexity Tracking; research.md; quickstart.md; tasks.md T000, red evidence note, Format notes, T010, T036 |
| 0bbc54b | analysis round 2 (report 2bc88bb) | I1 (how `main` is merged in before Phase 1): decided: (a), operator decision to merge `main` before Phase 1, run by the lane orchestrator outside any delegated step; the landing fold starts at phase 1's `base.sha` or a later remap commit. I2–I5: fixed | plan.md row VIII, Risks "Merge of main before Phase 1"; research.md R1, R5; tasks.md T000, T010, T013, Phase 1 independent test, Dependencies |
| this commit | analysis round 3 (report 4305ba3) | I2: fixed, each "analysis I1" citation names its report commit (1627a2c for the story tooling, 2bc88bb for the merge of `main`). I3: fixed, "op 014" is now mission 014 (triage 014, decision mission, class `governance-security`, branch `claude/tooling-story-test-suites`); T000 checks the exit-1 rule against mission 014's spec. U1: fixed, the landing-fold base (phase 1's `base.sha` or a later remap commit) must also appear in the PR body and the run summary, since `/ocelle-land` does not read plan.md. I1 (medium, records gap at the tasks gate): not an artifact edit; left to the operator at the tasks gate | plan.md row VIII, Post-design re-check, Risks "Story tooling dependency" and "Merge of main before Phase 1", Complexity Tracking; tasks.md Organization, red evidence note, Prerequisite heading, T000, Dependencies, Implementation strategy step 5 |

research.md, data-model.md, contracts/ and quickstart.md hold no "op 014" or "analysis I1" text, so this commit does
not change them.
