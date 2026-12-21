# Data model: Architect Andy port

## Architecture receipt

The file is `reviews/execution/architecture-N.json`, `reviews/phase-P/architecture-K.json` or
`reviews/landing/architecture-N.json`. It is committed alone, append-only, and numbered from 1 without gaps. Its
schema is [contracts/architecture-receipt.schema.json](contracts/architecture-receipt.schema.json).

| Field | Type | Rule |
|---|---|---|
| `schema` | string | `ocelle-architecture-review/v1` |
| `reviewer` | string | `architect-andy` |
| `complete` | boolean | `true` |
| `stage` | enum | `execution`, `phase`, `landing` |
| `round` | integer ≥ 1 | equals the file's number. For a phase it also equals the Renata round it precedes. |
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

**Clean** means zero blocking findings. **Operator required** means at least one finding routed to the operator.

## Architecture lens (plan squad)

`reviews/plan/round-R/lens-architecture.json` is the normal lens file of `speckit.squad.lens.md` (`lens`, `round`,
`input_digest`, `complete`, `findings` with `PLAN-ARCHITECTURE-R-NNN` ids and remedies), plus
`"reviewer": "architect-andy"`.

## Squad round input (`reviews/plan/round-R/input.json`)

The new field is `architecture_review: boolean`, written by `round.sh` from the class.

- If the field is present, it must equal the class value.
- If it is true, `lenses` must contain `architecture`.
- If round 1 has no such field, the feature is legacy and gets no Andy.

## Phase review round (`reviews/phase-N/round-K.md`)

The frontmatter gains `architecture_digest: sha256:<hex>`, for Andy features only. It is the sha256 of the committed
bytes of `architecture-K.json`. The finding table copies each blocking `ARCH-NNN` as a blocking row.

## Class configuration (`governance/classes.json`)

| Addition | Value |
|---|---|
| `classes.<c>.architecture_review` | true for `feature`, `architectural`, `cross-runtime-contract`, `governance-security`; false for op classes |
| `lenses.architecture` | description of the lens |
| `agent_cost.architecture_review` | 1 |

## State per stage

| State | Meaning | Next |
|---|---|---|
| **absent** | no receipt for the stage or round | Andy writes one (`*-input` gives the file) |
| **current, clean** | gate may pass | proceed |
| **current, blocking (remediate)** | gate refuses | fix (Pim for tasks, implementer for a phase, landing fold); new receipt at N+1 |
| **current, operator** | gate refuses | operator decision, then a new receipt |
| **stale** | the candidate or digest changed | new receipt at N+1. A stale partial phase round stops for the operator. |
| **invalid** | malformed, uncommitted, edited, series gap | refuse; operator |
