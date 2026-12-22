# Data model

All records are committed files; paths are repository-relative. JSON is written with sorted keys and a trailing
newline.

## Routing configuration — `tooling/speckit/governance/routing.json`

| Field | Type | Rule |
|---|---|---|
| `default` | string | `implementer-ivan`; in `implementers` |
| `implementers` | string[] | subset of {implementer-ivan, rust-randy, lit-lilly, svelte-sven}, contains `default`, no duplicates |
| `specialists` | `{profile, patterns[]}`[] | `profile` in `implementers`, not `default`, unique; `patterns` non-empty strings, no `..`, no leading `/` |

A specialist's entry is added in the change that lands its profile file (FR-002); in this mission only
`rust-randy` (F-2). See [contracts/routing-config.md](contracts/routing-config.md).

## Root files — `tooling/speckit/governance/root-files.json`

`{ "root_files": [...] }`: string[], at least `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`, `package.json`,
`pnpm-lock.yaml`. Read only through `bin/lib/phase-paths.mjs`, by the router and `review-plan.mjs` (FR-003).

## Routing record — `FEATURE_DIR/reviews/phase-N/route.json`

`{ "paths": [..sorted], "phase": "N", "profile": "<implementer>", "profile_section": "sha256:<hex>" | null,
"rule": "stack:<p>" | "mixed" | "unmatched" }`. `profile_section` is the hash of the routed profile's stack section
(Ivan: general notes section) as committed at HEAD, `null` when the profile has none; the scorecard assigns the
phase to the amendment window with that hash (research R11, FR-026). Written once by
`route-implementer.mjs N --record` through the story script `route.sh N`, at `/ocelle-run`'s implement step or the
`studio-story` workflow's `route` step, and committed alone before the phase is implemented; never rewritten; an anchor no implement or review role may write (research R13). A
later routing that would choose another profile, or a record naming a non-implementer, refuses (FR-027).

## Landing start — `FEATURE_DIR/reviews/landing/start.sha`

HEAD when `/ocelle-land` starts on a mission or op PR (`landing-record.mjs start`). Kept and remapped by
`fold-history.sh` like `base.sha`.

## Landing record — `FEATURE_DIR/reviews/landing.json`

| Field | Type | Written by |
|---|---|---|
| `feature` | `specs/NNN-x` or `ops/NNN-x` | `write` |
| `pr` | number | `write` |
| `phases` | `{ "N": { "commits": [sha..], "count": n } }` | `write` (range rule R8: up to and including the next base; last phase up to start.sha) |
| `landing` | `{ "commits": [sha..], "count": n }` | `write` (first-parent non-merge commits after start.sha; no phase counts them) |
| `followed_up` | `["<feature-dir>/phase-<N>"]` | `write`, copied from the triage record |
| `squash` | sha or null | `squash` (after the operator merged; on `main`, one parent; operator gate, its row the first commit of the squash branch in this feature's `approvals.md`) |
| `head` | sha or null | `squash` (the PR's merged head, the final candidate CI ran on; `git merge-tree --write-tree <squash>^ <head>` succeeds without conflicts and writes the squash commit's tree, PLAN-FRESH-3-001); refresh queries it, its events count as unattributed (PLAN-FRESH-2-006) |

The implement role may not write this file (`scope-check.sh`).

## Triage record addition

Optional frontmatter `followed_up: [<feature-dir>/phase-<N>, ...]`; `status.sh` rejects a malformed value.

## Review round addition

Findings table: `| ID | Severity | Category | Lens | Where | Finding | Required change |`. `Category` from
`classes.json` `finding_categories`; `Lens` one of the round's `lenses`. Rounds without the columns count category
`uncategorized` and lens `unattributed`. The frontmatter `tdd_check` value of each round (`pass`, `fail`, `exempt`,
`unavailable`) is read for red-first failures.

## Governance additions — `classes.json`

- `lenses.lit`, `lenses.svelte`: `frontend`'s full text plus the stack additions (research R5).
- `area_paths`: `lit` → `packages/mission-ui/**`, `svelte` → `packages/mission-shell/**`; `frontend` →
  `packages/**`, `!packages/mission-ui/**`, `!packages/mission-shell/**` and its other patterns (a leading `!` is an
  exclusion).
- `stack_lenses`: `["rust-host", "lit", "svelte"]`, names only; patterns come from `area_paths`.
- `classes.cross-runtime-contract.required_areas`: `["contract", "rust-host", ["frontend", "lit", "svelte"]]`; a
  nested array is an any-of group.
- `finding_categories`: string[].
- `scorecard`: `{ "min_sample": 5, "repository": "<owner>/<repo>" }` (the slug refresh queries).

## Remote-signal snapshot — `docs/governance/remote-signals.json`

`{ "sources": { "<queried sha>": { "read": false } | { "read": true, "reruns": n, "flaky": n } } }`. Keys are the
SHAs queried: recorded commits, merged heads (`head`) and pre-fold SHAs from history maps. Written only by
`profile-scorecard.mjs refresh`; committed only after the operator gate, with the `scorecard` scope role (the two
`docs/governance/` files and the scorecard gate record only).

## Scorecard gate record — `docs/governance/scorecard-approvals.md`

Same layout as a feature's `approvals.md` (`| At | Gate | Choice | Operator | HEAD | Note |`), written only by
`record-gate.sh --approvals docs/governance/scorecard-approvals.md scorecard <choice>`, as the first commit of each
scorecard branch; HEAD is that branch's `<base>` on `origin/main`. It holds only scorecard gate rows; no feature's
`approvals.md` holds one (gate rows rule, PLAN-FRESH-2-002 option a). Its Operator column holds the operator id like every gate row;
triage 011 allows it in `docs/governance/*-approvals.md` (Q-R2-1, option a; plan § Known dependency).

## Phase measurement (in memory; `measure` prints it as JSON)

`feature, phase, profile | "unattributed", window (amendment commit | "before-first" | "unknown"), rounds | "accepted", findings[{id, lens | "unattributed",
category, severity, text}], red_first_failed: bool, commits: n | "unknown", signals: { reverts, revert_scope:
"phase"|"feature", follow_ups, reruns, flaky } each n | "unknown"`.

`red_first_failed` is true when any committed `round-k.md` of the phase has `tdd_check: fail` or
`tdd_check: unavailable` (the committed `tdd-check.json` holds only the last run; PLAN-FRESH-1-004).

## Scorecard — `docs/governance/profile-scorecard.md`

Generated header; per-profile table (n per aggregate; commits per phase labelled fold-dependent); comparison table
(specialist value (n) | Ivan value (n), or "insufficient data"); before/after amendment split; amendment candidates
with quoted findings; unattributed rows; uncategorized values. See
[contracts/scorecard-cli.md](contracts/scorecard-cli.md).

## State transitions

- Phase routing: none → `route.json` written and committed by the orchestrator (implement step) → read-only.
- Landing record: none → `start.sha` (landing starts) → written (landing, `squash: null`, `head: null`) → squash
  and head recorded (after merge, operator gate).
- Snapshot source: absent → `read:false` or `read:true` (each refresh rewrites the file).
