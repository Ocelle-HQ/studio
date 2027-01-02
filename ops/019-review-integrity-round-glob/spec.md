# Spec: story_review_integrity counts only review rounds, not round-N-fixes.md

**Op**: [op.md](op.md) (triage 036, closes #241) | **Class**: bug-fix | **Semver**: none

## Intent

A phase's review history is intact unless a review round is deleted, changed after its commit (other than by the
landing redaction) or left with an uncommitted change. Fix notes and other round-prefixed evidence next to the
reviews are not reviews: changing them must not make a phase `invalid`. Changing a real review round must still do so.

## User Story 1: A fix note does not invalidate an approved phase (Priority: P1)

As the operator, I want `verdict.sh`, `units.sh` and `accept.sh` to judge a phase by its review rounds only, so a fix
note updated after its commit (as on mission 018, phase 4) does not turn an approved phase `invalid`, while an edit,
deletion or uncommitted change of a review round still does.

**Independent test**: `node --test tooling/speckit/test/verdict.test.mjs`.

### Acceptance scenarios

1. **Given** a phase approved in round 1, with `round-1-fixes.md` and `round-1-equivalence.md` committed after the
   review, **When** a later commit edits both and `verdict.sh 1` runs, **Then** the verdict is `approved`, `ok` is
   true and there is no problem.
2. **Given** the same phase, **When** a later commit deletes `round-1-fixes.md`, **Then** the verdict is `approved`.
3. **Given** the same phase, **When** `round-1-fixes.md` has an uncommitted change and `round-2-fixes.md` is
   untracked, **Then** the verdict is `approved`.
4. **Given** a phase approved in round 1, **When** a later commit edits `round-1.md`, **Then** the verdict is
   `invalid` with the problem `commit <sha> changed a committed review file of phase 1 (<subject>)`.
5. **Given** a phase approved in round 1, **When** a later commit deletes `round-1.md`, **Then** the verdict is
   `invalid` with the problem `commit <sha> deleted a review file of phase 1`.
6. **Given** a phase approved in round 1, **When** `round-1.md` has an uncommitted change, **Then** the verdict is
   `invalid` with a problem starting `uncommitted change to a review file:`.
7. **Given** a phase with review rounds 1 to 10, **When** a later commit edits `round-10.md`, **Then** the change is
   reported as in scenario 4.
8. **Given** a phase approved in round 1, **When** a later commit with the subject `chore(landing): redact ...` edits
   `round-1.md`, **Then** the verdict is `approved`.

### Edge cases

- A review round is `round-<digits>.md` with one or more digits, exactly the names `story_latest_round` counts.
  `round-1-fixes.md`, `round-1-equivalence.md`, `round-12-notes.md` and `round-.md` are not review rounds.
- A commit that touches both a fix note and a review round is still reported (it changed a review round).
- Renames of a review file are not detected today; this op does not change that (triage 036, "Risks").

## Requirements

- **FR-001**: The delete, modify and uncommitted-change checks of `story_review_integrity` consider only files under
  `reviews/phase-<N>/` whose name matches `^round-[0-9]+\.md$`.
- **FR-002**: The rule's messages, its `chore(landing): redact` exception, its gap check and every other rule in
  `verdict.sh`, `units.sh`, `accept.sh` and `story_same_code` are unchanged.
- **FR-003**: `tooling/speckit/extensions/story/scripts/common.sh` and `.specify/extensions/story/scripts/common.sh`
  are identical after the change, and `node tooling/speckit/bin/sync-check.mjs` passes.
- **FR-004**: The behaviour is pinned by tests in `tooling/speckit/test/verdict.test.mjs` for scenarios 1 to 8; the
  tests for scenarios 1 to 3 fail before the change.

## Success criteria

- Scenarios 1 to 3 fail on the red commit and pass on the green commit; scenarios 4 to 8 pass on both.
- `pnpm test:scripts` and `pnpm hygiene` pass on the green commit.
