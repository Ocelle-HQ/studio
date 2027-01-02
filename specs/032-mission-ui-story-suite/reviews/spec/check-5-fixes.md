# Fixes for spec check 5

Check 5 has no `blocking` finding, so `spec-status.sh` reports `fix_allowed: false`. After the analysis of 2026-12-31
(`analysis-report.md`, commit 85920b9c) the operator authorised spec check 6 and decided (decided by human:MOES-Media,
relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): C1 = defer to 031's own approved plan; spec amendments
option (i) for I13, U4 and L10; E10 = add the runner-level red tests to T017a; SPEC-5-01 stays answered (1), recorded
by the operator in the re-gate note, so US4 scenario 1, FR-006 and SC-002 are not changed for it. This pass applies
those decisions to the spec, the plan and the tasks. No task is unticked.

| ID | Resolution | Where |
|----|------------|-------|
| C1 | answered: defer to 031's own approved plan. 032 states the limit only (a mission-ui `unit` run gives usable evidence only with a warm vite cache, else `mission-ui.unit` 2 `timeout`) and names no route for 031's phase that removes the imports; route 2 (`tdd-exempt.md`) and route 1 (#216 first) are removed; #216 appears only as a filed follow-up and is a precondition of nothing | plan.md "Interface for 031" ("What 031 gets on the real tree: the limit"; the "031's route" bullet removed), D12 "Not done here", D9 known-limitation bullet, Constitution Check re-check note; tasks.md phase 3 Checkpoint, T017c, T037; spec.md Context |
| I13 | answered (option (i)): the Context gains "The limit on the real tree" and the amendment record with its list of changed requirements; US1 and US4 "Why this priority" state the limit and make no claim about how 031 meets constitution VIII (US4's "031 phase 1 relies on this classification (its runner-setup exemption)" removed) | spec.md Context (new amendment block), US1 and US4 "Why this priority"; checklists/requirements.md |
| U4 | answered (option (i)): a browser tool run ended by the FR-019 bound is recorded as "ended at the bound (`timeout`)" with the bound and its source, never as that tool's time or as a lower bound against SC-004, figures that include it marked so and every such run reported at the phase gate, as plan D9 says | spec.md FR-013, US6 scenarios 1 and 3 |
| L10 | answered (option (i)): FR-019 covers an interrupted bound: on SIGINT, SIGTERM or SIGHUP the process tree is ended the same way and the runner records the tool as 2, logged with the signal, never 0 or 1 | spec.md FR-019 |
| E10 | fixed: T017a and plan D12 "Tests" add runner-level red tests in `story-test-exit.test.mjs`: an `interrupted` status gives 2 with `cause: null` and its log line; a missing status gives 2 with its log line; non-zero `survivors` adds its log line. D12 states that the runner starts the helper from its own directory so a test can stub it | tasks.md T017a; plan.md D12 (bound helper paragraph and "Tests"), Constitution Check re-check note |
| SPEC-5-01 | answered: (1), recorded by the operator in the re-gate note; no spec change in this pass | - |
| SPEC-5-02 | fixed: by I13 | spec.md US4 "Why this priority", Context |
| SPEC-5-03 | fixed: by U4, worded as plan D9 ("never ... as a lower bound against SC-004"), not as the check's suggested "as a lower bound" | spec.md FR-013, US6 scenarios 1 and 3 |
