# Feature Specification: Online Loan Renewals

**Feature Branch**: `001-loan-renewals`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "Let library members renew the books they have on loan from the library website"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Renew a loan online (Priority: P1)

A library member signs in to the library website, sees the books they have on loan with their due dates, and
renews one of them. The new due date shows straight away.

**Why this priority**: Renewals at the desk and by phone take staff time, and members forget until the book is late.

**Independent Test**: Can be fully tested by signing in as a member with one loan, renewing it and checking the new
due date.

**Acceptance Scenarios**:

1. **Given** a member with a loan due in three days, **When** they renew it, **Then** the due date moves three weeks
   later and the page shows the new date.
2. **Given** a loan that another member has reserved, **When** the member tries to renew it, **Then** the renewal is
   refused with the reason shown.

---

### User Story 2 - Renew all loans at once (Priority: P2)

A member with several loans renews every one that can be renewed in a single action and sees which ones could not.

**Why this priority**: Members with families often hold ten or more loans.

**Independent Test**: Can be tested with a member holding three loans, one of them reserved by someone else.

**Acceptance Scenarios**:

1. **Given** three loans of which one is reserved, **When** the member renews all, **Then** two due dates move and
   the reserved loan is listed as not renewed, with its reason.

### Edge Cases

- What happens when a loan has already been renewed the maximum number of times? The renewal is refused with that
  reason.
- What happens when the member has unpaid fines above the library's limit? Renewals are refused until they are paid.
- What happens when a loan is already overdue? It can be renewed if no other rule refuses it; the fine so far stays.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Members MUST be able to see each current loan with its due date and the number of renewals left.
- **FR-002**: Members MUST be able to renew a single loan.
- **FR-003**: Members MUST be able to renew all renewable loans in one action.
- **FR-004**: The system MUST refuse a renewal when the item is reserved by another member, when no renewals are
  left, or when the member's fines are above the limit, and MUST show which reason applies.
- **FR-005**: A renewal MUST extend the due date by the library's loan period, counted from the day of renewal.

### Key Entities

- **Member**: a library card holder who can sign in.
- **Loan**: one item lent to one member, with a due date and a count of renewals used.
- **Reservation**: a member's request to borrow an item that is on loan to someone else.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A member can renew a loan within one minute of signing in.
- **SC-002**: Phone and desk renewals fall by half within three months.
- **SC-003**: Every refused renewal shows its reason.

## Assumptions

- Members already sign in to the library website with their card number.
- The loan period and the renewal limit are the library's existing rules.
- Paying fines online is out of scope.
