---
phase: 4
round: 3
reviewer: reviewer-renata
verdict: approved
base: f22923a036f44dd20b7cad41740f68922dadda10
head: eeee2a66b50b288f095d438df0c99fbba658e3dd
tdd_check: pass
lenses: [rust-host, docs-hygiene]
---

# Phase 4 review, round 3

This round reviews the fix round that followed the operator round (`round-2.md`, phase 4 OP-01 and OP-02). The change
under review is `git diff f22923a0..eeee2a66`. The fix-round commits are red 22c6fc8a, locator dd52c29a, README
82336def, R11 row 7299f8e5, fix note 059e23fc, tick f1aaa765 and check outputs eeee2a66. The plan tool
(`review-plan.mjs phase 4`) gives the lenses `rust-host` and `docs-hygiene`; it drops area `ci-perf`.
`architecture-check.sh required` prints `{"applicable":false}`, so this round binds no Architect Andy receipt.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| N-01 | note | test-quality | rust-host | crates/studio-core/tests/common/mod.rs:150-196; crates/studio-core/tests/packaging.rs:295-354 | The plan's dep-info reading rules include a trailing `\` continuation, several rule lines and a line-ending `:`. The parser implements all three (lines 157 and 173), but no automated test exercises them: every synthetic dep-info file in `packaging.rs` is one rule line, and the comment-only case reaches the "no inputs" refusal through the `#` skip. T045-R2 did not ask for these cases, and cargo itself writes one line. The reviewer's probe exercised the continuation and the line-ending `:` end to end against real cargo (see Checks run, probe steps 5 and 6), and both behaved as the plan says. | None for this phase. A later change could add one case for a continued line and one for two rule lines, without weakening anything. |

## Contract fidelity

- **Phase 4 OP-01, option A** (plan.md § Phase 4 operator decisions OP-01 and OP-02; tasks T048-R2):
  - `check_fake_service(fake: &Path) -> Result<(), String>` (`tests/common/mod.rs:90`) reads `fake.with_extension("d")`.
  - It refuses in the plan's order, and each refusal names its path and `REMEDY`:
    1. a missing fake (the `metadata` of the fake);
    2. a missing dep-info file ("is stale: its dep-info file … cannot be opened");
    3. a dep-info file it cannot read: not UTF-8, or `dep_info_inputs` empty;
    4. a fake older than any listed input, or a listed input whose time cannot be read, which counts as newer (`Err(e)` arm).
  - `dep_info_inputs` (line 150) reads the file as the plan says:
    - it skips a `#` line unless the line continues another;
    - it strips a trailing `\` and joins the next line;
    - it splits the target at the first `: `. A line with no `: ` (including a line-ending `:`) gives no inputs, which is the plan's result for that case;
    - it splits inputs at unescaped spaces, unescapes `\ ` and counts every logical line.
  - `fake_service()` (line 62) no longer reads `CARGO_MANIFEST_DIR`, and `newest_file` is gone. The doc comments state the rule, the `Cargo.toml`/`Cargo.lock` limit and the `build.dep-info-basedir` limit, and no sentence states the old `src/`/`examples/` rule.
  - In `packaging.rs`, only the `Layout::check` call line changed after the red commit: `git diff 22c6fc8a..HEAD -- crates/studio-core/tests/packaging.rs` is that one line. The file and the locator use `std` only.
- **Remedy soundness, on the implementation, not the tests.** Cargo's freshness check compares an input's mtime with the build-start time it records for the unit. The uplifted fake is linked after that start. So an input newer than the fake is also newer than the build start, and cargo rebuilds and relinks. Every "older than" refusal is therefore cleared by the examples build. The examples build also rewrites a missing or differing dep-info file. The reviewer's probe confirmed both against real cargo.
- **R1-01 and N-02** are resolved by construction:
  - The real dep-info file lists exactly the 17 files under `src/`, `examples/studio-fake-service/main.rs`, `examples/support/claims.rs`, the two contract fixtures and `crates/studio-stub/src/lib.rs`.
  - It does not list `examples/leftover_parse.rs`, `Cargo.toml`, `Cargo.lock`, `tests/` or a non-source file under `src/`.
- **Phase 4 OP-02** (T051-R2):
  - The README's leftover-parse limit (`README.md:115-118`) gives 6.33 s on one machine, with a range by machine of about 5.8 to 6.8 s.
  - After the about 0.5 GB alias figure, it says admitted alias-free 4 MiB documents peak at about 0.9 GB (833 to 965 MB measured), so the alias caps do not set the worst-case memory.
  - research.md R11 gives the same figures with their sources (phase 3 round 3, R3-01 and R3-02). No other figure changed.
- **README "Testing"** (`README.md:125-142`) matches the behaviour:
  - "`cargo test --workspace` needs nothing more" is now true: the full suite passed after the R1-01 edits in the probe.
  - The filtered-runs bullet names the dep-info path, the three refusals, the unlisted files and the "clears it whenever the examples build succeeds" qualifier.
  - The known-limits bullet keeps `Cargo.toml`/`Cargo.lock` and adds the basedir limit.
- **data-model.md, research.md R10 and quickstart.md** were updated consistently by the planner. The plan records the old test name `a_fake_older_than_a_file_under_src_or_examples_is_refused` (analysis I30). Its cases change only listed files and still hold.
- **Scope.** Since ba4268d2, `crates/` changed only in `README.md`, `tests/common/mod.rs` and `tests/packaging.rs`. Library code, `contracts/` and the manifests are unchanged. `tests/common/claims.rs` is unchanged in the fix round.
- The round 1 contract-fidelity points on FR-012 to FR-016 still hold: the fix touches none of that code.

## Test quality

- **Red commit 22c6fc8a** changes only `tests/packaging.rs`. `red-fix-2.log`, and the regenerated `check-red-fix-2.log`, show exactly the three new functions failing. Each fails for the missing behaviour:
  - `a_file_the_dep_info_does_not_list_never_makes_the_fake_stale` fails on `assert_eq!`, because the old rule refused `examples/leftover_parse.rs`;
  - the two others fail on `expect_err("the fake is refused")`, because the old rule accepted. Every other test passes (6 of 9 in `packaging`, all other binaries ok).
  - There is no build error, abort or signal.
- **No loosening after red.** Since 22c6fc8a, `tests/` changed only in `tests/common/mod.rs` (the implementation) and the one `Layout::check` call line. The three existing staleness functions are unchanged. The `SOURCES` layout gained `src/notes/README.txt`, and the dep-info file the layout writes lists exactly the files the old tests change.
- **Each new function** starts with a positive control (a fresh fake is accepted) and asserts through `assert_refused`, which requires both the path and `REMEDY` in the message (`packaging.rs:254`). The cases cover:
  - the unlisted files `leftover_parse.rs`, `src/notes/README.txt` and `Cargo.toml`;
  - each outside input in turn, including a path with a space (`with space.json`, written `\ ` in the dep-info file and expected unescaped in the message);
  - a listed file that does not exist;
  - a missing, empty, comment-only and non-UTF-8 dep-info file.
- No case relies on permissions or puts a directory at the dep-info path (analysis U20). There is no `#[ignore]`, conditional assertion or swallowed error.
- The parser branches no test covers are N-01.
- **OP-02** is docs only and needs no red test, as the fix note says.

## Checks run

All checks ran on candidate eeee2a66b50b288f095d438df0c99fbba658e3dd. Each used a fresh `CARGO_TARGET_DIR` under the session scratch directory, and every one was deleted afterwards. The tree was clean before the run.

| Command | Result |
|---|---|
| `cargo fmt --all --check` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | exit 0 |
| `cargo test --workspace --frozen` | exit 0. 39 test binaries ok: 308 passed, 0 failed, 1 ignored. That is round 1's 305 plus the 3 new tests; the ignored test is the existing helper, ignored on the base too |
| `npm run hygiene` | exit 0. sync-check in sync, 0 findings |
| `.specify/extensions/story/scripts/tdd-check.sh 4` (fresh `STORY_CARGO_TARGET_DIR`) | `pass`, head eeee2a66. Red `phase` 73a50b5a exit 1; red `fix-2` 22c6fc8a exit 1; base exit 1, counted, reason null (no build error); scaffold exit 1; head exit 0; no problems. This regenerated `tdd-check.json` and the five `check-*.log` files, which carry no absolute path. The committed `tdd-check.json` had been bound to f1aaa765; the only difference is the check-output commit |
| Staleness probe, disposable worktree of eeee2a66 (edits never committed, worktree and target removed) | First, a full `cargo test -p studio-core` passed, and the real dep-info file was inspected (contents listed under Contract fidelity). Then: (1) a comment line appended to `examples/leftover_parse.rs`: the examples build left the fake's mtime unchanged and `packaging` passed. (2) a new `src/notes/README.txt`: same result. (3) a comment line appended to `crates/studio-stub/src/lib.rs`: `packaging` was refused (101); after the examples build the fake was relinked and `packaging` passed. (4) `touch` on the openapi fixture: refused; a `cargo clippy --all-targets` in between did not hide the stale fake (still 101); after the examples build, passed. (5) the dep-info file rewritten by hand as a `\`-continued rule line: accepted; after `touch` on the last input, which sits on the continued line, refused; after the examples build, passed. (6) a dep-info file holding only `<fake>:`: refused; the examples build rewrote it and `packaging` passed. (7) `touch Cargo.lock`: accepted (the known limit). (8) a full `cargo test -p studio-core` after all of these edits: exit 0. A sample refusal message named `…/contracts/fixtures/mission-status.routes.json` and "run `cargo build -p studio-core --examples` at this revision first". Every refusal was cleared by the examples build |
| `readiness_race`, 100 runs of the candidate's test binary with a `cargo test -p studio-core` loop alongside (4 CPUs) | 100 of 100 passed. Run time 0.37 / 0.38 / 0.45 s (min / median / max); the load loop completed 2 iterations. This confirms R11's 100 of 100 at 82336def; the code is unchanged since then |
| `pnpm lint` | not run by the reviewer: no frontend file changed in this phase |
| two concurrent `cargo test -p studio-core` runs | not run as a separate check. The `readiness_race` loop above ran concurrently with full `cargo test -p studio-core` runs without failure. The implementer's `evidence-concurrent.log` (1cab4f6f) covers the claim directory, whose code did not change in the fix round |

## Earlier findings

| Round | ID | Status | Evidence |
|---|---|---|---|
| 2 | OP-01 | resolved | Option A is implemented as the plan defines it (Contract fidelity). The red test `fix-2` 22c6fc8a is recorded in `red-commits` and fails for the right reason. tdd-check `pass` at eeee2a66. The reviewer's probe shows R1-01's reproduction now passing, N-02's inputs compared, and every refusal cleared by `cargo build -p studio-core --examples` |
| 2 | OP-02 | resolved | README `115-118` and research.md R11 give 6.33 s on one machine with a range of about 5.8 to 6.8 s, and a peak of about 0.9 GB (833 to 965 MB) for admitted alias-free 4 MiB documents. Docs only, so no red test is due |
| 1 | R1-01 | resolved through OP-01 | A comment in `examples/leftover_parse.rs` or a new `src/notes/README.txt` no longer refuses the fake, in the filtered or the full run (probe steps 1, 2 and 8). README lines 125 and 134 are corrected |
| 1 | N-02 | resolved through OP-01 | The contract fixtures and `crates/studio-stub/src/lib.rs` are in the real dep-info file and are compared (probe steps 3 and 4; the test `a_fake_older_than_an_input_outside_the_crate_is_refused`) |
