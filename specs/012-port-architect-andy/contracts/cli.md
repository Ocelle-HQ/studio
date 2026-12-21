# CLI contract: architecture-check.sh / architecture-evidence.mjs

`tooling/speckit/bin/architecture-check.sh <mode> [phase]` resolves the current feature from `.specify/feature.json`
(`specs/NNN-x` or `ops/NNN-x` inside the repository) and runs
`node tooling/speckit/bin/architecture-evidence.mjs <mode> <feature> [phase]`. Each mode prints one JSON object on
stdout. Errors go to stderr as `architecture-evidence: <message>`. No output ever contains the operator id.

| Mode | Prints | Exit |
|---|---|---|
| `required` | `{"applicable":bool}` (D1: class and `architecture_legacy`) | 0; 2 when the class or `classes.json` cannot be read, or the legacy list is malformed |
| `execution-input` | `{"applicable","stage":"execution","round","input_digest","file","reused","decisions"}` | 0, also when the latest receipt is stale (`round` is then N+1); 2 for a refusal |
| `execution-status` | `{"applicable","file","round","ready","blocking","operator_required","overruled","remediate","digest"}` | 0 when not applicable, or current, committed and clean; 4 when the operator is required; 2 otherwise |
| `phase-input N` | `{"applicable","stage":"phase","phase","round","base","head","file","reused","decisions"}` | 0; 3 for a stale partial round (latest receipt unbound by a `reviewer-renata` round and stale); 2 for another refusal |
| `phase-status N` | `{"applicable","file","phase","round","base","head","ready","blocking","operator_required","overruled","remediate","digest"}` | 0 when not applicable, or the phase's latest receipt is committed, current for the head of the latest review round (HEAD when none) and clean; 4 when the operator is required; 2 otherwise |
| `landing-input` | `{"applicable","stage":"landing","round","base","head","file","reused","decisions"}` | 0, also when the latest receipt is stale (`round` is then N+1); 2 when the tree is dirty, `origin/main` is not included, or another refusal |
| `landing-status` | as `phase-status`, without `phase` | 0 when not applicable, or current for the candidate, based on the `origin/main` it includes, and clean; 4 when the operator is required; 2 otherwise |

- `round` is the receipt's number in its own series per stage (per phase for phases), not a review round number.
- The `*-input` modes need a clean tree. Their `file` is the only path Andy may write, under scope role
  `architecture`. `decisions` lists the paths of the stage's committed operator decision records, which the
  orchestrator passes to Andy as operator facts (FR-004).
- `reused: true` means the committed receipt at `file` is already current, so Andy writes nothing.
- `blocking` counts blocking findings that the operator has not overruled. `overruled` and `remediate` list the ids
  decided in the receipt's decision record.
- Every mode refuses (exit 2) a receipt or decision record that is uncommitted, was changed or deleted by a later
  commit, or was added together with another file. It also refuses a receipt that differs from its
  `redact-sandbox-paths.sh` output or contains `human:`.
- These history checks read the branch as it is, folded or not. `fold-history.sh` keeps each adding commit of a
  receipt or decision record as a commit by itself, with its message, and refuses a design fold whose range adds
  one (exit 2); see plan D12.
- In every mode, "not applicable" means a feature in `architecture_legacy`, a feature of a class without Andy, or an
  op: `{"applicable":false}` and exit 0. A feature whose applicability cannot be decided exits 2. It is never treated
  as not applicable.

## Operator decision: `record-gate.sh architecture`

`tooling/speckit/bin/record-gate.sh architecture <stage> <K> <ARCH-id>=<overrule|remediate>[,…] [note]`

- `<stage>` is `execution`, `phase-N` or `landing`, and `<K>` is the receipt's number.
- It writes `<feature>/reviews/<stage>/architecture-K-decision.md` (data model) and commits it alone as
  `docs(gate): architecture <stage> <K> by the operator`.
- It prints `{"feature","file","overruled":[…],"remediate":[…]}`, without the operator id.
- It refuses, with exit 2:
  - receipt K that is missing, uncommitted or invalid;
  - an existing record for K;
  - an id that is not a blocking finding of K, or is named twice;
  - an operator-routed finding of K left undecided;
  - a note that holds a path `redact-sandbox-paths.sh` would change.
- `.claude/settings.json` lists `record-gate.sh` under `ask`, so each call asks the human.

## Callers

| Caller | Mode | Effect of a non-zero exit |
|---|---|---|
| `record-gate.sh tasks <choice>`, every choice except `reject` | `execution-status` | refuses to record the decision |
| `verdict.sh N` | `phase-status N` for the receipt a `reviewer-renata` round binds; for an approved operator round, for its head | verdict `invalid`, with the problem |
| `units.sh` (operator-accepted branch) | `phase-status N` | phase incomplete: `phase N: accepted by the operator but architecture receipt <file> is <state>` |
| `/ocelle-run`, `studio-story` | `phase-input N`, then `phase-status N` | exit 3 or 4: stop for the operator (exit 4: decision record); exit 2: stop |
| `/ocelle-run`, `studio-sdd` | `execution-input`, then `execution-status` | exit 4: stop for the operator's decision record; exit 2: stop, or Pim's tasks fix for a remediate finding |
| `/ocelle-land` §4, after step 7's merge of `origin/main`, step 8, the §3 docs commits and the retrospective | `landing-input`, then `landing-status` (again at the CI wait, against the recorded PR head) | no handoff. Exit 4: decision record. Remediate: operator round and phase fix (rule 9), merge main again, next receipt; no fold across the merge |

## Exit codes

| Code | Meaning |
|---|---|
| 0 | ok |
| 2 | refused (missing, stale, invalid, blocking) or a usage error |
| 3 | stale partial phase round: operator recovery |
| 4 | operator architecture decision required |
