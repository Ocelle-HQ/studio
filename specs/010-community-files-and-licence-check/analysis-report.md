---
analyzed_at: 2026-12-21T17:06:01Z
input_digest: sha256:e564a7ef9e62c77c9173809859f373dfc0036b6edb95bb9da2022d71d7261310
critical: 0
high: 0
medium: 3
low: 2
coverage: 100
---

## Specification Analysis Report

Feature `specs/010-community-files-and-licence-check` (class `governance-security`). Inputs: spec.md, plan.md,
tasks.md, research.md, data-model.md, quickstart.md and contracts/community-files.md at 4ace00f (after c3850c8, which
fixed the previous report's E1 to E4, G1, C1, T1, T2 and I1, and 73bcf00, fixes-3), plus
`.specify/memory/constitution.md`. No `before_analyze` or `after_analyze` hook is registered in
`.specify/extensions.yml`.

These are taken as accepted and are not reported again: the operator decisions on analysis E1 (mission 014 lands
first; the lane orchestrator merges main before phase 1, outside delegated steps; the landing fold starts at phase 1's
`base.sha` or a later remap commit), the triage 011 dependency, and the second merge of main after 011 being
`/ocelle-land` step 7's own merge.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| G2 | Inconsistency | MEDIUM | spec.md:L24-26, L51-52, L185-186, L225-227, L238; approvals.md (spec row at 0a11d47, recorded in 3384d07); plan.md:L5-9; `spec-status.sh` reports `"fresh": false` | c3850c8 amended the spec after its latest approval (0a11d47). PLAN-SECURITY-1-003, analysis I1, made a first-party `package.yaml` or `package.json5` always fail, in FR-001, User Story 1, Key Entities and SC-001. No gate row covers this amendment. The spec and plan both say so ("after that spec gate", "is reported to the operator"). The amendment only makes the check stricter, and data-model.md, research R1, T004 and T008 already implement it. | This is the operator's decision (constitution IX). Already known: it goes to the operator at the tasks gate. Record the answer as a gate row (`record-gate.sh`) before implementation starts. |
| F1 | Inconsistency | MEDIUM | tasks.md:L91-96 (T001), L501-505 (Dependencies); plan.md:L66 (row VIII), L152-155 (Risks "Merge of main before Phase 1"); `.specify/extensions/story/scripts/summary.sh:35-43`; `.claude/skills/ocelle-land/SKILL.md` step 7, section 3 | The lane orchestrator cannot do what the artifacts say: write the landing-fold base into "the PR body and the run summary (`summary.sh --commit`)". `summary.sh` writes the whole summary from the review records (`> "$out"`), so anything added by hand is overwritten. The PR body belongs to `/ocelle-land` section 3, and the lane does not touch the PR. `/ocelle-land` step 7 itself says to fold from "latest remap commit or PR base", so without a record it can read, the landing pass would use the PR base, which `fold-history.sh` refuses. Already known: the orchestrator settles this in gate notes, with the base in the feature gate note in approvals.md. | No plan edit (the squad verify cap is used up). Record the landing-fold base, or the rule for finding it, in the feature gate note in approvals.md as the orchestrator decided. The operator should know that tasks.md T001 and Dependencies still name the PR body and run summary, and that the gate note replaces them. |
| E5 | Underspecification | MEDIUM | tasks.md:L315-326 (T020); plan.md:L168-172 (Risks "Contributor Covenant text") | T020 fetches the Covenant 2.1 text only from `www.contributor-covenant.org`. That host is refused by the agent proxy in this session (CONNECT 403, "this session's network settings don't allow this host"). If an implementer session has the same network policy, T020 stops phase 2 midway and escalates, as written. The tasks name no second source. The stop rule is correct (never write the text from memory), but the blockage can be seen in advance. | Before phase 2, have the operator either allow the host for the implementer session or approve a second source for the same text, for example the upstream Contributor Covenant repository at a pinned commit, with its URL and sha256 recorded the same way. A gate note can settle this without changing the plan. |
| E6 | Underspecification | LOW | tasks.md:L360-366 (T024, US2 walkthrough) | T024 calls every failing walkthrough step "a defect in `CONTRIBUTING.md`" except a studio#62 cargo flake. It does not cover a failure caused by the environment, such as an install that needs network or a missing store entry. It also runs in "a fresh worktree" although the US2 test says "from clone". | When the walkthrough is recorded, a failure caused by the environment is listed as such with its output, not fixed in `CONTRIBUTING.md`. State in the evidence that a worktree was used in place of a clone. |
| T3 | Inconsistency | LOW | tasks.md:L437-440 (T029), L478-479 (T036), L171-175 (T005) | At the phase 3 red commit, the phase 1 test in `hygiene.test.mjs` (every `*.test.mjs` imported by `index.js`) also fails on `community-templates.test.mjs`, because T036 adds the import only during implementation. T029's file-by-file list of expected failures ("real files missing; every variant; the gate-text case") leaves this out. It is a real red on missing behaviour in the phase's own file, so the outcome does not change. | When the phase 3 red is recorded, list the `index.js` import failure as an expected red of `hygiene.test.mjs`. |

**Status of the previous report's findings (0a11d47):** E1, E2 and E3 are resolved in the artifacts by the mission 014
dependency, the T001 check that `story-test.sh` runs `hygiene.test.mjs` and passes on the unchanged merged base, red
evidence note (1) to (3), and the stop rules in T029. Whether this holds depends on mission 014 landing (it is still in
spec checks on `claude/tooling-story-test-suites`, and is not on main at 753b212), and T001 checks that. E4 is resolved
by T020, which names the URL and requires the sha256 and a diff review (see E5). C1 is resolved by T024. G1 is
resolved by the spec row at 0a11d47, and the later amendment is G2. T1 is resolved by T010. T2 is resolved by the plan
citing 0e8dd5b. I1 is resolved by the spec amendment, which G2 follows up.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 licence-gate-fails-non-apache | Yes | T004, T007, T008, T009, T012, T013 | `vendor/ocelle/` prefix only; `package.yaml`/`package.json5` always fail (G2) |
| FR-002 licence-plant | Yes | T005, T011, T013 | Overlay plant on `packages/mission-shell/package.json` |
| FR-003 test-first-no-network | Yes | T003, T004, T006 | `red.sh` evidence after T001 (mission 014) |
| FR-004 contributing | Yes | T021, T024 | US2 walkthrough in T024 (E6) |
| FR-005 security-md | Yes | T019, T015, T018, T023 | |
| FR-006 code-of-conduct | Yes | T020 | Source host reachability (E5) |
| FR-007 issue-and-pr-templates | Yes | T030, T031, T032, T033, T034 | |
| FR-008 readme-opening | Yes | T022 | |
| FR-009 hygiene-clean | Yes | T012, T022, T013, T024, T038 | Through the Hygiene rule |
| FR-010 no-email-test | Yes | T015, T016, T018, T023 | Strictest mode, plant on `SECURITY.md` |
| FR-011 template-test | Yes | T026, T027, T035, T036, T038 | Real-files case stays in `community-templates.test.mjs` |
| SC-001 licence-variants | Yes | T004, T013 | Includes `package.yaml` and `package.json5` |
| SC-002 community-paths-exist | Yes | T038 | Live profile is post-merge operator evidence |
| SC-003 active-gates-green | Yes | T013, T024, T038 | Hygiene red only for the findings the Hygiene rule allows until triage 011 |
| SC-004 email-and-template-variants | Yes | T015, T027 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Finding.rule` | data-model.md:L3-6 | T004, T008, T018 | Cited explicitly; `licence-field` and `email-address` consistent |
| `Finding.message` | data-model.md:L8-11 | T004, T008, T018 | Cited explicitly; one line, `\uXXXX` escaping, 40-character cut, `only package.json manifests are allowed`, value withheld for e-mail; consistent with research R1 and R3 |
| `First-party manifest` (path scope) | data-model.md:L13-21 | T004, T008 | Cited explicitly; `startsWith` on `vendor/ocelle/`; `package.yaml`/`package.json5` now match spec Key Entities |
| `Templates` (per-file shape) | data-model.md:L23-29 | T027, T030, T031, T032, T033, T035 | Cited by entity and file path; ids, `blank_issues_enabled: false` and the security route consistent with research R4 |

**Constitution Alignment Issues:** none. VII: the PR's commits stay hygiene-red on the flow records until triage 011
is merged in, but the operator merges with a squash (`/ocelle-land` section 5), and the landing pass merges main after
011 before handing off, so the commit that lands is the one checked green. VIII: red evidence comes from `red.sh` once
mission 014 is merged in, and manual evidence is never recorded as a pass. IX: the amendment after the spec gate (G2)
goes to the operator and is not settled here.

**Unmapped Tasks:** none that matter. T001, T002, T014 and T025 are flow steps. T010's `gitattributes.test.mjs` import
is a plan decision with no FR of its own.

**Metrics:**

- Total Requirements: 15 (FR-001 to FR-011, SC-001 to SC-004)
- Total Tasks: 38
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH finding. The tasks gate can go ahead. Implementation still waits for mission 014 on main and T001.
- At the tasks gate, the operator decides on the spec amendment after the gate (G2) and records it as a gate row.
- The orchestrator puts the landing-fold base in the feature gate note in approvals.md (F1). No plan or tasks edit.
- Before phase 2, settle the Covenant source (E5): allow the host for the implementer session, or approve a second
  source with URL and sha256 recorded.
- LOW items (E6, T3) are handled when the evidence is recorded. No artifact edit is needed.
