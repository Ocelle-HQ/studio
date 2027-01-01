# Where this mission stands

Written because the work can be interrupted. Remove this file in phase 6.

- Phases 1 to 4 are approved. Phase 5 (form and questions): code complete, review rounds 1 and 2 are fixed.
- Next for phase 5, in this order: `architecture-check.sh phase-input 5`, `tdd-check.sh 5` beside a fresh architecture receipt
  (`architecture-3.json`), commit both, then review round 3 (the last of batch 1; if it still blocks, ask the operator),
  `verdict.sh 5`, `units.sh --require-phase 5`.
- Then merge main (no rebase). Known conflicts: the `test:scripts` list in `package.json` (main's list plus
  `scripts/manifest-rules.test.mjs`); the lens `lit` in `tooling/speckit/governance/classes.json` (main's lines, with
  `Lit (packages/mission-ui and packages/studio-rules):`, the same in `LIT_LENS` of `constitution-ii.test.mjs`); and, once
  mission 032 is on main, its story-runner files (`story-suites.mjs`, `story-test.sh`, `tdd-check.sh`, their tests). Run
  `test:scripts` and hygiene after it, and `tdd-check.sh` again if the runner changed.
- Then phase 6, tasks T062 to T071. Also for it: ARCH-029 (names of the modules in plan.md and in the paths of T067).
- At the end: `units.sh --require-all`, `summary.sh --commit`, the feature gate. The operator answers every gate.
- Answers of the operator to pictures are in `reviews/pictures.md`, gates in `approvals.md`.
