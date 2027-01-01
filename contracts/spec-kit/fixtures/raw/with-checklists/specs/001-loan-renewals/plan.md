# Implementation Plan: Online Loan Renewals

**Branch**: `001-loan-renewals` | **Date**: 2027-01-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-loan-renewals/spec.md`

## Summary

Add a "My loans" page to the library's existing Django 5 site. It lists the signed-in member's loans from the
circulation tables and offers a renew button per loan and a "renew all" button. Both post a server-rendered form; the
renewal rules run in one service function that returns either a new due date or a refusal reason.

## Technical Context

**Language/Version**: Python 3.12, Django 5.1

**Primary Dependencies**: Django (already in the site), PostgreSQL driver `psycopg` 3

**Storage**: PostgreSQL 16, the existing circulation tables

**Testing**: Django's test runner with `TestCase`

**Target Platform**: the library's existing web server

**Project Type**: web application (server-rendered pages)

**Performance Goals**: the loans page renders in under 500 ms for a member with 30 loans

**Constraints**: no JavaScript required to renew; pages work with a keyboard and a screen reader

**Scale/Scope**: about 12,000 active members, up to 800 renewals a day

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

The project constitution is still the unfilled template, so it sets no gates. Re-checked after Phase 1: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/001-loan-renewals/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
library/loans/
├── services.py          # renewal rules
├── views.py             # My loans page and the two form posts
├── urls.py
└── templates/loans/my_loans.html

library/loans/tests/
├── test_services.py
└── test_views.py
```

**Structure Decision**: a new `loans` app inside the existing site; it reads the existing circulation models.

## Complexity Tracking

No violations to justify.
