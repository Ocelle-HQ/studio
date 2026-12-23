---
check: 2
verdict: issues
input_digest: sha256:bba8842c4d9c3e946a3225181dec8f590bec4cbb1e8196b47a81a32d7eea4a4b
---

# Spec check 2

Read: `spec.md`, `checklists/requirements.md`, `.specify/memory/constitution.md`, `reviews/spec/check-1.md` and
`reviews/spec/check-1-fixes.md`. No `[NEEDS CLARIFICATION]` markers remain. No conflict with the constitution was
found: the Rust side of the contract is now in scope (FR-005a, FR-020), so principle III holds without an exception.

Earlier checks: SPEC-1-01 (answered: serialization-only structs and a round-trip test in the existing core crate),
SPEC-1-02, SPEC-1-03, SPEC-1-04, SPEC-1-05, SPEC-1-06 and SPEC-1-08 are resolved as the fix note says; each cited
change is present in `spec.md`. The notes SPEC-1-07, SPEC-1-09 and SPEC-1-10 were left to the plan and are carried
below where they still apply.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | blocking | spec.md US3 Independent Test (line 136), US3 scenario 3 (lines 151-152), FR-017 (lines 276-277) against US3 scenario 4 (lines 153-155) and FR-019 (lines 279-281) | FR-017 and US3 scenario 3 require the corpus to contain no feature directory, feature name or document body copied from `specs/`, `ops/` or `triage/`, and the Independent Test says "Search the corpus and find none of Studio's own feature names or paths". Showing that with a test that could fail means some tooling reads the raw trees and compares them with this repository's trees. US3 scenario 4 says "only the hygiene gate scans them, as plain text" and FR-019 names the hygiene gate's plain-text scan as "the only exception". So either FR-017 is checked by a scan the spec forbids, or it is checked by nobody and cannot fail. The planner cannot tell which to build. | Choose one and state it: (a) widen the FR-019 exception to a named plain-text no-copy check (or a hygiene-gate rule) that compares the corpus with `specs/`, `ops/` and `triage/` without reading it as Spec Kit content; or (b) state that FR-017 is verified by review of the provenance record and the corpus, not by a test, and drop "Search the corpus" from the Independent Test. |
| SPEC-2-02 | note | spec.md Edge Cases "Large documents" (lines 179-180); FR-002 document content (line 206); Key Entities "Document" (lines 299-301); US3 scenario 5 (lines 158-164); Assumptions "Truncation size" (lines 351-352) | Truncation with a marker and the original size appears only as an edge case and in Key Entities. No FR requires the truncation marker and original size in the document-content resource, no acceptance scenario shows it, and no fixture situation in US3 scenario 5 contains a document large enough to be truncated, so nothing in this mission exercises that part of the schema. The constant itself is still vague ("a typical `tasks.md`"), as SPEC-1-10 noted. | Add the truncation marker and original size to FR-002's document content, and either a fixture or example with a truncated document or a schema example that shows it. The plan states the constant and its basis. |
| SPEC-2-03 | note | spec.md US2 scenario 2 (lines 96-101); FR-002 change stream (line 209); FR-012 (lines 250-251); Edge Cases "Change stream gaps" (lines 181-182); FR-013 (line 257) | Carried from SPEC-1-07: the reset event is required by the schema but no scenario has the stub emit it, so its behaviour is exercised by no test; numbering across a reset, whether a consumer re-reads on a detected gap by itself, and how the stub advances its scripted sequence without timers are still unstated. | The plan defines gap handling and numbering across a reset, includes a reset in the stub's scripted sequence, and drives the sequence by an explicit step from the test. |
| SPEC-2-04 | note | spec.md FR-002 project (lines 202-203); Edge Cases "Project kind" (lines 189-190) | Carried from SPEC-1-09: the project kind still has no stated value set, and it is not said whether it is shared with the Mission Status side that 020 and #84 build on. | The plan states the kind's values and whether they are shared. |
| SPEC-2-05 | note | spec.md SC-005 (lines 328-330) | SC-005 can only be shown by a person re-running `specify init` and the slash commands with an agent; no automated test can fail on it. It is checkable, but not under the gate set. | The plan names how SC-005 is verified (for example a recorded reproduction run by the maintainer) rather than leaving it to a test. |
| SPEC-2-06 | note | spec.md SC-003 (lines 324-325) against FR-011 (lines 248-249) and US2 scenario 3 (lines 102-103) | FR-011 and US2 scenario 3 cover a new change-event kind as well as a new resource, but SC-003 seeds only a resource mutation. | Seed both mutations (2 of 2), or say the event-kind case is covered by the FR-011 test alone. |
| SPEC-2-07 | note | spec.md FR-005a (line 230), US1 scenario 7 (lines 72-74) | "equivalent JSON" is not defined (key order, number formatting, an explicit `null` against an omitted optional field). FR-005 forbids mixing optional and nullable, which limits the cases, but the round-trip test still needs a stated comparison. | The plan defines equivalence (for example deep equality of parsed values, with no omitted-versus-null difference allowed). |
| SPEC-2-08 | note | spec.md Success Criteria (lines 331-334) | SC-007 is listed before SC-006. | Reorder or renumber. |

## Operator questions

None.
