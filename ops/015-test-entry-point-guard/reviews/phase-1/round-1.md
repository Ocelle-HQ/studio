---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: c62825cf1ae66a91304b1a2b2003bde6f223760b
head: c515f07f7d29d26ff642153ea3d956fd4357ff7a
tdd_check: fail
lenses: [security, ci-perf]
---

# Phase 1 review, round 1

Candidate: `c515f07f7d29d26ff642153ea3d956fd4357ff7a` (code equal to the green commit `1bef895`; `b1c6994` and
`c515f07` add only evidence). Base: `c62825c`. Red commit: `eb94f5b`. Class `bounded-op`, lenses security and ci-perf.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | ops/015-test-entry-point-guard/reviews/phase-1/tdd-check.json | `tdd-check.sh 1`, which I ran again on the candidate (the committed JSON had head `b1c6994`, not HEAD), gives `status: fail`, problem `tests fail at HEAD (exit 1)`. `check-head.log` shows three failures, all spawn-based hygiene tests: `cargo-pins.test.mjs` test 9, `operator-id.test.mjs` test 6 (end to end) and `rust-toolchain.test.mjs` test 5. The same three fail in `check-final-tests-on-base.log`, and none of those files changed in this phase. I reproduced the cause in a disposable worktree: `node scripts/check-hygiene.mjs` stops with `fail closed: Cannot find package 'yaml'`, because the tdd-check worktree has no `node_modules`. `story-test.sh` skips `hygiene.test.mjs` for that reason but not these three files. So the failure comes from the environment (the known worktree problem, #63) and not from this change. Still, the skill makes a `fail` blocking, `verdict.sh` rejects an approval with `tdd_check: fail`, and I found no written operator acceptance of this gap. `plan.md:82-83` is the implementer's plan, not an operator acceptance, and it expects two failures where there are three. | Either make the tdd-check worktree able to run these tests (dependencies or `setup_command`, or `story-test.sh` skipping files whose spawned script needs a missing package; this is #63 and outside this op), then run `tdd-check.sh 1` again, or have the operator accept this gap in writing for this phase and decide at the gate. Nothing in this op's code needs to change for this finding. |
| R1-02 | note | ops/015-test-entry-point-guard/evidence/test-scripts.md:10-12 | The evidence says the red log shows "`hygiene.test.mjs` test 9 failing in the tdd-check worktree". In `red-phase.log`, `hygiene.test.mjs` is SKIPPED (line 27). The test 9 failure is in `cargo-pins.test.mjs` (line 419), and two more unrelated failures appear: `operator-id.test.mjs` test 6 (line 760) and `rust-toolchain.test.mjs` test 5 (line 1029). The guard's own red (lines 531-541) is correct and complete. | Correct the sentence so it names the three files and tests. Constitution VIII: evidence must be accurate. |
| R1-03 | note | scripts/hygiene/entry-points.test.mjs:29-41 | The guard checks syntax line by line, as FR-003 specifies. In a disposable worktree it passed with `return;` placed before an import in `scripts/hygiene/index.js` (`node --test scripts/hygiene` then ran 63 tests in place of 165) and with an import wrapped in `if (false) { ... }`. This matches the spec, and it catches accidental omission, which is the stated threat (missing, dead, commented and stray files are all caught; see Contract fidelity). It does not catch a deliberate evasion. | None for this op. If the operator wants stronger evidence, a follow-up could add the count-equality comparison (spec acceptance 4) as a test. |

## Contract fidelity

- **FR-001** (`entry-points.test.mjs:18-26, 77-86`): directories come from `pkg.scripts['test:scripts']`. Any token
  after `node --test` that is an existing directory counts (flags dropped, trailing `/` removed). If the script
  does not start with `node --test`, the guard throws.
- **FR-002** (`:45-58, 66-74`): reports `noIndex`, `noTests`, `missing`, `dead` and `unrecognised`. Every gap is
  collected before the single `assert.deepEqual` (`:96`), so a failure lists all of them, with repository-relative
  paths.
- **FR-003** (`:15, 29-41`): the regex is exactly the one in the plan. `/* */` comments are removed before matching,
  and lines that start with `//` are skipped. An import followed by a trailing comment, `await import`, `import(path)`,
  template literals and subdirectory paths all count as unrecognised. That fails loudly; it does not pass silently.
- **FR-004** (`:61-64, 87`): an empty list or a list without the guard's own directory fails. `OWN_DIR` is computed
  from `import.meta.url`, not hard-coded.
- **FR-005** (`scripts/hygiene/index.js:4, 10-12`): the three `void import` lines and the header sentence, and
  nothing else.
- **FR-006**: `git diff --name-only c62825c..HEAD` shows no change to `package.json`, `.github/`,
  `scripts/gate-proof/`, `scripts/vendor/`, `scripts/hygiene/rules.mjs` or `scripts/check-hygiene.mjs`.
- I tested the boundary myself in a disposable worktree (never committed). The guard failed in each of these cases
  and named the right file: a dropped import (`missing: scripts/hygiene/gitattributes.test.mjs`), a dead import in
  `scripts/vendor/index.js` (`dead: scripts/vendor/gone.test.mjs`), a stray `scripts/gate-proof/stray.test.mjs`
  (`missing`), an import commented out with `//` (`missing`), and `scripts/hygiene` removed from `test:scripts` (the
  FR-004 message). The guard did not fire falsely when a `//` comment contained `/*`. It did not catch the
  deliberate evasions in R1-03.
- Tasks T001 to T004 are ticked, and their work is present. The phase changed nothing outside its plan.

## Lenses

- **security** (`scripts/hygiene/**`): the guard reads only `package.json` and the listed directories under the
  repository root, uses only Node built-ins, does not spawn or write anything, and its fixtures are in memory. No
  rule in `rules.mjs` or `check-hygiene.mjs` changed. The newly wired `operator-id.test.mjs` passes the environment
  on to `check-hygiene.mjs`. That includes the CI secrets `HYGIENE_FORBIDDEN_NAMES` and `HYGIENE_PRIVATE_REPOS`,
  but its assertions filter on the operator-id rule alone (`operator-id.test.mjs:170, 177-182`), so a secret's
  value cannot change its result. The evidence and logs contain no sandbox or home paths (grep: 0 hits).
- **ci-perf**: the hygiene job (`.github/workflows/ci.yml:47-70`) runs `pnpm test:scripts` after fetching `yaml` and
  `ajv`, so the spawn-based tests that fail in the tdd-check worktree have their dependency in CI. On the candidate,
  per-file `duration_ms` was about 426 for operator-id, 83 for gitattributes and 74 for entry-points. A full
  `pnpm test:scripts` took about 3.8 s, so the 5-minute job timeout leaves wide headroom. The job's signal got
  stronger: 16 hygiene tests that were silently not run now run, and the directory run and the file-by-file run
  both count 246 tests. No gate was skipped or weakened. Three consecutive runs were stable (no flakes).

## Test quality

- Red commit `eb94f5b` adds only `scripts/hygiene/entry-points.test.mjs`, and `tdd-check` records exit code 1 for
  it. `red-phase.log:531-541` shows the repository test failing for the right reason: exactly the three `missing:`
  lines and nothing in `gate-proof` or `vendor`. The nine parser and gap tests pass.
- `git diff eb94f5b..HEAD -- scripts/hygiene/entry-points.test.mjs` is empty: no test was weakened after red.
- On the base, the final tests fail (`final_tests_on_base_exit: 1`, with the guard failing in
  `check-final-tests-on-base.log`).
- Every test asserts observable results with `deepEqual`, `throws` or `match`. None is conditional, skipped or
  `only`, and none asserts on mocks. Each spec scenario is covered: 1 by the repository test on red, 2 by the
  `test:scripts` runs, 3 by the dead-import test, 4 by the comment test, 5 by the unrecognised-form test and 6 by
  `assertCoversOwnDir` and `entryPointDirs` with only file arguments. The edge cases (quotes, `;`, `void`/bare,
  non-test files, trailing `/`, every gap listed) are covered too.
- No `scaffold.sha` exists.

## Checks run

All checks below ran in the main checkout on candidate `c515f07f7d29d26ff642153ea3d956fd4357ff7a`, with Node v22.24.0.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (clean worktrees) | `status: fail`, `head_exit: 1`; red exit 1, base exit 1; see R1-01 |
| `node --test scripts/hygiene/entry-points.test.mjs` | exit 0, 10/10 pass |
| `node --test scripts/hygiene scripts/gate-proof scripts/vendor` | exit 0, 246 tests, 246 pass |
| `node --test scripts/hygiene/*.test.mjs scripts/gate-proof/*.test.mjs scripts/vendor/*.test.mjs` | exit 0, 246 tests, 246 pass (equal counts) |
| `pnpm test:scripts` (3 runs) | exit 0 each, 323 tests, 323 pass, 0 fail each |
| `pnpm hygiene` | exit 0, sync-check in sync, `hygiene: 0 finding(s)` |
| `pnpm test:terminology` | exit 0, 13/13 pass |
| Boundary cases of the guard (disposable worktree, not committed) | as listed in Contract fidelity |

Not run: none of the project's checks for the changed files was skipped. No Rust or front-end code changed, so
cargo and the front-end gates do not apply.

## Earlier findings

None: this is round 1.
