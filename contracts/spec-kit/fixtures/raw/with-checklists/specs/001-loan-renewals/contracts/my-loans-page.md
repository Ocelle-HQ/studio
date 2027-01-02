# Contract: My loans page

## GET /account/loans/

Shows the signed-in member's loans: title, due date, renewals left, and a "Renew" button per loan, plus a
"Renew all" button. A member who is not signed in is sent to the sign-in page.

## POST /account/loans/<loan id>/renew/

Renews one loan of the signed-in member, then redirects to the loans page with a message that gives the new due date
or the refusal reason. A loan of another member answers 404.

## POST /account/loans/renew-all/

Renews every renewable loan, then redirects to the loans page with one message per loan.
