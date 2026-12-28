---
description: "Tasks for gate rows in approvals.md keeping an approved review fresh"
---

# Tasks: Gate rows in approvals.md keep an approved review fresh

**Input**: `specs/026-gate-row-review-freshness/`: plan.md (D1 to D10), spec.md (US1 to US3, FR-001 to FR-012,
decision tables), research.md (R-1 to R-6), data-model.md, quickstart.md.

**Tests**: required (constitution VIII, plan D7). The phase starts with one tests-only red commit (T001 to T005),
recorded with `red.sh 1 phase`.

**One phase** (plan Summary). Bash and node implement one rule, and the parity tests (US3) run both on every case, so
the stories cannot go green separately. Story labels show which user story each task serves.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: US1 to US3 from spec.md

---

## Phase 1: Gate-row freshness, test-first (User Stories 1-3)

**Goal**: a gate-only change to `<feature>/approvals.md` (data-model.md, Gate-only change) leaves the freshness
comparison reporting the same content in `story_same_code` and `sameArchitectureContent`. Every other change stays
stale. `units.sh` passes the review head first. No delegated role may write `approvals.md`.

**Independent test**: quickstart.md, Automated (`same-content`, `architecture-gates`, `architecture-evidence`,
`sync-check` suites, and `sync-check.mjs`) pass at the phase head; `pnpm test:scripts` and `npm run hygiene` pass.

### Red: tests first (one tests-only commit, then `red.sh 1 phase`)

- [ ] T001 [P] [US1] [US2] [US3] Create `tooling/speckit/test/same-content.test.mjs` per plan D7 "Comparison cases"
  and D8. Build one SHA-1 fixture repository (the installed `.specify` story extension and `tooling/speckit/bin`,
  feature `ops/001-a`, `approvals.md` made by the real `record-gate.sh` with `STUDIO_OPERATOR` set to a fixture id in
  the child environment only, `example.invalid` identities). Build base commit A and one branch per case. Build a
  second repository with `--object-format=sha256` for S7 and its T8 sub-case. Run cases S1 to S7 and T1 to T15
  through both `story_same_code` (`bash -c 'set -euo pipefail; source …/common.sh; story_same_code "$1" "$2" "$3"'`)
  and `sameArchitectureContent(gitText, F, a, b, gitBytes)` with the suite's own readers. Assert the expected answer
  from each implementation; T14 is node only and T15 bash only. Add T16 (spec Edge Cases, FR-007): with `git
  rev-parse --show-object-format` made to fail or answer something else for the comparison (a `git` wrapper first on
  `PATH` for bash and an injected reader for node), S1 reports different in both. Cover every field rule of data-model.md Gate row (at,
  gate, choice, operator, head, note) and each condition of data-model.md Gate-only change. Import only symbols that
  exist today (plan D7). Put case ids in test names.
- [ ] T002 [P] [US1] [US2] In `tooling/speckit/test/architecture-gates.test.mjs`, add E1, E2 (without and after
  `fold-history.sh`) and E3 per plan D7 "End to end, review", using the existing `phaseRepo`, `renata`, `receiptFor`,
  `units` and `verdict` helpers. Next to the decision-record scope test, add the D10 test: every role in `ROLES`
  refuses `specs/012-x/approvals.md` and `ops/013-y/approvals.md` (exit 1, the path in `outside`).
- [ ] T003 [P] [US1] [US2] In `tooling/speckit/test/architecture-evidence.test.mjs`, add the plan D7 "End to end,
  receipt" cases through the CLI. A current phase receipt stays current after a commit holding only a
  `record-gate.sh` gate row. It goes stale after a commit editing an existing `approvals.md` row.
- [ ] T004 [P] In `tooling/speckit/test/sync-check.test.mjs`, add the plan D7 "Test list" check: every tracked
  `tooling/speckit/test/*.test.mjs` (`git ls-files`) is named in `package.json`'s `test:scripts`.
- [ ] T005 Commit T001 to T004 alone (tests only, `test(speckit): …` subject, signed off, no `package.json` change)
  and run `.specify/extensions/story/scripts/red.sh 1 phase`. Expected `red: true` with assertion failures only, on:
  S1 to S7, E1, E2, the E1 parts of the receipt test, the scope test for `implement` and `planner`, and the
  test-list check. All T cases (T14 too: today's code ignores the fifth argument and reports different), the E3 counter-cases and the stale-receipt case pass.

### Green: implementation

- [ ] T006 [US1] [US2] [US3] In `tooling/speckit/extensions/story/scripts/common.sh`, add `story_gate_rows_only A B P`
  per plan D2 steps 4 to 8, D3 and D5. Write it as a subshell function with an `EXIT` trap or explicit cleanup, with
  no `RETURN` trap, and match under `LC_ALL=C`. It must enforce each field rule: `Gate row.at` (bounded
  UTC time), `Gate row.gate` (at most 40 bytes, not `architecture`), `Gate row.choice` (at most 24 bytes),
  `Gate row.operator`, `Gate row.head` (the object-format length from `git rev-parse --show-object-format`, any
  other answer or an error stale) and `Gate row.note` (`-`, or at most 1200 bytes with at most 200 outside
  0x80-0xBF, no `|` or control byte), all in data-model.md. It must also enforce each condition of data-model.md
  Gate-only change. In `story_same_code`, add `:(exclude)$feature_rel/approvals.md` to the diff (D2 step 2),
  then return the same content when `git diff --quiet A B -- P` (step 3) succeeds or when `story_gate_rows_only`
  does. Rewrite the comment above `story_same_code` per D6: review-only paths, the one-way order, and the node
  counterpart.
- [ ] T007 [US1] In `tooling/speckit/extensions/story/scripts/units.sh` line 82, call
  `story_same_code "$rhead" "$thead" "$feature_rel"` (plan D1). Keep the message text.
- [ ] T008 Copy `common.sh` and `units.sh` byte for byte to `.specify/extensions/story/scripts/` (FR-008), then run
  `node tooling/speckit/bin/sync-check.mjs` and check that it exits 0.
- [ ] T009 [US1] [US2] [US3] In `tooling/speckit/bin/architecture-evidence.mjs`, per plan D2, D3 and D4:
  - change the signature to `sameArchitectureContent(git, feature, a, b, gitBytes)` and add the approvals exclusion
    to the diff;
  - add the approvals-only `--name-only` step;
  - add the gate-only check with `Buffer` prefix comparison, the A-ends-in-LF rule, the suffix LF and NUL rules, the
    object-format length, and the latin1 grammar with the same field rules as T006 (data-model.md `Gate row.at`, `.gate`, `.choice`,
    `.operator`, `.head`, `.note`);
  - fail closed when `gitBytes` is missing;
  - add the non-exported `gitBytes(root)` next to `gitIn` and pass it at the line 316 call;
  - update the function's doc comment and the provenance line per D6.
- [ ] T010 [US2] In `tooling/speckit/bin/scope-check.sh`, add `*/approvals.md` to the `operator` set and to every
  role's denied list, as `$decisions` is (plan D10, FR-011). Update the header comment.
- [ ] T011 [P] In `package.json`, add `tooling/speckit/test/same-content.test.mjs` to `test:scripts`, after the other
  `tooling/speckit/test/*.test.mjs` files (plan D7: this goes in the green commit).
- [ ] T012 [P] In `docs/development-workflow.md`, per plan D6: at line 154, add the sentence defining the review-only
  paths (`reviews/`, the knowledge run directory, and gate rows appended to `approvals.md`). In the scope-check
  paragraph (around line 85), say that `approvals.md` is an operator record no role may write.
- [ ] T013 Run the quickstart.md Automated commands, `pnpm test:scripts` and `npm run hygiene`; all must pass
  (environment-only failures that also fail on the phase base are reported, not hidden). Commit T006 to T012
  (`fix(speckit): …`, signed off, `Refs #149`) and tick T001 to T013.

**Checkpoint**: every suite green and the copies identical. Ready for `tdd-check.sh 1`, Andy's phase receipt and the
phase review (lenses security and ci-perf).

---

## Dependencies & execution order

- T001 to T004 touch different files and can run in parallel. T005 commits them, and comes before every green task.
- T006 before T008, and T007 before T008.
- T009 and T010 depend only on T005. T011 and T012 depend on nothing in the green part.
- T013 comes last.

## Parallel example

```text
Red:   T001 same-content.test.mjs || T002 architecture-gates.test.mjs || T003 architecture-evidence.test.mjs || T004 sync-check.test.mjs
Green: T006+T007 (story scripts) || T009 architecture-evidence.mjs || T010 scope-check.sh || T011 package.json || T012 docs
```

## Implementation strategy

One phase, delivered whole. US1 (the #149 fix) alone would loosen the gate unguarded. US2 is the guard, and US3 makes
the review and the receipt agree, so they land together. The red commit is the #149 reproduction (S1, E1, E2) plus
the guards.
