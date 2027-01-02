# Squad round 1: fixes 1

The 50 confirmed findings of `refute.md`, with the operator's Decision for each fork. A duplicate is resolved through the
finding it duplicates. The refuted finding PLAN-DOCS-HYGIENE-1-005 changes nothing. Nothing is disputed.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-ARCHITECTURE-1-001 | decided: (b) | plan.md D17, decision 4 with the file table, Constitution row VIII, Complexity Tracking, phase 1; research.md R2 (probe table); contracts/story-suite.md |
| PLAN-ARCHITECTURE-1-002 | fixed | plan.md D17, phase 1; contracts/story-suite.md (what selects the suite, effect on other missions); research.md R2 |
| PLAN-ARCHITECTURE-1-003 | fixed | contracts/ci-gate.md (tokens are assertion messages, local leg before phase 6 ends); plan.md D10 |
| PLAN-ARCHITECTURE-1-004 | fixed | plan.md D18, decision 5, file table (`classes.json`, the lens command with its two copies, tests, agent files), phase 1 |
| PLAN-ARCHITECTURE-1-005 | fixed | plan.md D5 (`[data-exact]`); research.md R6 (eslint row) |
| PLAN-ARCHITECTURE-1-006 | fixed | plan.md D5 (two plants), Source Code, phase 2; research.md R6 (cost about 12 s) |
| PLAN-ARCHITECTURE-1-008 | fixed | plan.md § Phases (what the scaffold commit holds) |
| PLAN-ARCHITECTURE-1-009 | fixed | plan.md Structure Decision "Docs", Source Code (`docs/ci.md`) |
| PLAN-CORRECTNESS-1-001 | fixed | data-model.md Session (`Snapshot`), "What is compared"; plan.md D2, D4 |
| PLAN-CORRECTNESS-1-002 | fixed | data-model.md answer table (column "For", row 7) and the notes below it |
| PLAN-CORRECTNESS-1-003 | fixed | data-model.md `Snapshot.project`, "What is compared"; plan.md D4; story `form-project-became-public` |
| PLAN-CORRECTNESS-1-008 | fixed | data-model.md `QuestionSummary` |
| PLAN-FRESH-1-001 | fixed | data-model.md "When a settled result stops deciding"; contracts/intents.md host duty 7 |
| PLAN-FRESH-1-002 | fixed | data-model.md content `gone`, row 8; contracts/intents.md host duty 5 |
| PLAN-FRESH-1-003 | fixed | data-model.md § Order; plan.md D3; contracts/intents.md host duty 1 |
| PLAN-FRESH-1-004 | fixed | data-model.md "An item that gets a newer version", `Refusal.next`, rows 5 and 6; contracts/intents.md host duty 6 |
| PLAN-FRESH-1-006 | fixed | data-model.md "What a refusal adds" (first row, with the actions that rows 9 to 15 allow); story `waiting-no-proof` |
| PLAN-FRESH-1-008 | fixed | plan.md D5 "Shortening" |
| PLAN-FRONTEND-1-007 | decided: (a) | plan.md D6 "Kinds of work and files", D12; spec.md "Differences from the mockups" (behaviour and gap); data-model.md focus table |
| PLAN-FRONTEND-1-009 | fixed | plan.md D2 (`step(session, event, { status, view })`) |
| PLAN-LIT-1-001 | fixed | plan.md D5 "Copying"; research.md R4 |
| PLAN-LIT-1-002 | fixed | plan.md D5 "Direction"; research.md R4; story `fixture-right-to-left-hidden-first` |
| PLAN-LIT-1-005 | fixed | data-model.md `Answer.yes`; plan.md D13; research.md R6 |
| PLAN-LIT-1-006 | fixed | plan.md D6 "Form fields"; data-model.md § Drafts; story `form-carriage-return` |
| PLAN-LIT-1-007 | fixed | plan.md D5 "Tiles". Added to the remedy: in a tile the visible mark has brackets too. With brackets only in `label`, axe reports `label-content-name-mismatch` (research.md R4) |
| PLAN-LIT-1-009 | fixed | contracts/intents.md (only `studio-` events are the contract) |
| PLAN-A11Y-1-001 | fixed | data-model.md "Where the focus goes when nothing closes"; plan.md D16 |
| PLAN-A11Y-1-002 | fixed | plan.md D16 "Closing", D6 (keyed `repeat`, one dialog); data-model.md closing table |
| PLAN-A11Y-1-003 | fixed | plan.md D15; research.md R4 |
| PLAN-A11Y-1-006 | fixed | plan.md D7 "axe"; research.md R4 |
| PLAN-A11Y-1-007 | decided: (a) | spec.md FR-028, SC-006, Edge Cases; plan.md D7 "320 × 256 pixels", phase 6; research.md R4, R7 |
| PLAN-CI-PERF-1-002 | fixed | plan.md Structure Decision, phase 6; quickstart.md "What must not have changed" |
| PLAN-CI-PERF-1-003 | fixed | plan.md Performance Goals, D10 "Time", Risks; contracts/ci-gate.md |
| PLAN-CI-PERF-1-004 | fixed | contracts/manifest-check.md; plan.md D8 |
| PLAN-CI-PERF-1-006 | fixed | plan.md D10, Source Code |
| PLAN-DOCS-HYGIENE-1-001 | fixed | plan.md Source Code (`README.md`, `docs/development-workflow.md`), Structure Decision "Docs", phase 6 |
| PLAN-DOCS-HYGIENE-1-002 | fixed | plan.md D5, decision 3, Source Code, Complexity Tracking (E-47) |
| PLAN-DOCS-HYGIENE-1-003 | fixed | spec.md § Context. The commit was fetched without an account on 2026-12-30, and the two versions were compared |
| PLAN-DOCS-HYGIENE-1-004 | fixed | plan.md D12, Source Code (`docs/design/rules/README.md`) |
| PLAN-DOCS-HYGIENE-1-006 | fixed | plan.md D11 |
| PLAN-SECURITY-1-001 | fixed | plan.md D5 "Direction"; research.md R4 (order, neighbour and copying probed); stories `fixture-direction-override`, `fixture-stray-isolate-end` |
| PLAN-SECURITY-1-002 | fixed | data-model.md "What a refusal adds" |
| PLAN-SECURITY-1-003 | decided: (a) | spec.md FR-013, FR-022, US1-3, US4-4, US5-10, Key Entities, Assumptions; contracts/intents.md (`shown`, host duty 4); data-model.md § Order; plan.md D2 |
| PLAN-SECURITY-1-004 | decided: (b) | plan.md decision 1, D10, Complexity Tracking; contracts/ci-gate.md; research.md R5, R7; quickstart.md |
| PLAN-SECURITY-1-005 | fixed | data-model.md § Hidden characters. The probe found 13 visible `Cf` signs, more than the four the finding names; all are listed |
| PLAN-VISUAL-1-001 | fixed | plan.md D7 "Steps", "Every story" |
| PLAN-VISUAL-1-002 | fixed | plan.md D7 "Measuring"; research.md R4 |
| PLAN-VISUAL-1-003 | fixed | plan.md D6 (column counts), D7 "Layout"; contracts/ci-gate.md. The tracks are written out, because the data-driven gate refuses `repeat(3, …)` |
| PLAN-VISUAL-1-004 | fixed | contracts/story-catalogue.md (101 rows); plan.md D7 "Catalogue" |
| PLAN-VISUAL-1-005 | fixed | plan.md D11 "End of this exception", Complexity Tracking, Source Code (`docs/ci.md`) |

## Changed parts of the approved spec

The operator is asked to approve the spec again.

| Part | Change | Because of |
|---|---|---|
| FR-013 | "Approve" and "Give it to public projects" (in the public-projects modal) also carry the state that was shown | PLAN-SECURITY-1-003 (a) |
| FR-022 | The save carries it too | PLAN-SECURITY-1-003 (a) |
| FR-028 | 320 × 256 pixels for the mosaic, the longest modal and the form | PLAN-A11Y-1-007 (a) |
| SC-006 | The same size, and every action reachable with Tab | PLAN-A11Y-1-007 (a) |
| US1-3, US4-4, US5-10, Key Entities "Intent", Assumptions (password) | Follow FR-013 and FR-022; the host sends nothing if it already has a different state | PLAN-SECURITY-1-003 (a) |
| Edge Cases | One line for 320 × 256 pixels | PLAN-A11Y-1-007 (a) |
| Differences from the mockups | Kinds of work as tags to switch on and off; the missing multiple choice as a gap | PLAN-FRONTEND-1-007 (a) |
| Context | A link with the full commit, and how it differs from the one in #190. No requirement changes | PLAN-DOCS-HYGIENE-1-003 |

## Also changed

- The plan has six phases instead of five. The story flow judges a red commit with the tooling that is already committed,
  so its new suite must land in a phase before the first browser test. The refutation says "phase 1" for it; the package
  now starts in phase 2, and every later phase number is one higher than in the findings.
