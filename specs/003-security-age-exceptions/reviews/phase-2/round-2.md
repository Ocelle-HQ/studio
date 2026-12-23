---
phase: 2
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: 88f0b81fcad4abaf3b2ce810d7a4d36036469bb4
head: e79facdd785e6799641fae1c0adb9b989c2a261d
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 2 review, round 2

The code candidate is `9b41d1a`. The red commit is `cefe16a` (tests only, recorded by `red.sh 2 fix-1`). `dfc594b` adds
the fix note and the red evidence, and HEAD `e79facd` adds only the red/green check outputs. `git diff --quiet 9b41d1a
e79facd -- scripts docs .github eslint.config.mjs package.json` is clean. The committed `tdd-check.json` named head
`dfc594b`, not HEAD, so I reran `tdd-check.sh 2` at `e79facd`. It reports the same status and the same two problems.
Its outputs are committed with this review.

Summary: the fixes for R2-05, R2-06 and R2-07 are sound. Each behavioural fix has a red test that failed by assertion
at `cefe16a`, and my boundary probes found nothing wrong. The R2-08 fix does what the note asked, but it moved the
crates.io index read in front of the source check. A crate from another registry is now looked up on index.crates.io.
That sends its name to a public host and can turn a definite refusal into "could not verify" (R2-12, new, blocking,
with no test). Without R2-12, only R2-01 to R2-04 would remain, and those are deferred by operator decision.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | reviews/phase-2/tdd-check.json (rerun at `e79facd`) | Unchanged from round 1. The TDD-check problem is "final tests on base: unusable red evidence (exit 2, expected assertion exit 1)": the new library test files cannot import `osv.mjs` or `check.mjs` at base. The scaffold lane still exits 1 by assertion. Deferred by operator decision, as relayed by the orchestrator (fix note). The decision is not yet a written acceptance in the repository. | As in round 1: the operator accepts it in writing at the gate, or `tdd-check.sh` learns about scaffolds (missions 011/014). |
| R2-02 | blocking | reviews/phase-2/tdd-check.json; check-head.log:453, 849, 2861-2881 | Unchanged from round 1. The TDD-check problem is "tests fail at HEAD (exit 1)": `cargo-pins.test.mjs` and `rust-toolchain.test.mjs` fail because the clean worktree has no `yaml`, and this run also hit the supervisor flake (`crates/kitty-core/src/supervisor/mod.rs:705`). That flake passed 3 of 3 times when I ran it alone. None of these files changed in this phase. Deferred by operator decision. | As in round 1: written operator acceptance, or missions 011/014. |
| R2-03 | blocking | `pnpm hygiene` at `e79facd` | Unchanged. `pnpm hygiene` exits 1 on exactly the 6 known `private-repo-ref` findings (the operator id in flow records). Nothing else is reported. Deferred to the `main` merge at `/ocelle-land` (tasks.md § Landing condition). | As in round 1: land triage 011 and merge `main` at landing, or written operator acceptance. |
| R2-04 | blocking | tasks.md § Landing condition; docs/ci.md:210-220 | Unchanged. T036's "CI green except the triage 011 dependency" is not met because of the `configFindings` / `parseYaml` main-API conflict on the merge ref, the hygiene proof leg and `Gate: all`. This round did not touch the `parseYaml` call. I did not read CI for this round (Checks run). Deferred to landing. | As in round 1: at landing, per tasks.md § Landing condition, or written operator acceptance. |
| R2-12 | blocking | scripts/supply-chain/check.mjs:405-413 (9b41d1a) | New in this round, from the R2-08 fix. `cargoAgeCheck` now calls `registry(ctx, 'cargo', c.name)` **before** `if (!CRATES_IO_SOURCES.has(c.source))`. Before the fix, a crate from another registry was refused without a request. Now its name is first looked up on index.crates.io. Probe (disposable worktree, not committed), with a `Cargo.lock` holding `internal-secret-crate` from `registry+https://my-corp.example/index`. At `cefe16a`: exit 1, no request, "not in index: source ... is not crates.io". At `9b41d1a`, when the index answers 404: exit 1 with the same refusal, but there is a request to `https://index.crates.io/in/te/internal-secret-crate`. When the index answers 500: **exit 2**, "could not verify: HTTP 500 ...", "0 refused, 1 could not be verified", and the refusal is not printed. The gate still fails closed. But a fix to a note added an outbound request that leaks the name of a crate from a private registry to a public host (security lens). It also replaced a definite refusal with an exit 2 that depends on the network, and no test covers this branch (cargo-age.test.mjs has no non-crates.io case). The fix did not need the reorder: an `Unverifiable` from the read can be counted where it is thrown, after the source check. | Test-first: add a cargo-age test with a crate from a non-crates.io `registry+` source. It must assert exit 1, the "is not crates.io" refusal and **no** request to index.crates.io, including when every index URL answers 500. Then move the source check back in front of the index read and keep the `unverified` count (the R2-08 test must stay green). Record the red with `red.sh 2 fix-2`. |
| R2-13 | note | scripts/supply-chain/check.mjs:668 | Kept unchanged by the R2-07 fix, as its fix note says: the stack trace of an unexpected internal error is written to stderr without `oneLine`. It can be reached only through an internal bug, because remote answers that are malformed or the wrong shape are turned into `Unverifiable` before that point. I accept it. | None. |

## Contract fidelity

- **R2-05 (operator decision (a)), check.mjs:290-363.** `liveAdvisory` caches the promise of the live read, so the OSV
  record is fetched once per run (asserted by the R2-05 test) and shared by `checkLiveRecord` and `checkFixAvailable`.
  `checkFixAvailable` evaluates the recorded blocks first and then the live blocks. It skips a source under which the
  version is not itself patched, because the offline rule or `checkLiveRecord` reports that case. It prints at most
  one "fix available" line. A live-only finding names the live record. My probes against `9b41d1a`:
  - Live answers 500: `could not verify`, exit 2, and no unexpected error.
  - Live record withdrawn while its ranges show an old fix: only `withdrawn`, exit 1, because `checkLiveRecord`
    reports it and the live source is skipped.
  - Live record shows an old fix on another major only: exit 0, with the "differs" line.
  - Live record shows an old fix that is a pre-release: exit 0.
  - The round 1 probe: exit 1, `fix available ... (by the live record ...)`, covered by the new test.

  This matches spec § Necessity ("only for a fix that cannot be had any other way"), FR-009 and Q6. docs/ci.md
  § Security age exceptions (Necessity, Who checks what) and research R-11 now state the rule. spec.md, plan.md and
  contracts/cli.md still read correctly, as the fix note argues.
- **R2-07, check.mjs:619, 628, 634.** Every stdout line goes through `out`, which shows CR and LF as visible `\r` and
  `\n`. Every `out` call starts with `supply-chain:`, `DEADLINE_MESSAGE` (`supply-chain: deadline ...`) or the listing
  `::warning`, whose data `escapeData` already escapes (`%`, CR, LF). So no remote or entry string can begin a line,
  and `::` cannot start a workflow command. The step summary strips CR, LF and `|` (`cell`). The usage message on
  stderr is also escaped. The runner splits lines on CR and LF only, so the visible escaping is enough.
- **R2-08, check.mjs:398-427.** The summary counts crates whose read could not be verified and no longer says
  "at least 14 days old" in that case, and exit 2 is unchanged. Its side effect is R2-12.
- **R2-06, docs/ci.md:203-220; tasks.md T037.** The hygiene row now says "crashed, exit 2 (not a measured run)" with
  its time pending. The text explains the `parseYaml` crash and that `Gate: eslint` still fails on the merge ref until
  landing. T037 no longer claims that the 21 s is valid. This matches the CI facts I recorded in round 1.
- **Scope.** This round changed `check.mjs`, two test files, docs/ci.md, research R-11, tasks.md T037 and the review
  records. It changed nothing outside the findings.

Lenses:
- **security:** R2-05 closes the one hole where the gate accepted an entry that the live data shows is unnecessary.
  R2-07 closes output injection. R2-12 is a new outbound request that carries the names of crates from other
  registries. It is blocking.
- **ci-perf:** the gate still makes a single OSV read per entry (the cache). `check.mjs --online` took 0.4 s locally,
  and the supply-chain proof leg 1.6 s. `pnpm test:scripts` took 4.6, 5.1 and 4.7 s at `e79facd` (three runs, nothing
  else running), within round 1's range (about 5.3 s against 3.5 s at the feature base; R-10's +3 s ceiling holds).
  The six new tests use injected fetch and fake timers. No CI run was read for this candidate.
- **docs-hygiene:** the new docs and test text have no absolute paths, user names or private references. `pnpm
  hygiene` reports only the 6 known findings, none in files changed this round. The regenerated check logs use
  `<tmp>` and `<repo>`: a grep for home, temp or root paths finds nothing.

## Test quality

- New tests: `cargo-age.test.mjs:171` (R2-08), and in `check-online.test.mjs` the two R2-05 tests (`:365`, `:379`)
  and the three R2-07 tests (`:487`, `:497`, `:504`, with `assertOwnLines` at `:480`). Each asserts exit codes and output lines.
  `assertOwnLines` checks every line and the absence of CR. None uses skip or only, and none has a conditional or
  missing assertion.
- Red for the right reason (`check-red-fix-1.log`, rerun by me): R2-08 fails because the summary still says "2 crates
  at least 14 days old" (`:1107`). R2-05 fails with exit `0 !== 1` (`:1414`). The R2-07 tests fail on the foreign
  `::error` line (`:1512`, `:1531`, `:1550`). The recorded-evidence test at `:379` passes at red, as intended: it
  guards the kept behaviour. The two other failures in that log are the `yaml` cases of R2-02.
- No weakening after red: `git diff cefe16a..e79facd -- '*.test.mjs'` is empty.
- Gap: no test covers the non-crates.io source branch, which is how R2-12 went unnoticed.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `tdd-check.sh 2` (rerun by me) | e79facd (code = 9b41d1a) | **fail**: R2-01, R2-02 (this time the cargo lane hit the supervisor flake) |
| `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` | e79facd | pass, 404/404, 5.8 s |
| `pnpm test:scripts` | e79facd | pass, 501/501 (4 runs); 4.6-5.1 s when run alone |
| `pnpm lint` | e79facd | pass |
| `pnpm hygiene` | e79facd | **fail**, exit 1: the 6 known `private-repo-ref` findings (R2-03) |
| `node scripts/supply-chain/check.mjs --online` (real network) | e79facd | pass, exit 0: "0 entries (no advisory lookup)", "cargo: 63 crates at least 14 days old", 0.4 s |
| `node scripts/supply-chain/check.mjs` (offline) | e79facd | pass, exit 0 |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | e79facd | pass: clean 0, planted 1, 1.6 s |
| `cargo fmt --all --check`; `cargo clippy --workspace --all-targets -- -D warnings` | e79facd | pass (no Rust or Cargo file changed since round 1) |
| `cargo test` (the supervisor flake test alone, 3 times) | e79facd | pass 3/3; the full lane is the TDD check's (R2-02) |
| `node scripts/gate-proof.mjs leg --gate hygiene` | — | **not run**: in tasks.md § Landing condition (R2-04) |
| CI check runs for this candidate | — | **not run**: I did not read them; R2-04 is deferred to landing |
| Disposable probes in worktrees at `cefe16a` and `9b41d1a`, not committed (R2-05 boundaries, R2-12) | cefe16a, 9b41d1a | as described in Contract fidelity and R2-12 |

## Earlier findings

| Round 1 | Status | Evidence |
|---|---|---|
| R2-01 | not resolved; deferred by operator decision | still listed in the rerun `tdd-check.json` |
| R2-02 | not resolved; deferred by operator decision | still listed; `check-head.log`:453, 849, 2861 |
| R2-03 | not resolved; deferred to landing | `pnpm hygiene` exit 1, the 6 known findings |
| R2-04 | not resolved; deferred to landing | tasks.md § Landing condition unchanged; `parseYaml` untouched |
| R2-05 | **resolved** (operator decision (a)) | check.mjs:342-363; tests `:365`, `:379`; red at `cefe16a`; probes above |
| R2-06 | **resolved** | docs/ci.md:210-220; tasks.md T037 |
| R2-07 (note) | **resolved** | check.mjs:619, 628, 634; three tests; red at `cefe16a` |
| R2-08 (note) | resolved as asked, but it introduced R2-12 | check.mjs:405-427; test `cargo-age.test.mjs:171` |
| R2-09 to R2-11 (notes) | no change needed | — |

What remains: R2-01 to R2-04, which are deferred by operator decision, and R2-12, which is new from this round's fix.
Once R2-12 is fixed with its red test, only R2-01 to R2-04 remain, and the operator can accept the phase at the gate
by accepting those four in writing.
