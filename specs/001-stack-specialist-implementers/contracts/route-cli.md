# Contract: route-implementer CLI and routing record

```text
node tooling/speckit/bin/route-implementer.mjs <N> [--record]
```

- `<N>`: positive integer phase number of the current feature (`.specify/feature.json`, `specs/NNN-x` or `ops/NNN-x`).
- `--record`: used only by `/ocelle-run` at "implement phase N". Writes `FEATURE_DIR/reviews/phase-N/route.json` when
  it does not exist; the orchestrator then commits that file alone, before delegating the phase.

Stdout on success (exit 0), one line, sorted keys:

```json
{"paths":["crates/kitty-core/src/supervisor/mod.rs","crates/kitty-core/tests/supervisor.rs"],"phase":"2","profile":"rust-randy","rule":"stack:rust-randy"}
```

| Exit | Meaning | Stdout |
|---|---|---|
| 0 | routed | the JSON line |
| 1 | refused: invalid config (contract routing-config, including `root-files.json`), non-implementer, path matched by two specialists, path token with a `..` segment or changed by normalisation, chosen profile without `.claude/agents/<p>.md`, no current feature, phase not in `tasks.md`, unreadable `route.json`, existing `route.json` naming a profile outside the implementer set or a different profile | nothing; reason on stderr |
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
`profile` is outside the implementer set is a refusal naming it.

Custody: `scope-check.sh` treats `*/reviews/phase-*/route.json` as an anchor: the review role and the implement role
may not write it. `/ocelle-run` uses `--record` at "implement phase N" and reads `route.json` (never re-runs the
script) at "fix phase N". `/ocelle-land` takes the profile for a landing fix of a phase that has a `route.json` from
that file and never re-runs the script for it; only a phase without a record (for example a contributor PR) is
routed by running the script without `--record`.
