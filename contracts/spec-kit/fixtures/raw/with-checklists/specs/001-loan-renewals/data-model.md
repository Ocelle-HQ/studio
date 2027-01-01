# Data Model: Online Loan Renewals

## Loan (existing table, read and updated)

- **member**: the borrowing member.
- **item**: the borrowed item.
- **due_date**: a date; moved by a renewal.
- **renewals_used**: a count from 0 to the library's renewal limit.

## Reservation (existing table, read only)

- **item** and **member**; an open reservation by another member blocks a renewal.

## Renewal result (not stored)

- **ok**: the new due date.
- **refused**: one of `reserved`, `limit-reached` or `fines-over-limit`.
