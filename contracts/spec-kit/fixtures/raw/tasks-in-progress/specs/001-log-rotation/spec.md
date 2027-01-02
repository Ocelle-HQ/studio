# Feature Specification: Nightly Log Rotation

**Feature Branch**: `001-log-rotation`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "Compress and rotate the log files of one application server every night, keeping fourteen days"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Logs rotate every night (Priority: P1)

The operator of the application server expects each night's run to close the current log files, start fresh ones,
and compress the closed ones, without the application losing a line.

**Why this priority**: Without rotation the disk fills up and the application stops.

**Independent Test**: Can be fully tested by running one nightly cycle on a server with live logs and checking that
the old files are compressed and the application writes to new ones.

**Acceptance Scenarios**:

1. **Given** a log file that has grown all day, **When** the nightly run finishes, **Then** the day's lines sit in a
   compressed file named after the date and the application writes to an empty file.
2. **Given** the application writes during the run, **When** the run finishes, **Then** no line is missing from
   either file.

---

### User Story 2 - Keep fourteen days (Priority: P2)

The operator wants compressed logs to stay available for fourteen days and then disappear on their own.

**Why this priority**: Two weeks cover the longest incident review the team runs, and older files only cost disk.

**Independent Test**: Can be tested by placing compressed files of various ages and running one cycle.

**Acceptance Scenarios**:

1. **Given** compressed logs from the last twenty days, **When** the nightly run finishes, **Then** only the newest
   fourteen days remain.

---

### User Story 3 - Know when rotation fails (Priority: P3)

When a run fails, the operator finds out the next morning instead of when the disk is full.

**Why this priority**: A silent failure defeats the purpose of the rotation.

**Independent Test**: Can be tested by making the target directory read-only and running one cycle.

**Acceptance Scenarios**:

1. **Given** the archive directory cannot be written, **When** the nightly run starts, **Then** it stops, leaves the
   live logs untouched and records the failure where the operator looks every morning.

### Edge Cases

- What happens when the server was off at the scheduled time? The next run rotates everything not yet rotated.
- What happens when a log file is empty? It is rotated like any other, so each day has a file.
- What happens when the disk has no room for the compressed file? The run stops and reports it.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST rotate every log file of the application once per night.
- **FR-002**: The system MUST compress each rotated file and name it after the day it covers.
- **FR-003**: The system MUST NOT lose a line the application writes while a rotation runs.
- **FR-004**: The system MUST delete compressed files older than fourteen days.
- **FR-005**: The system MUST report a failed run where the operator reads the morning summary.

### Key Entities

- **Live log**: a file the application is writing to.
- **Archive**: a compressed, dated copy of one day of a live log.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After thirty nights, the archive holds exactly fourteen days per log.
- **SC-002**: The log partition stays below 60% full in normal traffic.
- **SC-003**: Every failed run is visible to the operator within twelve hours.

## Assumptions

- The application reopens its log files when it receives the usual reload signal.
- The server keeps its clock in local time, and "night" means 02:00 local time.
- Shipping logs to another machine is out of scope.
