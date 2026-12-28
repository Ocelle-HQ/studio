---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: approved
base: b9d61b209d0fc77968a6cf863b2cac25c928b4c0
head: bc634109a175cb54ccc7486cc1bc869962831841
tdd_check: pass
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 4 review, round 1

Phase 4, "Rust compile-red on base" (FR-016, plan D12, US5), of `specs/014-story-test-ts-suites`. Change class
`governance-security`; lenses security, ci-perf, docs-hygiene (`review-plan.mjs current`). Reviewed range:
`b9d61b2..bc63410`. The tested candidate is `530044d`. HEAD `bc63410` adds only the tdd-check evidence (four files
under `reviews/phase-4/`), and `git diff 530044d bc63410 -- tooling .specify docs package.json` is empty, so every
check below ran on code identical to the candidate.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | note | tooling/speckit/bin/story-suites.mjs:169 | `compileRed` treats a missing `unattributed` (`undefined`) as 0. D12 condition 1 says "`unattributed` is 0". I probed it: a cargo entry with `build_errors` and no `unattributed` field is accepted, while `null` and `"0"` are refused. The runner always writes the field (story-test.sh:406), and every runner path that writes no field also writes no `build_errors`, which `compileRed` refuses anyway. So no runner output can reach this, but the pure function lets through malformed input. | Optional hardening: accept only `=== 0`. The pure tests already supply `unattributed: 0`. |
| R1-02 | note | tooling/speckit/bin/story-test.sh:399, :406; data-model.md:28 | This is implementer choice 2. `unattributed` is written in every cargo entry. After a successful build it also counts a test run that failed without `test result: FAILED`. data-model.md and D12 mention it only for build failures. The behaviour fails closed: without it, a base run whose build succeeded and whose test run crashed with an unexplained 2 could still be accepted through `orphan_tests[]` alone. The runner header documents it (story-test.sh, `STORY_TEST_RESULT` paragraph). **Acceptable.** The docs are one-sided. | At landing, add to data-model.md "Run result file" that `unattributed` is in every cargo entry and also counts a non-zero test run with no `test result: FAILED`. No code change. |
| R1-03 | note | tooling/speckit/test/story-test-fixtures.test.mjs:744-761 | This is implementer choice 1. A fixture that changes `Cargo.toml`/`Cargo.lock` selects every suite (shared input, contracts/story-suites.md), so the layout commits stand-in `svelte-check`/`vitest` scripts that report a clean run. Cargo is real (fixture crates with no registry dependency, as D12 "Tests" requires) and so is node: the US5-9 case relies on a real red `*.test.mjs`. D12's fixture list asks for real crates only, and the real mission-shell tools are covered by the D5 fixtures in the same file. The stand-in can only give mission-shell 0, so it cannot mask a cargo verdict. The comment at the head of the block says all of this. **Acceptable.** | None. |
| R1-04 | note | tooling/speckit/extensions/story/scripts/tdd-check.sh:197-200 | This is implementer choice 3. A selected suite missing from the base result file keeps the count at 2, with a reason naming it. That agrees with data-model.md "States of one suite run" (a selected suite that did not run is unusable, 2) and with D12 condition 4. It fails closed. **Acceptable.** | None. |
| R1-05 | note | tooling/speckit/extensions/story/extension.yml:6 | The extension version stays at 2.2.0, although phase 4 changes `common.sh` and `tdd-check.sh`. Plan D11 says "Bumping the extension version follows the existing practice for a changed extension", and phases 1 (`d0a2169`, 2.0.0 to 2.1.0) and 3 (`0c7f26b`, 2.1.0 to 2.2.0) bumped it. The given reason (install.sh needs uvx and github.com, install.sh:6) holds. The installed copies are byte-identical and `sync-check` is green, so FR-013 holds. The bump has no functional effect: install.sh removes and re-adds every extension whatever its version (install.sh:35-36). | **Operator decision:** accept one bump at a later phase or at landing, through install.sh where it can reach the network. Do not hand-edit the renders and the registry hash. |
| R1-06 | note | tooling/speckit/bin/story-suites.mjs:231-252 | `countBase` reads mission-shell tool verdicts under `<suite>.<tool>` with the result file's tool names: `mission-shell.svelte_check` and `mission-shell.logic`. That is how D12 "Combining the rules" wants it ("each tool under `tools` counts separately"), and the pure test at story-suites.test.mjs (mission-shell tools) pins it. `countBase` refuses any `outside` entry, as R1-04 of phase 2 requires (tested, and I probed it). | Phase 5's `moduleRed` wiring must emit exactly these keys. |

No blocking finding.

## Contract fidelity

- **Runner (T043, story-test.sh:245-430).** The build runs as `cargo test --workspace --locked --offline --no-run --message-format=json`. When the build succeeds, `--no-fail-fast` follows (D12, PLAN-FRESH-2-004 b).
  - **Build errors.** One error is recorded per `error`-level `compiler-message`, with its primary spans' files and every reporting target's `src_path` (`targets[]`). Rustc's "aborting due to" summary is skipped. A codeless error matches the anchored `CARGO_BIN_EXE_<name>` regex (story-test.sh:334, with or without " at compile time") or counts in `unattributed`, and so does an error without a primary span. A failed build with no error message gets `unattributed` 1.
  - **Test failures.** Each failure is attributed to the binary of the preceding `Running` line, matched by executable file name against the `compiler-artifact` records of `target.kind` test. Lib unit tests and doc-tests add no entry. measurements.md R-09 checks this against cargo's "N targets failed" summary, and #62's `--lib` failure adds no entry there.
  - **Orphan tests.** `orphan_tests[]` comes from `cargo metadata --no-deps --offline`, and the log line is the one D12 specifies. A metadata failure with an overlay set gives 2.
  - **Paths.** Every path goes through `rel()`, which gives `null` outside the worktree, and the T040 tests check this (analysis C7).
- **`compileRed` (T044, story-suites.mjs:139-213).**
  - Conditions 1 and 2: every error file must be relative, under the three cargo test globs and overlaid. The code must be one of the five codes, or a `bin_exe` error matched on package and name against `added.bins`.
  - Condition 3 is checked per target against the scaffold's `failed_binaries[]`, with the scaffold's cargo suite exit 1.
  - Condition 5: an orphan file must lie under an added package's directory. Its own binary must fail on the scaffold, or, for a file that is no target root, some binary of the package must.
  - I probed my own cases: a `..` path, a `null` target, a numeric code, a `bin_exe` entry carrying a code, an error in `crates/x/src/tests/`, and an orphan root whose own binary passes while a sibling fails. All are refused. The only lenient case is R1-01.
- **`countBase`** gives 1 only when at least one suite gave 2, every 2 is accepted by its own verdict and every other suite gave 0 or 1. It also needs no `outside` entry and a scaffold. A suite with an unusable exit (3, `null`) is refused, which I probed. When no suite gave 2 the count stays 2, so a raw 2 from outside the suites is never counted. Every early `unusable` exit of the runner (uncovered files, empty selection, `STORY_TEST_ONLY` dropping a required suite) writes no result file. `tdd-check.sh` removes any stale file before each run (common.sh, `story_result_file`), so those cases count 2.
- **`tdd-check.sh` (T045).** It passes `STORY_TEST_RESULT` per run, outside every worktree (`mktemp -d`, removed by a trap). It runs the scaffold before judging and reads bins and members from `cargo metadata` in detached base and HEAD worktrees (`story_cargo_members`, relative dirs only), and only when cargo is selected and gave 2 on base. It records `final_tests_on_base_counted` and `final_tests_on_base_reason`, keeps `final_tests_on_base_exit` raw and judges red, scaffold and HEAD runs by their raw exit, as data-model.md and exit-mapping.md define.
- **Tasks.** T039-T046 are all ticked, and the work for each is present. Nothing outside the phase changed: `ci.yml` is untouched, so FR-015 holds.

## Test quality

- The red commit `30b2ad9` adds tests only, plus `base.sha` and the R-09 measurement. `git diff 30b2ad9..530044d -- tooling/speckit/test` is empty, so no test was weakened after red.
- Red reasons (`check-red-phase.log`, `measurements.md` "Red evidence"): the four test files fail on assertions about missing behaviour, namely missing exports `compileRed`/`countBase`, no JSON build, no `final_tests_on_base_counted`, and the raw 0 for an orphan test. They do not fail on setup errors. The cargo leg of the tdd-check red run hit #62 (`a_child_that_has_exited_beats_a_ready_future`, check-red-phase.log:12028). That failure is in a crate phase 4 does not touch. Red runs are judged by their raw exit, so it does not change the evidence.
- Every acceptance scenario of US5 has a test.
  - Pure tests: all five codes, a module shared by two targets, the refused rows of exit-mapping.md, every scaffold condition, the three `bin_exe` refusals, the orphan accept and refuse cases, the outside-path redaction, and `countBase` (O5 a combinations, tools, `outside`).
  - Real fixture crates: US5-1/2/3/4/5/7/9/10/11/12 and O2.
  - The refused case "binary present on base" cannot be produced with Cargo 1.98. measurements.md R-09 records this, and the pure test covers it, as T041 provides.
- The assertions check observable output (exit codes, counted exit, reason text with codes and files, log lines). None is conditional, skipped or snapshot-only.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `npm run -s test:scripts` | `530044d` code (HEAD `bc63410`) | pass, 536/536 (Node 22.23.5) |
| `node --test --test-name-pattern=D12 tooling/speckit/test/story-test-fixtures.test.mjs` | `530044d` code | pass, 12/12 real fixture-crate tdd-check runs (cargo 1.98.1) |
| `npm run -s test:story-flow` | `530044d` code | pass, 45/45, run alone (no tdd-check re-run in parallel) |
| `npm run -s hygiene` (`sync-check.mjs` + `check-hygiene.mjs`) | `530044d` code | `sync-check` in sync. `check-hygiene` exits 1 with 17 `private-repo-ref` findings, all on gate and acceptance record lines (approvals.md:7-20, phase-1 and phase-2 operator-accepted.md:5, triage record:13). They are the same 17 as at phase 3 round 2 and all covered by `hygiene-deferral` (`3e50484`). No other finding, and none comes from phase 4. |
| `tdd-check.sh 4` (automatic, `tdd-check.json`) | `530044d` | pass: red `30b2ad9` exit 1, final tests on base raw 1, counted 1, reason null (raw 1, so no rule applied), HEAD 0, no problems. Not re-run: its `head` is the candidate and HEAD only adds its evidence. |
| Scan of added lines for absolute home or temp paths | `b9d61b2..bc63410` | none |
| `cargo fmt`/`clippy`/`cargo test` on the workspace crates | — | not run as separate checks: phase 4 changes no crate. Cargo ran as part of the tdd-check HEAD run (exit 0). |

## Lenses

- **security.**
  - The rule fails closed everywhere except the unreachable R1-01.
  - No absolute path leaves the temporary result file. The runner nulls outside paths, `compileRed` prints outside paths as `null`, and `tdd-check.json` holds relative data only.
  - `story_cargo_members` runs `cargo metadata --no-deps --offline` in throwaway worktrees and removes them. Metadata builds nothing and runs no build script. The base, scaffold and HEAD runs already execute the commit's code, so it opens no new execution path.
  - `STORY_TEST_RESULT` is visible to the tests' own processes, but the runner writes the file last. A phase forging its own evidence is outside what this check defends against, since the tests are the phase's own code.
- **ci-perf.** `ci.yml` does not change. Each cargo run adds one `cargo metadata` call, and the second `cargo test` is a no-op build. `--no-fail-fast` costs time only when a binary fails. The two metadata worktrees in `tdd-check` are created only when cargo gave 2 on base. `test:story-flow` grows by 12 fixture runs (about 63 s here). The D13 list guard passes.
- **docs-hygiene.**
  - `docs/development-workflow.md` and the `tdd-check.sh` header describe D12's rule accurately (FR-014, U3).
  - The runner header documents the new result-file fields.
  - measurements.md records R-09 as T041 and T046 require.
  - The data-model gap is R1-02 and the version bump is R1-05.

## Earlier findings

None: this is round 1 of phase 4.
