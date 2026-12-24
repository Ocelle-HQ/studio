# Squad round 1: fixes 3

This note covers the plan and design edits made after verify-2 (0aa1d04) and the plan gate (e543169), so that a
verify-3 pass can judge the current artifacts. None of these edits reopens a finding of squad round 1: no lens
finding, refute decision or verify-1/verify-2 row is changed, and the resolutions in fixes-1.md and fixes-2.md stand
as written.

Each operator decision below was relayed by the orchestrator on 2026-12-21.

| Commit | Source | Resolution | Where |
|--------|--------|------------|-------|
| d760c9a | analysis round 1 (report a1ddc80) | U1 (the story tooling skips the contract test files in its fresh worktree): decided: (a), operator decision to depend on mission 014 (triage 014, branch `claude/tooling-story-test-suites`, Studio #63), which adds an offline `pnpm install` to the story worktree setup, and to merge `main` before Phase 1, run by the lane orchestrator outside any delegated step; new prerequisite T000, the landing fold starts at phase 1's `base.sha` or a later remap commit. H1 (hygiene findings): fixed, the branch depends on triage 011 landing on main and being merged in, and the hygiene tasks report the known findings by rule instead of reporting the check as clean; no record reworded. A1, I1 and L1–L4: fixed | plan.md row VII, row VIII, Post-design re-check, Risks "Hygiene dependency", "Story tooling dependency" and "Merge of main before Phase 1", Complexity Tracking; research.md; data-model.md; contracts/drift-exit-codes.md; tasks.md Organization, Format notes, T000 and the tasks named in the commit message (T001, T005, T007, T030, T037, T039, T040, T042, T045), Dependencies |
| this commit | orchestrator follow-up on analysis U1 | "op 014" is now mission 014 (triage 014, decision mission, class `governance-security`, branch `claude/tooling-story-test-suites`, Studio #63), heading "Prerequisite: story tooling (mission 014)" included. The landing-fold base (phase 1's `base.sha` or a later remap commit, named by commit) must also appear in the PR body and the run summary (`summary.sh --commit`), since `/ocelle-land` does not read plan.md | plan.md row VIII, Post-design re-check, Phases introduction, Risks "Story tooling dependency" and "Merge of main before Phase 1", Complexity Tracking; tasks.md Organization, Format notes, Prerequisite heading, T000, Dependencies |

research.md, data-model.md, contracts/ and quickstart.md hold no "op 014" text, so this commit does not change them.
