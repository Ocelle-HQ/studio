# Squad round 1: fixes 2

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-SECURITY-1-003 | fixed | plan.md P2 (lens string: "no other adapter reads Spec Kit files; checking that a .specify/ or .kittify/ marker exists is not reading state, and any adapter may do it", per D3 (ii); paragraph after it states the clause never narrows the Spec Kitty route), G8 unchanged (asserts the new string); spec.md US4 scenario 3; data-model.md lens row |

Verify 1's notes, applied:

- PLAN-RUST-HOST-1-001 note: spec.md FR-009 now says the FR-006 scoping sentence is the operator's own text (D7,
  option b1); only the "What this replaces" paragraph and the version line remain orchestrator drafts for approval.
- PLAN-CORRECTNESS-1-004 note: quickstart.md step 2's hand check reads the sentence from a quoted here-document, so
  backticks and apostrophes in the D8 text stay literal.

The operator's D7 and D8 sentences are unchanged.
