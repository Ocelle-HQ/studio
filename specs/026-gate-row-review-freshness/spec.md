# Feature Specification: Gate rows in approvals.md keep an approved review fresh

**Feature Branch**: `claude/op-026-approvals-staleness`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "Mission per triage 026 for #149: story_same_code (story common.sh, both the
tooling/speckit and .specify copies) and its port sameArchitectureContent (architecture-evidence.mjs, research R-5)
treat <feature>/approvals.md gate rows as review-only evidence, so a gate row recorded after a phase's last approved
round leaves that review (and its tdd-check.json and architecture receipt) fresh and units.sh --require-all passes
in landing; test-first with fixtures where a feature or plan gate row keeps an approved phase fresh and where a code
change, a change to any other feature file, and a non-gate edit of approvals.md still make it stale; the exclusion
stays narrow (gate-only records, nothing else)."

## Background

The Studio flow decides whether a phase review, its red/green check (`tdd-check.json`) and an Architect Andy receipt
still describe the branch by comparing two commits: the commit the evidence was written for and the commit being
judged. The two are the "same content" when nothing differs outside the review-only paths. Today those paths are the
feature's `reviews/` directory and the knowledge base's run directory. The comparison exists twice: the shell
function `story_same_code` (story extension, installed in two identical copies) and its node port
`sameArchitectureContent` (research R-5 of mission 012), which judges architecture receipts.

The feature's `approvals.md` is outside both paths. The operator's gate answers are written there, one row per
answer, by `record-gate.sh`. So when the operator answers a gate after a phase was approved (the `feature` gate at the
end of every run, a `plan` gate, a `fold-phase-N` gate), the new row counts as a content change, and the approved
review becomes stale. `units.sh --require-all` then fails in landing, although nothing the reviewer judged changed.
This happened to op 017 (PR #147: a second review round was needed only because of the feature-gate row) and to
mission 014 (PR #150).

Triage 026 (`triage/026-gate-row-review-freshness.md`, approved) makes this a governance-security mission. The
operator answered its two open questions on 2026-12-28 (relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck):

| Question | Operator decision |
|---|---|
| Q1: how narrow is "gate-only"? | Only rows in `record-gate.sh`'s row format, appended after the existing rows, are review-only. Not the whole file. |
| Q2: parity with the node port? | Yes. The node port gets the same rule and is tested on the same cases. |

The operator decided four forks of plan squad round 1 on 2026-12-28 (relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck; `reviews/plan/round-1/refute.md`). They amend this spec where noted:

| Fork | Operator decision |
|---|---|
| PLAN-ARCHITECTURE-1-001: who may write `approvals.md`? | (a) Enforce it in this mission: `scope-check.sh` refuses `approvals.md` for every delegated role (FR-011). |
| PLAN-CORRECTNESS-1-004: how long is the HEAD cell? | (c) The length of the repository's object format: 40 hex for `sha1`, 64 for `sha256` (Terms, FR-004). |
| PLAN-FRESH-1-001: which way does the comparison run? | (a) One way, with an order contract: A is the reference commit, B the commit judged against it; `units.sh` passes the review head first (FR-012). |
| PLAN-SECURITY-1-002: control bytes in the note? | (a) A note holding a C0 control byte or DEL is not a gate row, although `record-gate.sh` does not refuse it (FR-004). |

Terms used below:

- **Freshness comparison**: the check that decides whether two commits have the same content for the flow's
  evidence (`story_same_code` and `sameArchitectureContent`). It is one-way: A is the reference commit (the commit
  the evidence was written for or the reviewed commit) and B is the commit judged against it. Gate rows may be
  added from A to B, never removed (FR-012).
- **Gate row**: one line of `approvals.md` in the format `record-gate.sh` writes:
  `| <time> | <gate> | <choice> | human:<operator> | <HEAD> | <note> |`, where time is a UTC timestamp
  `YYYY-MM-DDTHH:MM:SSZ` with month 01-12, day 01-31, hour 00-23 and minute and second 00-59, gate and choice are
  lower-case words joined by hyphens (within `record-gate.sh`'s length limits, gate not `architecture`, which
  `record-gate.sh` records elsewhere), operator is 1 to 64 characters from letters, digits, `.`, `_` and `-`, HEAD is
  a lower-case hex commit id as long as the repository's object format makes it (40 for `sha1`, 64 for `sha256`, as
  `git rev-parse --show-object-format` reports), and note is `-` or one line of 1 to 1200 bytes with at most 200
  characters, a character counted as a byte outside 0x80-0xBF, without `|` and without control bytes (0x00-0x1F,
  0x7F).
- **Gate-only change**: between commit A and commit B, `approvals.md` exists in both, A's file is empty or ends in
  a newline, B's file starts with A's file byte for byte, and everything B adds after it is one or more complete gate
  rows, each ending in a newline.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A gate answer after an approved phase does not reopen the review (Priority: P1)

The operator approves the feature gate (or a plan or fold gate) after the last phase's review was approved. The
orchestrator runs `units.sh --require-all` and the landing pass. The approved review, its red/green check and its
architecture receipt are still accepted, and no extra review round is needed.

**Why this priority**: This is the failure of #149. Every run records the feature gate after its last approved
round, so today every run is exposed to it in landing.

**Independent Test**: In a fixture repository, approve a phase, then commit only a feature-gate row (or a plan-gate
row) to `approvals.md`. The freshness comparison reports the same content, `units.sh --require-all` passes, and the
architecture receipt for the phase is still current.

**Acceptance Scenarios**:

1. **Given** a phase whose last review round is approved at commit A, **When** a feature-gate row is appended to
   `approvals.md` at commit B and nothing else changes, **Then** the comparison of A and B reports the same content
   and `units.sh --require-all` exits 0.
2. **Given** the same phase, **When** a plan-gate row is appended instead, **Then** the result is the same as in 1.
3. **Given** the same phase, **When** several gate rows are appended over several commits, **Then** the result is
   the same as in 1.
4. **Given** a feature with Andy whose phase receipt was written at commit A, **When** only gate rows are appended
   up to commit B, **Then** the node comparison of A and B reports the same content and the receipt is current.
5. **Given** an approved last round and a feature-gate row recorded after it, **When** landing re-runs
   `tdd-check.sh` at the new HEAD (with or without the history fold), so that `tdd-check.json`'s head holds the gate
   row and the round's head does not, **Then** `units.sh --require-all` exits 0.

---

### User Story 2 - Anything else still makes the review stale (Priority: P1)

A reviewer's approval must still go stale when anything other than a newly recorded gate answer changes, including
a change to `approvals.md` that is not a gate row, so the narrowed rule cannot be used to slip a change past review
or to rewrite the operator's earlier answers silently.

**Why this priority**: The fix loosens a gate that decides what may merge. These cases are the guard the constitution
asks for: standards are not relaxed beyond what the operator approved.

**Independent Test**: In the same fixture, make each change below after the approved round. Each one makes the
comparison report different content, in both implementations.

**Acceptance Scenarios**:

1. **Given** an approved round at commit A, **When** a source or test file changes at B, **Then** the comparison
   reports different content (stale).
2. **Given** an approved round at A, **When** another file of the feature directory (`spec.md`, `plan.md`,
   `tasks.md`, `op.md`, `triage.ref`) changes at B, **Then** it is stale.
3. **Given** an approved round at A, **When** an existing row of `approvals.md` is edited, removed or reordered, or
   its header is changed, at B, **Then** it is stale.
4. **Given** an approved round at A, **When** text that is not a gate row is appended to `approvals.md` (a malformed
   row, a short HEAD, a HEAD of the other object format, a row with an extra cell, free text, a row without a
   trailing newline, a gate `architecture` row, an impossible time such as month 13, a note over 200 characters or
   over 1200 bytes, a note holding CR, ESC or another control byte), **Then** it is stale.
5. **Given** an approved round at A, **When** a gate row is appended and a code file also changes at B, **Then** it
   is stale.
6. **Given** an approved round at A, **When** `approvals.md` did not exist at A and exists at B, or existed at A and
   is deleted at B, **Then** it is stale.
7. **Given** gate rows at the reference commit A that are missing at the judged commit B (the reverse of story 1),
   **When** the comparison runs, **Then** it is stale.
8. **Given** `approvals.md` at A does not end in a newline, **When** a gate row is appended at B, **Then** it is
   stale (the row joins A's last line).
9. **Given** a delegated role step (any `scope-check.sh` role), **When** it adds, edits or deletes a feature's or
   op's `approvals.md`, **Then** `scope-check.sh` rejects the step.

---

### User Story 3 - Both implementations agree (Priority: P2)

The shell and node comparisons give the same answer on every case of stories 1 and 2, so a review and an
architecture receipt can never disagree about whether the same pair of commits has the same content.

**Why this priority**: If only the shell side changed, a mission with Andy would still fail landing on a gate row
(the mission 014 case). Disagreement between the two would also make the flow's answers depend on which script asks.

**Independent Test**: Run both implementations over the same fixture cases; their answers match case by case.

**Acceptance Scenarios**:

1. **Given** each case of stories 1 and 2, **When** both implementations compare A and B, **Then** both give the same
   answer, and it is the answer that story names.

### Edge Cases

- `approvals.md` is unreadable or missing at one of the two commits, or a commit does not exist: the comparison
  reports different content (fail closed), as it does today for a missing commit.
- Only gate rows changed, but the reviews and knowledge run directories also changed: same content (those paths are
  already review-only).
- A gate row whose HEAD cell names a commit that is not A or B: still a gate row. The row's content is not checked
  against the repository, only its format.
- A note cell that is `-`: a gate row.
- Windows line endings or trailing spaces in an appended row: not a gate row (stale).
- The repository's object format cannot be read, or is neither `sha1` nor `sha256`: no appended row is a gate row
  (stale, FR-007).
- A gate row recorded after `tdd-check.sh` ran and before the review round's head: `units.sh` reports the pair as
  not the same, as it does today; re-running `tdd-check.sh` clears it. No story workflow step records an
  `approvals.md` gate there.
- Architecture decision records (`reviews/architecture-decision-*.md`) are already under `reviews/` and keep their
  current treatment.
- A feature directory under `ops/` and one under `specs/` are treated the same.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The freshness comparison MUST report the same content for commits A and B when the only differences
  outside the existing review-only paths are a gate-only change to the feature's `approvals.md`.
- **FR-002**: The freshness comparison MUST report different content when `approvals.md` changes in any way that is
  not a gate-only change, including edits, removals or reordering of earlier rows, header changes, appended text that
  is not a complete gate row, and the file's creation or deletion.
- **FR-003**: The freshness comparison MUST keep reporting different content for any change outside `approvals.md`
  and the existing review-only paths, whether or not gate rows were appended at the same time.
- **FR-004**: The gate-row format the comparison accepts MUST be no wider than the format `record-gate.sh` writes for
  an ordinary gate (field by field as defined under Terms). A row `record-gate.sh` can write MUST be accepted, except
  a row whose note holds a control byte (0x00-0x1F or 0x7F): `record-gate.sh` does not refuse one, but such a row is
  not a gate row (operator decision on PLAN-SECURITY-1-002).
- **FR-005**: The shell comparison (`story_same_code`) and the node comparison (`sameArchitectureContent`) MUST apply
  the same rule and give the same answer on every case in this spec.
- **FR-006**: Every consumer of the comparison (the review freshness check, the red/green check's head check, the
  verdict check and the architecture receipt checks) MUST get the new behaviour through the comparison itself, with
  no consumer-specific exception.
- **FR-007**: The comparison MUST fail closed: when it cannot read either version of `approvals.md` or cannot decide
  whether the appended text is gate rows, it reports different content.
- **FR-008**: The two installed copies of the story scripts MUST stay identical, and the flow's sync check MUST pass.
- **FR-009**: The change MUST be made test-first: a committed red test reproducing #149 (a gate row after an approved
  round makes the review stale) before the fix, and tests for every case of stories 1 to 3 in both implementations.
- **FR-010**: The documentation of the review-only paths (the comment above `story_same_code`, the doc comment of
  `sameArchitectureContent`, and wherever research R-5's rule is relied on) MUST describe the new rule and where it is
  implemented.
- **FR-011**: No delegated role may write `approvals.md`: `scope-check.sh` MUST treat `*/approvals.md` as an
  operator record, like an architecture decision record, and reject any role step that adds, edits or deletes one.
  Only `record-gate.sh`, run by the orchestrator between delegations, writes it.
- **FR-012**: The comparison MUST be one-way (Terms): every consumer passes the reference commit as A and the judged
  commit as B. The review freshness check passes the round's head as A and the `tdd-check.json` head as B, so a
  red/green check re-run after a later gate row still matches the reviewed code.

### Key Entities

- **Gate row**: one operator answer as `record-gate.sh` writes it (see Terms).
- **Approvals file**: `<feature>/approvals.md`, a header followed by gate rows, appended to only by `record-gate.sh`;
  an operator record that no delegated role may write (FR-011).
- **Review-only paths**: the parts of the repository whose changes never make evidence stale: `<feature>/reviews/`,
  the knowledge run directory and, after this feature, gate-only changes to `<feature>/approvals.md`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A run whose only commits after the last approved round are gate rows passes `units.sh --require-all`
  with no extra review round (the op 017 and mission 014 situation).
- **SC-002**: Every staleness case of story 2 still reports stale in both implementations: 0 cases where a non-gate
  change is treated as review-only.
- **SC-003**: The shell and node comparisons agree on 100% of the fixture cases.
- **SC-004**: The flow's sync check and the existing story and architecture test suites pass unchanged, apart from
  tests added by this feature.

## Assumptions

- `record-gate.sh` stays the only writer of `approvals.md` and keeps its current row format. For delegated roles
  this is enforced by `scope-check.sh` (FR-011); the orchestrator and the operator remain trusted, as the
  constitution's procedural role separation already assumes. A later change to the row format must update the
  comparison in the same change (out of scope here).
- Op 017's and mission 014's records are not edited. Mission 014 can run `units.sh` again once this lands.
- The run-summary staleness noted in ops/017 round 2 is out of scope.
- No other path is added to the review-only set.
- Nothing here touches product code, `contracts/` or a boundary between units (no FR-018 impact).
