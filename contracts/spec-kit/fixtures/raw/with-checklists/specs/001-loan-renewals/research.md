# Research: Online Loan Renewals

## Where the renewal rules live

- **Decision**: one service function, `renew(loan, today)`, returns a new due date or a refusal reason.
- **Rationale**: the single renewal and "renew all" share the same rules, and the desk staff screen can reuse it.
- **Alternatives considered**: checks inside each view would drift apart.

## Concurrency

- **Decision**: lock the loan row (`select_for_update`) while a renewal is decided.
- **Rationale**: a reservation placed at the same moment must either refuse the renewal or come after it.
- **Alternatives considered**: no lock risks renewing an item that was just reserved.

## Forms without JavaScript

- **Decision**: plain HTML forms posted to the server, with the result shown on the same page after a redirect.
- **Rationale**: keeps renewals working for every browser and assistive technology.
- **Alternatives considered**: an API called from script would need a second, script-free path anyway.
