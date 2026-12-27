---
phase: 2
round: 5
reviewer: reviewer-renata
verdict: changes_requested
base: 88f0b81fcad4abaf3b2ce810d7a4d36036469bb4
head: 2168760f23a7647b48827666e937d920b803d37d
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 2 review, round 5

This round reviews the landing fix round for the operator round 4 (L-01 to L-03). The code candidate is `808abfc`.
The red commit is `d12e6e7` (tests only; `fix-4` in `red-commits`). `a754fc4` adds the red evidence, `7e06c6c` adds
docs/ci.md, tasks.md and round-4-fixes.md, and HEAD `2168760` adds only the tdd-check outputs.
`git diff --quiet 808abfc 2168760 -- scripts .github eslint.config.mjs package.json pnpm-lock.yaml pnpm-workspace.yaml
crates Cargo.toml Cargo.lock` is clean, and `a754fc4` has the same `scripts/` as `808abfc`. The committed
`tdd-check.json` named head `7e06c6c`, not HEAD, so I reran `tdd-check.sh 2` at `2168760`. It gives the same status and
the same two problems. Its outputs are committed with this review.

Summary: **L-01, L-02 and L-03 are resolved.** The fix is the 17-line change in `scripts/check-hygiene.mjs`. It has a
red test, and a mutation probe (below) shows the merge-key test is the one that catches plain `yaml.parse`. The
hygiene gate and its proof leg pass locally and in CI. The time figures in docs/ci.md and T037 match the checks API.
Three findings still block landing:

- R5-01: the SonarCloud quality gate is red on the candidate. Of its 9 issues, 8 are false positives or style. One is
  real but low impact.
- R5-02: new from boundary probing. An empty or comment-only `pnpm-workspace.yaml` removes `minimumReleaseAge` and
  neither hygiene nor the supply-chain gate reports it. The gap dates from phase 1, but it sits in the block that L-01
  rewrote.
- R5-03: `tdd_check` fails, with the two problems the operator accepted at round 3.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R5-01 | blocking | SonarCloud Code Analysis on `a754fc4` (code = `808abfc`); scripts/supply-chain/exceptions.mjs:273 | The quality gate fails ("E Reliability Rating on New Code", check run conclusion `failure`). I judged each of the 9 issues (table below). 8 are false positives or style. One is a real low-impact defect, S8786 at exceptions.mjs:273: `line.replace(/:.*$/, '')` is quadratic when a lockfile line holds a line terminator other than `\n` (`\r`, U+2028). A crafted line of 40 000 `:` followed by `\r` took 2.2 s, and 10 000 took 144 ms. Only a lockfile committed to the repository can reach it, and a slow run times out red, so the gate fails closed. It is not a bypass. | Fix exceptions.mjs:273 test-first so the time is linear (for example `line.slice(0, line.indexOf(':'))`, or anchor the match to the end of the line). Then either the operator resolves the gate in SonarCloud for the 8 non-defects, with the reasons below, or the operator accepts the red gate in writing. |
| R5-02 | blocking | scripts/check-hygiene.mjs:253-264 (`securityAgeExceptionFindings`); FR-004 (spec.md:264) | An empty or comment-only `pnpm-workspace.yaml` parses to `null`. The guard `if (wsText === null \|\| workspace !== null)` (:262) then skips `checkWorkspaceAgreement`, even though the library reports `null` correctly (workspace.mjs:32-34, "minimumReleaseAge is undefined"). The guard was written to skip only a parse failure, which is already reported, but a valid null document takes the same path. Probed in a disposable worktree at `808abfc`: with `pnpm-workspace.yaml` emptied, `node scripts/check-hygiene.mjs` gives "0 finding(s)" (exit 0), and so does `node scripts/supply-chain/check.mjs`. So the age floor can be removed with every gate of this feature green. A file with only `packages:` is reported, which shows the rule means to catch a missing key. The guard dates from phase 1 (`a8235cb`), not from this round, but it is in the block that L-01 rewrote, and it fails open in a security gate. A frozen-lockfile install would probably fail on the lost workspace members, but that is not this gate's protection. | Test-first: an empty and a comment-only `pnpm-workspace.yaml` each give the `age override` finding. Then run the agreement unless parsing failed (a `parsed` flag, not `workspace !== null`). Or the operator accepts the gap in writing. |
| R5-03 | blocking | reviews/phase-2/tdd-check.json (rerun at `2168760`) | Unchanged from R2-01 and R2-02. (a) "final tests on base: unusable red evidence (exit 2)": the new library test files cannot import `osv.mjs` or `check.mjs` at base, and the scaffold lane still exits 1 by assertion. (b) "tests fail at HEAD (exit 1)": the clean worktree has no `yaml`, so `cargo-pins`, `rust-toolchain` and now also `main`'s `operator-id` end-to-end test fail (check-head.log:454, 766, 1035). The same `yaml`-less run skips this round's `security-age-exception.test.mjs` (check-head.log:1081). All three pass in the installed checkout (`pnpm test:scripts` 550/550). The cargo lane passed this time. | None this round. The operator accepted these at round 3 (operator-accepted.md). The verdict cannot be `approved` while `tdd_check` is `fail`. |
| R5-N1 | note | reviews/phase-2/red-fix-4.log; red-fix-4-checkout.log | The red that `red.sh 2 fix-4` recorded is exit 1 only because of the known `yaml`-less failures (red-fix-4.log:565, 848, 1080). This round's test file was skipped there. The evidence that it failed for the right reason is the checkout run (red-fix-4-checkout.log: 8 of 8 fail on `hygiene: fail closed: parseYaml is not defined`). That run was made by hand and not recorded by the script. The fix note says so openly. The same red/green tooling gap is behind R5-03(b). | None for this phase. The tooling follow-up is the one already named for R2-02 (missions 011/014). |

### SonarCloud issues, one by one (R5-01)

| File:line (at `808abfc`) | Rule | Judgement | Reason |
|---|---|---|---|
| check.mjs:132 | S7773 | style | `NaN` and `Number.NaN` are the same value. No behaviour change. |
| check.mjs:233 | S7773 | style | Same as above. |
| check.mjs:323 | S2871 | false positive | `sorted` makes two alias lists independent of order before comparing them. Both sides use the same default sort, so the comparison is deterministic for any element type, and the aliases are strings. Order only needs to be consistent, not numeric. |
| osv.mjs:59 | S2189 | false positive | The loop ends because each pass shifts `queue` and increments `running`. `expired` is a guard read again on every call to `next()`. The deadline timer (osv.mjs:51-56) sets it and empties the queue. The loop is not infinite. |
| osv.mjs:96 | S6671 | false positive | `failed` is only set by `job.abort(error)` (osv.mjs:80-85). Its two callers pass `new Unverifiable(...)` (osv.mjs:53-54 and :87), and `Unverifiable extends Error` (osv.mjs:19). |
| exceptions.mjs:171 | S8786 | false positive (cannot be reached) | `\s*(.+)$` is quadratic only if the input has whitespace and a line terminator. Every `token` arrives without them: npm tokens come from `split(/\s+/)` (:232), and cargo parts with any whitespace are refused first (:240). |
| exceptions.mjs:258 | S8786 | false positive (cannot be reached) | `bare()` only gets keys and dependency strings built from regex captures made of `.`/`\S` (:277, :279, :284), so the input never holds a line terminator, and `.*$` always reaches the end on its first try. |
| exceptions.mjs:273 | S8786 | **real, low impact** | `line` comes from `text.split('\n')`, so it can end in `\r` or hold U+2028. Then `:.*$` backtracks from every `:`. Quadratic, measured above. |
| exceptions.mjs:492 | S3403 | style | The JSDoc says `string\|null`, so the `undefined` test is defensive. If it were removed, `undefined` would reach `JSON.parse` and become "not JSON". The gate fails closed either way. |

## Contract fidelity

- **L-01, scripts/check-hygiene.mjs:232 and :242-261 (`808abfc`).** `configFindings(root, files, yaml)` now passes
  `main`'s `yaml` module (the caller is :321). The rule parses with `yaml.parseDocument(wsText, { merge: true })`,
  treats any document error as "not YAML" and then calls `toJS()`. This matches main's lockfile reader
  (scripts/hygiene/rules.mjs:640). No `parseYaml` is left in `scripts/check-hygiene.mjs` or `scripts/hygiene/` (the only other uses are `scripts/contract/check.mjs`, which imports it itself and is unrelated). Contract cli.md:15 ("takes YAML its caller
  parsed") holds: `workspace.mjs` still imports no YAML package.
- **My probes**, in a disposable worktree at `808abfc` (removed, not committed):
  - Mutation: I replaced the parse with plain `yaml.parse`. Exactly one test fails, "an exclusion or an age value
    behind a << merge key is checked like a written one". So the test guards the merge-key claim in the fix note.
  - Duplicate `minimumReleaseAge` keys give "not YAML". An alias (`x: &a 0`, `minimumReleaseAge: *a`) gives "age
    override: minimumReleaseAge is 0". An alias bomb (10^5 nodes) gives "not YAML" (the `yaml` alias limit throws
    inside the try), not a crash. `!!str 20160` gives "age override ... \"20160\"". A scalar document, a list document
    and a document without the key each give "minimumReleaseAge is undefined". All of these fail closed.
  - An empty and a comment-only workspace give **no finding** (R5-02).
- **L-02:** `pnpm hygiene` at `2168760` gives 0 findings. Triage 011's operator-id exception from `main` covers the
  record paths. The hygiene proof leg is proven locally. `Gate: hygiene` and `Gate: proof (hygiene)` passed in run
  51049836905. The three § Landing condition boxes in tasks.md are ticked and accurate. The wording "shows only the
  known operator-id findings" is met by zero findings.
- **L-03:** I checked docs/ci.md (§ Performance budgets) and T037 against the checks API for `a754fc4`. The run started
  at 11:49:02Z and `Gate: all` completed at 11:54:44Z, so 342 s. The 24 `Gate:` jobs sum to 1686 s. Hygiene took 30 s
  (11:49:05-11:49:35), the hygiene proof leg 105 s (11:49:05-11:50:50), supply-chain 15 s and its leg 13 s,
  `proof (contract)` 310 s and `proof (eslint)` 255 s. Every figure matches. The run event is `pull_request` and its
  conclusion is `success`.
- **Scope:** since `a7150d7`, the only code files changed are `scripts/check-hygiene.mjs` and
  `scripts/hygiene/security-age-exception.test.mjs`. Every task of `## Phase 2:` is ticked (0 open boxes), and so is
  every box in tasks.md.

Lenses:
- **security:** L-01 restores the rule on the merged code and makes merge-key values count, which is stricter than
  plain `yaml.parse`. Malformed or hostile YAML fails closed. One fail-open remains: an empty or comment-only workspace
  (R5-02). The only real SonarCloud issue is a self-inflicted slowdown that fails closed, not a bypass (R5-01).
- **ci-perf:** `all` takes 342 s against the 8-minute budget. The hygiene leg takes 105 s against 10 minutes
  (148 s locally, 23 plants). Hygiene takes 30 s in CI and about 6 s locally. The fix adds no requests and no measurable
  time. R5-01's quadratic path needs a crafted lockfile line, and no normal lockfile has one.
- **docs-hygiene:** docs/ci.md, tasks.md, round-4-fixes.md and the new red logs contain no home, temp or root paths
  (the logs use `<repo>` and `<tmp>`). The rerun's logs and `tdd-check.json` contain none either, so no redaction was
  needed. `pnpm hygiene` gives 0 findings.

## Test quality

- Three new tests (security-age-exception.test.mjs:145, :153, :166). Each asserts an exact rule line or prefix from the
  real hygiene script run on a temporary repository. None is conditional, skipped or free of assertions. They cover an
  age override on the merged API, a merge-key exclusion and a merge-key age, and non-YAML handled as a rule finding
  rather than a fail closed.
- Red: at `d12e6e7` in the installed checkout, all 8 tests of the file fail on `hygiene: fail closed: parseYaml is not
  defined`. That is the missing behaviour, not a setup error (red-fix-4-checkout.log). For how the script recorded it,
  see R5-N1. The mutation probe shows that the merge-key test also fails without `merge: true`, after the API fix.
- No weakening after red: `git diff d12e6e7..HEAD -- '*.test.mjs'` is empty.
- Missing test: an empty or comment-only `pnpm-workspace.yaml` (R5-02).

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `tdd-check.sh 2` (rerun by me) | 2168760 (code = 808abfc) | **fail**: the two problems of R5-03. Cargo lane pass. 6 min. |
| `pnpm install --frozen-lockfile --offline` | 2168760 | up to date |
| `pnpm hygiene` | 2168760 | pass, 0 findings, 6 s |
| `pnpm lint` | 2168760 | pass (exit 0) |
| `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` | 2168760 | pass, 453/453 |
| `pnpm test:scripts` | 2168760 | pass, 550/550 |
| `node scripts/gate-proof.mjs leg --gate hygiene` | 2168760 | pass: `hygiene proven (clean 0, planted 1)`, 148 s |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | 2168760 | pass: `supply-chain proven (clean 0, planted 1)`, 1.9 s |
| `node scripts/gate-proof.mjs coverage` | 2168760 | ok |
| `node scripts/supply-chain/check.mjs` (offline) | 2168760 | pass, exit 0 |
| CI run 51049836905, read through the checks API | a754fc4 (code = 808abfc; `pull_request` merge with `main`) | 24 of 24 `Gate:` jobs succeeded, including `all`, `hygiene`, `proof (hygiene)` and `eslint` |
| SonarCloud Code Analysis, read through the checks API | a754fc4 | **failure**: Quality Gate failed, "E Reliability Rating on New Code" (R5-01). I took the issue list from the coordinator's brief and checked every cited line in the source myself. I did not query the SonarCloud API. |
| Regex timing for the three S8786 patterns on worst-case input (scratchpad script, not committed) | 808abfc source | all three are quadratic on crafted input. Only :273 can be reached (R5-01). |
| L-01 mutation and workspace boundary probes (disposable worktree, removed, not committed) | 808abfc | as described in Contract fidelity; R5-02 |
| `node scripts/supply-chain/check.mjs --online` | — | **not run**: this round changed nothing in the supply chain (the code is identical to round 3's except check-hygiene.mjs). `Gate: supply-chain` passed in run 51049836905. |
| `cargo fmt` / `cargo clippy` / full `cargo test` | — | not run separately: no Rust changed since round 3. The cargo lane of `tdd-check.sh` passed, and `Gate: rust` passed in CI. |

## Earlier findings

| Round 4 | Status | Evidence |
|---|---|---|
| L-01 | **resolved** | check-hygiene.mjs:232, :253-258. Red at `d12e6e7` (`fix-4`, exit 1; right reason in red-fix-4-checkout.log). Mutation probe. `Gate: hygiene` and `Gate: eslint` green in run 51049836905. |
| L-02 | **resolved** | `pnpm hygiene` 0 findings and hygiene leg proven at `2168760`. `Gate: hygiene` and `Gate: proof (hygiene)` green in run 51049836905. tasks.md § Landing condition ticked. |
| L-03 | **resolved** | docs/ci.md § Performance budgets and T037: every figure matches the checks API for run 51049836905. |
| R2-01 to R2-04 (accepted at round 3) | R2-03 and R2-04 met at landing (L-02, L-03). R2-01 and R2-02 unchanged (R5-03). | operator-accepted.md. Rerun `tdd-check.json`. |

Nothing new came in through the fix itself. R5-02 is an older gap that this round's boundary probing exposed, and R5-01
is the SonarCloud gate on this op's files. Both are needed for landing: fix them test-first, or the operator accepts
them in writing.
