# Fixes for spec check 2

Check 2 has no `blocking` finding, so `spec-status.sh` reports `fix_allowed: false`. At the spec gate (2026-12-30) the
operator chose "amend, then re-gate": this one more fix, then spec check 3, the last under the cap of 3. The operator's
answers at that gate are applied below, together with check 2's notes.

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01 | answered: the operator confirmed R1 (SPEC-1-01) = option b and SPEC-1-02 = option a as their decisions; each is now recorded as "decided by human:MOES-Media, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck", replacing "relayed by the orchestrator" | spec.md Context, US8, FR-012, FR-017 condition 1, FR-018; checklists/requirements.md |
| (gate) shared inputs, lane 031 PLAN-ARCHITECTURE-1-001 | answered: operator option (i), 2026-12-30, decided by human:MOES-Media, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck. A browser project (mission-ui `unit`, mission-ui `perf`, mission-shell `unit`) is selected only by its own package's test files or test helpers, never by a shared input alone; a shared-input-only phase logs "browser projects not selected (shared input only)", never a silent pass; non-browser suites keep spec 014 FR-008's rule | spec.md Context, US5 Independent Test and scenarios 4, 5 and 8 (new), FR-012, FR-014, SC-003 |
| SPEC-2-02 | fixed: FR-008 maps mission-shell test files and test helpers outside `test/logic/` to `unit` and counts those helpers as test files; new US5 scenario 7 and an SC-003 case for a mission-shell helper change | spec.md FR-008, US5 Independent Test and scenario 7, SC-003 |
| SPEC-2-03 | fixed: "is mapped to `logic` or `unit` (FR-008)", and a `unit` file of a phase that does not select `unit` is logged as not selected with the reason (FR-012) | spec.md US2 scenario 2 |
| SPEC-2-04 | fixed: chose the first option; FR-013 measures the mission-shell suite with `unit` selected (whole suite, browser start, `unit`; cold and warm), and new US6 scenario 2 says so, so SC-004's mission-shell budget is measured and reported | spec.md FR-013, US6 scenario 2 |
| SPEC-2-05 | fixed: SC-006 adds a child-process-error fixture and states one fixture per refused case overall, each naming its error source, with the refused fixtures together using every error source at least once, so each tool of US7 scenario 5 has a refused fixture | spec.md SC-006 |
