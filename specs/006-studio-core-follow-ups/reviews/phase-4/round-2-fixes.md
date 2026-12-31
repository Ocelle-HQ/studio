# Phase 4, review round 2: fixes

Review: `round-2.md` (operator round, changes_requested), on round 1's R1-01 and N-02 (`round-1.md`). Operator
decisions: plan.md § Phase 4 operator decisions OP-01 and OP-02 (phase 4 OP-01 option A; phase 4 OP-02, the phase 3
docs ride-along), with the planner's settled points 1 to 4. Tasks: tasks.md phase 4 § Review round 2 fixes, T045-R2,
T048-R2, T051-R2, T052-R2, T053-R2.

Red commit: 22c6fc8a (`fix-2` in `red-commits`, `red-fix-2.log`: exactly the three new functions fail, each on
`expect_err` or `assert_eq!`; every other test passes). Implementation: dd52c29a (the dep-info locator in
`tests/common/mod.rs`, the one `Layout::check` call line in `tests/packaging.rs`), 82336def (crate README), 7299f8e5
(research.md R11 readiness-race row, `evidence-round-2-readiness_race.log`). Tested candidate: 7299f8e5.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed: option A, the locator compares the fake with the dep-info file cargo writes beside it (R1-01 and N-02 with it) | `a_file_the_dep_info_does_not_list_never_makes_the_fake_stale`, `a_fake_older_than_an_input_outside_the_crate_is_refused`, `a_missing_or_unreadable_dep_info_is_refused_with_the_build_command` (22c6fc8a; each failed on an assertion, see `red-fix-2.log`) | `crates/studio-core/tests/common/mod.rs` (`fake_service`, `check_fake_service`, `dep_info_inputs`; `newest_file` removed); `crates/studio-core/tests/packaging.rs` (the scratch layout and the three cases in the red commit, the `Layout::check` call after it); `crates/studio-core/README.md` "Testing" |
| OP-02 | fixed: docs only, no red test (no behaviour change) | none: docs | `crates/studio-core/README.md` "Known limits", leftover-parse entry (6.33 s on one machine, about 5.8 to 6.8 s by machine; about 0.9 GB, 833 to 965 MB, for admitted alias-free 4 MiB documents beside the about 0.5 GB of the largest admitted alias expansions); research.md R11 already carried the planner's wording and the README now gives the same figures |
| N-01 | note, no change | none | none |

## OP-01

`check_fake_service(fake: &Path) -> Result<(), String>` reads `fake.with_extension("d")` and refuses, in this order:
a missing fake, a missing dep-info file (stale), a dep-info file that cannot be read (not UTF-8, or no
`<target>: <inputs>` line with an input), and a fake older than any listed file, a listed file whose time cannot be
read counting as newer. Each message names its path and `cargo build -p studio-core --examples`. Reading follows the
plan: `#` lines skipped, a trailing `\` continues the line, the target ends at the first `: ` (a line-ending `:` gives
no inputs), inputs split at unescaped spaces, `\ ` unescaped, every rule line counted. `fake_service()` no longer reads
`CARGO_MANIFEST_DIR`. Both files use `std` only besides `claims`.

The staleness probe (`evidence-round-2-staleness-probe.log`, a disposable worktree of 7299f8e5 with a fresh target
directory, both removed afterwards): the full `cargo test -p studio-core` passed first; (a) a comment line in
`examples/leftover_parse.rs`, then a new `src/notes/README.txt`: the examples build left the fake as it was (mtime
unchanged), and the filtered `packaging` run and the full suite passed each time; (b) `touch
contracts/fixtures/mission-status.routes.json`: the filtered run was refused naming that file and the build command,
the examples build relinked the fake (mtime moved) and the run passed; (c) the dep-info file deleted, then emptied:
each filtered run was refused naming it and the build command, and the examples build rewrote it (head shown) and the
run passed. Every refusal the probe made was cleared by `cargo build -p studio-core --examples`.

The diffs (`evidence-round-2-diffs.log`): since the red commit, `tests/` changed only in `tests/common/mod.rs` and the
one `Layout::check` line of `tests/packaging.rs`; since the phase 4 base f22923a0, `tests/` lists only
`common/claims.rs`, `common/mod.rs` and the new `test_dirs.rs`, `packaging.rs` and `readiness_race.rs`.

The old test name `a_fake_older_than_a_file_under_src_or_examples_is_refused` stays, as the plan records (analysis
I30): its cases change only listed files and still hold.

## Evidence

`evidence-round-2-fmt.log`, `-clippy.log` (`-D warnings`), `-test.log` (`cargo test --workspace --frozen`, 39 test
binaries ok), `-hygiene.log` (`npm run hygiene`), `-lint.log` (`pnpm lint`), `-packaging.log` (examples build, then
one quickstart run of `packaging`, 9 passed), `-staleness-probe.log`, `-diffs.log`, `-readiness_race.log` (100 of
100 under load at 82336def, runs 0.37 to 0.48 s, the full gate looping alongside: 3 iterations, no failure). A first attempt ran the load
loop in the target directory `red.sh` had used, whose `studio-stub` was built in red.sh's since-removed temporary
checkout, so its compiled-in fixtures path no longer existed and `studio-stub`'s
`the_default_fixtures_directory_is_the_studio_one_and_the_old_one_is_not_read` failed there twice (readiness_race
itself passed 100 of 100); that run is not the recorded one, and the gate passes in a target directory built from this
worktree.
