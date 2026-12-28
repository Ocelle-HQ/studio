---
phase: 2
round: 5
reviewer: reviewer-renata
verdict: changes_requested
base: acc72f090be32c13260db51564d9a69f3ebc16ca
head: 563891c32850ffdae515cbc5ef08861a4a8a73ad
tdd_check: fail
lenses: [security, docs-hygiene, rust-host]
---

# Phase 2 review, round 5

This round reviews the one fix for the two landing-time operator rounds of phase 2: round 3 (SonarCloud OP-01 to
OP-04) and round 4 (OP-01, landing L1-02, the `route.sh` re-run). It covers red commit `449b32d`, fix commit `6b0db4f`,
fix note `2af03d4` (`round-4-fixes.md`) and evidence commit `563891c`. The candidate is `563891c`. Its code is the code
of `6b0db4f`, because `2af03d4` and `563891c` change only files under `reviews/phase-2/`.

All five operator items are resolved in the code, as the fix note says. SonarCloud's quality gate passes on the
candidate. The verdict is still `changes_requested`, for three reasons:
- R5-01: the automatic red/green check is `fail`. Both of its problems come from the environment, and the operator has
  accepted both in writing, but the review rules do not allow approving a `fail`.
- R5-02: `docs/development-workflow.md` still describes the old commit rule.
- R5-03: CI's `Gate: eslint` fails on the candidate's PR merge ref, at three sites in phase 2's files.

The lenses come from `node tooling/speckit/bin/review-plan.mjs phase 2` (exit 0): class `governance-security`, areas
`security` and `docs-hygiene`, and `stack_lenses: [rust-host]`, because `Cargo.toml` is in `git diff <base>..HEAD`.
That `Cargo.toml` change is a comment only. `tooling/speckit/bin/architecture-check.sh required` prints
`{"applicable":false}`, so this round binds no Architect Andy receipt. Phase 2 has no `route.json` because it predates
routing records. That is expected, and it is not a finding.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R5-01 | blocking | red-first | security | specs/001-stack-specialist-implementers/reviews/phase-2/tdd-check.json | The committed file's `head` was `2af03d4`, not HEAD, so I re-ran `tdd-check.sh 2` on `563891c`. It returns `status: fail` with two problems. (1) "final tests on base: unusable red evidence (exit 2)": the base lane skips suites for missing npm deps and fails on main-merge tests (`check-final-tests-on-base.log`). (2) "tests fail at HEAD (exit 1)": the only failures in `check-head.log` are three hygiene tests, at lines 454 (`cargo-pins.test.mjs`), 766 (repository scan exception) and 1035 (`rust-toolchain.test.mjs`). They fail the same way at red `449b32d` (`check-red-fix-4.log` lines 454, 766, 1035), and all of them pass in `npm run test:scripts` on the candidate (918/918). Approvals rows `tdd-gap-phases-2-8` and `tdd-gap-merge-artifact-landing` accept exactly these gaps. Every red commit (`phase`, `fix-1`, `fix-4`) exits 1 on assertions. | None in the code. Under the review rules a `fail` check cannot be approved, so it is the operator's call at the escalation gate whether those two acceptances cover this round. |
| R5-02 | blocking | docs-hygiene | docs-hygiene | docs/development-workflow.md:175-176 | After the fix, the doc is wrong. It says "When the record already exists nothing is written or committed". But `route.sh` now commits a record that exists in the working tree when HEAD lacks it (`tooling/speckit/extensions/story/scripts/route.sh:21-26`). `contracts/route-cli.md` and the script header were updated to match, and this doc was not. Readers of the workflow doc are told that a leftover record is never committed, which is the old, buggy rule from L1-02. | Reword the sentence to the HEAD rule in `contracts/route-cli.md` § `route.sh`: nothing is committed only when HEAD already holds the record, and the script never exits 0 unless HEAD holds it. |
| R5-03 | blocking | other | security | tooling/speckit/bin/route-implementer.mjs:138; tooling/speckit/bin/route-implementer.mjs:174; tooling/speckit/test/studio-story-workflow.test.mjs:73 | CI `Gate: eslint` fails on the candidate (check run 161382158271, head `563891c`). The rule is `no-useless-assignment`, at five sites; three of them are phase 2's: `let real = null` at :138 and :174, and `reg` at `studio-story-workflow.test.mjs:73`. The other two are `phase-paths.test.mjs:267` (phase 1) and `verdict.test.mjs:72` (phase 5). CI lints the PR merge with `main`, and `main`'s `package.json` has `@eslint/js` 10.0.1, whose recommended set includes this rule. This branch pins 9.39.5. So the candidate passes `eslint` locally, but the PR cannot merge. The gate also failed on `d6b1fc1`, so this round did not introduce it. It is still a failing check on this candidate, in this phase's files. | Drop the dead initial assignments at the three phase 2 sites, with no behaviour change, or have the operator place this in the `main`-merge step. The phase 1 and phase 5 sites belong to those phases. |
| R5-04 | note | test-quality | security | tooling/speckit/extensions/story/scripts/route.sh:25 | The post-commit guard (`in_head \|\| { ...; exit 1; }`) has no test. A pathspec commit that exits 0 always contains the path, so the guard cannot be reached by ordinary means. It is defence in depth, and the contract sentence "never exits 0 unless HEAD holds the record" holds anyway, because a refused commit exits non-zero under `common.sh`, as the new test shows (first run, status 1). | Optional. |
| R5-05 | note | docs-hygiene | docs-hygiene | specs/001-stack-specialist-implementers/research.md:298 | Still says the record is committed "when the record was newly written". The fix note keeps it on purpose, as the planning-time decision record. The contract carries the current rule. | Optional: add a one-line pointer to the contract. |
| R5-06 | note | security | security | tooling/speckit/bin/review-plan.mjs:164; tooling/speckit/extensions/squad/scripts/evidence.mjs:62 | Both still use `replace(/\/+$/, '')`, the S8786 pattern fixed at `route-implementer.mjs` (OP-02). Both are on `main` already (`git show origin/main:tooling/speckit/bin/review-plan.mjs`), so they are not new code in PR #96, and SonarCloud reports 0 new issues on the candidate. | None for this phase. |

## Contract fidelity

**Round 4 OP-01 (L1-02, FR-027, `contracts/route-cli.md` § `route.sh`).** `route.sh` now decides from HEAD
(`in_head() { git cat-file -e "HEAD:$record"; }`), not from the working tree. When HEAD lacks the record, it runs
`git add` and then a pathspec `git commit -s -- "$record"`, so only the record is committed and anything else that is
staged stays staged and out of the commit. After the commit it checks HEAD again before it prints. This covers every
state a refused or interrupted run can leave:
- the record staged (the new test);
- the record unstaged, for a run killed between the router and `git add`;
- the record already in HEAD (existing test `route.sh commits nothing when the record already exists`);
- a router refusal (existing test: nothing is committed and the router's exit is kept).

The rewording of the contract is true to the code and to FR-027. FR-027 requires that "the flow commits it alone,
right after record mode and before the phase is implemented". The new text keeps "alone" and `git commit -s`, and adds
two things: the commit also happens when an earlier run wrote the record and its commit was refused, and the script
never exits 0 unless HEAD holds the record. These strengthen FR-027's guarantee without changing it. The rule that the
router's non-zero exit is the script's exit, with nothing committed, is unchanged. The header comment of `route.sh`
says the same, and both copies are in sync (sync-check). The one document left with the old rule is
`docs/development-workflow.md` (R5-02).

**Round 3 OP-01 (S7727).** `route-implementer.mjs:115` is now `GIT_LOCATIONS.map((p) => dirname(p))`. A search of
`tooling/speckit/bin`, `tooling/speckit/extensions` and the installed story scripts finds no other bare
`.map(dirname|basename|join|resolve|parseInt)`.

**Round 3 OP-02 (S8786).** `withoutTrailingSlashes` (`route-implementer.mjs:121-125`) scans back from the end over
`/` and slices. That is the same result as `/\/+$/` (an empty string or all slashes gives `''`), and it runs in linear
time.

**Round 3 OP-03 (S8786).** The new `SECTION_HEADING` (`lib/profile-section.mjs:13`) matches the same language as the
old regex. I checked that independently in a scratch script, not committed, comparing old and new:
- 300,000 random lines;
- every line of up to 4 extra characters over 15 characters (space, tab, `\r`, `\n`, U+2028, U+2029, U+00A0, U+FEFF,
  `\v`, `\f`, U+3000 and others) after four prefixes, 216,964 lines in all.

There were 0 differences. The adversarial inputs (`## Stack: ` + 200,000 spaces + `\r\r!`, and
`## General notes` + 200,000 spaces + `!`) are classified in about 1 ms.

**Round 3 OP-04 (S4036).** `lib/phase-paths.mjs:116` has `// NOSONAR S4036`, and its reason is true. There are two
production callers:
- `route-implementer.mjs:207` passes `requireGit(gitBin)`, which refuses when no fixed git exists.
- `review-plan.mjs:242` passes `GIT`. When `GIT` is undefined, `git()` throws at `review-plan.mjs:147`, `main` sets
  `root = null` (line 271-274), and it returns "not inside a git repository" (line 295) before `phasePathSet` is
  reached.

So the `'git'` default, a PATH lookup, is reached only by the unit test.

Scope: `6b0db4f` changes only the five files the operator rounds name, the installed copy of `route.sh`, and the
contract. Every phase 2 task in `tasks.md` is ticked (14 of 14).

## Test quality

- The red commit `449b32d` adds tests only (`tooling/speckit/test/route-implementer.test.mjs`, +89).
  `git diff 449b32d..HEAD -- tooling/speckit/test` is empty, so no test was weakened, skipped or deleted after red.
- The three behaviour tests fail at red on their assertions, for the right reason (`red-fix-4.log`,
  `check-red-fix-4.log`):
  - OP-02 many-slashes: the router is killed by the 4 s timeout (`ETIMEDOUT`, line 4758).
  - OP-03 adversarial heading: "classified in 3594 ms" against 500 ms (line 4822).
  - Round 4 OP-01 re-run: "the re-run commits the record HEAD lacks". HEAD is unchanged (line 4852).
- The two guard tests, the OP-02 relative/absolute trailing-slash table and the 24-row OP-03 heading table, pass at red
  by design. They pin today's results so the rewrites keep the same behaviour. Each asserts observable output: the
  routed line, and the exact section text for a matching heading.
- The round 4 OP-01 test checks everything the operator round requires:
  - the first run exits 1 with HEAD unchanged and the record staged;
  - the re-run exits 0 with the exact routing line;
  - there is exactly one new commit (`HEAD~1` is the old head), holding only the record, with the record's content and
    the `chore(phase-2): routing record` message;
  - nothing is left staged.
- OP-01 and OP-04 of round 3 have no red test. That is justified: neither changes behaviour (an arrow wrapper with the
  same output, and a comment).
- There is no `scaffold.sha`.
- The timing tests (4 s, 500 ms) have a wide margin against the linear code: about 1 ms in my run, and the full suite
  passes.

## Checks run

| Check | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` | `563891c` | `fail`: base lane exit 2, head exit 1 from the three environmental hygiene failures (R5-01) |
| `npm run test:scripts` | `563891c` | pass: 918 tests, 918 pass, 0 fail, 0 skipped |
| `npm run hygiene` (sync-check + `check-hygiene.mjs`) | `563891c` | pass: copies in sync, 0 findings |
| `npx eslint tooling/speckit --max-warnings 0` (local, branch lockfile `@eslint/js` 9.39.5) | `563891c` | pass |
| CI `Gate: eslint` (PR merge ref, `main`'s `@eslint/js` 10.0.1), read through the REST check-runs API | `563891c` | fail: 5 `no-useless-assignment` errors (R5-03) |
| CI `SonarCloud Code Analysis`, read through the REST check-runs API | `563891c` | pass: "Quality Gate passed", 0 new issues, 0 security hotspots |
| `cargo fmt --all --check` | `563891c` (main checkout, and a clean detached worktree) | pass |
| `cargo clippy --workspace --all-targets --offline -- -D warnings` | `563891c` (main checkout, and a clean detached worktree) | pass |
| `cargo test --workspace --offline` | `563891c`, clean detached worktree | pass: 240 passed, 0 failed |
| `cargo test --workspace --offline` | `563891c`, main checkout | 3 failures in `kitty-stub` `tests/openapi.rs`. They come from the main checkout's stale `target/`: the same commit passes in a clean worktree, and phase 2 changes no crate file. I do not count this run. The clean-worktree run above is the result. |
| Old/new heading regex equivalence fuzz (scratch, not committed) | `563891c` code | 0 differences in 516,964 lines |

CI's `Gate: all` on `563891c` fails because of `Gate: eslint`. Several proof gates were `cancelled`, the same jobs
cancelled on the earlier candidates. I did not judge those cancelled jobs.

## Earlier findings

Rounds 3 and 4 are operator rounds. Every blocking item in them is resolved:

| Round | ID | Resolved | Evidence |
|---|---|---|---|
| 4 | OP-01 (L1-02) | yes | `route.sh:21-26` (both copies) decides from `HEAD:<record>`, commits whenever HEAD lacks the record, and refuses to print without it. Red test `phase 2 round 4 OP-01: ...` failed at `449b32d` and passes at the candidate. `red-commits` has `fix-4`. The contract is reworded truthfully (see Contract fidelity). The old rule survives in `docs/development-workflow.md` (R5-02). |
| 3 | OP-01 (S7727) | yes | `route-implementer.mjs:115` `.map((p) => dirname(p))`. SonarCloud gate passes on `563891c`. |
| 3 | OP-02 (S8786) | yes | `withoutTrailingSlashes` at `route-implementer.mjs:121-125`, used at :135. Red timing test plus guard table. |
| 3 | OP-03 (S8786) | yes | `lib/profile-section.mjs:13`. Red timing test plus 24-row table, and my independent fuzz shows the same language. |
| 3 | OP-04 (S4036) | yes | `lib/phase-paths.mjs:116` NOSONAR with a true reason. Both production callers pass a fixed-location git (see Contract fidelity). |

Round 2's R2-01 (a red/green `fail` of the same environmental kind) was accepted by the operator
(`operator-accepted.md`, `accepted_round: 2`) and is carried as R5-01.
