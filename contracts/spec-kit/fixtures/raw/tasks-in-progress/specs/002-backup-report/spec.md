# Feature Specification: Weekly Backup Failure Report

**Feature Branch**: `002-backup-report`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "Email the operator a weekly summary of the backup jobs that failed"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Weekly summary of failed jobs (Priority: P1)

Every Monday morning the operator receives one email that lists the backup jobs that failed during the past seven
days, with the time of each failure and the job's own error message.

**Why this priority**: The operator does not read the backup tool's log every day; a failure that nobody sees means
a backup that does not exist.

**Independent Test**: Can be fully tested by feeding a week of job results with two failures and reading the email.

**Acceptance Scenarios**:

1. **Given** a week with two failed jobs, **When** the Monday report runs, **Then** the operator receives one email
   that lists both jobs with their failure times and messages.
2. **Given** a job that failed three times in the week, **When** the report runs, **Then** the email lists it once
   with the three failure times.

---

### User Story 2 - A quiet week is still confirmed (Priority: P2)

When no job failed, the operator still gets a short email saying so.

**Why this priority**: A missing email must mean the report is broken, not that all is well.

**Independent Test**: Can be tested by feeding a week with no failures.

**Acceptance Scenarios**:

1. **Given** a week with no failed job, **When** the report runs, **Then** the operator receives an email stating
   that every job succeeded and how many runs there were.

### Edge Cases

- What happens when the backup tool's log is missing or unreadable? The email says the log could not be read.
- What happens when the mail relay refuses the message? The report retries once and then records the failure locally.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The report MUST run once a week, on Monday at 07:00 local time.
- **FR-002**: The report MUST list every job that failed at least once in the past seven days.
- **FR-003**: For each listed job the report MUST show every failure time and the job's error message.
- **FR-004**: The report MUST send an email even when no job failed, stating the number of runs.
- **FR-005**: The report MUST state in the email when the job log could not be read.

### Key Entities

- **Job run**: one run of one backup job, with its start time, result and message.
- **Report**: the weekly email, covering the seven days before it runs.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The operator receives the report every Monday before 07:15.
- **SC-002**: 100% of failed runs in the week appear in the report.
- **SC-003**: The operator can tell in under thirty seconds whether any job failed.

## Assumptions

- The backup tool already writes one JSON record per job run to its log.
- The server can send mail through a relay on the local network.
- A single recipient, the operator, is enough.
