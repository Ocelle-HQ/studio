---
check: 2
verdict: clean
input_digest: sha256:c02c26c51ed559dba641d691f5f93529b05a32012b9c3e6c50534a5005edfc48
---

# Spec check 2

Earlier checks: every finding of check 1 is resolved as `check-1-fixes.md` says.

- SPEC-1-01 (blocking): fixed. The US2 scenario 1 table crosses all five `CONNECTION_CONDITIONS` and `null` with chrome
  status `error` and not `error`. Its expected values match the rule in `src/ui/MissionShell.svelte` (lines 103-105):
  only `service-missing` and `contract-mismatch` turn an `error` status into `ready` and clear `errorMessage`. The
  Independent Test is now a logic test on `chromeOf` output, not rendered output.
- SPEC-1-02, -03, -04 (operator): answered with the quoted operator decisions (S1 (a), S2 (a), S3 (a)), and no
  `[NEEDS CLARIFICATION]` is left. The US4 table covers every `safeRouteChanged` call site in
  `src/controller/shell-controller.ts`: `navigate` (line 481), `applyHostRoute` / `setRoute` (491), `setClient`
  with and without a route (669), Refresh (686) and initial mount (742).
- SPEC-1-05 to -09 (notes): fixed as listed.
- SPEC-1-10 (note): disputed in the fix note. The header names the worktree branch the work is done on. The dispute
  is accepted, and choosing the base branch stays with the orchestrator or operator.

The fix note asks to confirm one interpretation: a change between the two degraded conditions changes the banner
as it does today, and only the with-data or without-data choice is latched (spec.md Edge Cases). This is consistent
with the operator's S1 answer, which latches the body choice made by data presence. A change of condition is a
different message, not a navigation. Confirmed; no finding.

No conflict with the constitution was found. No `contracts/` type or Rust struct changes (III). The `sk-*` names
stay until the #6 rename PR (VI). FR-013 requires test-first (VIII). The work stays inside the shell's client-port
boundary (I, II).

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | note | spec.md US4 scenario 1 table, row "Refresh on `artifacts` or `ops`" ("When it fires: Refresh completes"), scenario 2 ("When it completes") | Today `refresh()` calls `safeRouteChanged` synchronously, right after `explicitRefresh` (`shell-controller.ts` line 686). It does not wait for the reload to finish. "Refresh completes" could be read as "after the data reload finishes", and a plan could then move the call later, a behaviour change no requirement asks for. | Phrase the row as "when `refresh()` is called (as today)", or state in the plan that the call's timing is unchanged. |
