# Data model: Gate rows in approvals.md keep an approved review fresh

## Approvals file (`<feature>/approvals.md`)

- A regular, non-executable file (mode 100644), written only by `tooling/speckit/bin/record-gate.sh`.
- Content: a header (title, one sentence, the table head and separator), then one gate row per operator answer,
  each ending in LF.
- Lifecycle: created by the first gate answer (the spec gate for a mission, the op gate for an op), then append-only.

## Gate row

`| <at> | <gate> | <choice> | human:<operator> | <head> | <note> |` followed by LF. Bytes, matched under C-locale
semantics (plan D3):

| Field | Rule |
|---|---|
| at | `YYYY-MM-DDTHH:MM:SSZ` |
| gate | `[a-z0-9]+(-[a-z0-9]+)*`, at most 40 bytes |
| choice | `[a-z]+(-[a-z]+)*`, at most 24 bytes |
| operator | `[A-Za-z0-9._-]{1,64}` after `human:` |
| head | 40 or 64 lower-case hex (R-2) |
| note | 1 to 800 bytes, no `|`, LF or NUL (R-3); `-` when the operator gave none |

## Gate-only change (A → B)

Holds when all of these hold (plan D2 steps 4 to 7):

1. The approvals file is mode 100644 in both A and B.
2. B's bytes start with A's bytes, and B is longer.
3. The rest of B (the suffix) ends in LF and has no NUL.
4. Every LF-terminated line of the suffix is a gate row.

## Freshness comparison (A, B, feature) → same | different

- same ⇔ both commits exist ∧ nothing differs outside `reviews/`, the knowledge run dir and the approvals file
  ∧ (the approvals file is unchanged ∨ the change is a gate-only change).
- Any error ⇒ different.
