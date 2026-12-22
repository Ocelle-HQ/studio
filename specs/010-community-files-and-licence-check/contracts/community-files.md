# Contract: community files and their checks

| File | Must contain | Checked by |
|---|---|---|
| `CONTRIBUTING.md` | constitution link; pins by file; screen rules I, V, VI (`studio-*` for new names); gates by reference; age gate by reference; conventional commits + sign-off, the DCO example as `Signed-off-by: Your Name <your-address>` (no address shape); Spec Kit flow | review; e-mail rule (every address, reserved domains included) |
| `SECURITY.md` | private vulnerability reporting; supported versions; surfaces | review; e-mail rule + plant |
| `CODE_OF_CONDUCT.md` | Contributor Covenant 2.1 verbatim with attribution; enforcement via private vulnerability reporting only | review; e-mail rule |
| `.github/ISSUE_TEMPLATE/{bug,feature,epic}.yml` | valid issue-form shape (allowed top-level keys; known `type`; string `attributes.label` on non-markdown items; unique ids matching `[A-Za-z0-9_-]`; unique labels; at least one non-markdown item); ids `problem`, `evidence`, `acceptance`, `related` in every form; `bug.yml` opens with a markdown item sending vulnerability reports to `SECURITY.md` | `community-templates.test.mjs`; e-mail rule |
| `.github/ISSUE_TEMPLATE/config.yml` | `blank_issues_enabled: false`; each contact link has `name`, `url`, `about`; one link is this repository's security route: `https://github.com/Ocelle-HQ/studio/security/policy`, `.../security/advisories/new` or `.../blob/main/SECURITY.md` (another host or repository fails) | `community-templates.test.mjs`; e-mail rule |
| `.github/pull_request_template.md` | six prompts; no code-owner claim | `community-templates.test.mjs`; e-mail rule |
| every first-party manifest (outside `vendor/ocelle/`, prefix from the root) | `Apache-2.0` (or workspace inheritance); no `package.yaml` or `package.json5` | `licence-field` rule + plant |

Issue references in the README opening, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md` and the templates
are written `[studio#N](https://github.com/Ocelle-HQ/studio/issues/N)`. Review checklist: no bare `#N` appears in
those files.

Operator settings outside the repository (not checked here): private vulnerability reporting on, repository
description.
