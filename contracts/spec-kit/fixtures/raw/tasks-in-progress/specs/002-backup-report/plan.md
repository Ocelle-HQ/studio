# Implementation Plan: Weekly Backup Failure Report

**Branch**: `002-backup-report` | **Date**: 2027-01-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-backup-report/spec.md`

## Summary

A Python script, run by cron on Monday at 07:00, reads the backup tool's JSON log, keeps the runs of the past seven
days, groups the failed runs by job, and sends one plain-text email through the local SMTP relay. With no failure it
sends a short confirmation that counts the runs.

## Technical Context

**Language/Version**: Python 3.12

**Primary Dependencies**: standard library only (`json`, `smtplib`, `email`, `datetime`)

**Storage**: reads the backup tool's log file; writes nothing but a local error line on a send failure

**Testing**: `unittest` with sample log files

**Target Platform**: the backup server (Debian 12)

**Project Type**: single script

**Performance Goals**: a week of logs (about 2,000 records) is read in under a second

**Constraints**: no third-party packages; one email per week

**Scale/Scope**: about forty backup jobs, one recipient

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The project constitution is still the unfilled template, so it sets no gates. Re-checked after Phase 1: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/002-backup-report/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
report/
├── backup_report.py     # read, group, format, send
└── cron/backup-report   # the Monday cron entry

tests/
├── test_backup_report.py
└── samples/             # sample log files for the tests
```

**Structure Decision**: one script with its cron entry and tests. The email is read by a person, not by another
system, so there is no `contracts/` directory.

## Complexity Tracking

No violations to justify.
