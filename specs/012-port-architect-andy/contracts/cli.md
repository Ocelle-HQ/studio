# CLI contract: architecture-check.sh / architecture-evidence.mjs

`tooling/speckit/bin/architecture-check.sh <mode> [phase] [--head <sha>]` resolves the current feature from
`.specify/feature.json` (`specs/NNN-x` or `ops/NNN-x` inside the repository) and runs
`node tooling/speckit/bin/architecture-evidence.mjs <mode> <feature> [phase] [--head <sha>]`. Each mode prints one
JSON object on stdout. Errors go to stderr as `architecture-evidence: <message>`. No output ever contains the
operator id.

| Mode | Prints | Exit |
|---|---|---|
| `required` | `{"applicable":bool}` (D1: class and `architecture_legacy`) | 0; 2 when the class or `classes.json` cannot be read, or the legacy list is malformed |
| `execution-input` | `{"applicable","stage":"execution","round","input_digest","file","reused","decisions"}` | 0, also when the latest receipt is stale (`round` is then N+1); 2 for a refusal |
| `execution-status` | `{"applicable","file","round","ready","blocking","operator_required","overruled","remediate","digest"}` | 0 when not applicable, or current, committed and clean; 4 when the operator is required; 2 otherwise |
| `phase-input N` | `{"applicable","stage":"phase","phase","round","base","head","file","reused","decisions"}` | 0; 3 for a stale partial round (latest receipt unbound by a `reviewer-renata` round and stale); 2 for another refusal |
| `phase-status N [--head <sha>]` | `{"applicable","file","phase","round","base","head","ready","blocking","operator_required","overruled","remediate","digest"}` | 0 when not applicable, or the phase's latest receipt is committed, current for the judged head (HEAD, or the `--head` commit) and clean; 4 when the operator is required; 2 otherwise, also when `--head` does not name a commit |
| `landing-input` | `{"applicable","stage":"landing","round","base","head","file","reused","decisions"}` | 0, also when the latest receipt is stale (`round` is then N+1); 2 when the tree is dirty, `origin/main` is not included, or another refusal |
| `landing-status` | as `phase-status`, without `phase` | 0 when not applicable, or current for the candidate, based on the `origin/main` it includes, and clean; 4 when the operator is required; 2 otherwise |

- `round` is the receipt's number in its own series per stage (per phase for phases), not a review round number.
- **Judged head of `phase-status N`.** Without a flag it judges the phase's latest receipt against HEAD; it does not
  read the phase's review round files. `--head <sha>` judges it against that commit instead: `<sha>` is 7 to 64
  lowercase hex characters that `git rev-parse --verify <sha>^{commit}` resolves to a commit. Anything else (not
  hex, unknown, a tree or blob, a missing value) exits 2 with nothing on stdout. The printed `head` is the judged
  commit's full SHA. The receipt is stale (exit 2) when its `head` differs from the judged commit outside the
  review-only paths (plan D2). `--head` is accepted only by `phase-status`; every other mode exits 2 (usage error)
  when it is given. `landing-status` keeps judging HEAD (plan D6 amendment).
- On exit 4, and on exit 2 for blocking findings, a status mode still prints its JSON object on stdout, so a caller
  can tell a blocking receipt from a refusal. Every other refusal prints nothing on stdout.
- The `*-input` modes need a clean tree. Their `file` is the only path Andy may write, under scope role
  `architecture`. `decisions` lists the paths of the stage's committed operator decision records, which the
  orchestrator passes to Andy as operator facts (FR-004).
- `reused: true` means the committed receipt at `file` is already current, so Andy writes nothing.
- `blocking` counts blocking findings that the operator has not overruled. `overruled` and `remediate` list the ids
  decided in the receipt's decision record.
- Every mode refuses (exit 2) a receipt or decision record that is uncommitted, was changed or deleted by a later
  commit, or was added together with another file. It also refuses a receipt that differs from its
  `redact-sandbox-paths.sh` output or contains `human:`.
- A receipt or decision record that a side branch brings in through a `--no-ff` merge is refused: additions are read
  against the first parent, so the merge commit, not a commit of that file alone, adds it (review phase 1 round 3,
  R3-02). The flow only merges `origin/main` into the feature branch, which adds no receipt or decision record of the
  feature, so the case does not come up in the flow.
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
| `verdict.sh N` | for a `reviewer-renata` round: `phase-status N --head <the round's head>`, and the printed `file` and `digest` must equal the round's `architecture_receipt` and `architecture_digest`; for an approved operator round: `phase-status N --head <its head>` | verdict `invalid`, with the problem (a blocking receipt only for an `approved` round) |
| `units.sh` (operator-accepted branch) | `phase-status N --head <the accepted round's head>` | phase incomplete: `phase N: accepted by the operator but architecture receipt <file> is <state>` |
| `/ocelle-run`, `studio-story` | `phase-input N`, Andy, then `phase-status N` without `--head` (judged at HEAD, before Renata writes the round) | exit 3 or 4: stop for the operator (exit 4: decision record); exit 2 with the status JSON (blocking receipt): Renata's round, which binds it and carries its blocking findings; exit 2 with empty stdout (refusal): stop |
| `/ocelle-run`, `studio-sdd` | `execution-input`, then `execution-status` | exit 4: stop for the operator's decision record; exit 2: stop, or Pim's tasks fix for a remediate finding |
| `/ocelle-land` §4, after step 7's merge of `origin/main`, step 8, the §3 docs commits and the retrospective | `landing-input`, then `landing-status` (again at the CI wait, against the recorded PR head) | no handoff. Exit 4: decision record. Remediate: operator round and phase fix (rule 9), merge main again, next receipt; no fold across the merge |

## Exit codes

| Code | Meaning |
|---|---|
| 0 | ok |
| 2 | refused (missing, stale, invalid, blocking) or a usage error |
| 3 | stale partial phase round: operator recovery |
| 4 | operator architecture decision required |
