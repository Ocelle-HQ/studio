# Phase 2, round 3 fixes

Tested candidate: e08269f1 (`fix(028-hygiene-leg-cpu): drop dead initial values flagged by no-useless-assignment`).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-003 | fixed | none: no behaviour change (see below) | scripts/hygiene/equivalence.mjs:303; scripts/hygiene/equivalence-fixtures.test.mjs:52; scripts/hygiene/equivalence.test.mjs:112 (e08269f1) |
| R3-01 | fixed (same change as ARCH-003) | none: no behaviour change (see below) | same three lines (e08269f1) |
| R3-02 | note, no change | n/a | n/a |

## Behaviour

The fix changes no behaviour, so it has no `fix-3` red entry. Each of the three variables was given an initial value
(`[]` or `''`) and then always reassigned before its first read: the `try` assigns it, and the `catch` assigns the same
value the initial value had. The fix keeps the `try`/`catch` and drops only the initial value (`let names;`,
`let name;`). Every path reads the same value as before. No test can fail at the old code and pass at the new one, so a
red commit is impossible. No assertion, test name or test body changed.

## Checks at e08269f1

| Command | Result |
|---|---|
| `node scripts/check-hygiene.mjs` | 0 findings, exit 0. Output identical to the run before the change |
| `pnpm lint` | exit 0 (it was exit 1 with 3 `no-useless-assignment` errors) |
| `node --test scripts/hygiene/equivalence.test.mjs scripts/hygiene/equivalence-fixtures.test.mjs` | 18 tests, 18 pass |
| `pnpm test:scripts` | 1617 tests, 1617 pass, 0 fail, 0 skipped, exit 0 |
| `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt` | identical, 1617 tests, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | in sync, exit 0 |

## Not done in this step

- T030 was not redone, on the orchestrator's instruction. This code change moves the final head to e08269f1 or later.
  T030 is recorded again after the review, once CI has run at the new head: two `Gate: proof (hygiene)` runs, the
  `local[]` `final-head` CPU, `ci[]` and `sc003`. T030 stays ticked in `tasks.md` until then. Its current record is
  for 50c7be7c.
- Andy's remedy also asks for `pnpm lint` in the phase checks. `pnpm lint` ran for this fix and is listed above. The
  T029 gate list in `tasks.md` was left unchanged, because editing task text is outside the implementer's role. The
  operator or orchestrator decides whether to add it there.
