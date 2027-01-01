# Quickstart: Nightly Log Rotation

## Prerequisites

- Bash 5.2, gzip and bats-core on the test machine.

## Run the tests

```sh
bats tests/rotate-logs.bats
```

Expected: every test passes. The tests build a temporary log directory, write lines while a rotation runs, and check
that no line is missing (see [data-model.md](data-model.md) for the file names).

## Try one rotation by hand

```sh
LOG_DIR=$(mktemp -d) ops/rotate-logs.sh
```

Expected: each `*.log` file in the directory is empty, the archive directory holds one `.log.gz` file per log with
yesterday's date, and `rotation-status` ends with an `ok` line.
