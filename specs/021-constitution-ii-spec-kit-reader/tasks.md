---
description: "Tasks for the principle II amendment that allows the Spec Kit reader"
---

# Tasks: Constitution principle II allows the Spec Kit reader

**Input**: `specs/021-constitution-ii-spec-kit-reader/`: plan.md (P1 to P3, Phasing), spec.md (US1 to US4, FR-001
to FR-012, decision record D1 to D8), research.md (R1 to R5), data-model.md, quickstart.md.

**Tests**: required (constitution VIII, research R2). The phase starts with one tests-only red commit (T001, T002),
recorded with `red.sh 1 phase`.

**One phase** (plan.md, Phasing), run by hand by the orchestrator (operator decision on PLAN-CORRECTNESS-1-002,
option b). The guard, the lens text and the constitution edit cannot go green separately. Story labels show which
user story each task serves. Tasks marked **(orchestrator)** are done by the orchestrator, not the implementer:
`scope-check.sh` denies `.specify/memory/constitution.md` to the implementer role (research R1, FR-009).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: US1 to US4 from spec.md

---

## Phase 1: Principle II amendment, guard first (User Stories 1-4)

**Goal**: the constitution allows the Spec Kit reader in the operator's words (D8), the read rules are scoped by the
operator's D7 sentence, the Spec Kitty rule and principle I are unchanged, the `rust-host` lens names both rules, and
a guard test pins all of it.

**Independent test**: `node --test tooling/speckit/test/constitution-ii.test.mjs`, `pnpm test:scripts` and
`npm run hygiene` pass at the phase head; quickstart.md steps 1 to 6.

### Red: guard first (one tests-only commit, then `red.sh 1 phase`)

- [ ] T001 [US1] [US2] [US3] [US4] Create `tooling/speckit/test/constitution-ii.test.mjs` with the guard of plan.md P1: read `.specify/memory/constitution.md` and `tooling/speckit/governance/classes.json` from the repository root, split the constitution into sections by `### ` / `## ` headings, collapse every whitespace run to one space before G1 to G4 and G6 (in the section text and in the expected literals), and add G1 to G9 as separate `test`s, with every expected string a literal copied from plan.md P1/P2 and the spec's decision record (D7 sentence, D8 sentence), never read from the spec at run time. Cover the entities of data-model.md: Principle I (G5, byte-identical literal of the base text), Principle II (G1 to G4), "What this replaces" (G6), Version line (G7, Last Amended no earlier than 2026-12-22, version not pinned), Principle headings (G9, ten), `rust-host` lens (G8, equal to the exact plan.md P2 string).
- [ ] T002 Commit T001 alone (tests only, `test(governance): …` subject, signed off; no `package.json` change, per `story-config.yml` `test_pathspec`) and run `.specify/extensions/story/scripts/red.sh 1 phase`. The result must be `red: true` with assertion failures only, on G2, G3, G6, G7 and G8; G1, G4, G5 and G9 pass.

### Green: implementer

- [ ] T003 [P] [US1] [US4] In `tooling/speckit/governance/classes.json` set `lenses["rust-host"]` to the exact string of plan.md P2 (its current text, one space, then the new clause), changing nothing else in the file (data-model.md, `rust-host` lens).
- [ ] T004 [P] [US4] In `package.json` add `tooling/speckit/test/constitution-ii.test.mjs` to the `test:scripts` script after the other `tooling/speckit/test/*.test.mjs` files (data-model.md, `test:scripts`).
- [ ] T005 Run the guard and `npm run hygiene`; the guard must now fail on G2, G3, G6 and G7 only (G8 passes). Commit T003 and T004 (`feat(governance): …`, signed off). **Approved deviation** (operator decision on PLAN-CORRECTNESS-1-002, option b; plan.md Phasing step 2): step 8 of `speckit.story.implement` ("All tests must pass") does not hold here; the implementer reports the four failing assertions and stops. It does not edit `.specify/memory/constitution.md`.

### Green: orchestrator

- [ ] T006 [US1] [US2] [US3] **(orchestrator)** Apply plan.md P3 to `.specify/memory/constitution.md` with text copied from the spec's decision record: the D8 sentence right after "…files, worktrees or logs."; the D7 sentence "The read rules above bind the product hosts and their adapters, not Studio's own development flow tooling." as principle II's last sentence; "(II, VII)" → "(II, VII; II now also allows the Spec Kit reader)" in "What this replaces"; Last Amended set to the commit date, version kept `1.0.0` (data-model.md, Principle II, "What this replaces", Version line). Wrap the text like the rest of the file. Commit alone as `docs(constitution): amend principle II for the Spec Kit reader (#99)`, signed off.
- [ ] T007 **(orchestrator)** Before `tdd-check.sh 1`: run the guard, `pnpm test:scripts` and `npm run hygiene` (all pass, 0 findings), then quickstart.md steps 2 to 4 (verbatim sentences found once each after whitespace normalisation; the constitution diff from the phase base shows only principle II, the "What this replaces" parenthesis and the Last Amended date, with the version at `1.0.0`; the User Story 4 search finds no citation that disagrees). Check FR-011: `git diff --stat` from the mission base touches no `.kittify/charter/` file and no principle other than II. Tick T006 and T007 in `tasks.md` and commit (`docs(tasks): …`, signed off).

**Checkpoint**: guard green, `test:scripts` and hygiene green; ready for `tdd-check.sh 1` and the phase review
(lenses security, rust-host, docs-hygiene), with the constitution commit inside the review's `base..HEAD` diff.

---

## Dependencies & execution order

- T001 before T002 (red commit); T002 before T003 to T005.
- T003 and T004 touch different files and can run in parallel; T005 commits both.
- T005 (implementer stops) before T006; T006 before T007; T007 before `tdd-check.sh 1` and the phase review.

## Parallel example

```text
T003 classes.json lens text  ||  T004 package.json test:scripts entry
```

## Implementation strategy

One phase, delivered whole: the guard (US1 to US4) proves the amendment; no user story is useful on its own, since
#34 and #35 need the constitution text, the lens and the guard together. The PR description (FR-010) is written at
landing from plan.md's Summary and the spec's decision record.
