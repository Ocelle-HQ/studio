# Data model: Hygiene exception for the operator id in flow records

No persisted data. The entities are values inside `scripts/hygiene/rules.mjs`.

## RuleException (frozen)

| Field | Type | Value / rule |
|---|---|---|
| `rule` | string | `'private-repo-ref'` |
| `filePatterns` | frozen RegExp[4] | `^triage/[0-9]{3,}-[a-z0-9-]+\.md$`; `^(specs\|ops)/[0-9]{3,}-[a-z0-9-]+/[^/]+\.md$`; `^(specs\|ops)/[0-9]{3,}-[a-z0-9-]+/(reviews\|checklists)/(?:[^/]+/)*[^/]+\.md$`; `^docs/governance/[a-z0-9][a-z0-9-]*-approvals\.md$` (operator scope amendment 1) (all case-sensitive, no flags; each `.source` is the FR-002 text, the groups capturing as written there) |
| `scope` | string | bare organisation-name matches only; reference forms stay findings |
| `reason` | string | rationale (constitution VII vs VIII, flow records and governance approvals files) and sunset (FR-011); never the id |

`RULE_EXCEPTIONS` is a frozen array holding exactly this one entry.

## Scan mode

| Caller | `operatorRecords` | Exception |
|---|---|---|
| repository scan (`git ls-files -co` paths) | `true` | applies |
| built-output scan (`DEFAULT_STATIC`), `--scan-dir`, `--record` | not set | never |

## Match classification (per `PRIVATE_OWNER` match on a line)

A match is bare only when every row of the first table holds; otherwise it is a reference form (fail closed).

| Position | Bare when |
|---|---|
| before the match | line start; space; `"`; `'`; `\|`; `(`; backtick; or exactly `human:` (case-sensitive) |
| after the match | line end; space; `"`; `'`; `\|`; `)`; `,`; `;`; backtick; or `.` / `:` not followed by `[A-Za-z0-9]` |
| its whitespace-delimited token | contains no `://` |

| Examples | Class |
|---|---|
| `human:<id>`, `"<id>"`, `'<id>'`, `\| <id> \|`, `(<id>)`, `<id>.` at line end, `<id>. Next`, `<id>: x`, `<id>,` | bare |
| `<id>/x`, `github.com/<id>`, `\<id>`, `<id>.github.io`, `<id>:main`, `org:<id>`, `owner=<id>`, `<id>&#47;x`, `<id>%2Fx`, `<id>\/x`, `<id>@…`, `https://x/a(<id>)`, tab before, `**<id>**`, `[<id>]` | reference |
| preceded by `@` | not a match (unchanged look-behind) |

## Line outcome for `private-repo-ref`

| File | Scan | Matches on line | Finding |
|---|---|---|---|
| allowed record (RuleException path) | repository scan | only bare id matches, no repository name | no |
| allowed record | repository scan | any reference-form match, or any repository-name match | yes |
| allowed record path | `--record`, `--scan-dir`, built output | any id match or repository-name match | yes (unchanged) |
| any other file, including every `docs/governance/` file that is not `<name>-approvals.md` one level down | any | any id match or repository-name match | yes (unchanged) |

Allowed record paths (RuleException paths) are the flow records and the governance approvals files
(`docs/governance/scorecard-approvals.md` and siblings). Not allowed, for example: `docs/governance/scorecard.md`,
`docs/governance/x-approvals.json`, `docs/governance/sub/x-approvals.md`, `docs/governance/Scorecard-approvals.md`,
`docs/governance/-approvals.md`.

## Plant-created directories (gate-proof harness)

| Value | Rule |
|---|---|
| `created` (string[], per plant) | ancestor directories of a `source`/`generator` overlay target, below `cwd`, that did not exist before the overlay ran; in push order, which carries no meaning (a shallower directory can come first) |
| removal | after the files are restored, the whole `created` list is sorted by path depth descending (most `/`-separated segments first) and each directory is removed in that order, only if it exists and is empty |
