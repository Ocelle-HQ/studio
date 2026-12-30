---
description: "Tasks for the Kiblet rule of principle II and its guard"
---

# Tasks: How Studio may write to Kiblet and where the password is typed

**Input**: `specs/029-constitution-kiblet-boundary/`: plan.md (P1 to P5, Phasing), spec.md (US1 to US5, FR-001 to
FR-023, decisions D1 to D26, the settled text), research.md (R1 to R7), data-model.md, quickstart.md.

**Tests**: required (constitution VIII; FR-021). The phase starts with one tests-only red commit (T001, T002), recorded
with `red.sh 1 phase`.

**One phase** (plan.md, Phasing), run by hand by the orchestrator as in mission 021. The guard, the derived texts and
the constitution edit cannot go green separately. Story labels show which user story each task serves. Tasks marked
**(orchestrator)** are not done by the implementer: `scope-check.sh` denies `.specify/memory/constitution.md` to that
role, and FR-017 gives the edit to the orchestrator.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: US1 to US5 from spec.md

---

## Phase 1: The Kiblet rule of principle II, guard first (User Stories 1-5)

**Goal**: principle II holds the operator's settled text (D15), every other sentence and principle is unchanged, the
derived guidance says the same, and the guard pins the full text of principle II and the decision record.

**Independent test**: `node --test tooling/speckit/test/constitution-ii.test.mjs`, `pnpm test:scripts` and
`npm run hygiene` pass at the phase head; quickstart.md steps 1 to 7.

### Red: guard first (one tests-only commit, then `red.sh 1 phase`)

- [X] T001 [US1] [US2] [US3] [US4] [US5] Extend `tooling/speckit/test/constitution-ii.test.mjs` as plan.md P3 says:
  change G6, G7 and G8, add G10 to G13, and correct the header, the names and the messages that P3 lists. Expected
  texts are literals copied from the spec's "Settled text" and from plan.md P1 and P2, never read from a file at run
  time; G13 reads the spec only for its SHA-256. G10 and G11 use the same comparison function. G11 also checks that the
  comparison passes when only the line breaks of the literal change (US5, scenario 3). The assertions of G1 to G5 and G9
  do not change. Covers the "Pinned by" column of data-model.md.
- [X] T002 Run `npm run hygiene` (0 findings), commit T001 alone (tests only, `test(governance): …`, signed off) and run
  `.specify/extensions/story/scripts/red.sh 1 phase`. The result must be `red: true`, with assertion failures only, on
  G6, G7, G8, G10 and G12; G1 to G5, G9, G11 and G13 pass. **Approved deviation** (the "Red at base" column of plan.md
  P3): "every new test must fail" of `speckit.story.implement` does not hold for G11 and G13. G11 tests the comparison
  itself, and G13 pins a record that is already complete.

### Green: implementer

- [ ] T003 [P] [US1] [US2] [US3] In `tooling/speckit/governance/classes.json` add to the lenses `rust-host`, `lit` and
  `svelte`, after the present string and one space, the exact string of plan.md P2 for that lens. Nothing else in the
  file changes.
- [ ] T004 [P] [US1] [US2] [US3] In `.claude/agents/rust-randy.md` ("Host boundaries", after the bullet about the
  Tauri webview) add the bullet of plan.md P2. The shared contract block stays the same as in the other profiles.
- [ ] T005 [P] [US1] [US3] In `tooling/speckit/architecture-review.md` ("Studio's architectural units") add the sentence
  and the governing source of plan.md P2 to the `crates/` row and to the row of `apps/desktop` and `apps/dashboard`.
- [ ] T006 Run the guard and `npm run hygiene`. The guard must now fail on G6, G7 and G10 only. Commit T003 to T005
  (`docs(governance): …`, signed off). **Approved deviation** (plan.md, Phasing step 2, approved at the plan gate): "All
  tests must pass" of `speckit.story.implement` does not hold here. The implementer reports the three failing assertions
  and stops; it does not edit `.specify/memory/constitution.md` or `spec.md`.

### Green: orchestrator

- [ ] T007 [US1] [US2] [US3] [US4] **(orchestrator)** Prepare the edit of plan.md P1 in
  `.specify/memory/constitution.md`: the settled text at its place in principle II, the parenthesis in "What this
  replaces", version `1.2.0` and Last Amended as the date of the commit. Show the whole diff to the operator and ask
  `approve` / `reject`. Record the answer with
  `tooling/speckit/bin/record-gate.sh constitution <choice> "constitution.md sha256 <digest of the shown file>"`, so
  that the row in `approvals.md` names the approved bytes.
  - `approve`: check that the file still has this digest, then commit it alone as `docs(constitution): add the limits for
    Kiblet to principle II (#188)`, signed off. If the date changed since, show it again.
  - `reject`: undo the edit, commit nothing and stop. Another wording changes D15, so it goes back to the spec.
- [ ] T008 [US4] [US5] **(orchestrator)** Run the guard, `pnpm test:scripts` and `npm run hygiene` (all pass, 0
  findings), then quickstart.md steps 2, 5 and 6. Tick T007 and T008 in
  `specs/029-constitution-kiblet-boundary/tasks.md` and commit (`docs(tasks): …`, signed off).

**Checkpoint**: guard, `test:scripts` and hygiene are green. Ready for `tdd-check.sh 1`, the architecture receipt and
the phase review, with the constitution commit inside the review's `base..HEAD` diff.

**Phase review**: its scope includes quickstart.md steps 3 and 4, and the orchestrator names both in the brief. The
review records a result for all 20 cells (SC-001) and all 45 edge cases (SC-002). The orchestrator checks that before
the gate "feature"; if one is missing, the review is not complete.

---

## Dependencies & execution order

- T001 before T002 (red commit); T002 before T003 to T005.
- T003, T004 and T005 change different files and can run in parallel; T006 commits them.
- T006 (the implementer stops) before T007; T007 before T008; T008 before `tdd-check.sh 1` and the phase review.
- After T002, `spec.md` changes only together with G13 (FR-023).

## Parallel example

```text
T003 classes.json  ||  T004 rust-randy.md  ||  T005 architecture-review.md
```

## Implementation strategy

One phase, delivered whole: no user story is useful on its own, because #189 and #191 need the constitution, the
decision record and the derived guidance together. The pull request closes #188 and #130; opening and merging it is left
to the operator.
