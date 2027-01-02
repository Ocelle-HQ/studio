# Feature Specification: Sourdough Starter Log

**Feature Branch**: `001-starter-log`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "Track the sourdough starters a small bakery keeps and when each was last fed"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Record a feeding (Priority: P1)

A baker feeds a starter and records it in a few taps: which starter, and optionally the flour and water used. The
time is taken from the device.

**Why this priority**: A starter that goes unfed for too long weakens, and the bakery's bread depends on it.

**Independent Test**: Can be fully tested by recording a feeding for one starter and seeing its last-fed time change.

**Acceptance Scenarios**:

1. **Given** a starter last fed yesterday at 18:00, **When** a baker records a feeding, **Then** its last-fed time
   becomes the current time.
2. **Given** a feeding recorded by mistake, **When** the baker undoes it within five minutes, **Then** the previous
   last-fed time returns.

---

### User Story 2 - See which starters need feeding (Priority: P2)

Any baker opens the log and sees every starter with the time since its last feeding, the ones over their usual
interval shown first.

**Why this priority**: Several bakers share the starters across shifts, and each must see what is due.

**Independent Test**: Can be tested with three starters, one past its interval.

**Acceptance Scenarios**:

1. **Given** a starter with a twelve-hour interval last fed fourteen hours ago, **When** a baker opens the log,
   **Then** that starter is listed first and marked as due.

### Edge Cases

- What happens when the device clock is wrong? The log shows the recorded time as given; correcting it is out of scope.
- What happens when a starter is retired? It is hidden from the list but its history is kept.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Bakers MUST be able to record a feeding for a starter in no more than three taps.
- **FR-002**: The log MUST show, per starter, the time since its last feeding.
- **FR-003**: The log MUST list starters past their interval first and mark them as due.
- **FR-004**: Bakers MUST be able to undo a feeding within five minutes of recording it.
- **FR-005**: The log MUST keep working without a network connection.

### Key Entities

- **Starter**: a named culture with a usual feeding interval.
- **Feeding**: one feeding of one starter, with its time and optional amounts.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A feeding is recorded in under ten seconds.
- **SC-002**: No starter goes more than two hours past its interval unnoticed in a month of use.

## Assumptions

- The bakery uses one shared tablet in the kitchen.
- Fewer than twenty starters are kept at any time.
- Sharing the log between several devices is out of scope.
