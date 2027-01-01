# Tasks: story_review_integrity counts only review rounds, not round-N-fixes.md

**Input**: [op.md](op.md), [spec.md](spec.md), [plan.md](plan.md)

**Tests**: required. Class `bug-fix`. The red test is a Node test file under `tooling/speckit/test/`, a test path in
`story-config.yml`, so the red commit is tests-only and no `tdd-exempt.md` is needed.

## Format: `[ID] [P?] [Story] Description`. Each task gives its prerequisites and the exact paths it touches.

## Phase 1: story_review_integrity counts only review rounds, not round-N-fixes.md

**Goal**: changing, deleting or leaving uncommitted a fix note or other `round-<digits>-*` evidence no longer makes a
phase `invalid`; doing so to a `round-<digits>.md` review round still does (US1, FR-001 to FR-004).

**Independent test**: `node --test tooling/speckit/test/verdict.test.mjs` passes on the green commit, with the s1 to
s3 cases having failed on the red commit.

### Tests (red) for User Story 1

- [X] T001 [US1] In `tooling/speckit/test/verdict.test.mjs`, add the helpers and the eight cases of plan.md "The
  tests" (spec scenarios 1 to 8: edited, deleted and uncommitted fix notes stay approved; edited, deleted and
  uncommitted `round-1.md`, edited `round-10.md` are reported; a `chore(landing): redact` edit stays approved), and
  one header sentence naming op 019 and #241. Leave the two existing tests and the `fixture` helper's behaviour
  unchanged. Do not change any other file.
  Prerequisites: none.
  Modifies: `tooling/speckit/test/verdict.test.mjs`.
- [X] T002 [US1] Commit T001 alone (`test(op-019): pin review integrity to review rounds, not fix notes`, signed
  off). Run `.specify/extensions/story/scripts/red.sh 1 phase`. Expected: `tests_only: true`, `red: true`,
  `recorded: true`, and `red-phase.log` showing s1, s2 and s3 failing because of a fix-note problem, and s4 to s8 and
  the two existing tests passing. If the log shows otherwise, fix the test, amend this red commit and run `red.sh`
  again.
  Prerequisites: T001.
  Adds (written by `red.sh`): `ops/019-review-integrity-round-glob/reviews/phase-1/red-phase.log`,
  `ops/019-review-integrity-round-glob/reviews/phase-1/red-commits`.

### Implementation for User Story 1

- [X] T003 [US1] In `story_review_integrity` of `tooling/speckit/extensions/story/scripts/common.sh`, restrict the
  delete, modify and uncommitted-change checks to files under `$dir` whose base name matches `^round-[0-9]+\.md$`
  (plan.md "The fix"; regex filter recommended, digit-width pathspecs only if they cover rounds 1 to 99), and update
  the function's comment. Keep the messages, the `chore(landing): redact` exception and the gap check. Apply the
  byte-identical change to `.specify/extensions/story/scripts/common.sh`. Commit both together
  (`fix(op-019): story_review_integrity checks only round-<digits>.md`, signed off).
  Prerequisites: T002.
  Modifies: `tooling/speckit/extensions/story/scripts/common.sh`, `.specify/extensions/story/scripts/common.sh`.

### Evidence

- [ ] T004 [US1] On the green commit, run plan.md "Test approach", step 3: `node --test
  tooling/speckit/test/verdict.test.mjs`; `cmp` of the two `common.sh` copies; `node tooling/speckit/bin/sync-check.mjs`;
  `pnpm test:scripts`; `pnpm hygiene`. Write the commands, the red and green SHAs and the results, redacted with
  `tooling/speckit/bin/redact-sandbox-paths.sh`. A failing run is recorded as failing and reported to the
  orchestrator. Commit `docs(op-019): record verdict and sync evidence`, signed off.
  Prerequisites: T003.
  Adds: `ops/019-review-integrity-round-glob/evidence/verdict.md`.

## Dependencies

T001 → T002 → T003 → T004. All sequential (no `[P]`): the fix only follows a recorded red commit, and the evidence
needs the green commit.
