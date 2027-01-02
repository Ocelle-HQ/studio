# Feature Specification: Watering Rota

**Feature Branch**: `001-watering-rota`

**Created**: 2027-01-01

**Status**: Draft

**Input**: User description: "Let members of a community garden book a weekly watering slot and see who waters on which day"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Book a watering slot (Priority: P1)

A garden member opens the rota for the coming week, picks a free day, and books it. From then on the rota shows
their name on that day.

**Why this priority**: The rota exists so that every bed gets water every day. Booking a slot is the one action
that makes that happen.

**Independent Test**: Can be fully tested by booking a free day as a member and seeing the name appear on that day.

**Acceptance Scenarios**:

1. **Given** a week with Tuesday free, **When** a member books Tuesday, **Then** the rota shows that member on Tuesday.
2. **Given** Tuesday is already booked, **When** a second member tries to book it, **Then** the booking is refused and
   the rota still shows the first member.

---

### User Story 2 - See who waters when (Priority: P2)

Any member opens the rota and sees, for each day of the week, who is booked or that the day is still free.

**Why this priority**: Members plan around each other, and a free day must be visible so that someone takes it.

**Independent Test**: Can be tested by opening the rota for a week with some days booked and checking each day.

**Acceptance Scenarios**:

1. **Given** a week with three booked days, **When** a member opens the rota, **Then** the three names show on their
   days and the other four days show as free.

---

### User Story 3 - Give a slot back (Priority: P3)

A member who can no longer water on a booked day cancels the booking, and the day shows as free again.

**Why this priority**: Plans change; a slot that cannot be given back leaves a dry day nobody knows about.

**Independent Test**: Can be tested by cancelling an existing booking and seeing the day become free.

**Acceptance Scenarios**:

1. **Given** a member booked Friday, **When** they cancel it, **Then** Friday shows as free.

### Edge Cases

- What happens when a member tries to book a day in a week that has already passed? The booking is refused.
- What happens when two members book the same free day at the same moment? Only the first booking is kept.
- What happens to bookings of a member who leaves the garden? Their future slots become free.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The rota MUST show the seven days of the current week and of the next week.
- **FR-002**: Members MUST be able to book one free day.
- **FR-003**: The rota MUST refuse a booking for a day that is already booked.
- **FR-004**: Members MUST be able to cancel their own bookings, and only their own.
- **FR-005**: The rota MUST show each day as either booked, with the member's name, or free.
- **FR-006**: The rota MUST refuse bookings for days in the past.

### Key Entities

- **Member**: a person in the garden's member list, with a display name.
- **Slot**: one day of one week; either free or booked by exactly one member.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A member can book a free day in under one minute.
- **SC-002**: Over a season, at least 90% of days have a booked member.
- **SC-003**: No day ever shows two members.

## Assumptions

- The garden already keeps a member list; members are identified by it.
- One slot per day is enough for the garden's size.
- Bookings further ahead than next week are out of scope.
