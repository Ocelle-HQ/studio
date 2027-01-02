---

description: "Task list for the weekly backup failure report"
---

# Tasks: Weekly Backup Failure Report

**Input**: Design documents from `/specs/002-backup-report/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: The spec does not ask for test tasks; the unit tests of the plan are written in the polish phase.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Create `report/`, `report/cron/` and `tests/samples/` from plan.md
- [ ] T002 [P] Add sample logs `tests/samples/two-failures.jsonl` and `tests/samples/quiet-week.jsonl`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [ ] T003 Read the job log line by line into job runs, counting unreadable lines, in `report/backup_report.py` (data-model.md Job run)
- [ ] T004 Keep only the runs of the seven days before the start time in `report/backup_report.py`

**Checkpoint**: the script reads a week of runs.

---

## Phase 3: User Story 1 - Weekly summary of failed jobs (Priority: P1) 🎯 MVP

**Goal**: one email listing every failed job of the week.

**Independent Test**: the two-failures sample yields an email listing both jobs.

- [ ] T005 [US1] Group failed runs by job, sorted by job name, in `report/backup_report.py` (data-model.md Report.failed jobs)
- [ ] T006 [US1] Format the plain-text email body in `report/backup_report.py`
- [ ] T007 [US1] Send the email through the relay with one retry in `report/backup_report.py` (research.md: sending mail)
- [ ] T008 [P] [US1] Add the Monday 07:00 cron entry `report/cron/backup-report`

**Checkpoint**: User Story 1 works on its own.

---

## Phase 4: User Story 2 - A quiet week is still confirmed (Priority: P2)

**Goal**: a short confirmation email when nothing failed.

**Independent Test**: the quiet-week sample yields an email stating the run count.

- [ ] T009 [US2] Send the confirmation with the run count when no job failed, in `report/backup_report.py`
- [ ] T010 [US2] State in the email when the log could not be read, in `report/backup_report.py`

---

## Phase 5: Polish & Cross-Cutting Concerns

- [ ] T011 [P] Write `tests/test_backup_report.py` for the scenarios of quickstart.md
- [ ] T012 Add the `--dry-run` option that prints the email instead of sending it, in `report/backup_report.py`

---

## Dependencies & Execution Order

- Setup, then Foundational, then User Story 1, then User Story 2, then polish.

## Parallel Example

```text
T002 can run beside T001's follow-ups; T008 beside T005 to T007; T011 beside T012.
```

## Implementation Strategy

- MVP: Phases 1 to 3.
- Then User Story 2 and the polish phase.
