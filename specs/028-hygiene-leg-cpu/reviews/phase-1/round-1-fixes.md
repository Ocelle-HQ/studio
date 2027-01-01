# Phase 1 review round 1: fixes

Tested candidate: 44656ff04c41425044f4c7d67a45f5f0b3aba1d1

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | none: a test finding, not a behaviour defect. The final tests run against the base tree prove it: `tdd-check.sh 1` at the candidate gives `status: pass`, `final_tests_on_base_exit: 1` (was 2), `head_exit: 0` | `scripts/hygiene/equivalence-fixtures.test.mjs`: option (a). The builder is loaded with a caught dynamic `import()`, as `licence.test.mjs` loads `licence.mjs`. Each export is checked by an assertion when a test uses it. `fixtures/equivalence-expected.json` is read on first use inside each test, so a tree without it also fails by assertion. Every assertion is kept. On base, all 8 tests fail by assertion and the runner gives exit 1 with no module error. |
| R1-02 | fixed | none: tasks.md bookkeeping, not behaviour | `specs/028-hygiene-leg-cpu/tasks.md`: T001 to T005 ticked |
| R1-03 | note, no change required | none | none |

## Checks run at the candidate

| Command | Result |
|---------|--------|
| `node scripts/check-hygiene.mjs` | exit 0, 0 findings |
| `npm run test:scripts` | exit 0, 1617 tests, 0 fail, 0 skipped |
| `npm run test:contract` | exit 0, 0 fail |
| `npm run test:terminology` | exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | exit 0 |
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `status: pass` |
