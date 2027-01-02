---

description: "Task list for the sourdough starter log"
---

# Tasks: Sourdough Starter Log

**Input**: Design documents from `/specs/001-starter-log/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: The spec does not ask for test tasks; the unit tests of the plan are written in the polish phase.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Create the Vite project with TypeScript in the repository root
- [ ] T002 [P] Add the service worker `src/sw.ts` that caches the built files (research.md: working offline)

---

## Phase 2: Foundational (Blocking Prerequisites)

- [ ] T003 Open the IndexedDB database with the `starters` and `feedings` stores in `src/store.ts` (data-model.md Starter, Feeding)
- [ ] T004 Add starter creation and retiring in `src/store.ts` (data-model.md Starter.name, Starter.intervalHours)

**Checkpoint**: starters can be stored.

---

## Phase 3: User Story 1 - Record a feeding (Priority: P1) 🎯 MVP

**Goal**: a baker records a feeding in two taps.

**Independent Test**: recording a feeding changes the starter's last-fed time.

- [ ] T005 [US1] Save a feeding with the device time in `src/store.ts` (data-model.md Feeding.fedAt)
- [~] T006 [US1] Build the feeding form with optional amounts in `src/ui/feed-form.ts` (data-model.md Feeding.flourGrams, Feeding.waterGrams)
- [ ] T007 [US1] Add the five-minute undo in `src/ui/feed-form.ts` (research.md: undo)

**Checkpoint**: User Story 1 works on its own.

---

## Phase 4: User Story 2 - See which starters need feeding (Priority: P2)

**Goal**: the list shows overdue starters first.

**Independent Test**: a starter past its interval is listed first and marked as due.

- [ ] T008 [US2] Compute the time since the last feeding and the due flag in `src/due.ts` (data-model.md Derived: due)
- [ ] T009 [US2] Render the sorted list with due markers in `src/ui/list.ts`

---

## Phase 5: Polish & Cross-Cutting Concerns

- [ ] T010 [P] Write `tests/store.test.ts` and `tests/due.test.ts`
- [ ] T011 Check the touch target sizes on the kitchen tablet and run quickstart.md

---

## Dependencies & Execution Order

- Setup, then Foundational, then User Story 1, then User Story 2, then polish.

## Parallel Example

```text
T002 can run beside T001's follow-ups; T010 beside T011.
```

## Implementation Strategy

- MVP: Phases 1 to 3.
- Then User Story 2 and the polish phase.
