# Implementation Plan: Which new Kiblet actions the desktop app may use

**Branch**: `claude/kiblet-new-actions` | **Date**: 2026-12-31 | **Spec**: [spec.md](spec.md)

**Input**: `specs/034-kiblet-new-actions/spec.md` (approved 2026-12-31, `approvals.md`), triage
`triage/034-kiblet-new-actions.md`.

## Summary

One phase, governance text and its guard, no product code:

1. **Guard** first (`tooling/speckit/test/constitution-ii.test.mjs`): the new digest of the record, a check that the
   earlier text of the record is untouched, and the new lens texts.
2. **Decision record** (`specs/029-constitution-kiblet-boundary/spec.md`): the two edits of the spec, verbatim.
3. **Derived guidance** (`tooling/speckit/governance/classes.json`): one string more in three lenses.

The constitution does not change.

## Technical Context

**Language/Version**: Markdown, JSON, and a Node.js ESM test on the repository's pinned Node.

**Primary Dependencies**: none new. **Storage**: N/A. **Performance Goals**: N/A.

**Testing**: `node --test tooling/speckit/test/constitution-ii.test.mjs` (in `test:scripts`), `pnpm test:scripts`,
`npm run hygiene`.

**Target Platform**: CI and local runs. **Project Type**: governance text and flow tooling.

**Constraints**: the text of the record is the approved text of the spec, verbatim; no present sentence of the record or
of a lens changes.

**Scale/Scope**: one section in one record, three strings in one JSON file, one test file.

## Constitution Check

*GATE: must pass before research; checked again after design.*

| Principle | Check | Result |
|---|---|---|
| I | No screen changes. The lenses keep "no I/O". | Pass |
| II | Text untouched, pinned by G10. The record that it names grows by the operator's decision. | Pass |
| III, IV, V | No contract, type, fixture or UI. | Pass |
| VII | No secret, private path or operator id in the new text; hygiene on every commit. | Pass |
| VIII | The guard alone is the red commit. | Pass |
| IX | Spec check, squad, analysis, architecture, phase and landing reviews; the operator merges. | Pass |
| X | Every commit signed off, conventional subject. | Pass |
| Governance | A governance-security pull request with the operator's approval (029 FR-023). | Pass |

After design: unchanged.

## Design

### P1. Decision record

The two edits of "The addition" in `spec.md`, byte for byte, without the fences around them. Edit 1 goes after the
`**Status**` line, edit 2 to the end of the file. The file ends with one line break.

### P2. Lenses

Each lens keeps its present string and gets, after one space, the string below.

`rust-host`:

```text
Addition 1 of that record (corrections and the map): only the actions in its table are added; a write there names exactly what was shown and not left out, at least two parts of an entry, and is sent only after an act of the person for exactly that one item; one press never answers several entries, Studio never joins or separates by itself, and a yes for a rule is never part of joining; if the item is known to have changed, nothing is sent; the text of corrections and groups, the data of the map and the words of a search stay in memory and never reach a log, an event for diagnostics, a diagnostic report, a crash message or a file.
```

`lit` and `svelte`, the same string in both:

```text
Addition 1 of that record (corrections and the map): an intent that joins or separates corrections, or says that a joined group needs no rule, comes only from a press of the person for exactly that one item, names exactly what was shown and not left out, and never approves a rule; one press answers one entry; separating the corrections of a proposal and saying that no rule is needed also need a confirmation; before each of these the page shows every text of the item in full with hidden characters marked, and before separating it says that this is lasting; leaving a part out of an entry sends nothing; private text never reaches a log, an event for diagnostics or a file, and fixtures hold made-up text only.
```

`rust-randy.md` and `architecture-review.md` stay as they are: their Kiblet sentences point to the record and agree with it.

### P3. Guard test

| # | Assertion | Red at base | Covers |
|---|---|---|---|
| G1 to G7, G9 to G12 | as today | no | MR-002 |
| G8 | each of the three lenses is exactly its present string plus the string of P2 | yes | MR-003, MR-004 |
| G13 | the SHA-256 of the record equals the new literal | yes | MR-001, MR-003 |
| G14 | the record holds edit 1 once and one heading of edit 2; without both edits its SHA-256 is the literal of G13 from before this mission | yes | MR-001, MR-003, SC-003 |

Expected texts are literals in the test. The new digest is computed before the red commit from the record with both edits
put in, in a temporary copy outside the repository. The header and the names of G8, G13 and G14 say "034" where they mean
this mission.

### P4. What this does not do

No check reads product code: there is none yet. #214 brings the tests for the limits. #211 needs one extra sentence on
its screens (D29); changing the issue text is GitHub state and left to the operator.

The branch of #190 (`claude/kiblet-rules-screens`) changes the beginning of the `lit` lens and adds a row to
`architecture-review.md`. Whichever lands second merges both texts and updates G8.

## Project Structure

```text
specs/034-kiblet-new-actions/                  # how the record was extended
specs/029-constitution-kiblet-boundary/spec.md # P1
tooling/speckit/governance/classes.json        # P2
tooling/speckit/test/constitution-ii.test.mjs  # P3
```

No `contracts/`: the change has no external interface.

## Phasing

One phase, by the routed implementer:

1. Red (`red.sh`): only the guard file. It fails on G8, G13 and G14, and nothing else.
2. Green: P1 and P2. The guard passes.

The record and the lenses land in one pull request, so `main` never has one without the other.

## Complexity Tracking

None.
