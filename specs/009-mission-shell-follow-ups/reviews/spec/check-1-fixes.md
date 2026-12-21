# Spec check 1 — fixes

Operator answers (operator MOES-Media, relayed by orchestrator session session_01PdRUzLLMTUsYhrGHpfXHck on
2026-12-21), quoted:

- S1 (a), "Stay put, announce once (Recommended)": the degraded banner body is latched for the degraded episode,
  announced once, reset on recovery; connection-presentation.md CP-1 A2 is updated too.
- S2 (a) and S3 (a), "Keep via; add a replace flag (Recommended)": keep the via hop and add a logic test that resolves
  a nested tag through the hop alone; routeChanged gains an optional second argument { replace }, with canonical,
  default and Refresh-triggered changes passing replace: true, and a host that ignores it stays correct.

S1 is SPEC-1-02, S2 is SPEC-1-03, S3 is SPEC-1-04.

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | spec.md US2 Independent Test, US2 scenario 1 (`condition` x chrome status table with expected `status` and `errorMessage`, all five conditions and `null`, each with `error` and not `error`), FR-005 |
| SPEC-1-02 | answered | spec.md US2 scenarios 3 and 4, Edge Cases, FR-006 (latch, README and `connection-presentation.md` CP-1 A2), Assumptions |
| SPEC-1-03 | answered | spec.md US3 scenario 1, FR-007 (hop kept, existing `via` entries stay, test through the hop alone) |
| SPEC-1-04 | answered | spec.md US4 scenarios 1 and 2 (per-call-site `replace` table: navigate, setRoute normalise, setClient given and defaulted, Refresh, initial mount), FR-009 |
| SPEC-1-05 | fixed | spec.md SC-001 (any exported detail type consumed by an intent command) |
| SPEC-1-06 | fixed | spec.md US5 Independent Test and scenario 2, FR-011 (`PlantStylelint.svelte.plant`, target `packages/mission-shell/src/PlantStylelint.svelte`) |
| SPEC-1-07 | fixed | spec.md US6 (Why this priority; Independent Test: docs-only review) |
| SPEC-1-08 | fixed | spec.md FR-006, Assumptions (`connection-presentation.md` updated, per S1) |
| SPEC-1-09 | fixed | spec.md SC-003 (file named, review check) |
| SPEC-1-10 | disputed: the header names the branch the work is done on (`claude/w1-design-c-shell`, the current worktree); rebasing onto `origin/main` is a branch decision for the orchestrator or operator, not spec content | spec.md header (unchanged) |

Interpretation to confirm at the next check: within one degraded episode, a change between `service-missing` and
`contract-mismatch` changes the banner as today; only the with-data or without-data choice is latched (spec.md Edge
Cases). `checklists/requirements.md` does not exist for this feature, so there was none to update.
