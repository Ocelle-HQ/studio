---
analyzed_at: 2026-12-22T01:44:18Z
input_digest: sha256:1916081fd9dd498ef1ae947d4bd79c82fc52d5c9ac65545089d594ae6c8ff98f
critical: 0
high: 0
medium: 1
low: 5
coverage: 94.4
---

## Specification Analysis Report

Feature: `specs/021-constitution-ii-spec-kit-reader` (spec.md, plan.md, tasks.md, data-model.md, research.md,
quickstart.md) checked against `.specify/memory/constitution.md` 1.0.0. No `before_analyze` or `after_analyze` hooks
are registered (`.specify/extensions.yml` is absent).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | MEDIUM | spec.md:L274-276 (FR-010); tasks.md:L67-71 (Implementation strategy) | FR-010 (PR description states amendment, rationale and limits; PR labelled governance-security, as the constitution's Governance section requires) has no task ID. tasks.md only notes that the description "is written at landing". The requirement is a constitution Governance obligation, so leaving it outside the task list makes it easy to miss at landing. | Add a landing task (orchestrator) that writes the PR description from plan.md Summary and the decision record and applies the governance-security label, or name the landing step that owns it explicitly in tasks.md. |
| C2 | Coverage | LOW | spec.md:L279 (FR-012); tasks.md:L37 (T002), L46 (T006) | FR-012 requires `npm run hygiene` to pass on every commit. T005 and T007 run it, but neither the red commit (T002) nor the constitution commit (T006) runs it before committing; T007 checks T006 only after the fact, and nothing checks T002's commit. No commit hook runs hygiene (`guard-commit.sh` does not). | Add "run `npm run hygiene` before committing" to T002 and T006. |
| I1 | Inconsistency | LOW | tasks.md:L31 (phase Independent test), L47 (T007); quickstart.md:L24-25 (step 5) | The phase's Independent test says quickstart.md steps 1 to 6 pass at the phase head, but T007 runs steps 2 to 4 (plus the gates of step 6); step 5 (Edge Cases answers, SC-001) has no task and is left to the phase review, as quickstart.md says. | Either say in the Independent test that step 5 is recorded by the phase review, or add step 5 to T007. |
| I2 | Inconsistency | LOW | spec.md:L298-300 (SC-002); spec.md:L246-248 (FR-003); plan.md P1 G1 | SC-002 exempts the Spec Kitty sentence from "unchanged in meaning", while FR-003, US2 and the guard's G1 keep it word for word. Not a conflict (G1 is stricter), but SC-002 reads as if the Spec Kitty sentence may change. | Drop "the Spec Kitty sentence" from SC-002's exemption list, or note that G1 pins it unchanged. |
| I3 | Inconsistency | LOW | tasks.md:L31, L47; quickstart.md:L3, L26; plan.md Technical Context | Terminology drift in runner commands: `pnpm test:scripts` and `pnpm install` beside `npm run hygiene`. Both work, but the mix invites a reader to wonder whether they differ. | Use one package-manager form across tasks.md and quickstart.md. |
| U1 | Underspecification | LOW | tasks.md:L37 (T002); `.specify/extensions/story/scripts/red.sh` | T002 runs `red.sh 1 phase`, which exits with "run base.sh 1 first" unless `reviews/phase-1/base.sha` exists. The phase is run by hand (not through the `studio-story` workflow, which calls `base.sh`), and no task names `base.sh 1`; it is only implied through step 2 of `speckit.story.implement`. | Add "run `.specify/extensions/story/scripts/base.sh 1` before T001" to T001 or to the phase preamble. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 (reader may read, watch, call report-only `--json` verbs) | Yes | T001 (G2), T006 | D8 sentence pinned and committed |
| FR-001a (marker check, decision record) | Yes | T003 | Lens text carries the marker clause; the constitution deliberately does not (D8) |
| FR-002 (read-only, no execution) | Yes | T001 (G2), T003, T006 | |
| FR-003 (Spec Kitty rule no weaker) | Yes | T001 (G1), T003 | |
| FR-004 (principle I unchanged) | Yes | T001 (G5) | |
| FR-005 (rest of II unchanged) | Yes | T001 (G4), T007 | |
| FR-006 (D7 scoping sentence) | Yes | T001 (G3), T006 | |
| FR-007 ("What this replaces", version line) | Yes | T001 (G6, G7), T006, T007 | Version 1.0.0 checked in T007 / quickstart step 3, not pinned (by design) |
| FR-008 (citations agree; lens text; sync check) | Yes | T001 (G8), T003, T007 | |
| FR-009 (operator wording, orchestrator commits) | Yes | T006 | Operator ids in approvals.md (spec and plan gates) |
| FR-010 (PR description and label) | No | none | See C1 |
| FR-011 (no other edits) | Yes | T001 (G9), T007 | |
| FR-012 (hygiene on every commit) | Yes | T005, T007 | Partial; see C2 |
| SC-001 (edge-case answers) | Yes | T001 (G2, G3), T006 | Verification left to the phase review; see I1 |
| SC-002 (only II changed) | Yes | T001 (G4, G5, G9), T007 | |
| SC-003 (decisions recorded, verbatim text) | Yes | T001 (G2, G3), T006 | |
| SC-004 (citation search) | Yes | T007 | |
| SC-005 (hygiene and sync check) | Yes | T005, T007 | |

**Constrained-Field Coverage:**

data-model.md describes documents and entries, not typed fields with length, nullability or enum constraints. Each
entry is cited by name from the implementing task, and the stated changes agree with data-model.md.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| Principle II | data-model.md row 2 | T006 (cites data-model.md, Principle II); T001 (G1 to G4) | Consistent: D8 after the Spec Kitty sentence, D7 last |
| "What this replaces" | data-model.md row 3 | T006; T001 (G6) | Consistent |
| Version line | data-model.md row 4 | T006; T001 (G7, date only) | Consistent: version stays 1.0.0, not pinned by the guard |
| Principle I, Principle headings | data-model.md rows 1, 5 | T001 (G5, G9) | No change; pinned only |
| `rust-host` lens | data-model.md row 6 | T003 (cites data-model.md, `rust-host` lens); T001 (G8) | Consistent with plan.md P2; current lens text matches P2's stated prefix |
| `test:scripts` | data-model.md row 8 | T004 (cites data-model.md, `test:scripts`) | Consistent: green commit, not red |

**Constitution Alignment Issues:** none. The amendment of principle II goes through the Governance route (operator
wording D8, operator approval in `approvals.md`, PR labelled governance-security per FR-010). VIII is met by a
tests-only red commit (T001, T002); the implementer's stop with G2, G3, G6 and G7 red is an operator-approved deviation
(PLAN-CORRECTNESS-1-002, option b) recorded in plan.md Phasing and T005. IX: the orchestrator's constitution commit is
inside the phase review's `base..HEAD` diff, reviewed by agents that did not write it. `scope-check.sh` denies
`.specify/memory/constitution.md` to the implement role, matching T006 being orchestrator-only.

**Unmapped Tasks:** none. T002, T005 and T007 are process tasks (red commit, green commit, final checks) that serve
FR-008, FR-011, FR-012 and the SCs.

**Metrics:**

- Total Requirements: 18 (13 functional, 5 success criteria)
- Total Tasks: 7
- Coverage % (requirements with >=1 task): 94.4% (17 of 18; FR-010 uncovered)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH findings: the feature may proceed to `/speckit-implement` (phase 1 as run by hand per plan.md
  Phasing).
- Recommended before or during implementation: manually edit tasks.md to add a landing task for FR-010 (C1); add a
  hygiene run before the T002 and T006 commits (C2); name `base.sh 1` before T001 (U1).
- Optional wording fixes: align the phase Independent test with T007 or add quickstart step 5 (I1); tidy SC-002's
  exemption list (I2, a `/speckit-specify` refinement); use one package-manager form (I3).
