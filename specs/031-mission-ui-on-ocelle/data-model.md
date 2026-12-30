# Data model: records of mission 031

No runtime data changes. These are the records the mission keeps in the feature directory.

## Mapping record entry (`contracts/ocelle-mapping.md`, FR-021)

| Field | Meaning |
|---|---|
| Spec Kitty primitive | element tag or class family |
| Ocelle counterpart | tag(s) at `ca11119` |
| Difference | attribute, value, slot, part, event or default that differs: Spec Kitty value, Ocelle value |
| Decision | `mapped`, `re-dispatched`, `dropped` (reason, visible effect), `gap` (issue) |
| Files | element directories that use it |

Validation: one entry per each of the 12 elements and 9 class families; every difference has a decision; every
dropped `::part()` override names its file and visible effect.

## Token gap record (`token-gaps.md`, FR-020)

| Field | Meaning |
|---|---|
| Id | `TG-NN` |
| `--sk-*` name | one of the 55 names used in project CSS |
| Uses | count and files (mission-ui, mission-shell) |
| Effect | what falls back once only Ocelle tokens are loaded |
| Tests | listed tests that depend on it (below) |

Seeded in phase 1 from the code; completed in phases 2-3.

## Listed test (`token-gaps.md` § Listed tests, D4, SPEC-2-02)

| Field | Meaning |
|---|---|
| Test | file and full test name |
| Assertion | the failing assertion with expected and received values, as vitest reports them |
| Property | the `--sk-*` property the asserted value comes from |
| Token gap | the `TG-NN` entry it matches |
| Run | phase head SHA of the recorded run |
| Handed to | #9 |

A failing test that cannot fill every field is not listable and blocks landing.

## Load baseline (`reviews/phase-1/load-baseline.md`)

Every failing mission-ui and mission-shell test at phase 1's head with its first failing assertion, grouped by the
phase 2 group (G1-G7) expected to turn it green, or by token gap entry.

## Registration rule

See `contracts/registration.md`. Entities: a source module, the set of `ocelle-*` tags it renders, the set of
per-element entries it imports; the two sets are equal.
