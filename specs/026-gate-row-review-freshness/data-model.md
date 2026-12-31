# Data model: Gate rows in approvals.md keep an approved review fresh

## Approvals file (`<feature>/approvals.md`)

- A regular, non-executable file (mode 100644), written only by `tooling/speckit/bin/record-gate.sh`, run by the
  orchestrator. An operator record: `scope-check.sh` refuses it for every delegated role (plan D10, spec FR-011).
- Content: a header (title, one sentence, the table head and separator), then one gate row per operator answer,
  each ending in LF.
- Lifecycle: created by the first gate answer (the spec gate for a mission, the op gate for an op), then append-only.

## Gate row

`| <at> | <gate> | <choice> | human:<operator> | <head> | <note> |` followed by LF. Bytes, matched under C-locale
semantics (plan D3):

| Field | Rule |
|---|---|
| at | `YYYY-MM-DDTHH:MM:SSZ`, month 01-12, day 01-31, hour 00-23, minute and second 00-59 |
| gate | `[a-z0-9]+(-[a-z0-9]+)*`, at most 40 bytes, not `architecture` |
| choice | `[a-z]+(-[a-z]+)*`, at most 24 bytes |
| operator | `[A-Za-z0-9._-]{1,64}` after `human:` |
| head | lower-case hex, exactly 40 when `git rev-parse --show-object-format` is `sha1`, 64 when it is `sha256` (R-2) |
| note | `-` when the operator gave none; else 1 to 1200 bytes, at most 200 of them outside 0x80-0xBF, none of them `|` or a control byte 0x00-0x1F or 0x7F (R-3) |

## Gate-only change (A → B)

Holds when all of these hold (plan D2 steps 4 to 8):

1. The approvals file is mode 100644 in both A and B.
2. A's file is empty or ends in LF.
3. B's bytes start with A's bytes, and B is longer.
4. The rest of B (the suffix) ends in LF and has no NUL.
5. The repository's object format is `sha1` or `sha256`.
6. Every LF-terminated line of the suffix is a gate row whose head has that format's length.

## Freshness comparison (A, B, feature) → same | different

- One-way: A is the reference commit, B the commit judged against it (plan D1 lists each caller's order).
- same ⇔ both commits exist ∧ nothing differs outside `reviews/`, the knowledge run dir and the approvals file
  ∧ (the approvals file is unchanged ∨ the change from A to B is a gate-only change).
- Any error ⇒ different.
