# Data Model: Nightly Log Rotation

## Live log

- **Path**: `/var/log/app/<name>.log`
- **Owner**: the application, which keeps it open for writing.
- **Rule**: never truncated by the rotation; only renamed.

## Archive

- **Path**: `/var/log/app/archive/<name>-<YYYY-MM-DD>.log.gz`
- **Date**: the day the lines were written, taken from the rotation run's date minus one day.
- **Rule**: at most one archive per live log and day; deleted once the date is more than fourteen days old.

## Status line

- **Path**: `/var/log/app/rotation-status`
- **Fields**: run start time, result (`ok` or `failed`), number of files rotated, and the error text on failure.
- **State transitions**: each run appends exactly one line.
