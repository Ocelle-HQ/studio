# Contract: community files and their checks

| File | Must contain | Checked by |
|---|---|---|
| `CONTRIBUTING.md` | constitution link; pins by file; screen rules I, V, VI (`studio-*` for new names); gates by reference; age gate by reference; conventional commits + sign-off; Spec Kit flow | review; e-mail rule |
| `SECURITY.md` | private vulnerability reporting; supported versions; surfaces | review; e-mail rule + plant |
| `CODE_OF_CONDUCT.md` | Contributor Covenant 2.1 verbatim with attribution; enforcement via private vulnerability reporting only | review; e-mail rule |
| `.github/ISSUE_TEMPLATE/*.yml` | three forms + config | `community-templates.test.mjs`; e-mail rule |
| `.github/pull_request_template.md` | six prompts; no code-owner claim | `community-templates.test.mjs`; e-mail rule |
| every first-party manifest | `Apache-2.0` (or workspace inheritance) | `licence-field` rule + plant |

Operator settings outside the repository (not checked here): private vulnerability reporting on, repository
description.
