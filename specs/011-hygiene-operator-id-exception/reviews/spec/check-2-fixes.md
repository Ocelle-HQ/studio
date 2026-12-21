# Spec check 2 fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01 | fixed | spec.md SC-004: zero literal occurrences of the id outside allowed record files (FR-002), naming source, tests, plants, docs, config and the pull request description; the lane's own records under allowed paths may carry the bare id (FR-001, FR-013) |
| SPEC-2-02 | fixed | spec.md FR-008 ("the existing tests that assert a single allowed entry", named by the plan) and SC-005 (the allowed edits are the single-allowed-entry assertions and the plant-descriptor list); the choice of mechanism stays with the plan |

SPEC-2-03 is a note for the plan (plant generators create their directory, decide on its removal, and the descriptor
assertions cover the new plants); the spec does not change for it.
