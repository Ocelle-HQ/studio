---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: b19c50aebf7a7b4031d5ad190eb3961783d16fbf
head: f8ff7128afdadf873c3b507b1ffbf82403afb72d
tdd_check: fail
lenses: [security]
architecture_receipt: architecture-1.json
architecture_digest: sha256:5e46b53d4004ab1fb3c4b21d5718f639b5292f9a4e624c85067eb80a7d74f2cf
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | red-first | security | scripts/hygiene/equivalence-fixtures.test.mjs:14 | `tdd-check.sh 1` (re-run at HEAD f8ff7128) reports `fail`: run on the base tree, the final tests exit 2, not 1, because `equivalence-fixtures.test.mjs` statically imports `./equivalence-fixtures.mjs`, which does not exist at base (`ERR_MODULE_NOT_FOUND`, check-final-tests-on-base.log). No scaffold.sha exists, so the check has no rule that accepts this. research.md:176-183 (D7) expected this test to arrive in green step (2) with no red step and said phase 1 needs no `tdd-exempt.md`. It also required that tests fail at base "by assertion, never by a module resolution error", but it applied that rule only to the red-commit tests. The approved plan and the TDD gate disagree, and the gate's verdict counts. | Choose one: (a) load the fixture builder so that a missing module fails by assertion (for example a dynamic `import()` whose failure is asserted, the same way `line-guards.test.mjs` imports `rules.mjs` as a namespace), keeping every current assertion, then re-run `tdd-check.sh 1` until it shows `pass`; or (b) get the operator's written acceptance of this gap. Do not weaken or remove the test. |
| R1-02 | blocking | scope | security | specs/028-hygiene-leg-cpu/tasks.md:47-76 | T001 to T005 are still `[ ]`. Their work is done: red commit 3486b84c adds the four test files, `red-commits` records `phase 3486b84c`, and the red log shows assertion failures. The procedure requires every task of `## Phase 1:` to be ticked. | Tick T001 to T005 in tasks.md. |
| R1-03 | note | contract-fidelity | security | scripts/hygiene/rules.mjs:446-485 | Each `LINE_GUARDS` `need` was checked by hand against its regex, including the `i` regexes, which compare in upper case (not `iu`). Each is a necessary condition on the text the regex runs on. The whole-file guard is sound: each line is a substring of the file text. `absolutePath` and the KITTY_ABSOLUTE regex mean the same thing. A differential run of baseline `scanText` (b19c50ae) against HEAD `scanText` gave 0 differences in 1,213,160 comparisons: every tracked text file under 4 option sets, plus 300,000 mutated lines with path, token, host, case-fold and Unicode inserts, under kitty, npmrc, community, record and plain paths. The disposable scratch harness was not committed. | None. |

## Contract fidelity

- D2 (hoisting): `fileContext` computes once per file the path facts the old per-line code computed on every line: the email, record, kitty and community scopes, the operator record, and the allow-list `allowEntries` and `stripEntries`. `isAllowed` and `stripAllowed` keep their defaults for direct callers. `ALLOW_LIST`, `RULE_EXCEPTIONS` and the finding texts have no change (`git diff b19c50ae..HEAD -- scripts/hygiene/rules.mjs`). The `HOME_PATH`, `USERS_PATH` and `WIN_PATH` regexes are built once and used only through `matchAll`, so the `g` flag does not affect `.test()`.
- D3 (guards): raw-line guards apply only to `on: 'line'` regexes. The CI roots and the user-path regexes are guarded on the rewritten text at the point they run (the CI-root removal is guarded on the text built so far). The kitty path is guarded on the unescaped value. The scan-environment matchers (`nameMatchers`, `repoMatchers`) stay unguarded. Rule order and finding order are unchanged. There is no parallelism.
- D8: `scripts/check-hygiene.mjs` has no change. `gates/`, `.github/`, `pnpm-lock.yaml` and the existing test files have no change (`git diff --stat b19c50ae..HEAD`).
- Evidence: `equivalence.json` records `differences: 0`, a control `private-host` with `exit: 1` and emitter `scripts/hygiene/rules.mjs`, `diff_check.ok: true` and `expected_file_commits: 1`. `cpu.json` records reduction 0.619 (13.014 to 4.957 CPU-s, medians of 7 runs each), which meets SC-001's 0.40, and a new-test cost of 4.782 CPU-s against the 5 CPU-s bound. These are the implementer's runs: I did not re-run the full compare or the CPU measurement (see Checks run).
- Security lens: the change only narrows which regexes run on a line, and R1-03's guard analysis and differential run show no finding lost. No secret, workflow, trigger, permission or pin was changed. The new tools spawn without `shell` and write only to the paths given or to `mkdtemp` directories.

## Test quality

- The red commit 3486b84c holds only tests: T001 to T004. It failed by assertion (red-phase.log: line-guards, equivalence, test-inventory, story-test-lists and entry-points, with assertion exit 1). `git diff 3486b84c..HEAD` on the four red test files is empty, so nothing was weakened after red.
- `line-guards.test.mjs` asserts the guard table's shape and per-rule counts, every own line against its guard on the text the regex runs on, coverage of every entry, negative lines, the rewritten-text placement, the CI-root join case and case folding (µ/μ/ſ). Its assertions are observable and can fail.
- `equivalence.test.mjs` and `test-inventory.test.mjs` spawn the tools and assert exit status and output, including the error paths (refusal without `--force`, both sides failing closed, a control that is not detected, a parse error giving exit 2).
- `equivalence-fixtures.test.mjs` has strong assertions (in-process and CLI byte equality, rule-id coverage, no machine path or username, the dates rule). Its static import is the cause of R1-01.
- No `skip`, `only` or conditional assertions were found in the new tests.

## Checks run

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | f8ff7128 | fail (R1-01): `head_exit: 0`, `final_tests_on_base_exit: 2` |
| `node scripts/check-hygiene.mjs` (hygiene gate) | f8ff7128 | pass, exit 0, `hygiene: 0 finding(s)` |
| `npm run test:scripts` | f8ff7128 | pass, exit 0, 1617 tests, 0 fail, 0 skipped |
| `npm run test:contract` | f8ff7128 | pass, exit 0, 315 tests, 0 fail |
| `npm run test:terminology` | f8ff7128 | pass, exit 0 |
| `node tooling/speckit/bin/sync-check.mjs` | f8ff7128 | pass, exit 0 |
| `tooling/speckit/bin/architecture-check.sh phase-status 1` | f8ff7128 | ready, 0 blocking, digest as in frontmatter |
| Differential `scanText` baseline vs HEAD (scratch, R1-03) | b19c50ae vs f8ff7128 | 0 differences / 1,213,160 |
| `node scripts/hygiene/equivalence.mjs compare --baseline …` (full, with control) | — | not run (implementer evidence only; about 30 min of tree runs) |
| `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4` and `--gate contract` | — | not run (recorded in evidence/leg.json by the implementer) |
| CPU measurement (SC-001, D11) | — | not run (cpu.json by the implementer) |

## Earlier findings

None: this is round 1.
