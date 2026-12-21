# CLI contract: architecture-check.sh / architecture-evidence.mjs

`tooling/speckit/bin/architecture-check.sh <mode> [phase]` resolves the current feature from `.specify/feature.json`
(`specs/NNN-x` or `ops/NNN-x` inside the repository) and runs
`node tooling/speckit/bin/architecture-evidence.mjs <mode> <feature> [phase]`. Each mode prints one JSON object on
stdout. Errors go to stderr as `architecture-evidence: <message>`.

| Mode | Prints | Exit |
|---|---|---|
| `required` | `{"applicable":bool}` (D1: round-1 `input.json` marker) | 0; 2 when the marker is unreadable or does not match the class |
| `execution-input` | `{"applicable","stage":"execution","round","input_digest","file","reused"}` | 0; 3 for a stale partial round; 2 for another refusal |
| `execution-status` | `{"applicable","file","round","ready","blocking","operator_required","digest"}` | 0 when not applicable, or current, committed and clean; 4 when the operator is required; 2 otherwise |
| `phase-input N` | `{"applicable","stage":"phase","phase","round","base","head","file","reused"}` | 0; 3 for a stale partial round; 2 for another refusal |
| `phase-status N` | `{"applicable","file","phase","round","base","head","ready","blocking","operator_required","digest"}` | 0 when not applicable, or current, committed and clean for the latest review round; 4 when the operator is required; 2 otherwise |
| `landing-input` | `{"applicable","stage":"landing","round","base","head","file","reused"}` | 0; 2 when the tree is dirty, `origin/main` is not included, or another refusal |
| `landing-status` | as `phase-status`, without `phase` | 0 when not applicable, or clean; 4 when the operator is required; 2 otherwise |

- The `*-input` modes need a clean tree. Their `file` is the only path Andy may write, under scope role
  `architecture`.
- `reused: true` means the committed receipt at `file` is already current, so Andy writes nothing.
- In every mode, "not applicable" means a legacy feature or an op: `{"applicable":false}` and exit 0. A feature
  whose applicability cannot be decided exits 2. It is never treated as not applicable.

## Callers

| Caller | Mode | Effect of a non-zero exit |
|---|---|---|
| `record-gate.sh tasks approve` | `execution-status` | refuses to record the approval |
| `verdict.sh N` | `phase-status N` (round = latest Renata round) | verdict `invalid`, with the problem |
| `units.sh` (operator-accepted branch) | `phase-status N` | phase incomplete: `phase N: accepted by the operator but architecture receipt <file> is <state>` |
| `/ocelle-run`, `studio-story` | `phase-input N`, then `phase-status N` | exit 3 or 4: stop for the operator; exit 2: stop |
| `/ocelle-run`, `studio-sdd` | `execution-input`, then `execution-status` | as above |
| `/ocelle-land` | `landing-input`, then `landing-status` | no handoff; remediate through the landing fold flow |

## Exit codes

| Code | Meaning |
|---|---|
| 0 | ok |
| 2 | refused (missing, stale, invalid, blocking) or a usage error |
| 3 | stale partial round: operator recovery |
| 4 | operator architecture decision required |
