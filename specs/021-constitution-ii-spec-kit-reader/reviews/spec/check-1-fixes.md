# Spec check 1: fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed: option D1 (b) dropped by the operator's D1 answer; FR-001, FR-007, the US1 Independent Test and SC-001 no longer mention an exception | spec.md Decision points D1; FR-001; FR-007; US1 |
| SPEC-1-02 | answered: (a) amend the text of principle II | spec.md Decision points D1 |
| SPEC-1-03 | answered: (a) only the #34 Spec Kit reader adapter | spec.md Decision points D2; US1 scenario 3; FR-001; Edge Cases |
| SPEC-1-04 | answered: (i) files plus documented `--json` verbs, read-only; (ii) a marker check is not reading state, any host adapter may do it; (iii) watching included | spec.md Decision points D3; US1 scenarios 4-5; FR-001, FR-001a; Key Entities; Edge Cases |
| SPEC-1-05 | answered: (a) boundary only; caps and symlink limits left to #34's spec | spec.md Decision points D4; FR-002; Edge Cases (symlink row) |
| SPEC-1-06 | answered: (b) fold into the pending ratification; version stays 1.0.0 | spec.md Decision points D5; FR-007; US4 scenario 2 |
| SPEC-1-07 | answered: (b) prose plus the `rust-host` lens text; recommendation cell now cites triage fork 6 (a) and says why the draft differed | spec.md Decision points D6; US4; FR-008; SC-005; Assumptions |
| SPEC-1-08 | answered: (b) principle II wording verbatim from the operator; the orchestrator drafts the surrounding edits as options for operator approval before commit. The principle II wording is recorded as D8, pending a further operator round with 2-3 draft wordings | spec.md Decision points D7, D8; FR-009; SC-003 |
| SPEC-1-09 | fixed: decision record has a date-and-relay column; FR-009 and SC-003 require date and relay in the spec and the operator's id in the flow's operator record (`approvals.md` via `record-gate.sh`), which satisfies constitution VIII without writing the id into the spec | spec.md Decision points; FR-009; SC-003 |
| SPEC-1-10 | fixed: search patterns named | spec.md US4 Independent Test; SC-004 |
| SPEC-1-11 | fixed: `npm run hygiene`, as constitution VII names it | spec.md FR-012 |
| SPEC-1-12 | disputed: the mission's working branch is `claude/gov-021-principle-ii` (the checked-out branch); `021-constitution-ii-spec-kit-reader` is the feature directory, not the branch, so the header is correct | spec.md header |
