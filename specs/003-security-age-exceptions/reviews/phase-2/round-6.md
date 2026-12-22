---
phase: 2
round: 6
reviewer: reviewer-renata
verdict: changes_requested
base: 88f0b81fcad4abaf3b2ce810d7a4d36036469bb4
head: 00bde13280ece403b2040c502670bbe079eef3eb
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 2 review, round 6

This round reviews the fixes for round 5. The red commit is `044706d`. The fix is `cb1c03e`, `b9679c0` adds an import to
a test, and `52d8e61` holds the SonarCloud changes made under operator decision (a). `52d8e61` is the code candidate.
`3f0d999` adds round-5-fixes.md and the fix-5 red logs, and HEAD `00bde13` adds only the tdd-check outputs.
`git diff --quiet 52d8e61 00bde13 -- scripts .github eslint.config.mjs package.json pnpm-lock.yaml pnpm-workspace.yaml
crates Cargo.toml Cargo.lock` is clean. Since round 5 (`90504bf`), the only changes outside `reviews/` are 7 files under
`scripts/`. The committed `tdd-check.json` named head `3f0d999`, not HEAD, so I reran `tdd-check.sh 2` at `00bde13`.
It gives the same status and the same three problems, and I commit its outputs with this review.

Summary: **R5-02 is resolved**, and so is the real defect in R5-01 (exceptions.mjs:273). All 8 behaviour-preserving
changes keep behaviour: I checked each one by reading the code, by fuzzing and by differential runs. Every local check
passes on the candidate, and on HEAD the 24 `Gate:` jobs all pass, including `all`. Three findings still block:

- R6-01: the SonarCloud quality gate is still red. One issue is left: the new bounded loop at osv.mjs:60 is flagged
  again (S2189, BLOCKER, "E Reliability Rating on New Code").
- R6-02: `red-commits` has no `fix-5` entry. I reproduced the red at `044706d`, and the evidence is good, but the
  record the procedure asks for is missing. Only the operator, or a change to the tooling, can close this.
- R6-03: `tdd_check` fails. The base and HEAD problems are the ones accepted at round 3. The scaffold lane now exits 2,
  which is new and not covered by that acceptance. The cause is `lockfileClosure`, not `cutBefore` (see below).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R6-01 | blocking | scripts/supply-chain/osv.mjs:60; SonarCloud Code Analysis on `3f0d999` and `00bde13` | The quality gate still fails ("E Reliability Rating on New Code", check run conclusion `failure` on both commits). A read-only `GET api/issues/search` for pull request 92 returns exactly 1 open issue: `javascript:S2189` BLOCKER at osv.mjs:60, "'expired' is not modified in this loop" (created 13:21:33Z, the `52d8e61` commit time). So the reshaped loop did not clear the rule, because `expired` is still in the loop condition. The other 8 issues from round 5 are gone. The loop is correct (see Contract fidelity), so this is a false positive again, but the gate is red. | One of these: (a) reshape the loop so `expired` is not a loop-condition term the rule can see (for example `if (expired) break;` as the first statement in the body), and confirm the gate is green on the pushed commit; (b) the operator marks the issue as a false positive in SonarCloud, citing the reasoning under Contract fidelity; (c) the operator accepts the red gate in writing. |
| R6-02 | blocking | reviews/phase-2/red-commits (no `fix-5` line); red-fix-5.log; red-fix-5-checkout.log | The behavioural fix `cb1c03e` has no recorded red. `red.sh 2 fix-5` on `044706d` gave red:true but tests_only:false, because `scripts/supply-chain/index.js` is not in `test_pathspec` (story-config.yml:14). **The evidence itself is sufficient**, and I checked it independently. (1) `044706d` changes only two `*.test.mjs` files plus one line in index.js, `void import('./pnpm-lock-reader.test.mjs');`. That file is a test aggregator (index.js:1-3), and entry-points.test.mjs requires the line, so it is test wiring, not product code. (2) I ran both test files myself in a disposable worktree at `044706d`, with the installed `node_modules`. Exit was 1, and exactly the 4 new tests failed for the right reason: test 9 on the empty workspace (`""`, assertion), and tests 10-12 with `took 13125 / 13094 / 12866 ms (bound 1000 ms)`. The old tests passed, and so did the pinning test 13. This matches red-fix-5-checkout.log. (3) `git diff 044706d..HEAD -- '*.test.mjs'` adds only `import { performance } from 'node:perf_hooks'`, with no assertion change. But the skill requires a `fix-<round>` entry, and a reviewer cannot waive that. `fce75e7` was a tests-only red and could have been recorded (the entry-points failure would only have added to the red). It was amended away, and the branch is now pushed, so the record cannot be made again without rewriting history. | The operator accepts in writing that the fix-5 red evidence is red-fix-5.log, red-fix-5-checkout.log and this review's reproduction, with no `red-commits` line. A tooling follow-up is optional: let `red.sh` count a directory `index.js` that contains only `void import('./*.test.mjs')` lines as test wiring, or tell implementers to put such a line in the fix commit. |
| R6-03 | blocking | reviews/phase-2/tdd-check.json (rerun at `00bde13`); check-final-tests-on-scaffold.log:4070-4100 | There are three problems. (a) Base exit 2 and (b) HEAD exit 1 are unchanged from R5-03, and the operator accepted them at round 3 (operator-accepted.md). The HEAD failures are again only `cargo-pins`, `operator-id` and `rust-toolchain` in the `yaml`-less worktree (check-head.log:565, 848, 1080), and the cargo lane passes. (c) **New: the scaffold lane exits 2.** The cause is in the log: `SyntaxError: The requested module './exceptions.mjs' does not provide an export named 'lockfileClosure'` (scaffold log:4070-4075). The scaffold `e41c9fc` adds signatures to check.mjs and osv.mjs only, and `lockfileClosure` comes later in phase 2. The coordinator's guess that the cause is `cutBefore` is wrong: the new test imports only `lockfileClosure` (pnpm-lock-reader.test.mjs:8), and `cutBefore` is not exported. Before this round, the scaffold lane exited 1 by assertion. The round 3 acceptance does not cover this new problem. | The operator extends the round 3 acceptance in writing to the scaffold lane's exit 2 (caused by an export that the phase adds after the scaffold). The verdict cannot be `approved` while `tdd_check` is `fail`. |
| R6-N1 | note | scripts/hygiene/security-age-exception.test.mjs:176-185 | The R5-02 test loops over five workspace cases and stops at the first failure. So the red shows only the `''` case failing. The `null` (missing file) case already passed before the fix. The other three cases are covered at HEAD by the test and by my probe below. | None. |
| R6-N2 | note | scripts/supply-chain/osv.mjs:60 | `left` is a snapshot of `queue.length`, so the loop equals the old `while` only while nothing else shifts the queue during a pass. A pass can only shift the queue through synchronous re-entry: an injected `fetch` that calls `pool.request` synchronously would run a nested `next()`. That nested call can shift jobs only when the outer loop had two or more free slots and two or more queued jobs at entry. The pool never gets into that state, because a job is queued only when every slot is full, and each slot that frees calls `next()` once. I built the re-entrant case (scratch, not committed). It gives `ok [a, b]` on both the old and the new code. | None. If the loop is reshaped for R6-01, keeping `queue.length` in the condition removes this dependence on the pool's invariant. |

## Contract fidelity

- **R5-02, scripts/check-hygiene.mjs:255-268.** The `parsed` flag is cleared only in the `catch`, which already reports
  "not YAML". Probe: I ran the real hygiene script from the checkout at `00bde13` on fixture repositories (scratch
  script, not committed). The `age override: minimumReleaseAge is undefined, not 20160` finding appears for an empty file,
  `\n`, only whitespace, a comment only, a CRLF comment, `---` only, `---` plus a comment, `~`, `null`, a BOM only,
  `{}` and a missing file. `---\n---\n` (two documents), `a: [` and a duplicate key give "not YAML". The correct
  workspace gives no finding. None of these runs failed closed. So every valid YAML document without the key is caught,
  and every invalid one is reported once. `check.mjs` is unchanged. That is right: under contracts/cli.md the workspace
  agreement belongs to the hygiene gate.
- **R5-01, exceptions.mjs:261-266 (`cutBefore`) and :281.** Without the `m` flag, `/<at>.*$/` matches at the first
  `at` that has no `\n`, `\r`, U+2028 or U+2029 after it. That is the first `at` after the last terminator, which is
  what `cutBefore` computes. It makes four `lastIndexOf` calls and one `indexOf`, so it is linear: 0.2-0.4 ms on a line
  of 160 000 characters. The same reasoning holds for `bare` (:266) with `(`.
- **The 8 SonarCloud changes (operator decision (a)).** I checked these with a scratch fuzz of 10^6 random strings over
  `: ( ) ^ ~ > < = 1 . x * - , |`, space, tab, NBSP, BOM and every line terminator, plus differential runs of the old
  module (`044706d`) against the new one (`52d8e61`). Neither was committed.
  - exceptions.mjs:172. I compared `exec` results of the old and new regex as JSON (match, op and value), and found 0
    differences in 10^6 strings. Reasoning: after a maximal `\s*`, the old `(.+)$` either takes the rest when it starts
    with `\S`, or backs off to the last blank when that blank is not a terminator. The new alternation is exactly those
    two cases, in the same order, so the op backtracking order is unchanged too. It is linear: 0.6 ms for `>=`, then
    100 000 blanks and `\r`. The old regex took 207 ms for 20 000 blanks.
  - `satisfies` (old against new module, npm and cargo, 2 x 200 000 random requirements and 5 versions): 0 differences,
    thrown messages included. `lockfileClosure` over 100 000 random lockfiles (random section headers, `(...)` suffixes,
    `\r` and U+2028 in keys and versions): 0 differences.
  - `cutBefore` against `replace(/:.*$/)` and `replace(/\(.*$/)`: 0 differences.
  - check.mjs:324-330. `byString` against the default `sort()` on 200 000 mixed arrays (strings, numbers, `null`,
    `undefined`, booleans, objects, surrogates, combining marks): 0 differences. String `<` compares UTF-16 code units,
    as the default does, and `undefined` still sorts last without the comparator being called. The only difference is
    a Symbol element: the default sort throws on it, `String()` does not. That cannot happen, because aliases come from
    JSON.
  - check.mjs:132, :233. `Number.NaN` is the same value as `NaN`.
  - exceptions.mjs:500. Both callers pass `string|null`: `readOptional` (check-hygiene.mjs:276-282) and `readText`
    (check.mjs:92-95). An `undefined` would now give "not JSON" instead of "missing". Both fail closed, and it cannot
    happen.
  - osv.mjs:97. `failed` is only ever an `Unverifiable` (osv.mjs:53, :87), so the new fallback never runs.
  - osv.mjs:60. Each pass shifts one job and starts it, and the bound only adds a stop when `left` reaches 0. For the
    equivalence argument, see R6-N2. The loop is still flagged (R6-01).

Lenses:
- **security:** the last fail-open in the age floor (an empty or comment-only workspace) is closed, and I probed
  12 workspace forms. The lockfile reader and the requirement parser are now linear on crafted input. No change weakens
  a check.
- **ci-perf:** the fix adds 4 tests. The 3 timing tests take milliseconds when the code is right. The hygiene leg took
  138 s locally against its 10-minute budget. CI run 51071146263 on `00bde13`: the 24 `Gate:` jobs started at about
  13:36:26Z and `Gate: all` completed at 13:41:39Z, about 313 s against the 8-minute budget.
- **docs-hygiene:** the round-5 fix note, the fix-5 red logs, the rerun's logs and `tdd-check.json` contain no home,
  temp or root paths. I grepped for `/home/`, `/tmp/`, `/root/` and `/Users/`, and the logs use `<repo>` and `<tmp>`. So
  no redaction was needed. `pnpm hygiene` gives 0 findings.

## Test quality

- `security-age-exception.test.mjs:176-185` asserts the exact finding line for five workspace forms, one of them a
  missing file. The `repo()` helper now skips writing the workspace when it is `null` (:58). That only adds a case, and
  no earlier test passed `null`. The red at `044706d` failed on an assertion ("missing behaviour"), not on setup (R6-02).
- `pnpm-lock-reader.test.mjs`. Three timing tests check the closure result and that the time stays under 1 s. They
  failed at about 12-13 s at red, so a quadratic reader cannot pass them, while the bound is loose enough for a slow
  runner. The fourth test pins the exact old semantics, including the odd cases (`snapshots:\r` stays whole, and
  `snapshots:\r:` is cut at the later colon). It passed at red and at HEAD, as it should for a behaviour pin.
- No weakening: `git diff 044706d..HEAD -- '*.test.mjs'` adds only the `performance` import. No test is skipped,
  conditional or free of assertions.
- The 8 refactors have no new test, as operator decision (a) allows. The existing suites (555/555) and my differential
  fuzz cover them.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `tdd-check.sh 2` (rerun by me) | 00bde13 (code = 52d8e61) | **fail**: base exit 2, scaffold exit 2, HEAD exit 1 (R6-03). Cargo lane pass. 5.5 min. |
| `pnpm install --frozen-lockfile --offline` | 00bde13 | up to date |
| `pnpm hygiene` | 00bde13 | pass, 0 findings |
| `pnpm lint` | 00bde13 | pass (exit 0) |
| `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` | 00bde13 | pass, 458/458 |
| `pnpm test:scripts` | 00bde13 | pass, 555/555 |
| `node scripts/gate-proof.mjs leg --gate hygiene` | 00bde13 | pass: `hygiene proven (clean 0, planted 1)`, 138 s |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | 00bde13 | pass: `supply-chain proven (clean 0, planted 1)`, 1.8 s |
| `node scripts/gate-proof.mjs coverage` | 00bde13 | ok |
| `node scripts/supply-chain/check.mjs` (offline) | 00bde13 | pass: `0 entries, no offline defect` |
| Red reproduction: `node --test` of both test files in a disposable worktree | 044706d | exit 1. Exactly the 4 new tests fail for the right reason (R6-02). Worktree removed. |
| Workspace boundary probe, regex/cut/sort fuzz, module differential, osv re-entrancy probe (scratch, not committed) | 52d8e61 / 044706d | as described in Contract fidelity. 0 differences, and every workspace case is caught. |
| CI, checks API, `3f0d999` (run 51069987387) | 3f0d999 | 22 `Gate:` jobs succeeded. `proof (contract)` and `proof` were **cancelled** when `00bde13` was pushed (run conclusion `cancelled`), so `Gate: all` = failure. Superseded by the next row. |
| CI, checks API, `00bde13` (run 51071146263) | 00bde13 (code = 52d8e61) | 24 of 24 `Gate:` jobs succeeded, including `all`, `hygiene`, `proof (hygiene)`, `supply-chain`, `eslint` and `proof (contract)`. |
| SonarCloud Code Analysis, checks API, plus a read-only `GET api/issues/search` | 3f0d999, 00bde13 | **failure**: Quality Gate failed. 1 open issue, S2189 at osv.mjs:60 (R6-01). |
| `node scripts/supply-chain/check.mjs --online` | — | **not run**: the network is not reached from here. The changes to check.mjs and osv.mjs are covered by their offline suites, by `Gate: supply-chain` and by `proof (supply-chain)` in run 51071146263. |
| `cargo fmt` / `cargo clippy` / full `cargo test` | — | not run separately: no Rust changed. The cargo lane of `tdd-check.sh` passed, and so did `Gate: rust` in CI. |

## Earlier findings

| Round 5 | Status | Evidence |
|---|---|---|
| R5-01 | **partly resolved**. The real defect (:273) is fixed test-first. 8 of 9 SonarCloud issues are gone. The gate is still red on osv.mjs:60 (R6-01). | `cutBefore` (exceptions.mjs:261, :281). Red reproduced at `044706d`. SonarCloud issue search: 1 open issue. |
| R5-02 | **resolved** | check-hygiene.mjs:255-268. The test is at security-age-exception.test.mjs:176. My probe of 12 null-document forms. Red reproduced (no `red-commits` line: R6-02). |
| R5-03 | unchanged for base and HEAD (accepted at round 3). The scaffold lane is newly unusable (R6-03). | tdd-check.json rerun at `00bde13`. |
| R5-N1 | repeats in this round as R6-02, now with no recorded line at all. | red.sh output in round-5-fixes.md. red-commits. |
