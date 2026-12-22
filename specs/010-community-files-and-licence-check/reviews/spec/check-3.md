---
check: 3
verdict: clean
input_digest: sha256:63273aba5f3ea4a9bd7c5691a7100c1c87b7238f1517a40a88f85775355cb220
---

# Spec check 3

Earlier checks: every finding of check 2 is resolved as `check-2-fixes.md` says.

- SPEC-2-01: the US3 Independent Test, FR-005, FR-006 and FR-009 no longer rely on the hygiene e-mail rule. FR-009
  states that the rule does not read the repository root or `.github/`. New FR-010 and SC-004 require an e-mail test
  that can fail and leave the choice between a test and a widened hygiene scope with a plant to the plan.
- SPEC-2-02: the US4 Independent Test, scenario 3, FR-011 and SC-004 now name a template test that can fail. It
  checks the parse, the issue-form shape, the scenario 1 fields, the `contact_links` entry for `SECURITY.md` and the
  six PR prompts.
- SPEC-2-03: US2 scenario 2, FR-004 and the Edge Cases now point at `.github/workflows/ci.yml` and
  `gates/dormant.json`.

The check-1 resolutions still hold. The nine first-party manifests in the current tree (`git ls-files --cached
--others --exclude-standard`, outside `vendor/`) still pass the rule in FR-001.

As in checks 1 and 2, the view-state, theme and host failure-path edge cases do not apply, because the feature
changes no screen, shell, host or contract. No requirement conflicts with the constitution.

New findings are notes only.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | note | spec.md SC-001 vs FR-001, US1 scenario 3 (line 47) | US1 scenario 3 says the workspace root's `[workspace.package] license` must be `Apache-2.0`. SC-001's list of variants does not include a workspace root with another licence, or with no licence, while the members inherit. One line in the root `Cargo.toml` would relicense all four crates, so this is the drift with the largest effect. A test list taken from SC-001 alone would miss it. | Add "workspace root `[workspace.package] license` other than `Apache-2.0`, or missing, while members inherit" to the SC-001 variants. |
| SPEC-3-02 | note | spec.md FR-010, US3 Independent Test, SC-004 | "Email address" is not defined. The repository's own e-mail rule (`scripts/hygiene/rules.mjs` lines 69-75) allows `example.com`, `example.org`, `example.net`, `.invalid` and noreply addresses. Its pattern (line 71) also matches the `git@github.com` part of an SSH clone URL. `CONTRIBUTING.md` is the usual place for both a clone command and a DCO `Signed-off-by: Name <address>` example. If the plan reuses that rule, the meaning of FR-010 changes: either placeholders pass, or the clone URL fails. | State whether reserved placeholder domains and noreply addresses count as e-mail addresses for FR-010. Say that the clone instructions use the HTTPS URL, or that the `git@` SSH form is allowed. Say that the sign-off example shows a placeholder with no address shape. |
| SPEC-3-03 | note | spec.md Edge Cases (line 158), FR-007, FR-011 | The edge case "the PR template must not claim code-owner review" has no requirement, and the FR-011 template test does not assert it. Only review would catch it. | Add it to FR-007, or add a negative assertion to the FR-011 test (no "code owner" or CODEOWNERS wording in the PR template). Alternatively, keep it as a review-only edge case and say so. |
