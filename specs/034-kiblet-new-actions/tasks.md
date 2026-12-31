---
description: "Tasks for Addition 1 of the Kiblet decision record and its guard"
---

# Tasks: Which new Kiblet actions the desktop app may use

**Input**: `specs/034-kiblet-new-actions/`: plan.md (P1 to P5, Phasing), spec.md (US1 to US3, MR-001 to MR-006, "The
addition"), research.md, data-model.md, quickstart.md.

**Tests**: required (constitution VIII; MR-005). The phase starts with one tests-only red commit, recorded with
`red.sh 1 phase`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: US1 to US3 from spec.md

---

## Phase 1: Addition 1 of the Kiblet record, guard first (User Stories 1-3)

**Goal**: the record of 029 holds the approved addition and nothing else changed in it, the three lenses say the same, and
the guard pins both.

**Independent test**: `node --test tooling/speckit/test/constitution-ii.test.mjs`, `pnpm test:scripts` and
`npm run hygiene` pass at the phase head; quickstart.md steps 1 to 7.

### Red: guard first (one tests-only commit, then `red.sh 1 phase`)

- [X] T001 [US1] [US2] [US3] Extend `tooling/speckit/test/constitution-ii.test.mjs` as plan.md P3 says: change G8 and G13,
  add G14, and correct the header and names. The lens strings are literals copied from plan.md P2. Compute the new digest
  of G13 from a temporary copy of the record, outside the repository, with both edits of spec.md put in as plan.md P1 says.
  G14 also fails when edit 1 or the heading of edit 2 is missing or there twice. No other assertion changes.
- [X] T002 Run `npm run hygiene` (0 findings), commit T001 alone (tests only, `test(governance): …`, signed off) and run
  `.specify/extensions/story/scripts/red.sh 1 phase`. The result must be `red: true`, with assertion failures only, on G8,
  G13 and G14; every other check passes.

### Green

- [X] T003 [P] [US1] [US2] [US3] Put the two edits of "The addition" into
  `specs/029-constitution-kiblet-boundary/spec.md`, byte for byte, as plan.md P1 says. Nothing else in the file changes.
- [X] T004 [P] [US1] [US2] In `tooling/speckit/governance/classes.json` add to the lenses `rust-host`, `lit` and `svelte`,
  after the present string and one space, the exact string of plan.md P2 for that lens. Nothing else in the file changes.
- [X] T005 Run the guard and `npm run hygiene`, then `pnpm test:scripts`; all pass. Check quickstart.md steps 2, 5 and 6.
  Commit T003 and T004 with the ticked tasks (`docs(governance): …`, signed off).

**Checkpoint**: ready for `tdd-check.sh 1`, the architecture receipt and the phase review.

**Phase review**: its scope includes quickstart.md steps 3 and 4. The review records a result for all 14 cells (SC-001) and
all 22 examples (SC-002). The orchestrator checks that before the gate "feature"; if one is missing, the review is not
complete.

---

## Dependencies & execution order

- T001 before T002; T002 before T003 and T004, which change different files; T005 last.
- After T002 the text of "The addition" in this mission's spec.md and the record change only together with the guard.

## Implementation strategy

One phase, delivered whole: the record, the lenses and the guard belong together. Opening and merging the pull request is
left to the operator.
