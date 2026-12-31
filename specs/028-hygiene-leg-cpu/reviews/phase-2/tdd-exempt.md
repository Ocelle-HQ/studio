---
kind: no-behaviour
reason: Phase 2 (US2 and US3, T023 to T030) changes no behaviour. It moves existing tests between test files and moves their shared fixture helpers into helper modules under tooling/speckit/test/lib/, so that the slowest test:scripts file alone meets SC-002 (30 s, median of 5 runs). No test is added, removed, renamed, skipped or weakened, no suite path or assertion changes, and no file outside the test files, the test:scripts list and the feature's own records changes (plan D7, D9). No red commit is possible, because every moved test passes before and after the move. The proof is the test inventory comparison (T026, plan D10) against evidence/test-inventory-phase-1.txt with its deletion control, plus the gates at the phase head (T029).
---

# Phase 2: TDD exemption (no-behaviour)

Phase 2 shortens the critical path of `pnpm test:scripts` (spec US2, FR-011 to FR-015, plan D9). The two files above
the SC-002 target in `evidence/phase-2-before.json` are split into files of similar length:

- `tooling/speckit/test/tdd-check.test.mjs` is split into three files: the exit-code, committed-tooling and nested-run
  tests stay in it; the tooling-tree, caller-environment, selection, uncovered-file, empty-selection and
  unresolvable-base tests move to `tdd-check-selection.test.mjs`; the D12 and D14 counted-exit tests move to
  `tdd-check-counted-exit.test.mjs`.
- `tooling/speckit/test/architecture-gates.test.mjs` is split into three files: the phase 2 squad tests and the
  record-gate, verdict and summary tests stay in it; the units, gate-row (E1 to E3) and landing-status tests move to
  `architecture-gates-units.test.mjs`; the scope-check and fold-history tests move to
  `architecture-gates-scope-fold.test.mjs`.

Every test keeps its name and its body. These are top-level `test()` calls with no `describe`, so their suite paths
are their names and do not depend on the file they are in. The fixture helpers that more than one of the new files
uses move unchanged into `tooling/speckit/test/lib/tdd-check-fixtures.mjs` and
`tooling/speckit/test/lib/architecture-gates-fixtures.mjs`. Only the path from the helper module to the repository
root changes, because those modules are one directory deeper. The spawn guard in `story-test-exit.test.mjs` also
scans `tooling/speckit/test/lib/*.mjs`, so it still checks the moved helpers' node spawns.

Shared setup alone could not reach the target. Most of the time goes to the scripts each test runs in its own
fixture (`tdd-check.sh`, `red.sh`, `units.sh`, `scope-check.sh` and the rest). One test, "the runner's own tests pass
with STORY_TEST_REQUIRED, STORY_TEST_UNCOVERED and STORY_TOOLING set in the parent", runs the whole of
`story-test-exit.test.mjs` and takes about 20 s by itself.

Nothing changes in `scripts/hygiene/` or in any directory suite. The `plant-hygiene-node-test` anchor and the two
`crate-names.mjs` anchor lines in `scripts/hygiene/hygiene.test.mjs` are untouched, and so are
`scripts/hygiene/crate-names.test.mjs` and every test that relies on a path-scoped exemption. No exemption covers
`tooling/speckit/test/`. The new files are listed once each in `package.json`'s `test:scripts` (FR-013).
`test:story-flow`, the hygiene `ciCommand` and the concurrency flags do not change.

Proof: `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt`
exits 0 at the phase head, and the control (one test deleted in a temporary copy) exits 1 and is recorded in
`evidence/test-inventory-control.txt` (T026). The per-file times are in `evidence/phase-2-after.json` (T027), and the
SC-007 comparison and gates are in `evidence/leg.json` (T028, T029).
