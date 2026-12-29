---
op: 017
triage: triage/024-open-kitty-rename.md
issues: []
class: docs-only
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: none
status: started
---

# Op 017: Rename spec-kitty/spec-kitty mentions to open-kitty/spec-kitty

## Intent

Op per triage 024 (operator request of 2026-12-27, Q1 option B): in kitty-specs/LEGACY-REFERENCES.md change line 11 so spec-kitty#N names open-kitty/spec-kitty (formerly spec-kitty/spec-kitty, issue numbers carried over), and add one dated note mapping spec-kitty/spec-kitty references in older records to open-kitty/spec-kitty with the same numbers and stating spec-kitty/spec-kitty-design has not moved; history, spec-kitty/spec-kitty-design citations, the vendored contract, PIN.json, the formerly notes, scripts/ and every log stay as written; no new hygiene rule; no bare #N introduced.

## Acceptance

The documentation says what the triage record asks for, and the reviewer finds it accurate against the repository.
No file outside documentation changes (tdd-check.sh verifies this for the docs-only exemption).

## Constitution principles touched

Public-repo hygiene; evidence-based acceptance.
