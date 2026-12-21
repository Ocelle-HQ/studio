# Contract: route-implementer CLI and routing record

```text
node tooling/speckit/bin/route-implementer.mjs <N> [--record]
```

- `<N>`: positive integer phase number of the current feature (`.specify/feature.json`, `specs/NNN-x` or `ops/NNN-x`).
- `--record`: used only by the implement step. Writes `FEATURE_DIR/reviews/phase-N/route.json` when it does not exist.

Stdout on success (exit 0), one line, sorted keys:

```json
{"paths":["crates/kitty-core/src/supervisor/mod.rs","crates/kitty-core/tests/supervisor.rs"],"phase":"2","profile":"rust-randy","rule":"stack:rust-randy"}
```

| Exit | Meaning | Stdout |
|---|---|---|
| 0 | routed | the JSON line |
| 1 | refused: invalid config (contract routing-config), non-implementer, path matched by two specialists, chosen profile without `.claude/agents/<p>.md`, no current feature, phase not in `tasks.md`, existing `route.json` names a different profile, unreadable `route.json` | nothing; reason on stderr |
| 2 | usage | nothing |

Rules (FR-004), on the phase paths left after FR-003:

| Paths | Rule | Profile |
|---|---|---|
| none | `unmatched` | default |
| all match one configured specialist P | `stack:P` | P |
| none matches a configured specialist | `unmatched` | default |
| otherwise | `mixed` | default |

`route.json` holds exactly the stdout line. Without `--record` nothing is written. With or without `--record`, an
existing `route.json` whose `profile` differs from the computed one is a refusal naming both. `/ocelle-run` uses
`--record` at "implement phase N" and reads `route.json` (never re-runs the script) at "fix phase N".
