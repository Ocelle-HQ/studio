# Spec check 1: fixes

Operator answers (operator id MOES-Media, relayed by orchestrator session session_01PdRUzLLMTUsYhrGHpfXHck on
2026-12-21), quoted:

- C1 / SPEC-1-01 (a), "Red until re-pinned (Recommended)": a stable release over an rc pin gives a new, distinct
  non-zero drift exit with its own ::error annotation and its own entry in the exit-code table; the run stays red
  until re-pinned.
- C2 and C3 / SPEC-1-02 and SPEC-1-03 (a), "Required, compared at update (Recommended)": the recorded Spec Kitty core
  sha is required on every pin (every provenance); C8 fails offline when it is missing or malformed, and the plant
  includes a bad one; contract:update reads the lane weights at the core sha it records (core HEAD by default, or an
  explicit option), compares them with the vendored ones and refuses to pin on a mismatch. The current PIN.json gains
  the field in this mission. (The operator confirmed this is the app's Spec Kitty contract, open-kitty, not the
  github/spec-kit dev tooling.)

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | answered: option (a); drift exit 5, own `::error title=Contract drift (exit 5)::` annotation, red on every run until re-pinned, exits 1 to 4 win over 5 | User Story 3 scenarios 1, 4, 5; FR-007; FR-008; Key Entities "Drift result"; SC-003; FR-013 |
| SPEC-1-02 | fixed (per operator answer): core commit required on every provenance, with or without `--require-main`; scenarios for missing and malformed (not 40 lowercase hex) with the `pin-provenance` token; the plant also gets a malformed core commit | User Story 4 (title, intro, independent test, scenarios 4 to 7); Edge Cases; FR-003; FR-009; FR-011; SC-004; Key Entities "Pin record" |
| SPEC-1-03 | fixed (per operator answer): update compares the lane weights at the core commit it records with `PRODUCER_LANE_WEIGHTS`; on a mismatch it exits 2 (its existing fail-closed exit) with a `fail closed` message naming the core commit and each differing lane, and writes nothing | User Story 2 scenarios 2 and 5; FR-004; FR-013; Assumptions |
| SPEC-1-04 | fixed: scenario limited to runs in which the release tags were listed | User Story 3 scenario 4 |
| SPEC-1-05 | not addressed: whether the cue looks for any stable release newer than the pin or only the newest tag is a behaviour choice, left to the operator or the plan | none |
| SPEC-1-06 | fixed: "any core commit after the recorded one"; result defined as exit code and problem list | SC-002 |
| SPEC-1-07 | fixed: test-first limited to behaviour changes (FR-001, FR-003 to FR-011); FR-013 exempt | FR-012 |
| SPEC-1-08 | fixed: removal failure tested through an injected removal (plan adds the seam) | Edge Cases, first bullet |
| SPEC-1-09 | not addressed: names of the field, the option and the verify-remote exit code belong to the plan | none |
| SPEC-1-10 | no change needed | none |

## New open question for the operator

Applying the SPEC-1-03 answer exposed a conflict with the Edge Case "`--from-repo` re-pins ... never reach the
network": the update's lane-weight comparison needs core's files at the recorded commit. Recorded in the spec as a
`[NEEDS CLARIFICATION]` marker (Edge Cases, `--from-repo` bullet) with three options: (a) `--from-repo` also takes a
local core repository and compares there; (b) it skips the comparison for a `branch` pin and says so; (c) it fetches
core over the network for the comparison only.

`checklists/requirements.md` does not exist for this feature, so there was no checklist to update.
