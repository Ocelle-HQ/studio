# Squad round 1: fixes 1

Confirmed findings of `refute.md`, with the operator's Decision for each fork. Duplicates are resolved through the
finding they duplicate.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-001 | fixed | research.md R8 (fold-history keeps and remaps start.sha); contracts/landing-record.md "History folds"; plan.md phase 7 (`fold-history.sh`, `fold-history.test.mjs`), Source tree; spec.md FR-032 |
| PLAN-CORRECTNESS-1-002 | fixed | research.md R9 (`filter=all`); contracts/scorecard-cli.md refresh (call and two-runs fixture) |
| PLAN-CORRECTNESS-1-003 | fixed | research.md R9 (pre-fold SHAs from history-map.txt, keyed by queried SHA); contracts/scorecard-cli.md refresh; data-model.md snapshot |
| PLAN-CORRECTNESS-1-004 | decided: (a) | spec.md FR-017, US7 s17; research.md R10 (`Lens` column); data-model.md review round, phase measurement; contracts/scorecard-cli.md; plan.md phase 7 |
| PLAN-CORRECTNESS-1-005 | decided: (a) | spec.md FR-015, US6 s3; research.md R7; plan.md phase 6 |
| PLAN-CORRECTNESS-1-006 | decided: (a) | spec.md FR-003, Key Entities; research.md R1, R3 (`root-files.json`); data-model.md; contracts/routing-config.md; plan.md Summary, Structure Decision, Complexity Tracking, phase 1 |
| PLAN-CORRECTNESS-1-007 | decided: (b) | spec.md FR-012, US4 s7; research.md R5 (any-of group `["frontend","lit","svelte"]`; the replace-with-both variant rejected because it gives mission-ui phases `svelte`); data-model.md; plan.md phase 5 |
| PLAN-CORRECTNESS-1-008 | fixed | spec.md FR-024, FR-030, US7 s12; research.md R12 (package.json scripts CI runs; fixture tests allowed); plan.md Technical Context Testing |
| PLAN-CORRECTNESS-1-009 | decided: (a) | spec.md FR-030; research.md R11; contracts/scorecard-cli.md inputs |
| PLAN-CORRECTNESS-1-010 | fixed | spec.md § Words "Phase commit range", "Landing bucket", US7 s15 (SPEC-3-01, SPEC-3-02) |
| PLAN-CORRECTNESS-1-011 | fixed | spec.md FR-012; research.md R5 (lens text = `frontend`'s text + additions, test); data-model.md; plan.md phase 5 |
| PLAN-CORRECTNESS-1-012 | fixed | research.md R7 (check 10 over fixed set united with routing implementers; file/entry consistency); contracts/routing-config.md; plan.md phase 3; quickstart.md § 6 |
| PLAN-CORRECTNESS-1-013 | fixed | contracts/landing-record.md range rule; research.md R8; spec.md § Words "Landing bucket" |
| PLAN-DOCS-HYGIENE-1-001 | decided: (c) | No record changed (operator: triage 011 allows the operator id in flow records under specs/, ops/, triage/). plan.md § Known dependency, Constitution Check row VII; quickstart.md § 1 |
| PLAN-DOCS-HYGIENE-1-002 | fixed | spec.md FR-015; plan.md phase 5 (`triage-tara.md`, `speckit.squad.lens.md`, squad extension bump and re-render), phase 6 (`docs/development-workflow.md` lists) |
| PLAN-DOCS-HYGIENE-1-003 | fixed | spec.md US1 priority, Assumptions (no "wave 1", no "lane W1-B"; F-2 stated as the operator's decision); plan.md Scale/Scope, Fork decisions F-2 |
| PLAN-DOCS-HYGIENE-1-004 | fixed | spec.md US6 s2 (both phrases); plan.md phase 6 |
| PLAN-FRESH-1-004 | fixed | spec.md FR-016, US7 intro, US7 s16; data-model.md `red_first_failed`; contracts/scorecard-cli.md |
| PLAN-FRESH-1-005 | decided: (a) | spec.md FR-016, US7 s1; contracts/scorecard-cli.md (fold-dependent label); data-model.md scorecard |
| PLAN-FRESH-1-009 | decided: (a) | research.md R2 (`!` exclusions), R5 (`frontend` = `packages/**` minus two); spec.md FR-012, US4 s8; data-model.md; plan.md phases 1, 5; quickstart.md § 5 |
| PLAN-FRESH-1-010 | fixed | contracts/routing-config.md validity 1-7 and root-files validity; research.md R3, R4; data-model.md; plan.md phase 2 (refusal fixture per rule) |
| PLAN-FRESH-1-011 | fixed | spec.md FR-027, US6 s2; contracts/route-cli.md custody; research.md R13; plan.md phase 6 (`/ocelle-land` rule 4) |
| PLAN-FRESH-1-012 | fixed | research.md R12 (hygiene gate, package.json `hygiene`/`test:scripts`, guard-commit.sh, installed copies; plant in package.json `hygiene`); spec.md FR-024 |
| PLAN-FRESH-1-014 | fixed | research.md R5 (`stack_lenses` names only, patterns from `area_paths`, test); data-model.md |
| PLAN-SECURITY-1-001 | decided: (a) | spec.md FR-027, US1 s8, SC-001; research.md R13; contracts/route-cli.md; data-model.md; plan.md phase 2 (`scope-check.sh` anchor, `scope-check.test.mjs`, `route.json` naming `reviewer-renata`), phase 6 (`/ocelle-run` commits it alone) |
| PLAN-SECURITY-1-002 | decided: (a) | spec.md FR-013, US4 s6; research.md R5 (union with `git diff --name-only <base.sha>..HEAD`); plan.md phase 5; quickstart.md § 5 |
| PLAN-SECURITY-1-003 | fixed | spec.md US7 s12, FR-024, FR-030; research.md R12 (hygiene scan covers scorecard, planted sandbox path); plan.md Constitution Check VII |
| PLAN-SECURITY-1-004 | fixed | research.md R9, R13; contracts/scorecard-cli.md (`--method GET`, execFile argv, query-string paging, `scorecard.repository`, SHA regex, stub-gh argv test); contracts/landing-record.md custody; data-model.md; plan.md phase 7 |
| PLAN-SECURITY-1-005 | decided: (b) | spec.md FR-030, FR-032; research.md R8, R9 (operator gates `squash-record`, `scorecard`; scope roles `squash`, `scorecard`; squash SHA on `main`, one parent); contracts/landing-record.md, contracts/scorecard-cli.md; plan.md phase 7, Complexity Tracking |
| PLAN-SECURITY-1-006 | fixed | spec.md FR-003, US1 s11, SC-001; research.md R3; contracts/route-cli.md; plan.md phases 1, 2 |

Other inputs applied in this pass:

| Input | Resolution | Where |
|-------|------------|-------|
| SPEC-3-01 | fixed | spec.md § Words "Phase commit range" (phase N ends at and including phase N+1's base commit), US7 s15 (two-phase fixture) |
| SPEC-3-02 | fixed | spec.md § Words "Phase commit range", "Landing bucket", Edge Cases, FR-032; research.md R8 |
| SPEC-3-03 | fixed | spec.md FR-012 (narrowing applies to triage areas; `lit`/`svelte` become triage areas and plan-squad lenses); research.md R5 |
| F-1 | decided: (a) | plan.md Fork decisions, Constitution Check VI, phase 9; spec.md Assumptions |
| F-2 | decided: (a) | plan.md Fork decisions, Summary; spec.md US5 intro, Assumptions; contracts/routing-config.md |
