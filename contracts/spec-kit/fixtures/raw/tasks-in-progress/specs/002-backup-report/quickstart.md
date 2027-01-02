# Quickstart: Weekly Backup Failure Report

## Run the tests

```sh
python3 -m unittest discover tests
```

Expected: all tests pass, including a week with two failures and a week with none.

## Preview a report without sending it

```sh
python3 report/backup_report.py --log tests/samples/two-failures.jsonl --dry-run
```

Expected: the email text is printed, listing the two failed jobs with their times (see [data-model.md](data-model.md)).
