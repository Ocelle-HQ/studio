---
phase: 3
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: 5c53da67738d84e227778ed991879f9bd49fad8a
head: 2b6603f25aa9220b37755a41bf3bb53bb2ee17df
tdd_check: fail
lenses: [security, docs-hygiene, rust-host]
---

# Phase 3 review, round 4

This round reviews the fix for the operator round 3 (SonarCloud OP-01, S8786 on the heading regex in
`profileParts`) at the candidate `2b6603f`. Since round 3 (`d6925ee`), phase 3 changed only
`tooling/speckit/test/sync-check.test.mjs` (red commit `8661580`), `tooling/speckit/bin/sync-check.mjs` (fix commit
`2cc6355`, one line plus a comment) and its own evidence (`7ddc6d1`, `2b6603f`). The other code changes in that range
(`phase-paths.mjs` and its test) belong to phase 1's operator round and are reviewed there. OP-01 is resolved, and the
rewrite changes no behaviour. I found no defect in the phase's code.

The verdict is `changes_requested` only because the red/green check, which I re-ran on HEAD, reports `fail`, and
`verdict.sh` does not allow an approval with `tdd_check: fail`. Both of its problems are covered by written operator
decisions in `approvals.md` (`tdd-gap-phases-2-8` and `tdd-gap-merge-artifact-landing`), so neither is a blocking
finding here (R4-01, R4-02). Nothing is left for the implementer to fix in phase 3. Accepting the phase stays with
the operator, as it did after round 2 (`operator-accepted.md`).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R4-01 | note | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-3/tdd-check.json; check-head.log:454, :766, :1035 | "tests fail at HEAD (exit 1)": the same three hygiene tests as in rounds 1 and 2 (`cargo-pins` test 9, `operator-id` test 6, `rust-toolchain` test 5). They fail because the check worktree has no `yaml`. Every other test file that ran at HEAD passes, including `sync-check.test.mjs` (51/51), and cargo passes. The operator accepted this gap in writing (`approvals.md`, `tdd-gap-phases-2-8`, 2026-12-22T00:41:37Z). | None for the implementer. It still rules out `approved` while `tdd_check` is `fail`. |
| R4-02 | note | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-3/check-final-tests-on-base.log:1552-1894, :11535-11583 | "final tests on base: unusable red evidence (exit 2)". There are two causes. (a) The ten `scripts/supply-chain/*.test.mjs` files that came in with the main merge, whose modules do not exist at base. (b) New this round: phase 3's own `sync-check.test.mjs` is now unusable at base, with "does not provide an export named 'profileParts'" (around line 11535). The round-3 red commit `8661580` added `profileParts` to the test file's static import, and base `5c53da6` predates phase 3's check 10, which added that export. In round 2 this file failed at base on its assertions. The operator row `tdd-gap-merge-artifact-landing` (2026-12-27T20:57:16Z) accepts "phases 1-8 landing fixes: base lane exit 2". Its free text names main-merge tests, and cause (b) comes from the landing fix's own import on a base that predates the phase, which is what the row describes. The red evidence for the phase itself holds: the red commits `phase`, `fix-1` and `fix-3` each exit 1 on assertions in my re-run. | None in the phase code. If the operator reads the row as covering only main-merge test files, then cause (b) needs that row widened in writing. |
| R4-03 | note | test-quality | security | tooling/speckit/test/sync-check.test.mjs:594-604 | The OP-01 linear-time test is a wall-clock bound: the child process must finish within 5 s. The new regex takes about 1-4 ms on lines of 200,000-350,000 characters (my probe), and the old one ran into the 5 s kill (`red-fix-3.log:5196-5202`). The margin is wide, but a heavily loaded runner could still trip it. | None required. Revisit only if it flakes in CI. |

## Contract fidelity

- **Tasks:** T020-T023 of `## Phase 3:` are still ticked (`tasks.md`), and their work is present (check 10 in
  `sync-check.mjs`, the cases and the drift plant in `sync-check.test.mjs`). Round 3 touched only the one regex the
  operator named, plus tests.
- **OP-01 (S8786):** `sync-check.mjs:187` replaces `/^(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/` with
  `/^(#{1,6})(?:[ \t]+(?![ \t])((?:[ \t]*[^ \t\n\r\u2028\u2029])*)[ \t]*)?$/`. The flags are unchanged (none), so `$`
  is still end of input. Why it is equivalent: the old greedy `[ \t]+` takes the whole leading blank run, and the
  lazy `(.*?)` then stops at the shortest text after which only blanks remain. That is the text up to its last
  non-blank character, and it may not hold `.`-excluded characters (`\n`, `\r`, U+2028, U+2029). The new lookahead
  forces the whole leading blank run. The text is a sequence of (blanks, one non-blank non-terminator), so it ends at
  its last non-blank character and excludes the same terminators. Group 2 is still `undefined` for a bare heading and
  `""` for hashes plus blanks, and `profileParts` still trims it (`:190`). Why it is linear: every repetition ends in
  a non-blank character, so a blank run belongs to exactly one place and no input can be split two ways.
  I checked both claims in a scratch probe outside the repository: 2,248,717 strings (every string of up to 6
  characters over `# \t a \r U+2028 U+2029 NBSP \v \f BOM`, plus 300,000 random strings that start with 1-8 hashes)
  gave the same `exec` result (match, group 1, group 2 with undefined versus `""`) under both regexes, with no
  difference. Five adversarial lines of 200,000-350,000 characters (blank runs before `\r` or U+2028, alternating
  ` a` then blanks then `\r`, six hashes then blanks then `#\r`, mixed blank/text runs) took 0.8-3.8 ms each.
- **Security lens:** the change removes a ReDoS vector on profile files that `sync-check` reads, and the hygiene gate
  runs `sync-check`. There is no new dependency, permission, workflow or secret. The test's child process runs
  `process.execPath` with a fixed argument list, no shell and a 5 s timeout.
- **Docs-hygiene lens:** the new code comment (`sync-check.mjs:186`), the test comments and `round-3-fixes.md` are
  accurate and plain. The check logs I regenerated contain no absolute home, user or temporary paths (`grep` for
  `/home/`, `/tmp/` and `/root/` over the phase's `*.log` and `tdd-check.json` finds nothing; the logs use `<tmp>`).
- **rust-host lens:** it applies because `Cargo.toml` is among the paths changed since base, through merged work.
  Phase 3 changes no Rust file, and nothing since round 3 touches `*.rs`, `Cargo.toml` or `Cargo.lock`.
  `cargo fmt --check` and `cargo clippy --all-targets -- -D warnings` are clean, and `cargo test` passes in the check
  worktree (`check-head.log:5359` onward).

## Test quality

- The two new tests (`sync-check.test.mjs:594`, `:607`) assert observable results. One runs `profileParts` on three
  adversarial lines in a child process with a 5 s kill and fails with `assert.fail` on any error or timeout, so it
  swallows nothing. The other is a 20-row table of `headings` and `other` results, with deep-equal assertions and a
  message for each row. Neither has a conditional assertion, skip/only, mock or snapshot.
- Red: in `red-fix-3.log:5196-5202`, and in my re-run (`check-red-fix-3.log`), the linear-time test fails on its own
  assertion ("did not finish the adversarial lines within 5 s ... SIGTERM"). That is the missing behaviour, not a
  setup error. The table test passes on the old regex at the red commit. It is a characterization pin and is meant to
  pass there. The other failures in that log are the three accepted `yaml` hygiene tests.
- Not weakened: `git diff 8661580..HEAD -- tooling/speckit/test/` is empty.
- No `scaffold.sha`, so the scaffold check does not apply.

## Checks run

| Check | Candidate SHA | Result |
|-------|---------------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (re-run, because the recorded `head` was `7ddc6d1`, not HEAD) | 2b6603f25aa9220b37755a41bf3bb53bb2ee17df | fail: red commits `phase`, `fix-1`, `fix-3` exit 1; final tests on base exit 2 (R4-02, accepted gap); HEAD exit 1 (R4-01, accepted gap); cargo pass |
| `node --test tooling/speckit/test/sync-check.test.mjs` | 2b6603f25aa9220b37755a41bf3bb53bb2ee17df | pass, 51/51 |
| `node --test tooling/speckit/test/*.test.mjs` | 2b6603f25aa9220b37755a41bf3bb53bb2ee17df | pass, 384/384, 0 skipped |
| `npm run test:scripts` | 2b6603f25aa9220b37755a41bf3bb53bb2ee17df | pass, 905/905, 0 skipped |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | 2b6603f25aa9220b37755a41bf3bb53bb2ee17df | pass, in sync, 0 findings |
| `npm run lint` | 2b6603f25aa9220b37755a41bf3bb53bb2ee17df | pass, exit 0 |
| `cargo fmt --check` | 2b6603f25aa9220b37755a41bf3bb53bb2ee17df | pass |
| `cargo clippy --all-targets -- -D warnings` | 2b6603f25aa9220b37755a41bf3bb53bb2ee17df | pass |
| Equivalence and timing probe of the old and new heading regex (scratch script outside the repository, not committed) | 2b6603f25aa9220b37755a41bf3bb53bb2ee17df | 0 differences in 2,248,717 strings; 0.8-3.8 ms on adversarial lines of 200,000-350,000 characters |

Architect Andy does not apply to this feature (`architecture-check.sh required` prints `{"applicable":false}`).

## Earlier findings

Round 3 (operator round at landing):

- **OP-01:** resolved. `sync-check.mjs:187` is non-backtracking and matches exactly as before (see Contract
  fidelity). `red-commits` has the `fix-3` entry `8661580`, and its red log fails on the linear-time assertion.
