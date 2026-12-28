---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: 1e2176fbcfaf19fbc134d88d1018f21dae14dcc9
head: e2135b582a8a1f636f5206569db948795068bb74
tdd_check: fail
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 1 review, round 2

Candidate: `267a953` (fix). The fix note `5a509a3` and HEAD `e2135b5` add only files under `reviews/phase-1/`.
`git diff 267a953 HEAD -- tooling .specify scripts package.json` is empty. `tdd-check.json` judged `5a509a3`, which
has the same code, so I did not re-run it. Class governance-security; lenses security, ci-perf, docs-hygiene
(`review-plan.mjs current`).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | reviews/phase-1/tdd-check.json; check-head.log:7139-7154 | `tdd-check` is `fail`: `head_exit` 1. The only failing check at HEAD is cargo `kitty-core supervisor::tests::a_child_that_has_exited_beats_a_ready_future` (panic at `crates/kitty-core/src/supervisor/mod.rs:705`, 58 passed and 1 failed). That is the #62 flake, which op 004 owns. Node (30/30 files) and contract (14/14 files) all exit 0. The red commits (`ebaa4d5` exit 1, `c7066fb` exit 1) and final-tests-on-base (exit 1) are as required. Phase 1 changes no Rust. Under FR-010 and US4-2 there is no retry, and the operator's phase accept gate is the only interim acceptance. | No code change in this phase. Either the operator accepts phase 1 at the "phase 1" gate and names #62, or a re-run of `tdd-check` passes after the branch carries the #62 fix from `main` (`a5d234a`). |
| R2-02 | blocking | specs/014-story-test-ts-suites/approvals.md:7-17; triage/014-story-test-ts-suites.md:13 | This is R1-03 still open. `npm run hygiene` exits 1 with 12 `private-repo-ref` findings, all on gate-record lines. Round 1 found 11; the extra one is the plan re-approval row 17 that `bc2bb57` added. Phase 1's code adds none of them. The fix note records the operator's decision to defer this to `/ocelle-land`, but only as a relayed sentence in `round-1-fixes.md:21`. No gate row or operator record in the repository holds it. Constitution VII requires the gate to pass on every commit that lands. | No code change in this phase. The operator records the deferral (or the rule or format fix) in writing, for example in the phase 1 accept gate row, and `npm run hygiene` must exit 0 before landing. |
| R2-03 | note | tooling/speckit/bin/story-test.sh (cargo branch, `CARGO_TARGET_DIR=${STORY_CARGO_TARGET_DIR:-${common%/.git}/target}`) | This is the shared-target-dir problem the implementer left open. Flow worktrees build into the main checkout's `target/`. The `kitty-stub` binary there now holds the fixture path of a deleted temporary worktree: `concat!(env!("CARGO_MANIFEST_DIR"), "/../../contracts/fixtures")` at `crates/kitty-stub/src/main.rs:33`. I confirmed this with `strings target/debug/kitty-stub`; the binary was built during the tdd-check HEAD run, and its worktree no longer exists. Cargo decides freshness from mtimes and paths relative to the package. So the main checkout's next build can reuse that artifact, as the implementer saw with the `openapi` tests. In my own `cargo build -p kitty-stub`, cargo rebuilt it, so the reuse is intermittent. Severity: low to medium. (1) The line is not phase 1's design: it is already at base `1e2176f` (story-test.sh:13-14, :50), it came in with `5af9972` (#47), and plan D2 and phase 1's tasks do not touch it. (2) Flow evidence is not at risk. Each `story_run_tests_at` checks out a fresh worktree after the previous build, so its sources are newer than any earlier artifact and cargo rebuilds. `tdd-check` also runs HEAD last. (3) The damage falls on later `cargo test` runs in the main checkout, by developers, reviewers or the implementer's own checks. There the usual symptom is a false failure: stale baked paths that point at a removed directory. A false pass is possible only when the main checkout's sources differ from the last worktree commit and have older mtimes. | Not for this phase. File a follow-up for the operator: give flow worktrees their own shared target directory, separate from the main checkout's `target/` (for example `target/story-flow`). Worktree builds stay warm, and the main checkout never picks up a worktree artifact. |

## Contract fidelity

- **R1-01, D2 setup.** `story-setup.sh:85-86` runs `install --frozen-lockfile --offline --ignore-scripts --ignore-pnpmfile --trust-lockfile --reporter=append-only`. This is word for word the amended contract (exit-mapping.md "Setup"), plan D2 step 2 and research R-02. The amendment names the operator decision, the relaxation it accepts (a store entry that skipped the age gate is linked unchecked) and the remaining control (CI's `minimumReleaseAge`). It is re-approved at `bc2bb57` (approvals.md row 17, bound to `4fb3317`), and plan, spec, tasks and contracts are unchanged since `4fb3317`. Security lens: the relaxation is an explicit, recorded operator approval (constitution IX). `--ignore-pnpmfile` removes the one path by which the commit's code ran during setup (R1-05).
- **R1-02, D6 hook.** The hook (`story-missing-hook.mjs:40-42`) now logs every bare miss as `{"package","in_node_modules"}` and writes no importer path, as data-model "Missing-package log" requires. `node_suite` (`story-test.sh:146-157`) counts these as records with `false`, plus any line that is not a well-formed record (the no-`registerHooks` marker, or an escaped name), always, and records with `true` only when the file exits non-zero. That matches the amended contract row and D6. Unparseable lines fail closed.
- **My boundary probe** (disposable directory, not committed). A pnpm-layout ESM library (`node_modules/.pnpm/esm-lib@1/...`, symlinked) imports the absent `@scope/absent-esm/deep`, loaded by a silent child (`stdio: 'ignore'`). In a failing test the file gives `exit 2 (missing packages, imported inside node_modules, in a failing file: @scope/absent-esm)`. In a passing test it gives `exit 0`, which is the residual case the operator accepted. Scoped-name folding and the real-path importer both behave as documented.
- **R1-06.** An empty run set (`story-test.sh:85`), a suite in the run set that ran zero files (`:171-173`) and `cargo` without `Cargo.toml` (`:179-180`) now give 2, as the contract's "Before any suite" requires. The flow-driven cases stay with T036.
- **R1-07.** The hook URL comes from `url.pathToFileURL` (`story-test.sh:102-103`) and fails closed.
- **Tasks.** T001-T019 are ticked and present, as in round 1. The fix touches only the files that the round 1 findings name and the operator-approved design files.
- **ci-perf lens.** `ci.yml` is unchanged. The new fixtures sit in `test:scripts` and `test:story-flow` per D13 (the list guard passes). No check counts a skip or an empty run as success any more (R1-06).
- **docs-hygiene lens.** No absolute home, user or temporary path appears in any file changed since base. I scanned `git diff 1e2176f..HEAD --name-only` for home, user and temporary-directory path prefixes, and the committed logs are redacted. The hygiene gate itself still fails (R2-02).

## Test quality

The fix red commit `c7066fb` changes only `story-test-exit.test.mjs` and `story-test-fixtures.test.mjs`.
`red-fix-1.log` shows each new case failing because the behaviour was missing:

- empty run set and empty suites: 0 instead of 2 (cases 15-19);
- record format: plain names instead of JSON records (case 20);
- a `#`/`?` tooling path breaks the hook (case 21);
- the pnpmfile marker files exist (fixtures case 5);
- needy-library and failing-library files give 1 instead of 2 (fixtures cases 14-15, `story-test: node: exit 1`).

`tdd-check.test.mjs` case 12 fails there only because it re-runs the exit file. No setup error explains any red.
`git diff c7066fb..267a953` and `git diff ebaa4d5..HEAD` change no test file except to add cases. The store-miss
case now has a 30 s limit, which is stricter. The `quote()` defang change keeps quoted runner output from being read
as a module error: it fixes the test harness and loosens no assertion. Every new case asserts runner exit codes and
log lines on real fixture repositories, or the hook's actual log content, including that no importer path is
written. None is conditional, skipped or mock-only. All four D6 R1-02 fixtures exist. There is no scaffold
(`scaffold.sha` absent).

## Checks run

| Command | Candidate | Result |
|---|---|---|
| tdd-check (`tdd-check.json`, automatic; `head` 5a509a3 = same code as 267a953; not re-run) | 267a953 | **fail**: head exit 1 from the #62 cargo test only (R2-01); red `ebaa4d5` 1, red `c7066fb` 1, base 1 |
| `pnpm test:scripts` | 267a953 (run at HEAD e2135b5, same code) | pass, 329/329 |
| `pnpm test:story-flow` | 267a953 (same) | pass, 16/16 |
| `node --test scripts/contract/*.test.mjs` as `root` | 267a953 (same) | pass, 256/256 |
| `node tooling/speckit/bin/sync-check.mjs` | 267a953 (same) | pass |
| `npm run hygiene` | 267a953 (same) | **fail**, 12 `private-repo-ref` findings on gate-record lines (R2-02) |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` in the main checkout | — | not run: phase 1 changes no Rust. The cargo result at HEAD is tdd-check's `check-head.log` (fail, #62 only) |
| `cargo build -p kitty-stub --bin kitty-stub --locked --offline -v` (for R2-03) | 267a953 (same) | rebuilt (`Compiling kitty-stub`); before that, `strings` showed the binary held a deleted temporary worktree's fixture path |
| `shellcheck` | — | not run: not installed here |
| Disposable probe: pnpm-layout ESM library miss in a silent child, failing and passing test | 267a953 (same) | 2 and 0, as D6 states |

## Earlier findings

- **R1-01** (blocking): resolved. The operator chose option a, recorded in `4fb3317` and re-approved at `bc2bb57`. The contract, D2 and R-02 now name `--trust-lockfile` and its residual risk, and the code matches word for word.
- **R1-02** (blocking): resolved. The operator chose option a, and the code implements the amended D6 and contract row. It came with red `c7066fb` (`red-commits` line `fix-1`, exit 1), and the original probe is now a test that gives 2.
- **R1-03** (blocking): not resolved. Hygiene still fails, now with 12 findings. The operator's deferral is only relayed in the fix note, not recorded. Carried forward as R2-02.
- Notes R1-04, R1-05, R1-06 (phase 1 part) and R1-07: fixed as the fix note says. R1-08 and R1-09: no change, as allowed.
