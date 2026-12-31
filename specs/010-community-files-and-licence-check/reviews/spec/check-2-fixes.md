# Spec check 2 — fixes

No new operator answers. The earlier answer to SPEC-1-03 is in `check-1-fixes.md` and still applies.

`checklists/requirements.md` does not exist for this feature, so there was no checklist to update.

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01 | fixed | spec.md US3 Independent Test (a test that can fail; states that the hygiene e-mail rule does not read the root or `.github/`), FR-005 and FR-006 (point at FR-010), FR-009 (reworded: it no longer claims the hygiene gate checks e-mail addresses in these files), new FR-010 (no e-mail address in `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, the issue forms, `config.yml` and the PR template; the choice between (a) a test and (b) extending the hygiene e-mail scope with a plant is left to the plan), new SC-004 |
| SPEC-2-02 | fixed | spec.md US4 Independent Test (a test parses the three forms and `config.yml`, asserts `name`/`description`/`body`, the scenario 1 fields, the `contact_links` entry for `SECURITY.md`, and the six PR-template prompts), US4 scenario 3 (replaced: the template test fails on each kind of defect, naming the file), new FR-011, new SC-004 |
| SPEC-2-03 | fixed | spec.md US2 scenario 2 and FR-004 (the gates are given by pointing at the gate jobs in `.github/workflows/ci.yml` and at `gates/dormant.json`, not by a copied list of active gates), Edge Cases (stale documentation now covers the gate set) |
