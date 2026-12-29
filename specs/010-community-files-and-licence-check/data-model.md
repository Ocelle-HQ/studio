# Data model: Community files and licence check

## Finding (hygiene)

`{ rule, file, line, message }`, printed `FINDING [rule] file:line: message` (existing shape). New rule:
`licence-field`. Existing rule reused: `email-address`.

`licence-field` messages never carry raw manifest text (research R1): `license is missing`, `license is not a
string`, `license is <value>, not Apache-2.0` with `<value>` JSON-encoded, non-printable-ASCII escaped as `\uXXXX` and
cut to 40 characters, `license.workspace is not true` (dotted inheritance set to anything but `true`),
`license is inherited, and the workspace licence is not Apache-2.0` (inheritance from a workspace licence that is
missing or not Apache-2.0), `only package.json manifests are allowed` (for `package.yaml` and `package.json5`), or
`cannot read the licence safely: <construct>` (fail closed). Every message is one line.

## First-party manifest

A `package.json` or `Cargo.toml` in `git ls-files -co --exclude-standard` whose path does not start with
`vendor/ocelle/` (`VENDOR_DIR` of `scripts/vendor/integrity.mjs`, a prefix from the repository root; spec FR-001 as
amended). Another path under `vendor/` or a nested `vendor/` directory is first-party. A `package.yaml` or
`package.json5` outside `vendor/ocelle/` is a first-party manifest too and always a finding (spec FR-001 and Key
Entities, PLAN-SECURITY-1-003). Today: `package.json`, `apps/storybook/package.json`,
`packages/mission-shell/package.json`, `packages/mission-ui/package.json`, `Cargo.toml` (workspace,
`license = "Apache-2.0"`), and four crates with `license.workspace = true`.

## Templates

| File | Shape |
|---|---|
| `.github/ISSUE_TEMPLATE/bug.yml`, `feature.yml`, `epic.yml` | GitHub issue form: `name`, `description`, `body[]`; only the allowed top-level keys; body items with ids `problem`, `evidence`, `acceptance`, `related` in every form, plus the form-specific items of research R4; `bug.yml` opens with a `type: markdown` item pointing vulnerability reports to `SECURITY.md` |
| `.github/ISSUE_TEMPLATE/config.yml` | `blank_issues_enabled: false`, `contact_links[]` each with `name`, `url`, `about`, one of them this repository's security route (research R4) |
| `.github/pull_request_template.md` | six prompts (research R4) |
