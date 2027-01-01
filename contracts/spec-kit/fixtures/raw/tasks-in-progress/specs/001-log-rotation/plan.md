# Implementation Plan: Nightly Log Rotation

**Branch**: `001-log-rotation` | **Date**: 2027-01-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-log-rotation/spec.md`

## Summary

Rotate the application's log files every night at 02:00: rename each live log to a dated name, signal the
application to reopen its files, compress the renamed file with gzip, and delete archives older than fourteen days.
A single Bash script run by cron does all of it, and writes one status line that the morning summary reads.

## Technical Context

**Language/Version**: Bash 5.2 (Debian 12)

**Primary Dependencies**: gzip, coreutils, cron; no other packages

**Storage**: files under `/var/log/app/` (live) and `/var/log/app/archive/` (compressed)

**Testing**: bats-core scripts run against a temporary directory

**Target Platform**: one Debian 12 application server

**Project Type**: single operations script

**Performance Goals**: a nightly run over 2 GB of logs finishes within ten minutes

**Constraints**: no line lost while the application writes; no new packages on the server

**Scale/Scope**: five log files, up to 2 GB per day in total

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The project constitution is still the unfilled template, so it sets no gates. Nothing to check; re-checked after
Phase 1 with the same result.

## Project Structure

### Documentation (this feature)

```text
specs/001-log-rotation/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
ops/
└── rotate-logs.sh       # the nightly script
ops/cron/
└── rotate-logs          # the cron entry installed to /etc/cron.d/

tests/
└── rotate-logs.bats     # bats tests against a temporary log directory
```

**Structure Decision**: one script, one cron file and one test file; the feature has no external interface, so there
is no `contracts/` directory.

## Complexity Tracking

No violations to justify.
