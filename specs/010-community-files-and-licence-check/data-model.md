# Data model: Community files and licence check

## Finding (hygiene)

`{ rule, file, line, message }`, printed `FINDING [rule] file:line: message` (existing shape). New rule:
`licence-field`. Existing rule reused: `email-address`.

## First-party manifest

A `package.json` or `Cargo.toml` in `git ls-files -co --exclude-standard`, not under `vendor/`. Today: `package.json`,
`apps/storybook/package.json`, `packages/mission-shell/package.json`, `packages/mission-ui/package.json`, `Cargo.toml`
(workspace, `license = "Apache-2.0"`), and four crates with `license.workspace = true`.

## Templates

| File | Shape |
|---|---|
| `.github/ISSUE_TEMPLATE/bug.yml`, `feature.yml`, `epic.yml` | GitHub issue form: `name`, `description`, `body[]` with the fields of research R4 |
| `.github/ISSUE_TEMPLATE/config.yml` | `blank_issues_enabled: false`, `contact_links[]` with the security route |
| `.github/pull_request_template.md` | six prompts (research R4) |
