---
phase: 4
round: 4
reviewer: human:MOES-Media
verdict: changes_requested
base: f22923a036f44dd20b7cad41740f68922dadda10
head: a9efbf0106260cc4d1cd88c2348b5b41d50ab2f1
tdd_check: exempt
lenses: [operator]
---

# Phase 4 review, round 4 (operator round, landing fold)

This is an operator round. Lane W1-B wrote it at the operator's instruction. The operator's answer was given in
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-30 and relayed to this lane. It is a decision record, not an
independent review; the fix that follows is reviewed in the next round.

At the landing candidate a9efbf01, CI run 52850239927 (attempt 2) passed 24 of 24 jobs, with `Gate: all` green. The
SonarCloud quality gate on PR #91 failed on two conditions:

- `new_reliability_rating`: 3, limit 1. One major bug, rust:S7488, at `crates/studio-core/tests/owner_scan_blocking.rs:86`:
  "Replace this blocking sleep with a non-blocking one from your async runtime, or move the blocking work to
  spawn_blocking".
- `new_duplicated_lines_density`: 6.8%, limit 3%. Most of the duplicated lines are the two `claims.rs` copies, 254
  lines each.

**On the S7488 finding.** The blocking sleep is deliberate. It sits inside the injected `ownership_probe` and imitates
a 300 ms blocking scan. The test (FR-008, SC-004) proves that the supervisor runs the probe off the async thread. An
async sleep, or a `spawn_blocking` inside the test itself, would let the test pass even if the supervisor called the
probe on the runtime thread, and so would weaken it.

**On the duplication finding.** The second copy, `examples/support/claims.rs`, is operator decision D3. FR-014 forbids
the fake service from depending on `tests/`. An include from either side would also break phase 4's tdd-check on the
base f22923a0, which has no `examples/support/` file.

**Operator answers, quoted as relayed:**

> 1. S7488 → 1B: an in-code NOSONAR comment with the reason on owner_scan_blocking.rs:86. This matches the operator's
>    028 choice to keep NOSONAR in code.
> 2. Duplication → 2A: keep D3, add a .sonarcloud.properties with
>    sonar.cpd.exclusions=crates/studio-core/examples/support/** and a comment citing D3 and FR-014. […] SonarCloud runs
>    as automatic analysis, so .sonarcloud.properties at the repo root is the right place.

The IDs OP-03 and OP-04 continue phase 4's numbering after OP-01 and OP-02 (round 2), and no other phase uses them.

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| OP-03 | blocking | `crates/studio-core/tests/owner_scan_blocking.rs:86` | SonarCloud rust:S7488 flags the deliberate blocking sleep in the injected ownership probe; the quality gate fails on reliability. | Option 1B. Add an in-code `NOSONAR` comment on that line, giving the reason: the blocking is deliberate, and the test asserts that the supervisor moves it off the runtime (FR-008, SC-004). Make no other change to the test: it is not weakened, and the sleep stays blocking. This finding is non-behavioural, so no red commit is needed. |
| OP-04 | blocking | repository root, new `.sonarcloud.properties` | SonarCloud counts the D3 copy `crates/studio-core/examples/support/claims.rs` as duplication; the quality gate fails at 6.8% against a 3% limit. | Option 2A. Keep D3. Add `.sonarcloud.properties` at the repository root with `sonar.cpd.exclusions=crates/studio-core/examples/support/**`, and a comment saying why: operator decision D3, and FR-014 (the fake service depends on nothing under `tests/`). This finding is non-behavioural, so no red commit is needed. CI and SonarCloud are then rerun on the new head. |
