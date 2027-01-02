# Spec check 2: fixes

No operator questions were raised in check 2. Only the blocking finding is resolved here; the notes SPEC-2-02 to
SPEC-2-08 are left to the plan or to a later check.

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01 | fixed | spec.md US3 Independent Test, scenario 3 and scenario 4; FR-017; FR-019; checklists/requirements.md Notes. Option (a): FR-017 is now verified by a named no-copy check that runs with the gates, compares the corpus with `specs/`, `ops/` and `triage/` as plain text without parsing either side as Spec Kit content, names the copied file and its source, and has a test that fails on a seeded copy. FR-019 and US3 scenario 4 name the hygiene gate and the no-copy check as the only two plain-text scans of the raw trees. Chosen over option (b) because constitution VIII asks for acceptance on recorded evidence, and a review-only rule cannot fail. |
