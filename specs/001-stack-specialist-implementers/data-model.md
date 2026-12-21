# Data model

All records are committed files; paths are repository-relative. JSON is written with sorted keys and a trailing
newline.

## Routing configuration — `tooling/speckit/governance/routing.json`

| Field | Type | Rule |
|---|---|---|
| `default` | string | in `implementers`; `implementer-ivan` |
| `implementers` | string[] | subset of {implementer-ivan, rust-randy, lit-lilly, svelte-sven}, contains `default`, no duplicates |
| `root_files` | string[] | at least `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`, `package.json`, `pnpm-lock.yaml` |
| `specialists` | `{profile, patterns[]}`[] | `profile` in `implementers`, not `default`, unique; `patterns` non-empty |

A specialist's entry is added in the change that lands its profile file (FR-002). See
[contracts/routing-config.md](contracts/routing-config.md).

## Routing record — `FEATURE_DIR/reviews/phase-N/route.json`

`{ "paths": [..sorted], "phase": "N", "profile": "<implementer>", "rule": "stack:<p>" | "mixed" | "unmatched" }`.
Written once by `route-implementer.mjs N --record` at the implement step; never rewritten. A later routing that would
choose another profile refuses (FR-027).

## Landing record — `FEATURE_DIR/reviews/landing.json`

| Field | Type | Written by |
|---|---|---|
| `feature` | `specs/NNN-x` or `ops/NNN-x` | `write` |
| `pr` | number | `write` |
| `phases` | `{ "N": { "commits": [sha..], "count": n } }` | `write` (range rule R8) |
| `landing` | `{ "commits": [sha..], "count": n }` | `write` |
| `followed_up` | `["<feature-dir>/phase-<N>"]` | `write`, copied from the triage record |
| `squash` | sha or null | `squash` (after the operator merged) |

`reviews/landing/start.sha`: HEAD when `/ocelle-land` starts on a mission or op PR.

## Triage record addition

Optional frontmatter `followed_up: [<feature-dir>/phase-<N>, ...]`; `status.sh` rejects a malformed value.

## Review round addition

Findings table: `| ID | Severity | Category | Where | Finding | Required change |`. `Category` from
`classes.json` `finding_categories`.

## Governance additions — `classes.json`

- `lenses.lit`, `lenses.svelte` (text).
- `area_paths`: `lit`, `svelte`; `frontend` narrowed.
- `stack_lenses`: `{ "<lens>": [patterns] }` for `rust-host`, `lit`, `svelte`.
- `finding_categories`: string[].
- `scorecard`: `{ "min_sample": 5 }`.

## Remote-signal snapshot — `docs/governance/remote-signals.json`

`{ "sources": { "<head sha>": { "read": false } | { "read": true, "reruns": n, "flaky": n } } }`. Written only by
`profile-scorecard.mjs refresh`.

## Phase measurement (in memory; `measure` prints it as JSON)

`feature, phase, profile | "unattributed", window, rounds | "accepted", findings[{id, lens, category, severity,
text}], red_first_failed: bool, commits: n | "unknown", signals: { reverts, revert_scope: "phase"|"feature",
follow_ups, reruns, flaky } each n | "unknown"`.

## Scorecard — `docs/governance/profile-scorecard.md`

Generated header; per-profile table (n per aggregate); comparison table (specialist value (n) | Ivan value (n), or
"insufficient data"); before/after amendment split; amendment candidates with quoted findings; unattributed rows;
uncategorized values. See [contracts/scorecard-cli.md](contracts/scorecard-cli.md).

## State transitions

- Phase routing: none → `route.json` written (implement step) → read-only.
- Landing record: none → written (landing, `squash: null`) → squash recorded (after merge).
- Snapshot source: absent → `read:false` or `read:true` (each refresh rewrites the file).
