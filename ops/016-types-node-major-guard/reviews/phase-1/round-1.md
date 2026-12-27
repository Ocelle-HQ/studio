---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 51b012afb4ef3bedf89d4fa1bb60864fb6bbf5af
head: 188d5ce2ae3a37395097ecc01f4111584b9745ec
tdd_check: fail
lenses: [security, ci-perf]
---

# Phase 1 review, round 1

Candidate under review: `188d5ce2ae3a37395097ecc01f4111584b9745ec` (green code commit `cfa754f`, evidence commit
`e91e6d3`, red/green check commit `188d5ce`). Red commit: `36d37fb`. Architect Andy is not applicable to this
feature (`architecture-check.sh required` prints `{"applicable":false}`), so no receipt is bound.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | ops/016-types-node-major-guard/reviews/phase-1/tdd-check.json:1 | The automatic red/green check reports `status: fail` with the problem "tests fail at HEAD (exit 1)" (re-run by this review at `188d5ce`; the committed copy named `e91e6d3`, not HEAD). The mechanical evidence cannot be obtained in the tdd-check worktree: `story-test.sh` reports `SKIPPED scripts/hygiene/dependabot-ignores.test.mjs (needs npm install: yaml)` (check-head.log:15, and the same line in check-red-phase.log, check-final-tests-on-base.log and red-phase.log), so the only test file this phase touches never runs in any of the red, base or head runs; and the exit 1 comes from three tests that fail identically on base, red and head and are outside this phase (check-head.log:454 `cargo-pins` test 9, :766 `operator-id` test 6, :1035 `rust-toolchain` test 5). The plan's own accommodation (plan.md, "Test approach" step 1: two known #63 failures, "the red evidence is the named failure in the log") does not cover this: the log holds no named failure, and three tests fail, not two. The operator has not accepted this gap in writing (approvals.md records only the op gate). A skipped suite never counts as success. | No code change is indicated (see Contract fidelity). Either make the tdd-check worktree able to run this file (dependencies available there, #63) and re-run `.specify/extensions/story/scripts/tdd-check.sh 1` to a `pass`, or have the operator accept in writing, through `record-gate.sh`, that this phase's red/green evidence is the direct runs recorded in `evidence/test-scripts.md` and reproduced below in place of a passing tdd-check. Then request round 2. |
| R1-02 | note | ops/016-types-node-major-guard/tasks.md (T002) | T002 is ticked although its stated expectation ("`red-phase.log` showing exactly the three new `@types/node` tests failing") is not met; the deviation and its cause are documented openly in `evidence/test-scripts.md` ("Note on `red.sh 1 phase`"), and the task's remedy (fix the test, amend) could not help, since the skip is environmental. Recorded for the operator; not a defect of the work. | None. |

## Contract fidelity

- **FR-001** (`scripts/hygiene/types-node-pin.mjs:8-15`): exports `TYPES_NODE_MAJOR = 22` and
  `typesNodePinAllowed(spec)`, `typeof spec === 'string'` plus a full match of the regex built from the constant,
  exactly the pattern of the spec. No I/O and no import. The header comment carries the operator's decision and the
  "moves with `engines.node` and the Dependabot ignore" instruction (FR-003).
- **Boundary challenged** with my own cases (run in the main checkout, not committed). Accepted as expected:
  `22.0.0`, `22.20.4`, `22.999.12345`. Refused as expected: a trailing newline (`"22.20.4\n"`; JavaScript `$` without
  the `m` flag does not match before a final newline), trailing or leading whitespace, a NUL suffix, `v22.20.4`,
  `=22.20.4`, `22.20.04`, `22.-1.0`, `22..0`, `22.20.4.1`, `22.20.4 || 23.0.0`, `npm:@types/node@22.20.4`,
  `workspace:22.20.4`, a hyphen range, full-width digits, `null`, an object, an array, a `String` object and an
  object whose `toString` returns `22.20.4`. A 100 000-character near-miss evaluated in under 1 ms (no
  backtracking hazard). The check implements the rule the operator approved, not a weaker one.
- **FR-002**: the test file tests every value of acceptance scenarios 1 to 3 and the edge cases
  (`scripts/hygiene/dependabot-ignores.test.mjs:155-173`) and checks the live pin through the same function
  (`:175-179`), with a message naming the value.
- **FR-004**: `git diff 51b012a..188d5ce -- scripts/` removes exactly one assertion
  (`assert.equal(dev['@types/node'], '22.20.4')`) and changes nothing else in the file except the header comment,
  the loader and the three new tests. `package.json`, `pnpm-lock.yaml`, `.github/`, `docs/`,
  `scripts/check-hygiene.mjs`, `scripts/hygiene/rules.mjs` and `scripts/hygiene/index.js` are unchanged. Group 3
  (the exact npm ignore list including the `@types/node` semver-major ignore, cooldowns, `versioning-strategy`,
  `minimumReleaseAge`) and the other group 4 pins are untouched.
- **Tasks**: T001, T003 and T004 are present as described; T002 see R1-02. Nothing outside the phase changed.

## Lenses

- **security**: this narrows a supply-chain guard, by recorded operator decision (triage 023, `e9b349f`, op gate in
  approvals.md). Majors other than 22 and every non-exact pin still fail; the Dependabot semver-major ignore stays
  asserted (test 9). No secret, workflow, permission or trigger change. The module is test-only and not wired into
  the hygiene gate, as planned. No finding.
- **ci-perf**: no new job, step or dependency; three in-memory tests added to `pnpm test:scripts` (706 tests at
  HEAD; the phase adds three), which CI runs after `pnpm install --frozen-lockfile` (`.github/workflows/ci.yml:71`), so in CI the changed
  file does run and counts. The gap is in the local tdd-check worktree, where the file is skipped; per this lens a
  skipped suite must not count as success, which is why R1-01 is blocking.
- **Constitution**: VII (no paths or private data in the code; committed evidence holds no machine paths), VIII
  (red commit `36d37fb` is tests-only and fails for the named reason in a direct run; the mechanical check could not
  confirm it, R1-01), IX (this review), X (commits signed off, conventional). I to VI not touched.

## Test quality

- The three new tests failed on the red commit for the right reason, the missing module: reproduced by this review
  in a disposable worktree at `36d37fb` with the main checkout's installed dependencies linked in. Tests 15 to 17
  fail with "types-node-pin.mjs module or export typesNodePinAllowed is missing: Cannot find module ...", tests 1
  to 14 pass (17 tests, 14 pass, 3 fail).
- Final tests on base (HEAD's test file placed on `51b012a`, same setup): tests 15 to 17 fail, 14 pass. Base alone:
  14 of 14 pass.
- No weakening after red: `git diff 36d37fb..188d5ce -- scripts/hygiene/dependabot-ignores.test.mjs` is empty.
- Every assertion is unconditional, labelled with the value, and can fail; the loader turns a missing module into a
  per-test failure instead of a file load error. No skip, only, snapshot or mock. The removed exact assertion is
  replaced by a check that is stricter in kind (type, format) and looser only by the operator's decision (any 22
  minor or patch).
- Scenario 4 ("with `23.0.0` or `^22.20.4` it would fail, naming the value") has no committed test against the live
  file, by design; it is covered by the refused-values test and by the author's scratch run in
  `evidence/test-scripts.md`. Not a finding.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `188d5ce` | `fail`: "tests fail at HEAD (exit 1)"; changed test file SKIPPED in all runs (R1-01). Re-written `tdd-check.json` and `check-*.log` committed with this review. |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` | `188d5ce` | pass, 17 of 17, exit 0 |
| `pnpm test:scripts` | `188d5ce` | pass, 706 tests, 706 pass, 0 fail, 0 skipped, exit 0 |
| `pnpm hygiene` | `188d5ce` | pass, sync-check in sync, 0 findings, exit 0 |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` in a disposable worktree | `36d37fb` (red) | 3 fail as expected (module missing), 14 pass |
| same, HEAD's test file on base | `51b012a` | 3 fail as expected, 14 pass |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` in a disposable worktree | `51b012a` (base) | pass, 14 of 14 |
| Boundary probe of `typesNodePinAllowed` (24 own cases, ReDoS probe) | `188d5ce` | all as expected |
| `tooling/speckit/bin/architecture-check.sh required` | `188d5ce` | `{"applicable":false}` |
| `cargo fmt`, `cargo clippy`, `cargo test` | - | not run: no Rust changed in this phase |

## Earlier findings

None: this is round 1.
