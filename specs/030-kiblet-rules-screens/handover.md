# Where this mission stands

Written because the work can be interrupted. Remove this file in phase 6.

- Phases 1 to 5 are approved. Phase 5 was folded; the old history is in
  `archive/claude/kiblet-rules-screens-prefold-phase-5`. Never change a committed file `reviews/phase-*/round-*.md`, also not
  one that ends in `-fixes.md`: put an addition in a new file.
- Now: phase 6, tasks T062 to T071, in the order of tasks.md.
- Main is merged after phase 6, in the landing pass, never during a run. Known conflicts: `package.json` (main's list of
  `test:scripts` plus `scripts/manifest-rules.test.mjs`), `tooling/speckit/governance/classes.json` (main's lines, with
  `Lit (packages/mission-ui and packages/studio-rules):`, the same in `LIT_LENS` of `constitution-ii.test.mjs`),
  `docs/ci.md`, `scripts/check-manifest.mjs`, `scripts/manifest-rules.mjs`, and, once mission 032 is on main, its
  story-runner files.
- At the end: `units.sh --require-all`, `summary.sh --commit`, the feature gate. The operator answers every gate.
- Answers of the operator to pictures are in `reviews/pictures.md`, gates in `approvals.md`.
