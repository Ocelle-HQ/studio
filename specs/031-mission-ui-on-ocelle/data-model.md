# Data model: records of mission 031

No runtime data changes. These are the records the mission keeps in the feature directory.

## Mapping record entry (`contracts/ocelle-mapping.md`, FR-021)

| Field | Meaning |
|---|---|
| Spec Kitty primitive | element tag or class family |
| Ocelle counterpart | tag(s) at `ca11119` |
| Difference | attribute, value, slot, part, event, role or default that differs: Spec Kitty value, Ocelle value |
| Decision | `mapped`, `re-dispatched`, `stopped`, `kept` (non-paint part rule, reason), `dropped` (reason, visible effect), `gap` (issue, operator-approved exception, sunset) |
| Files | element directories that use it |

Validation: one entry per each of the 12 elements and 9 class families; every difference has a decision; every
dropped `::part()` override names its file and visible effect; every gap names its issue (#201, #202) and the
existing tests that keep their assertions.

## Event decision (`contracts/ocelle-mapping.md` § Events, D6)

| Field | Meaning |
|---|---|
| Event | an event an in-scope Ocelle element dispatches (manifest at `ca11119`) |
| Studio use | listened to and re-dispatched as a named `sk-*` event, or not used |
| Decision | `stopped` at the Studio element's shadow root or the shell boundary, or `allowed` (native UI event, reason) |

## Listed change (`contracts/ocelle-mapping.md` § Listed changes, plan D13, FR-019 as amended)

| Field | Meaning |
|---|---|
| Test | file, line range and test name of the existing assertion |
| Old behaviour | what it asserted |
| New behaviour | Ocelle's behaviour that replaces it, and the documented observable the new assertion reads |
| Effect | the effect for keyboard and assistive-technology users |
| New red test | the test that pins the new behaviour, committed failing first |
| Fork | PLAN-A11Y-1-001 (a) or PLAN-A11Y-1-005 (a) |

Only the rows plan D13 lists exist. Any other change to a keyboard or accessibility assertion is not allowed.

## Rewrite row (`contracts/ocelle-mapping.md` § Rewrite table, PLAN-TESTABILITY-1-004)

| Field | Meaning |
|---|---|
| Test | an existing keyboard or accessibility assertion on a Spec Kitty internal |
| Old observable | the internal it read (instance type, class, inner attribute, `--sk-*` value) |
| New observable | the documented observable (focused host's `localName` and row id, accessibility-tree role and name, focus ring present: outline or box-shadow style not `none`, non-zero width) |

The asserted behaviour stays the same; only the way it is observed changes.

## Token gap record (`token-gaps.md`, FR-020)

The record is `specs/031-mission-ui-on-ocelle/token-gaps.md`; this section is its schema.

| Field | Meaning |
|---|---|
| Id | `TG-NN` |
| `--sk-*` name | one of the 55 names used in project CSS |
| Uses | count and files (mission-ui, mission-shell) |
| Effect | what falls back once only Ocelle tokens are loaded |
| Tests | listed tests that depend on it (below) |

Seeded in phase 1 from the code; completed in phases 2-3. Its hand-off section states the judging rule for other
missions' phases until #9 (plan § Complexity Tracking): the failing set must equal the listed set at a named commit.

## Listed test (`token-gaps.md` § Listed tests, D4, SPEC-2-02)

| Field | Meaning |
|---|---|
| Test | file and full test name |
| Assertion | the failing assertion with expected and received values, as vitest reports them |
| Property | the `--sk-*` property the asserted value comes from |
| Token gap | the `TG-NN` entry it matches |
| Run | phase head SHA of the recorded run |
| Handed to | #9 |

A failing test that cannot fill every field is not listable and blocks landing. A keyboard or accessibility test
(`*.a11y.test.ts`, `*.keyboard.test.ts`, or any test asserting focus, a focus ring, role, accessible name,
announcement, contrast or forced colours) is never listable, whatever its failure message: it is rewritten to an
observable that does not depend on a `--sk-*` value and passes. A contrast failure is a blocking token gap
(`token-gaps.md` § Blocking, with screen, theme, text and measured ratio) for the operator to handle per screen.

## Load baseline (`reviews/phase-1/load-baseline.md`)

Every failing mission-ui and mission-shell test at phase 1's head with its first failing assertion, grouped by the
phase 2 group (G1-G7) expected to turn it green, or by token gap entry.

## Group red evidence (`reviews/phase-2/red-G<n>.md`)

| Field | Meaning |
|---|---|
| Group | G1-G7 |
| Red commit | SHA |
| Failing tests | test ids failing at the red commit, from the story reporter's per-file results, redacted, each with its first failing assertion at the red; a test id counts when it is not in `load-baseline.md`, or when it is in `load-baseline.md` and its first failing assertion at the red differs from the one `load-baseline.md` records (the entry then also gives that recorded assertion) |
| Group's tests | the new or changed tests of the group; each must appear among the failing tests, or be declared a regression check |

**Baseline tests at a group's red** (analysis I7 = a): a test that already fails in `load-baseline.md` counts as
failing at the group's red only when its first failing assertion at the red differs from the one `load-baseline.md`
records, that is, when the red re-pointed, added or changed the assertion that now fails first. Assertions are compared
by their source text and vitest's failure message (expected and received); a line number that moved alone is not a
difference. A baseline test still failing first on its recorded assertion is not among the failing tests, so a red is
never satisfied by baseline failures alone; if it is one of the group's tests, the red does not show it and the
reviewer rejects the group's red (plan § Evidence).

## Registration rule

See `contracts/registration.md`. Entities: a source module, the set of `ocelle-*` tags it renders, the set of
per-element entries it imports; the two sets are equal.
