# Squad round 1: fixes 2

Unresolved rows of `verify-1.md`.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-SECURITY-1-005 | decided: (b) | spec.md § Words "Gate rows rule" (one rule: the row goes to the `approvals.md` of the feature the gate concerns, on that feature's own branch while it is unmerged, otherwise as the first commit of the short branch; squash-record gate: the landed feature, first commit of the squash branch; scorecard gate: the feature `/ocelle-run` is running, on its own branch before the scorecard branch is cut), FR-030 (scorecard branch touches only the two files), FR-032 (squash branch touches only the landing record and the landed feature's `approvals.md`); research.md R8, R9; contracts/landing-record.md custody; contracts/scorecard-cli.md committing; data-model.md landing record `squash`, snapshot; quickstart.md § 7; plan.md phase 7 (scope-check cases: `squash` limited to the current feature's two files, `scorecard` refuses any `approvals.md`; skill edits) |
