# Data model: Hygiene exception for the operator id in flow records

No persisted data. The entities are values inside `scripts/hygiene/rules.mjs`.

## RuleException (frozen)

| Field | Type | Value / rule |
|---|---|---|
| `rule` | string | `'private-repo-ref'` |
| `filePatterns` | frozen RegExp[3] | `^triage/[0-9]{3,}-[a-z0-9-]+\.md$`; `^(?:specs\|ops)/[0-9]{3,}-[a-z0-9-]+/[^/]+\.md$`; `^(?:specs\|ops)/[0-9]{3,}-[a-z0-9-]+/(?:reviews\|checklists)/(?:[^/]+/)*[^/]+\.md$` (case-sensitive) |
| `scope` | string | bare organisation-name matches only; reference forms stay findings |
| `reason` | string | rationale (constitution VII vs VIII) and sunset (FR-011); never the id |

`RULE_EXCEPTIONS` is a frozen array holding exactly this one entry.

## Match classification (per `PRIVATE_OWNER` match on a line)

| Context | Class |
|---|---|
| next char `/` | reference |
| previous char `/` or `\` | reference |
| next char `.` + `[A-Za-z0-9]` | reference |
| next char `:` + `[A-Za-z0-9]` | reference |
| anything else (`human:<id>`, `"<id>"`, `\| <id> \|`, `<id>.` at line end, `<id>: x`) | bare |
| preceded by `@` | not a match (unchanged look-behind) |

## Line outcome for `private-repo-ref`

| File | Matches on line | Finding |
|---|---|---|
| allowed record (RuleException path) | only bare id matches, no repository name | no |
| allowed record | any reference-form match, or any repository-name match | yes |
| any other file | any id match or repository-name match | yes (unchanged) |
