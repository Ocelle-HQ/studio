---

description: "Task list for the nightly log rotation"
---

# Tasks: Nightly Log Rotation

**Input**: Design documents from `/specs/001-log-rotation/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: The spec does not ask for test tasks; the bats file of the plan is written in the polish phase.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Create the `ops/`, `ops/cron/` and `tests/` directories from plan.md
- [x] T002 Create `ops/rotate-logs.sh` with strict mode, a `LOG_DIR` setting defaulting to `/var/log/app` and a usage line
- [x] T003 [P] Create the cron entry `ops/cron/rotate-logs` that runs the script at 02:00 local time

---

## Phase 2: Foundational (Blocking Prerequisites)

- [ ] T004 Add a function in `ops/rotate-logs.sh` that appends one status line per run to `rotation-status` (data-model.md Status line)
- [ ] T005 Add a pre-flight check in `ops/rotate-logs.sh` that the archive directory exists and can be written

**Checkpoint**: the script runs, checks its directories and records a status line.

---

## Phase 3: User Story 1 - Logs rotate every night (Priority: P1) 🎯 MVP

**Goal**: each night's run renames, signals and compresses every live log.

**Independent Test**: one run on a directory with live logs leaves empty live files and one dated archive per log.

- [ ] T006 [US1] Rename each live log to its dated name in `ops/rotate-logs.sh` (data-model.md Archive.Path)
- [ ] T007 [US1] Send the application its reload signal after the renames in `ops/rotate-logs.sh` (research.md: rename and signal)
- [ ] T008 [US1] Compress each renamed file with gzip in `ops/rotate-logs.sh`
- [ ] T009 [US1] Rotate every file whose last archive is older than a day, for the catch-up pass, in `ops/rotate-logs.sh`

**Checkpoint**: User Story 1 works on its own.

---

## Phase 4: User Story 2 - Keep fourteen days (Priority: P2)

**Goal**: archives older than fourteen days disappear.

**Independent Test**: archives of twenty days leave only the newest fourteen after one run.

- [ ] T010 [US2] Delete archives whose date in the name is older than fourteen days in `ops/rotate-logs.sh` (data-model.md Archive.Date)

---

## Phase 5: User Story 3 - Know when rotation fails (Priority: P3)

**Goal**: a failed run is visible in the morning summary.

**Independent Test**: a read-only archive directory yields a `failed` status line and untouched live logs.

- [ ] T011 [US3] Record `failed` with the error text when the pre-flight check or any step fails, in `ops/rotate-logs.sh`

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T012 [P] Write `tests/rotate-logs.bats` for the scenarios of quickstart.md
- [ ] T013 Install the cron file to `/etc/cron.d/` and run quickstart.md on the server

---

## Dependencies & Execution Order

- Setup (Phase 1), then Foundational (Phase 2), then the user stories in priority order.
- User Story 2 and User Story 3 only need Phase 2; they can follow User Story 1 in either order.

## Parallel Example

```text
T003 can run beside T002; T012 can run beside T013.
```

## Implementation Strategy

- MVP: Phases 1 to 3 (User Story 1).
- Then User Story 2, then User Story 3, then the polish phase.
