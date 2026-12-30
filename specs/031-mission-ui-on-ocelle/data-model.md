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

Seeded in phase 1 from the code; completed in phase 2 (G8 included). Its hand-off section states the judging rule for other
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
phase 2 group (G1-G8) expected to turn it green, or by token gap entry; and, in its own section, every failing test of
the `node` story suite at the same head with its first failing assertion, or the statement that it has none (G1's red
adds `scripts/import-boundaries.test.mjs`, so `red.sh` runs the `node` suite there; analysis L13).

## Group red evidence (`reviews/phase-2/red-G<n>.md`, `reviews/phase-3/red-P3.md`)

| Field | Meaning |
|---|---|
| Group | G1-G8 in phase 2; `P3` for phase 3's one red |
| Red commit | SHA |
| Parent commit | SHA of the red commit's parent: for G1 the phase-2 scaffold commit, for G2-G8 the previous group's green commit, for `P3` the phase-2 head |
| Parent failures | the tests failing at the parent commit, each with its first failing assertion, from the story reporter's per-file results of the same story suites run at that commit, redacted; for G1, `load-baseline.md`, its mission-ui, mission-shell and `node` sections (the scaffold adds only a module no test imports before G1's red); a suite run at G1's red that `load-baseline.md` does not cover takes its parent failures from a run of it at the scaffold commit (analysis L13) |
| Failing tests | test ids failing at the red commit, from the story reporter's per-file results, redacted, each with its first failing assertion at the red; a test id counts when it is not among the parent failures, or when it is among them and its first failing assertion at the red differs from its first failing assertion at the parent (the entry then also gives the parent's assertion) |
| Group's tests | the new or changed tests of the group; each must appear among the failing tests, or be declared a regression check; support modules and fixtures in the red commit are listed as support, not as tests |

**Tests that already fail before a red** (analysis I7 = a, corrected by I8 and ARCH-005): a test counts as failing at
a red only when the red changed its outcome, judged against the red commit's parent, not against `load-baseline.md`.
The red commit changes only test files, so the code at the red and at its parent is the same, and a test that passes
at the parent and fails at the red, or fails at both with a different first failing assertion, does so because of the
red's test changes. `load-baseline.md` is taken at phase 1's head, and the heads after the G1-G7 greens are not
green, so earlier greens move the first failing assertion of many baseline tests; comparing with `load-baseline.md`
from G2 on would let a red count a test whose changed assertion never failed first. Assertions are compared by their
source text and vitest's failure message (expected and received); a line number that moved alone is not a difference.
A test still failing first on the same assertion as at the parent is not among the failing tests, so a red is never
satisfied by failures it did not cause; if it is one of the group's tests, the red does not show it and the reviewer
rejects the group's red (plan § Evidence).

**The shell's registration proofs** (analysis C2 = a): in `red-G8.md` the shell static guard's real-source cases and
the shell standalone registration test are among the failing tests, never declared regression checks, because G8's
green is the change that makes mission-shell register what it renders; the full-shell `banners`, `refresh` and `props`
tests reach mission-ui's registration and cannot stand in for them. Only the static guard's planted-fixture
rejections and the `refresh: <name> has none` cases are regression checks there. In `red-P3.md` the shell
retired-selector guard is a regression check and the layering cases are the failing tests.

## Registration rule

See `contracts/registration.md`. Entities: a source module, the set of `ocelle-*` tags it renders, the set of
per-element entries it imports; the two sets are equal.
