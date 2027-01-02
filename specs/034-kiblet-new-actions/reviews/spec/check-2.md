---
check: 2
verdict: clean
input_digest: sha256:dc162da607262480b2e6b25d7d550c93a1e513140b1d00ee56a05b9da4819830
---

# Spec check 2

Also read: check 1 and its fix note, triage 034, issues #211 to #214, the record of 029, the guard test, the three lenses,
and Kiblet's `openapi/owner.yaml` at `5c1dee48`. The table of #213 and the operator's answers to SPEC-1-04 and SPEC-1-08
are taken as decided; no finding reopens them.

**Check 1:** the three blocking findings (SPEC-1-01 to 03) are resolved in the text as the fix note says. The two answers
of the operator are in the text (D29; "Accepted risk"), and effects that the questions did not name are listed apart. The
eight other notes are worked in.
**Constitution:** no conflict found. Principle II can stay as it is.
**Confirmed:** all rows of #213 are present with the same acts; 7 rows and 14 examples match SC-001 and SC-002. On a copy
in memory, the record with the two edits put in and taken out again has the digest that G13 pins today, so MR-003 and
SC-003 can be tested. The guard passes today (13 of 13). `npm run hygiene` does not run the guard, so MR-005 (red first)
and MR-006 (hygiene on every commit) do not contradict each other.
**Not checked:** facts K18 to K22 against their source. Kiblet's issues were not reachable from here, and the owner
interface at `5c1dee48` has no operation for corrections. View states, narrow width, keyboard and themes do not apply: no
screen is in scope.

All rows are notes. Line numbers are those of `spec.md` of 034.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | note | Lines 65 (Terms, "Entry"), 84 (row 3), 57 (D29) | Since the fixes an entry can have a whole group as a part. The text does not say what "do not belong together" does to the corrections inside such a group. Case: a group of three from project A and one correction from project B. A reader can take the answer as "A's group and B stay apart, and the group stays", or as "all four count alone from now on", which is what separating a proposal does (K19). The act, the shown texts and what the write names are the same in both, so no permission depends on it. The sentence that D29 puts on the screen does depend on it. | Say that the answer is about the parts to each other and that a group inside stays as it is, if Kiblet issue 31 says so. If its text does not say it, write that under K20 and let #214 check it. Otherwise add it to the readings for the gate. |
| SPEC-2-02 | note | Lines 248-249 (MR-004) | The list of what the lenses name leaves out two limits of the record that a reviewer of a screen needs: every text is shown in full with hidden characters marked before these writes too (FR-025), and the screen says before separating that it is lasting (D29). The present `lit` and `svelte` text asks for the full text only "before every yes", and these writes are not a yes. Also, that text wants a confirmation for "leave out", meaning a question. Leaving a part out of an entry is another thing and sends nothing. | Add both limits to the list in MR-004, and let the new lens text say "leave out" of a question, apart from leaving a part out of an entry. |
| SPEC-2-03 | note | Lines 124 and after (Examples), 195 and after (User Story 2) | No example or scenario covers a missing confirmation (separating a proposal, "needs no rule") or a missing D29 sentence. The table and FR-025 do decide both cases, so nothing is open; only the examples do not show it. | Consider two refused examples: "needs no rule" sent with one press, and an answer "do not belong together" on a screen that does not say that it is lasting. SC-002 then counts 16. |

## Questions for the operator

None from this check. The six readings in `check-1-fixes.md` still need to be confirmed at the gate.
