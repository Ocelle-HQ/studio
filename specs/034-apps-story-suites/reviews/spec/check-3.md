---
check: 3
verdict: clean
input_digest: sha256:75537e710d0c2980ed152e38d2e56233d3f3013813cf2076db134be73a2f9629
---

# Spec check 3

Earlier checks: every finding of check 2 is resolved as `check-2-fixes.md` says. SPEC-2-01 (and the follow-up
questions 2-01b to 2-01e) is answered by the operator (gates `spec-2-01` to `spec-2-01e` in `approvals.md`) and
carried into FR-008, FR-009, User Story 4 scenarios 1-16, Edge Cases and Key Entities ("Leg-only member"); no
`[NEEDS CLARIFICATION]` remains. SPEC-2-02: User Story 1 scenario 3 now names a missing relative module, and new
scenario 9 maps a test-located type error to 1. SPEC-2-03: FR-007, FR-008 and User Story 4 scenario 5 make
`apps/desktop/ipc-fixtures/**` an input of `studio-desktop` (cargo 2 naming the leg while the crate is leg-only).
SPEC-2-04: FR-020 and User Story 4 scenario 10. SPEC-2-05: FR-002 lists both causes. SPEC-2-06: FR-019 counts an
FR-007 selection as an owned path. The open question raised by applying 017 T001's requirement 2 is answered by
gate `spec-2-01f` (option a), and the spec already states that answer (FR-004 last sentence, User Story 3
scenario 7). The 016 and 017 re-pins (`ddae5e08`, `9ce6ee97`) are reachable in this repository.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | note | spec.md FR-020 (line 490); User Story 4 "Why this priority" (line 203); 016 at `ddae5e08` tasks.md T092-T095 | 016 phase 6 changes `apps/desktop/src-tauri/src/faults.rs`, which compiles only with the `e2e-faults` feature (T095: "in `apps/desktop/src-tauri/src/faults.rs` under `e2e-faults` only, the initialization script ..."), and 016's phase 6 tasks name no leg opt-in. Under FR-020 every run of 016 phase 6 whose range includes that file makes the cargo suite 2 unless the `e2e-faults` leg ran. The spec is right (constitution VIII), but it says only that "016 phases 3 to 5 record their Rust evidence through these legs", so the tasks-time re-pin and the FR-018 mapping may not surface that 016 phase 6 must opt in to `e2e-faults` too (or move T095's `faults.rs` change). | Name 016 phase 6 (T095) in the User Story 4 rationale or Context as a phase FR-020 requires to opt in to `e2e-faults`, so FR-018's per-item mapping records it for the 016 lane. No change to FR-020. |
| SPEC-3-02 | note | spec.md Edge Cases (lines 325-327: "the opt-in is never needed before the crate is leg-only"); FR-009 `e2e-faults` (line 436); FR-020 | While `studio-desktop` is not leg-only (no `tauri` dependency and no `apps/desktop/package.json`), a change to a file only the `e2e-faults` feature compiles needs the `e2e-faults` leg (FR-020), and that leg's prerequisites "as for `studio-desktop`" include `build:minimal`, which cannot run without `apps/desktop/package.json` (FR-009 skips it only where the crate is leg-only at the phase HEAD). Such a change is therefore always 2, with or without an opt-in. This fails closed and does not arise in 016 at its pin (the feature arrives with the `tauri` dependency in phase 3, gated files from phase 4), but the edge case reads as if no opt-in is ever needed before the crate is leg-only. | State in the edge case that FR-020's rule still applies before the crate is leg-only and that such a change is 2 (no leg can run it yet), or narrow "the opt-in" to the `studio-desktop` leg. |
| SPEC-3-03 | note | reviews/spec/check-2-fixes.md lines 77-81; approvals.md gate `spec-2-01f` | The fix notes end with the open question on an integration test file that collects zero tests, marked "not answered here", with no closing "Operator answer" section as for SPEC-2-01b to 2-01e. The gate `spec-2-01f` (option a) and the spec (FR-004, User Story 3 scenario 7) agree, so only the record is incomplete. | Add an "Operator answer to the open question (SPEC-2-01f)" row to the fix notes in the next fix pass, citing the gate and the spec sections. |
