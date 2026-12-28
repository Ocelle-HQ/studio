---
phase: 3
round: 3
reviewer: reviewer-renata
verdict: changes_requested
base: 92360ad83a74480e7e69322f095371c4d4eaf9db
head: 2e51677d2348a6d08bb38a7fc2208ff98b4ce607
tdd_check: fail
lenses: [security, docs-hygiene, ci-perf, rust-host, lit]
---

# Phase 3 review, round 3

Scope of this round: the fix for the operator round at landing (round 2, OP-01 and OP-02): pinning tests `caacfb7`,
refactor `0d8d2f2` (the tested candidate), fix note and evidence `440d7c1`, red/green check `2e51677`. HEAD
`2e51677` has the same code as `0d8d2f2`; the later commits change only files under `reviews/phase-3/`.

Summary: OP-01 and OP-02 are resolved with no behaviour change. My own differential probes find no difference
between the old and new module, and every check I ran passed. No finding concerns this phase's code. The verdict is
`changes_requested` for process reasons only. `tdd-check.sh 3` reports `fail`, and the skill makes each of its
problems blocking. All three come from studio#63 or from the base lane running main's newer tests (merged at
`01fe3a7`) on the older phase base. The SonarCloud re-analysis that OP-01 and OP-02 were raised for cannot run here
before a push.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R3-01 | blocking | red-first | docs-hygiene | specs/010-community-files-and-licence-check/reviews/phase-3/tdd-check.json | `tdd-check.sh 3`, which this review ran again at HEAD `2e51677`, reports "tests fail at HEAD (exit 1)". The only failures in `check-head.log` are `cargo-pins.test.mjs` `not ok 9` (line 455), `operator-id.test.mjs` `not ok 6` (line 1065) and `rust-toolchain.test.mjs` `not ok 5` (line 1358). Each spawns `scripts/check-hygiene.mjs`, which already imported `yaml` at base `92360ad` (line 141). The story worktree has no packages, so these three tests fail (studio#63). With packages installed, `pnpm test:scripts` passes 1049 of 1049 at `2e51677`. No failure comes from this phase. | Land mission 014 (studio#63) and run `tdd-check.sh 3` again, or have the operator accept the studio#63 gap for this phase in writing. The implementer has no code to change. |
| R3-02 | blocking | red-first | docs-hygiene | specs/010-community-files-and-licence-check/reviews/phase-3/check-final-tests-on-base.log:5311 | "final tests on base: unusable red evidence (exit 2)". The exit 2 comes from files that main's merge `01fe3a7` brought in, run against the pre-merge base `92360ad`. These are `landing-record.test.mjs` (ERR_MODULE_NOT_FOUND: `tooling/speckit/bin/landing-record.mjs` does not exist at base), `profile-scorecard.test.mjs` (line 5776: `route-implementer.mjs` has no `GIT_LOCATIONS` export at base) and `sync-check.test.mjs` (line 9778: no `profileParts` export at base). The assertion failures in `fold-history`, `guard-rails` and `supply-chain-gate` (Cargo.lock `serde` 1.0.229 at base, 1.0.230 expected) have the same origin. Every one of these files changed on this branch only in `01fe3a7`. This phase's own red still shows up correctly as an assertion failure: `entry-points.test.mjs` reports `missing: scripts/hygiene/community-templates.test.mjs` at base. | Have the operator accept the base-lane artifact in writing, or rebase the phase base on the merged main so that the base lane runs on code that matches its tests. No code change. |
| R3-03 | blocking | red-first | docs-hygiene | specs/010-community-files-and-licence-check/reviews/phase-3/check-final-tests-on-scaffold.log:5311 | "final tests on scaffold: unusable red evidence (exit 2)". The cause is the same as R3-02: the same three unusable files at the same lines (5311, 5776, 9778), and 173 `not ok` lines, as on base. Nothing in the phase-3 scaffold causes it. | As R3-02. |
| R3-04 | blocking | other | security | scripts/hygiene/community-templates.mjs:33 | Evidence I cannot get here: OP-01 and OP-02 were raised by SonarCloud on PR #74. Its re-analysis runs only after a push, which this role may not do, so I cannot show that S3403 and S8786 have cleared. On reading the code, both should clear. Line 43 no longer compares to `undefined`. `HEADING_OPEN` (line 33) has only bounded quantifiers and no unbounded group, and `LINE_TERMINATOR` (line 34) is one character class. Neither has a backtracking shape. | After the push, the operator confirms that the SonarCloud quality gate on PR #74 is green, or accepts the gap in writing. No code change. |
| R3-05 | note | docs-hygiene | docs-hygiene | specs/010-community-files-and-licence-check/reviews/phase-3/evidence.md | The evidence names the "old module" as `21cda37`, which is a merge commit. Its `community-templates.mjs` is the same as `caacfb7^`, the version I tested, so the claim holds. | None. |
| R3-06 | note | other | rust-host | (none) | The `rust-host` and `lit` lenses come from paths elsewhere in the phase range (the main merge). The round-2 fix touches only `scripts/hygiene/community-templates.mjs` and its test, so neither lens finds anything. | None. |

## Contract fidelity

- **OP-01 (`show()`, line 43).** `JSON.stringify` returns a string or `undefined`, never `null`, so
  `JSON.stringify(value) ?? String(value)` is the same as the old `json === undefined ? String(value) : json` for every
  input. Its throwing cases (BigInt, cycles) are unchanged. The probe below tried 22 values through
  `templateProblems`, including undefined, null, NaN, functions, symbols, `toJSON` returning undefined or null, a
  null-prototype object, a Date and a long string. It found 0 differences. No NOSONAR.
- **OP-02 (heading check, lines 33, 34, 129, 131).** The old pattern was `/^ {0,3}#{1,6}[ \t]+(.*)$/`, with no `m` or
  `s` flag. It matched exactly when the opening `^ {0,3}#{1,6}[ \t]` matched and the rest of the line held none of
  `\r`, U+2028 or U+2029: `.` does not match those, and `$` is end of input. `\n` cannot occur after the `\r?\n`
  split. The opening holds only spaces, `#` and tabs, so "no terminator anywhere in the line" is the same condition.
  The new slice keeps the extra `[ \t]*` that the old `[ \t]+` would have eaten, and `.trim()` removes it, so the
  text is identical. FR-007 and FR-011 (the template check) keep their semantics. No NOSONAR.
- **My differential probes** (scratch directory outside the repository, not committed; old module `caacfb7^`, new
  module `0d8d2f2`, comparing the full `templateProblems` output):
  - Random fuzz: 300,000 multi-line PR templates over an alphabet with space, tab, `#`, CR, LF, CRLF, U+2028, U+2029,
    NBSP, VT, FF, BOM, `é` and the prompt words, mixed with real prompt headings. 0 differences.
  - Exhaustive: every prefix of length 0 to 7 over {space, tab, `#`, CR, U+2028, U+2029, NBSP, `g`, VT}, each
    combined with 5 suffixes (plain, trailing CR, trailing U+2028, inner CR, trailing whitespace). That is 26,904,200
    templates, with 0 differences.
  - Worst case `'#' + 50,000 spaces + CR`: 1035.2 ms with the old module, under 0.1 ms with the new one.

  This confirms the implementer's claims of 2M fuzzed lines with 0 differences, and of lone CR, U+2028 and U+2029
  lines staying non-headings.

## Test quality

- `caacfb7` only adds tests (51 lines added, none removed): `community-templates.test.mjs:193` (OP-01: undefined,
  function, symbol, `toJSON` returning undefined), `:324` (headings accepted at the boundaries: 0 and 3 spaces, 1 and
  6 hashes, tab, trailing whitespace, several separators, NBSP, case, CRLF) and `:342` (headings rejected: 4 spaces,
  a leading tab, 7 hashes, no separator, lone CR, U+2028, U+2029). Every assertion is unconditional and checks the
  output of `templateProblems`. Each case's message names the input.
- No red step is needed: the change is a refactor, and my probes show no behaviour change (constitution VIII asks
  for red only for a behaviour change). The tests pin the old behaviour: they pass on the old module (74 of 74, run
  by me). The tests from before round 2 pass on the new module (71 of 71, run by me), so no earlier expectation was
  dropped.
- `mutation-fix-2.log` records 14 mutations, each caught by exactly one new case and missed by the earlier suite. I
  did not rerun the mutations. My exhaustive probe is a stronger proof of equivalence than mutation coverage.
- `red-commits` has no `fix-2` entry. That is correct for a fix that changes no behaviour.

## Checks run

Run in a scratch worktree at `2e51677` (same code as the candidate `0d8d2f2`), with packages from
`pnpm install --frozen-lockfile --offline`. The worktree was removed afterwards.

| Command | Candidate SHA | Result |
|---------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (story worktree, no packages) | `2e51677` | `fail`: head exit 1, base exit 2, scaffold exit 2, red commit `e47b091` exit 1 (R3-01 to R3-03) |
| `node --test --test-reporter=tap scripts/hygiene/community-templates.test.mjs` | `2e51677` | pass, 74 of 74 |
| the same test file against the old module (`caacfb7^`) | `caacfb7^` module, `2e51677` tests | pass, 74 of 74 |
| the test file from before round 2 (`caacfb7^`) against the new module | `2e51677` | pass, 71 of 71 |
| `pnpm hygiene` | `2e51677` | pass, sync-check in sync, `hygiene: 0 finding(s)` |
| `node --test scripts/hygiene/` | `2e51677` | pass, 335 of 335 |
| `pnpm test:scripts` | `2e51677` | pass, 1049 of 1049, 0 skipped |
| `npx eslint scripts/hygiene/community-templates.mjs scripts/hygiene/community-templates.test.mjs` | `2e51677` | pass, no output |
| differential probes (Contract fidelity) | `caacfb7^` against `0d8d2f2` | 0 differences in 27,204,222 cases |
| SonarCloud re-analysis of PR #74 | not run | needs a push (R3-04) |
| mutation rerun of `mutation-fix-2.log` | not run | replaced by the exhaustive probe |
| `cargo fmt`, `cargo clippy`, `cargo test` | not run | the fix changes no Rust |

## Earlier findings

- **OP-01** (round 2, S3403 at `community-templates.mjs:38`): resolved in code at `0d8d2f2`, now line 43, with no
  behaviour change and no NOSONAR. The pinning test at `community-templates.test.mjs:193` was added first, in
  `caacfb7`. The SonarCloud confirmation is still open (R3-04).
- **OP-02** (round 2, S8786 at `community-templates.mjs:124`): resolved in code at `0d8d2f2`, now lines 33, 34, 129
  and 131. The new code accepts exactly the same headings: 26.9M exhaustive and 300k random templates gave 0
  differences. No NOSONAR. The boundary tests (`:324`, `:342`) were added first, in `caacfb7`, with every boundary
  that round 2 listed. The SonarCloud confirmation is still open (R3-04).
