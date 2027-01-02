# Fixes for spec check 1

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | answered | FR-011: operator answer B (2027-01-02, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck). Schema 0.1 stays unchanged, the reader serves no heading outline, screen #37 derives headings from the text with a pure function, and the pull request's "Refs #34" text notes that #37 covers #34's outline bullet. Checklist marker item checked. |
| SPEC-1-02 | fixed | FR-015 (the reader never emits `provider-restart` in this mission, left to #35; the subscription ends when the root is removed or unreadable, reported through the Rust API, not as a wire event); US3 scenarios 7 (subscription end) and 8 (no `provider-restart`); Edge Cases "project root disappears"; FR-022 case list. |
| SPEC-1-03 | fixed | US3 scenario 3: `documents` F only for documents other than `tasks.md`; `tasks.md` created or deleted gives exactly one `changed` event for `document` F `tasks.md` (FR-014); FR-022 case list. |
| SPEC-1-04 | fixed | US4 scenario 4: replaced "memory use stays bounded" with the per-file read cap and the capped entry counts. |
| SPEC-1-05 | fixed | FR-012 last sentence: the reader serves a schema-valid document for any content; `malformed` signals only a reader defect, reached in tests through a test seam. |
| SPEC-1-06 | fixed | FR-001: crate named with the `studio-` prefix (constitution VI). |
| SPEC-1-07 | disputed: `git branch --show-current` gives `claude/037-spec-kit-reader`, which the header already names; `.specify/feature.json` holds only `feature_directory`, not a branch. Header unchanged. | Header "Feature Branch" |
| SPEC-1-08 | fixed | FR-002: "The new dependency edge is reviewed as an architectural change"; the reviewer name is left to the plan. |
