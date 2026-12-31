# Contract: route-implementer CLI and routing record

```text
node tooling/speckit/bin/route-implementer.mjs <N> [--record]
```

- `<N>`: positive integer phase number of the current feature (`.specify/feature.json`, `specs/NNN-x` or `ops/NNN-x`).
- `--record`: used only at "implement phase N", through the story script `route.sh N` (called by `/ocelle-run` § 4.1
  and by the `route` step of the `studio-story` workflow). Writes `FEATURE_DIR/reviews/phase-N/route.json` when it
  does not exist; `route.sh` then commits that file alone (`chore(phase-N): routing record`, signed off), before the
  phase is implemented. Refuses (exit 1) when the routed profile's agent file differs from HEAD in the working tree.

Stdout on success (exit 0), one line, sorted keys:

```json
{"paths":["crates/kitty-core/src/supervisor/mod.rs","crates/kitty-core/tests/supervisor.rs"],"phase":"2","profile":"rust-randy","profile_section":"sha256:<64 hex>","rule":"stack:rust-randy"}
```

`profile_section`: `sha256:` + hex of the routed profile's stack section (Ivan: general notes section) in
`.claude/agents/<profile>.md` at HEAD, from its heading line up to the line before the next top-level `## ` heading
or the shared-contract begin marker (`bin/lib/profile-section.mjs`); `null` when the profile has no such section.
The scorecard uses it for amendment windows (FR-026).

| Exit | Meaning | Stdout |
|---|---|---|
| 0 | routed | the JSON line |
| 1 | refused: invalid config (contract routing-config, including `root-files.json`), non-implementer, path matched by two specialists, path token with a `..` segment or changed by normalisation, chosen profile without `.claude/agents/<p>.md`, no current feature, phase not in `tasks.md`, unreadable `route.json`, existing `route.json` naming a profile outside the implementer set or a different profile, `--record` with the chosen profile's agent file differing from HEAD, `--record` with a record path that resolves outside the feature directory (for example through a symlink), git not found in its fixed locations (`git not found in ...`) | nothing; reason on stderr |
| 2 | usage | nothing |

Rules (FR-004), on the phase paths left after FR-003:

| Paths | Rule | Profile |
|---|---|---|
| none | `unmatched` | default |
| all match one configured specialist P | `stack:P` | P |
| none matches a configured specialist | `unmatched` | default |
| otherwise | `mixed` | default |

`route.json` holds exactly the stdout line. Without `--record` nothing is written. With or without `--record`, an
existing `route.json` whose `profile` differs from the computed one is a refusal naming both, and one whose
`profile` is outside the implementer set is a refusal naming it. `profile_section` is not compared: a later run
prints the current hash, the record keeps the one from routing time.

## `route.sh` (story extension script)

```text
.specify/extensions/story/scripts/route.sh <N>
```

Runs `node tooling/speckit/bin/route-implementer.mjs <N> --record`; on exit 0, commits
`FEATURE_DIR/reviews/phase-<N>/route.json` alone with `git commit -s` whenever HEAD does not hold it, also when an
earlier run wrote it and that commit was refused (nothing to commit when HEAD already holds the record), then prints
the routing line, which the workflow engine exposes as `steps.route.output.data` (as for `verdict.sh`). It never
exits 0 unless HEAD holds the record. Any non-zero exit of the router is its exit; nothing is committed.

## Workflow engine

`tooling/speckit/workflows/studio-story/workflow.yml` (version 1.1.0): step `route` (shell, `route.sh
{{ inputs.phase }}`, `output_format: json`) after `base` and before `implement`; `implement` and `fix` pass
`phase=<N> profile={{ steps.route.output.data.profile }}`. `speckit.story.implement` and `speckit.story.fix` accept an
optional `profile=<p>`: they refuse unless it equals the `profile` in `reviews/phase-N/route.json`, and then follow
`.claude/agents/<p>.md` (its stack or general notes section and the shared contract).

Custody: `scope-check.sh` treats `*/reviews/phase-*/route.json` as an anchor: the review role and the implement role
may not write it. `/ocelle-run` uses `--record` (through `route.sh`) at "implement phase N" and reads `route.json` (never re-runs the
script) at "fix phase N". `/ocelle-land` takes the profile for a landing fix of a phase that has a `route.json` from
that file and never re-runs the script for it; only a phase without a record (for example a contributor PR) is
routed by running the script without `--record`.
