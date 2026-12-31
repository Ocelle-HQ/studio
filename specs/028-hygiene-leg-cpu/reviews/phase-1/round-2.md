---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: approved
base: b19c50aebf7a7b4031d5ad190eb3961783d16fbf
head: c01c8a5cfef859704d123851cc5c9ed5ef65b092
tdd_check: pass
lenses: [security]
architecture_receipt: architecture-2.json
architecture_digest: sha256:76bee69295a5d92179ef9305e19b427ea6005314195ab85f1787967ebaedac24
---

# Phase 1 review, round 2

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-006 | note | test-quality | architecture | scripts/hygiene/equivalence-fixtures.test.mjs:34 | (Andy) The caught dynamic import swallows every load error, not only a missing module: a syntax or runtime error in equivalence-fixtures.mjs shows up as "does not export buildFixtures", which hides the cause. The tests still fail, so no defect gets through. | (Andy) Optional: rethrow unless `err.code` is `ERR_MODULE_NOT_FOUND`, or put the caught error message in the export assertion. Non-blocking. |

No blocking finding.

## Contract fidelity

- The delta since round 1 (`git diff f8ff7128..c01c8a5c`) has one code-adjacent file, `scripts/hygiene/equivalence-fixtures.test.mjs`. The other changes are review artefacts and the T001 to T005 ticks in tasks.md. `rules.mjs`, `check-hygiene.mjs`, the equivalence and inventory tools, the fixture builder, `package.json` and `index.js` are byte-identical to the round 1 head. So round 1's contract-fidelity analysis still holds: D2 hoisting, D3 guards, D8 untouched functions, and the differential `scanText` run (0 differences in 1,213,160 comparisons).
- Tasks: every task under `## Phase 1:` (T001 to T022) is ticked, and the round 1 analysis showed the work is present. Nothing outside phase 1 was changed.
- Security lens: no secret, workflow, trigger, permission, pin, lockfile or merge rule changed in the delta. The changed test still spawns without a shell, writes only under its `mkdtemp` directory, and still asserts that the expected file holds no machine path, drive letter or OS username.

## Test quality

- `git diff f8ff7128..70bd4076 -- scripts/hygiene/equivalence-fixtures.test.mjs`: the static import of the builder became a caught dynamic `import()`, with each export checked by `fixtureExport` at its point of use. The expected file is read on first use behind an `existsSync` assertion. All 8 test titles and every assertion are kept, and none was loosened. The only change is where the load happens, so a tree without the builder or the expected file fails by assertion.
- The four red-commit test files are unchanged since red commit 3486b84c (`git diff 3486b84c..HEAD` on them is empty). `equivalence-fixtures.test.mjs` came in green step (2) per plan D7. It has no red commit of its own, but the final-tests-on-base run covers it.
- My own probe on a disposable `git archive` copy of HEAD, outside the repository and not committed:
  - Builder removed: `node --test` exits 1, with 2 pass and 6 fail, every failure an `ERR_ASSERTION`, and no `ERR_MODULE_NOT_FOUND`.
  - Expected file removed: exits 1, with 2 pass and 6 fail, all assertion failures.
  - The CLI test also failed in the full copy (exit 2 against the expected 1). That copy did not hold the whole repository. In the real checkout the file gives 8 pass, 0 fail.
- No `skip`, `only`, conditional assertion or assertion on a mock was found in the changed test.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (re-run, because the committed record's head was 70bd4076) | c01c8a5c | pass: `final_tests_on_base_exit: 1` (counted 1), `head_exit: 0`, red commit `phase` exit 1, no problems |
| `node scripts/check-hygiene.mjs` | c01c8a5c | pass, exit 0, `hygiene: 0 finding(s)` |
| `npm run test:scripts` | c01c8a5c | pass, exit 0, 1617 tests, 1617 pass, 0 fail, 0 skipped |
| `npm run test:contract` | c01c8a5c | pass, exit 0, 315 tests, 0 fail, 0 skipped |
| `npm run test:terminology` | c01c8a5c | pass, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | c01c8a5c | pass, exit 0 |
| `node --test scripts/hygiene/equivalence-fixtures.test.mjs` | c01c8a5c | pass, 8 pass, 0 fail |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | c01c8a5c | exit 0, ready, 0 blocking, 0 operator_required, digest as in frontmatter |
| Disposable probes: builder removed, expected file removed | c01c8a5c (copy) | exit 1 by assertion in both cases (see Test quality) |
| `node scripts/hygiene/equivalence.mjs compare --baseline …` (full, with control) | — | not run this round. Scanner code is byte-identical to the round 1 head, so the implementer's evidence/equivalence.json stands. About 30 min of tree runs. |
| CPU measurement (SC-001, D11) and `gate-proof.mjs leg` | — | not run this round. Scanner code is unchanged, so cpu.json and leg.json (implementer evidence) stand. |

## Earlier findings

- R1-01 (tdd-check fail, final tests on base exit 2): resolved. Fix commit 44656ff0 is test-only and keeps every assertion (see Test quality). The re-run at c01c8a5c gives `status: pass` and `final_tests_on_base_exit: 1`. No `fix-1` red entry is needed: the fix changes how the test loads its module, not any behaviour under test.
- R1-02 (T001 to T005 unticked): resolved. tasks.md has T001 to T005 as `[X]` (commit 70bd4076).
- R1-03 was a note and needed no change.
