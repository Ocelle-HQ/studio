# Spec check 1 fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | spec.md User Story 4 scenario 2 (`<n>` is three or more digits, plant directory matches FR-002), new scenario 3 (control test: same path with only the bare id yields no `private-repo-ref` finding); FR-009; SC-003; Input (feature directory number equals triage number) |
| SPEC-1-02 | fixed | spec.md Edge Cases (symlink); new FR-014 (committed symlink at a record path fails through the existing `symlink` rule, pinned by a test; no scanner change); Assumptions (corrected; untracked-link case stated as a local-only gap). Operator answer: option (a) |
| SPEC-1-03 | answered | spec.md Assumptions: neither `HYGIENE_FORBIDDEN_NAMES` nor `HYGIENE_PRIVATE_REPOS` contains the id (operator answer) |
| SPEC-1-04 | disputed: the current branch is `claude/op-hygiene-operator-id` (`git branch --show-current`); the header is correct and stays (operator answer) | spec.md header |
| SPEC-1-06 | fixed | spec.md Edge Cases: bare-context list marked as examples, FR-004 governs |

SPEC-1-05 is a note for the plan (extra reference forms such as `<id>:<ref>`); FR-004 already lets the plan add forms.
