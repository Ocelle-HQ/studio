# Quickstart: Online Loan Renewals

## Run the tests

```sh
python manage.py test library.loans
```

Expected: all tests pass, including a refusal for a reserved item.

## Try it locally

1. Load the sample data: `python manage.py loaddata loans_sample`.
2. Sign in as the sample member and open `/account/loans/` (see [contracts/my-loans-page.md](contracts/my-loans-page.md)).
3. Renew the first loan. Expected: its due date moves by the loan period and a message confirms it.
