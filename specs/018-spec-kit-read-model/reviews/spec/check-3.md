---
check: 3
verdict: clean
input_digest: sha256:d2b901a2cf11f8d8312ac61b7818a893d12a1d04e7d7160999424bb8c4e92f0a
---

# Spec check 3

Read: `spec.md`, `checklists/requirements.md`, `.specify/memory/constitution.md`, `reviews/spec/check-1.md`,
`reviews/spec/check-1-fixes.md`, `reviews/spec/check-2.md` and `reviews/spec/check-2-fixes.md`. No
`[NEEDS CLARIFICATION]` markers remain. No conflict with the constitution was found: the Rust side of the contract
is in scope (FR-005a, FR-020), no code in this mission reads Spec Kit files (principle II), and the port and stub are
held to the no-I/O gate (FR-013, principle I).

Earlier checks: SPEC-2-01, the only blocking finding of check 2, is resolved as its fix note says. US3 Independent
Test (lines 134-137), US3 scenario 3 (lines 152-155), US3 scenario 4 (lines 156-160), FR-017 (lines 279-282) and
FR-019 (lines 284-286) now name one plain-text no-copy check that runs with the gates, names the copied file and its
source, and has a test that fails on a seeded copy, and FR-019 lists it with the hygiene gate as the only two scans
of the raw trees. The notes SPEC-2-02 to SPEC-2-08 were left to the plan. They still apply and are carried in
SPEC-3-04.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | note | spec.md US3 scenario 3 (lines 152-155), FR-017 (lines 279-282); `.claude/skills/speckit-specify/SKILL.md` lines 152-168; `specs/*/checklists/requirements.md` | "Document body copied" is not defined, and a plain-text comparison has a known false positive. Studio develops with the same pinned Spec Kit version (Assumptions "Pinned version", line 346) as the corpus. Stock `/speckit-specify` writes the quality checklist body word for word, and both `specs/018-spec-kit-read-model/checklists/requirements.md` and `specs/011-hygiene-operator-id-exception/checklists/requirements.md` contain it. The spec template headings are shared in the same way. The "feature with checklists" situation (US3 scenario 5) will therefore contain text that is also in `specs/`. A naive check would fail on the legitimate corpus. A check loose enough to pass could miss a real copy. | The plan defines "copied": for example, text that is not present in the pinned stock templates and command prompts, above a stated length. It also defines what counts as a feature name. The seeded-copy test should use a non-stock body. |
| SPEC-3-02 | note | spec.md FR-015a (lines 274-277), US3 scenario 1 (line 147) | Because FR-019 forbids reading the raw trees, nothing in this mission can test that a hand-authored JSON fixture really mirrors the tree the provenance record maps it to. The gates check only the mapping's presence and the JSON's validity against the schema. This follows from the operator's choice (check-1 fixes, Q2) and is not a defect. It does mean the correspondence is held only by review until 019's reader tests compare the two. | The plan names review as the check for FR-015a's correspondence in this mission, and records that 019's reader tests compare each JSON fixture with its tree. |
| SPEC-3-03 | note | spec.md US3 scenario 4 (lines 156-160), FR-019 (lines 284-286) | "Nothing parses them or reads them as Spec Kit content" is a negative claim that no listed test can show false. Today only review enforces it. | The plan adds a check that can fail: for example, one that fails when any file other than the hygiene gate and the no-copy check refers to the raw-tree directory. Otherwise it states that FR-019 is enforced by review. |
| SPEC-3-04 | note | Carried from check 2: SPEC-2-02 (Edge Cases "Large documents" lines 182-183, FR-002 line 209, Assumptions "Truncation size" lines 356-357); SPEC-2-03 (US2 scenario 2 lines 96-101, Edge Cases "Change stream gaps" lines 184-185); SPEC-2-04 (FR-002 project lines 205-206, Edge Cases "Project kind" lines 192-193); SPEC-2-05 (SC-005 lines 333-335); SPEC-2-06 (SC-003 lines 329-330 against FR-011 lines 251-252); SPEC-2-07 (FR-005a line 233, US1 scenario 7 lines 72-74); SPEC-2-08 (SC-007 listed before SC-006, lines 336-339) | These are unchanged since check 2 and each still applies as written there. Truncation has no FR, scenario or fixture. The reset event, numbering across a reset and the way the stub is stepped are not defined. The project kind has no value set. SC-005 is verified by hand. SC-003 seeds no change-event-kind mutation. "Equivalent JSON" is not defined. The success criteria are out of order. | The plan resolves each as check 2's Fix column says. |

## Operator questions

None.
