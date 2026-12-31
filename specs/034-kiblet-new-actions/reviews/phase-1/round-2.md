---
phase: 1
round: 2
reviewer: human:MOES-Media
verdict: changes_requested
base: 602cf609565cd7ac5c2a79bfbf4fb6d7d1e05375
head: ce69a266b580e9b872396d8bc7a7acfbd6ac9978
tdd_check: pass
lenses: [operator]
---

# Phase 1 review, round 2 (operator round at landing, more exact words)

Operator round at landing (/ocelle-land rule 9). The orchestrator wrote it at the operator's instruction. It is a decision
record, not an independent review; the fix that follows is reviewed in the next round.

After pull request 223 was opened, four more reviewers compared the addition with the exact words of Kiblet's issues. The
operator answered on 2026-12-31:

- to five points that change the approved text, asked in the session that started this mission and passed on by it:
  "Change all five";
- to the exact new text, shown in full and asked in the orchestrator session: "approve". The question named the five points
  below as OP-01 to OP-05, and that "They do not belong together" stays switched off for entries with three or more parts
  or with a group until #214 has checked what Kiblet does there.

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| OP-01 | blocking | record of 029, Addition 1: Terms, "Actions and hosts", FR-025 | Separating a proposal also undoes what the owner joined to its corrections (Kiblet issue 31). The screen did not have to show those. | The item includes them, and the screen shows them, each with its project. |
| OP-02 | blocking | D29, FR-025, K20 | "Lasting" means two different things, and Kiblet leaves some cases open. | The screen says exactly what is lasting. For an entry with three or more parts or with a group the answer is not connected until #214 has checked it. |
| OP-03 | blocking | Terms, FR-025 | A correction has two texts in Kiblet (issue 29), and "shown" was not defined. | Both texts are shown. A text in a closed section or not loaded yet does not count as shown. |
| OP-04 | blocking | FR-027 | Nothing forbade Studio to pass the private texts on. | New limit: to no agent, other program or other server; only what an allowed action needs goes to the connected Kiblet. |
| OP-05 | blocking | "Accepted risk" | The list promised a way back that may never come, and did not name three effects. | Name them all; the operator accepts them. |
| OP-06 | blocking | the addition, its copy in `spec.md`, plan P2, the lenses, the guard | Smaller corrections that do not change what is allowed: D28, T2 for a proposal, equal scan findings, parts of one project, who confirmed a match, "needs no rule" only for a joined group, the facts K18 to K20, four more examples. | The approved text, in the record and in its copy; the lenses and the guard agree with it; 22 examples. |

The approved text is the "addition" of `specs/034-kiblet-new-actions/spec.md` after the fix. With it the record has the
SHA-256 `9c48d2a84db772cdf881390f20ba34ad6185a2dddd8f2c22dc531f496a1adcf0`.
