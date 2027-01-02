# Research: Nightly Log Rotation

## Rename and signal, or copy and truncate

- **Decision**: rename the live file, then send the application the reload signal so that it reopens its logs.
- **Rationale**: a rename keeps every line the application already wrote in the renamed file, and after the
  reload it writes only to the new file, so no line is lost (FR-003).
- **Alternatives considered**: copying the file and truncating it in place loses the lines written between the copy
  and the truncation.

## Scheduling

- **Decision**: a cron entry at 02:00 local time, plus a catch-up pass that rotates any file whose last rotation is
  older than a day.
- **Rationale**: the server may be off at 02:00; the catch-up keeps one archive per day.
- **Alternatives considered**: a systemd timer with `Persistent=true` would also catch up, but the server's other
  jobs all use cron.

## Retention

- **Decision**: delete archives whose date in the name is older than fourteen days.
- **Rationale**: the date in the name is what the operator sees; file times change when files are copied.
- **Alternatives considered**: `find -mtime +14` depends on the modification time.

## Reporting a failure

- **Decision**: append one line per run to `/var/log/app/rotation-status`, which the morning summary already reads.
- **Rationale**: the operator reads that summary every day (FR-005).
- **Alternatives considered**: email would need a mail setup the server does not have.
