# Data model: Architect Andy port

## Architecture receipt

The file is `reviews/execution/architecture-N.json`, `reviews/phase-P/architecture-K.json` or
`reviews/landing/architecture-N.json`. It is committed alone, append-only, and numbered from 1 without gaps in its
own series per stage (per phase for phases), independent of the phase review's round numbers. A later commit never
changes or deletes it, and a history fold keeps its adding commit as a commit by itself (plan D12). Its bytes equal their output from `redact-sandbox-paths.sh`, and it never contains `human:`
(no operator id). Its schema is
[contracts/architecture-receipt.schema.json](contracts/architecture-receipt.schema.json).

| Field | Type | Rule |
|---|---|---|
| `schema` | string | `ocelle-architecture-review/v1` |
| `reviewer` | string | `architect-andy` |
| `complete` | boolean | `true` |
| `stage` | enum | `execution`, `phase`, `landing` |
| `round` | integer ≥ 1 | equals the file's number in the stage's (or phase's) receipt series |
| `phase` | integer ≥ 1 | phase stage only; equals P |
| `base` | 40/64-hex SHA | phase: same content as `base.sha`. Landing: exactly the `origin/main` it includes. |
| `head` | 40/64-hex SHA | the candidate reviewed. Current when it has the same content as the candidate (research R-5). |
| `input_digest` | `sha256:<64 hex>` | execution stage only; equals `evidence.mjs digest tasks` |
| `topics` | array of 6 | each of the six topic ids exactly once |
| `findings` | array | may be empty |

**Encoding:** canonical JSON. Re-serializing the parsed value equals the bytes after insignificant whitespace is
removed, which rejects duplicate keys.

## Topic assessment

| Field | Rule |
|---|---|
| `id` | `boundaries`, `compatibility`, `sequencing`, `graph-and-inventory`, `enforcement`, `integration` |
| `assessment` | `checked`, `not-applicable` (needs a scope reason in `evidence`), `unknown` (needs `finding` naming a blocking finding) |
| `evidence` | non-empty |
| `finding` | `ARCH-NNN`; required when `unknown` |

## Finding

| Field | Rule |
|---|---|
| `id` | `ARCH-<digits>`, unique in the receipt |
| `severity` | `blocking` or `note` |
| `route` | `remediate` or `operator`. `operator` implies `blocking`. |
| `claim`, `evidence`, `remedy` | non-empty |

**Clean** means zero blocking findings, where a finding the operator overruled for this receipt (decision record
below) does not count. **Operator required** means at least one finding routed to the operator that has no decision.

## Operator architecture decision (`reviews/<stage>/architecture-K-decision.md`)

`<stage>` is `execution`, `phase-N` or `landing`; K is the receipt's number; at most one record per receipt.
`tooling/speckit/bin/record-gate.sh architecture` is the only writer. It is committed alone, with the subject
`docs(gate): architecture <stage> <K> by the operator`, and is never changed afterwards. A history fold keeps that
commit, subject included, as a commit by itself (plan D12).

| Part | Rule |
|---|---|
| header line | `Recorded by tooling/speckit/bin/record-gate.sh` |
| receipt | the receipt file and `sha256:<hex>` of its committed bytes |
| rows | `\| At \| Finding \| Choice \| Operator \| HEAD \| Note \|`, one per decided id |
| `Finding` | an `ARCH-NNN` that is a blocking finding of receipt K, once |
| `Choice` | `overrule` (not blocking for receipt K only) or `remediate` (stays blocking, remediate route) |
| `Operator` | `human:<id>`. The operator id appears only in Markdown flow records like this one. |

Every operator-routed finding of K is decided in the record.

## Architecture lens (plan squad)

`reviews/plan/round-R/lens-architecture.json` is the normal lens file of `speckit.squad.lens.md` (`lens`, `round`,
`input_digest`, `complete`, `findings` with `PLAN-ARCHITECTURE-R-NNN` ids and remedies), plus
`"reviewer": "architect-andy"`.

## Squad round input (`reviews/plan/round-R/input.json`)

The new field is `architecture_review: boolean`, written by `round.sh` from whether the feature has Andy (class
configuration below). The field records what the round asked for; it never decides activation. `squadStatus` judges
the latest round:

- For a feature with Andy, the field must be present and `true`, and `lenses` must contain `architecture`. A
  missing field is refused.
- For a feature without Andy, the field, if present, must be `false`, and `lenses` must not contain
  `architecture`.
- Earlier rounds without the field predate the landing and are not judged.

## Phase review round (`reviews/phase-N/round-K.md`)

For Andy features, a `reviewer-renata` round's frontmatter gains `architecture_receipt: architecture-J.json` (the
receipt it binds, current for the round's `head`) and `architecture_digest: sha256:<hex>`, the sha256 of J's
committed bytes. The finding table has one blocking row per blocking `ARCH-NNN` of J that is not overruled. Blocking
rows match `(R[0-9]+-[0-9]+|ARCH-[0-9]+)` in `verdict.sh` and `summary.sh`. An operator round
(`reviewer: human:<id>`) binds no receipt.

## Class configuration (`governance/classes.json`)

| Addition | Value |
|---|---|
| `classes.<c>.architecture_review` | true for `feature`, `architectural`, `cross-runtime-contract`, `governance-security`; false for op classes |
| `lenses.architecture` | description of the lens |
| `agent_cost.architecture_review` | 1 |
| `architecture_legacy` | list of `specs/NNN-x` directories that passed their plan gate before this feature landed; unique entries; a change is a reviewed governance edit |

A feature **has Andy** when it is under `specs/`, its class has `architecture_review: true`, and it is not in
`architecture_legacy`. Anything unreadable or malformed is an error, never "no Andy".

## State per stage

| State | Meaning | Next |
|---|---|---|
| **absent** | no receipt for the stage or round | Andy writes one (`*-input` gives the file) |
| **current, clean** | gate may pass | proceed |
| **current, blocking (remediate)** | gate refuses | fix (Pim for tasks, implementer for a phase, an operator round and phase fix for landing); new receipt at N+1 |
| **current, operator** | gate refuses (exit 4) | operator decision record for the receipt; overruled ids stop blocking it, remediate ids follow the row above |
| **stale** | the candidate or digest changed | new receipt at N+1 (exit 0). A stale phase receipt that no `reviewer-renata` round binds stops for the operator (exit 3). |
| **invalid** | malformed, uncommitted, edited or deleted later, added with other files, unredacted, holds `human:`, series gap | refuse; operator |
