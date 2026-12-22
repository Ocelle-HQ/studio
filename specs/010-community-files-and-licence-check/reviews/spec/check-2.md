---
check: 2
verdict: issues
input_digest: sha256:43416e18e0738d15d8c82f78670b6c32a7c32f55ed47e21debaecd68932a17ba
---

# Spec check 2

Earlier checks: every finding of check 1 is resolved as `check-1-fixes.md` says. SPEC-1-01: US2 scenario 2, scenario
4 and FR-004 now name the constitution and the screen rules of principles I, V and VI. SPEC-1-02: the scope section
under US1, FR-001, FR-003 and scenario 5 now define the exclusions; the current tree's nine first-party manifests all
pass the stated rule. SPEC-1-03: the operator decision is recorded with `human:MOES-Media` and the "or" is gone.
SPEC-1-04 to SPEC-1-07 are fixed at the places listed. As in check 1, the view-state, theme and host failure-path
edge cases do not apply, because the feature changes no screen, shell, host or contract.

New findings: two tests the spec relies on name a hygiene gate rule that does not read the files in question, so
those tests could never fail.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | blocking | spec.md US3 Independent Test (lines 98-100, "the hygiene gate finds no email address in either"), FR-005, FR-006, FR-009 ("no ... emails") | The hygiene gate's e-mail rule is limited to certain paths. `scripts/hygiene/rules.mjs` `EMAIL_SCOPE` covers `contracts/`, package contract directories, fixtures and stories. `EMAIL_SCOPE_EXTRA` covers stories, `tests/data/`, mocks, fixtures and snapshots, and `KITTIFY_FILE` covers `.kittify/`. None of these matches the repository root or `.github/`. As a result `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md` and the templates are never checked for an e-mail address, and the hygiene gate stays green even if one is added. The only stated check for the "no email address" requirement of FR-005 and FR-006 cannot fail, which goes against constitution VIII (a check that did not run is never a pass). | State the check as a test that can fail. Either (a) a test asserts that `SECURITY.md`, `CODE_OF_CONDUCT.md` (and `CONTRIBUTING.md` and the templates, if they are meant to be covered) contain no e-mail address, or (b) the hygiene e-mail scope is extended to these paths, with a plant that puts an address in one of them. Leave the choice between (a) and (b) to the plan. Reword FR-009 so it does not claim that the hygiene gate checks e-mail addresses in these files. |
| SPEC-2-02 | blocking | spec.md US4 Independent Test (lines 123-124, "parse as YAML and pass the hygiene gate"), US4 scenario 3 (lines 133-134, "the hygiene gate's workflow and structure rules") | `scripts/check-hygiene.mjs` `workflowFindings` (lines 97-124) parses YAML and applies the workflow and structure rules only to `.github/workflows/*.yml` and `.github/actions/*/action.yml`. Files under `.github/ISSUE_TEMPLATE/` are only read as plain text, to look for gate commands (line 176). They are never parsed. So a broken issue form, a malformed `config.yml`, or a form missing the triage fields passes the hygiene gate, and scenario 3 passes without testing anything. Nothing in the spec checks that the forms ask for the fields in scenario 1 (problem, evidence, acceptance, related issues). Nothing checks that the PR template contains the six prompts. | Name a test that can fail. It parses the three issue forms and `config.yml` and asserts the issue-form shape (top-level `name`, `description`, `body`). It asserts the fields from scenario 1 and the `contact_links` entry that points to `SECURITY.md`. It asserts that the PR template contains the six prompts. Then drop or reword scenario 3, because the workflow and structure rules do not apply to these files. |
| SPEC-2-03 | note | spec.md US2 scenario 2 (line 82, "the active gates and how to run them locally"), US2 scenario 3, FR-004 | The list of active gates changes over time: `gates/dormant.json` lists four dormant gates to be turned back on in #9-#14, and `.github/workflows/ci.yml` holds the gate jobs. If `CONTRIBUTING.md` copies the list, it will go out of date. Scenario 3 adds a test only where a "version or setting value" is quoted, so a stale gate list would only be caught by review. That goes against the spec's own rule of pointing at the source instead of copying it (Edge Cases, line 148). | Point at `.github/workflows/ci.yml` and `gates/dormant.json` as the source of the active gates, or extend scenario 3's test to compare any gate list in `CONTRIBUTING.md` with the gate jobs in `ci.yml`. |
