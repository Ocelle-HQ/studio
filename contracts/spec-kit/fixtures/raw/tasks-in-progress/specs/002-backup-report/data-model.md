# Data Model: Weekly Backup Failure Report

## Job run (read from the backup tool's log)

- **job**: the job name, a non-empty string.
- **started**: the start time, an ISO 8601 timestamp.
- **result**: `ok` or `failed`.
- **message**: the job's own message; may be empty.

## Report (the email)

- **period**: the seven days before the report runs.
- **failed jobs**: each job with at least one failed run, with the start times and messages of those runs, sorted by
  job name.
- **run count**: the number of runs read in the period.
- **unreadable lines**: how many log lines could not be read.
