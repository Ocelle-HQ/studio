---
phase: 4
round: 2
reviewer: human:MOES-Media
verdict: changes_requested
base: f22923a036f44dd20b7cad41740f68922dadda10
head: ba4268d29c6eb024bbc04ca25cbe800538d6d887
tdd_check: exempt
lenses: [operator]
---

# Phase 4 review, round 2 (operator round, task change)

This is an operator round. Orchestrator session_01PdRUzLLMTUsYhrGHpfXHck wrote it at the operator's instruction, given in the
orchestrator session on 2026-12-30: R1-01 option A, plus the phase 3 docs ride-along, yes. It is a decision record, not an
independent review. The fix that follows is reviewed in the next round.

Round 1's R1-01 is a design conflict, not an implementer slip. Tasks T045 and T048 and the data model make the fake-service
locator refuse a fake that is older than any file under src/ or examples/. Cargo, though, rebuilds the fake only when one of its
own inputs changes. So editing an unrelated file leaves the full test run failing, and nothing clears it. N-02 adds that the
fake's real inputs, contracts/fixtures/* and crates/studio-stub/src/lib.rs, are never compared.

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| OP-01 | blocking | tasks.md T045, T048; data-model; research R10; README | The staleness rule compares against the wrong inputs (R1-01, N-02). | Option A. The locator compares the fake against the dep-info file cargo writes next to it, `target/<profile>/examples/studio-fake-service.d`. The fake is stale if the .d file is missing, or if the fake is older than any file it lists. If the .d file can't be read, the locator refuses and names the build command (`cargo build --examples`), and that command always clears it. planner-pim amends tasks, data-model, R10 and the README. Then come re-analysis and the spec, plan and tasks re-approval gates, then a rust-randy fix commit made test-first (a new staleness test, red first, with no history rewrite), tdd-check, and a new review round. |
| OP-02 | blocking | tasks.md (new phase 4 docs task); README; research R11 | The phase 3 R3-01 and R3-02 docs touch-up, deferred at the phase 3 accept, now rides along with phase 4. | Add a phase 4 docs task. Correct the README and R11 memory figure to a peak of about 0.9 GB for admitted alias-free 4 MiB documents, and state the worst-case time range by machine as 5.8 to 6.8 s. |
