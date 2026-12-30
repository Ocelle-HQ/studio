---
check: 3
verdict: clean
input_digest: sha256:8f70ce33d4718520d752e7a313d3a484f4378e88b3a6e14c0abd82a2ebe6962b
---

# Spec check 3

"Owner interface" and "access docs" are the two Kiblet files at the commits the spec names; both were read again. The
two blocking findings of check 2 are resolved as the fix note says, and its seven notes are worked in. The counts in
SC-001 to SC-003 (20 cells, 40 edge cases, 23 decision points) are correct. No conflict with the constitution, no
contradiction between the answered decisions and no open question for the operator was found. The checks for view
states, themes, narrow width and rendered output do not apply to governance text.

All rows are notes. "Reading" in the last column means: the point is not in the list "Readings to confirm at the gate"
of `check-2-fixes.md` and belongs there. The 17 readings in that list agree with the spec.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | note | spec.md Terms, "Checked certificate"; FR-013 | The certificate must be made "for exactly the name or number in the entered address". Read literally, this refuses a wildcard certificate, such as one for `*.example.com` at `kiblet.example.com`, which a normal HTTPS check accepts. The result is clear and strict, but the cost for a server with such a certificate is not named. | Reading: say that a wildcard certificate is refused, or that the normal name check of HTTPS counts. |
| SPEC-3-02 | note | spec.md FR-013; FR-019; D9 | It is not said how long a chosen certificate file counts. FR-013 already refuses that the page removes it, so a disconnect or a change of address and back, both started in the page, must not drop it. Open is the restart of Studio: is the choice remembered, or does the person choose again? It is also only implied by FR-010 ("until the person chooses the new file") that Studio keeps the certificate as it was when chosen, and does not read a file that was replaced later at the same place. | Reading: the choice stays with its address after a disconnect, a change of address and a restart, until the person changes it outside the page; a file replaced on disk does not count until it is chosen again. |
| SPEC-3-03 | note | spec.md FR-006; FR-011; D5; D7 | D5 speaks of a lost answer and FR-006 adds a 503. D7 and FR-011 speak of no answer and a failed certificate check. Kiblet can also answer a disconnect with 500 or 503, and the 503 says that a change may be stored all the same (owner interface, `endSignIn`, `StorageFailed`). Then the end is not confirmed, and FR-011 has no rule for it. FR-006 does not name a 500 either. | Say "if Kiblet does not confirm it" in both places. Reading: a 500 or 503 is treated like a lost answer, for a write and for a disconnect. |
| SPEC-3-04 | note | spec.md FR-023; Key Entities, "Decision record" | FR-023 protects "decisions, tables and requirements". The definitions under Terms are not named, but "Checked certificate", "Write", "Yes" and "Studio app" decide what T1 and T2 mean. A later edit of a definition could loosen the rule and still follow FR-023. | Name the whole record, or add Terms and the settled text. The correction of reading 7 is then only a wording: "it changes only ..." already covers the whole record. |
| SPEC-3-05 | note | spec.md FR-009, last items | For a written version the password window shows the exact content that is sent, so every field. For a stored version it shows "the whole text that the write is about" and where the rule applies. It is open whether the reason, the priority, the source and the links are shown too. Kiblet reports hidden characters also in the reason, the source, the paths and the links (owner interface, `Version.hiddenCharacters`). | Name the fields, the same for both cases. Reading 13 says only "the whole text of the rule or question". |
| SPEC-3-06 | note | spec.md table, "Give the password again"; FR-009; D20 | The table allows a fresh proof without a yes that needs it. FR-009 then asks for the address and the certificate rule only. Harmful code in the page could so open the window without an item, and the typed password would start the 10 minutes in which it can approve (D4). | Say that a fresh proof is asked for only when a yes needs it, so the window always shows the item. Reading if added. |
| SPEC-3-07 | note | spec.md FR-013; Edge Cases, "The address contains a user name, a password or a secret" | Studio cannot tell whether a part of a path is a secret, so "contains a secret" cannot be tested in general. | Name the parts that are refused: user name, password, query and fragment. A path is allowed (FR-010). |
