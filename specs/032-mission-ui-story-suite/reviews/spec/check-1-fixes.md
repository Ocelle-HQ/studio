# Fixes for spec check 1

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | answered: operator R1 = option b (2026-12-30, relayed by the orchestrator); FR-012 states the rule with attribution; US5 scenario 5 is a concrete Given/When/Then for source-only mission-ui and mission-shell phases ("browser projects not selected", with the reason), scenario 6 covers source plus test; SC-003 names those cases; FR-014 describes the rule instead of an "expected state" | spec.md Context, US5 Independent Test and scenarios 5-6, FR-012, FR-014, SC-003 |
| SPEC-1-02 | answered: operator option a (2026-12-30, relayed by the orchestrator); new FR-018 extends spec 014 FR-018's relative-module base rule to mission-ui `unit`, mission-ui `perf` and mission-shell `unit` with the same conditions (svelte-check TS2307 for mission-shell `unit` files under 014's svelte-check conditions); FR-017 condition 1 names node/contract, every vitest project and svelte-check TS2307; new US8 and US7 scenario 5 give acceptance scenarios; SC-003 and SC-006 list a fixture per accepted and refused case | spec.md FR-001, FR-017, FR-018, US7 scenario 5, US8, SC-003, SC-006 |
| SPEC-1-03 | fixed: the real-tree run is evidence recorded once at this mission's base commit, with the commit named; the standing test is the absent-bare-package fixture | spec.md US4 Independent Test and scenario 1, FR-006, SC-002 |
| SPEC-1-04 | fixed: SC-004 states the pass condition first (measured, recorded per FR-013, any figure over a budget reported at the phase gate), then the budgets as targets | spec.md SC-004 |
| SPEC-1-05 | fixed: the example is `scripts/hygiene/*.test.mjs`, a path that is not a shared input | spec.md US5 scenario 3 |
| SPEC-1-06 | fixed: chose the check's second option, consistent with spec 014 FR-010: no CPU-contention isolation is required; a load-induced `perf` failure is handled only by the operator's phase accept gate | spec.md Edge Cases (perf under load), FR-009 |
