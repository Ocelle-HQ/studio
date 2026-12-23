# Spec check 1: fixes

Operator answers to SPEC-1-01 (Q1: A) and to the fixture fork (SPEC-1-02, SPEC-1-04; Q2: A) were relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-22.

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | answered | spec.md Context; US1 scenario 7; FR-005, FR-005a (new), FR-020; SC-007 (new); Assumptions "Rust names"; checklists/requirements.md Notes. Serialization-only Rust structs plus a wire-format round-trip test in the existing core crate (`kitty-core`, `studio-core` after 005); no reader, no file access, no new crate; principle III holds without an exception. |
| SPEC-1-02 | fixed | spec.md US3 intro and scenario 4; FR-015a (new); FR-019 ("at run time" dropped; the hygiene gate's plain-text scan is the only access); Key Entities "Fixture provenance". The contract-shaped JSON is authored by hand, mapped per file to its raw tree in the provenance record, validated by the schema gate; no conversion script (operator answer Q2). |
| SPEC-1-03 | fixed | spec.md US1 scenario 6; FR-003 (evidence kind for unknown content); FR-003a (new: the derivation table is normative contract content, with a test that each fixture agrees); Edge Cases "Unknown content" restated as testable; Key Entities "Evidence", "Stage derivation table"; SC-004; Assumptions "Stage set". Normative over illustrative because the fixtures are shared with 019 and constitution III treats them as one contract. |
| SPEC-1-04 | fixed | spec.md US3 intro, Independent Test, scenario 1; FR-015 (recorded hand edits allowed; record names agent, integration, command arguments, each hand edit); SC-005 restated as the same situations, not the same bytes (operator answer Q2). |
| SPEC-1-05 | fixed | spec.md SC-002 replaced by a mission-shell test that obtains every resource, the change stream, each failure and the pending state through the stub. |
| SPEC-1-06 | fixed | spec.md US2 Independent Test and scenarios 6-8; FR-012a (new); Edge Cases "Provider failures"; Key Entities "Port failure"; SC-002. |
| SPEC-1-08 | fixed | Folded into SPEC-1-06: US2 scenario 6 "unsupported version"; Edge Cases "Schema version mismatch". |
