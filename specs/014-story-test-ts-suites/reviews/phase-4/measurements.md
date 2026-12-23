# Phase 4 measurements (plan D12, R-09)

Environment: 4 vCPU cloud container as `root`, cargo 1.98.1 (797e8a9bc 2026-08-05), rustc 1.98.1, Node 22.23.5,
branch `claude/tooling-story-test-suites`. Probes ran in a scratch workspace outside the repository with its own
target directory; paths below are shown relative to that workspace or as `<tmp>`.

## R-09

### `required-features` and `CARGO_BIN_EXE_<name>` (T041)

Probe: a workspace member `fx` with

```toml
[features]
extra = []

[[bin]]
name = "fxreq"
path = "src/bin/fxreq.rs"
required-features = ["extra"]
```

and an integration test `crates/fx/tests/b.rs` that reads `env!("CARGO_BIN_EXE_fxreq")`, built with
`cargo test --workspace --locked --offline --no-run --message-format=json` (no `--features`).

Result: the build reports no error for `b.rs`. Cargo defines `CARGO_BIN_EXE_fxreq` although it does not build the
binary: the test prints `<tmp>/target/debug/fxreq`, and that file does not exist (`fxreq` is absent from
`target/debug/`). An `env!("CARGO_BIN_EXE_fxnew")` for a binary that no target defines fails as expected, with the
codeless error `environment variable `CARGO_BIN_EXE_fxnew` not defined at compile time` and its primary span in the
test file.

Consequence (as T041 and plan D12 provide): no fixture can produce the `CARGO_BIN_EXE_<name>` error for a binary that
exists on base, so the refused case "binary present on base" is proved by the pure `compileRed` tests in
`tooling/speckit/test/story-suites.test.mjs` alone (`CARGO_BIN_EXE_<name> for a binary present on base (not added) is
refused`, and the variants for a binary missing at HEAD and one added to another package). The fixture-crate file
`tooling/speckit/test/story-test-fixtures.test.mjs` says so where the D12 fixtures start.

Other observations from the same probe, used by the runner's parser:

- `compiler-message` records carry `target.src_path` as an absolute path and `message.spans[].file_name` relative to
  the workspace root (for example `crates/fx/tests/a.rs`); `package_id` has the form
  `path+file://<tmp>/crates/fx#0.1.0`.
- rustc 1.98 emits no "aborting due to ..." error record; the closing record per target is a `failure-note`
  ("For more information about this error, try `rustc --explain E0425`."), which is no error.
- The `Running <src> (<executable>)` lines of the test run print `<src>` relative to the package directory
  (`tests/a.rs`, `unittests src/lib.rs`) and the executable either relative to the working directory (the probe:
  `../target/debug/deps/a-<hash>`) or absolute (a flow worktree with the main checkout's target directory), while
  the build's `compiler-artifact` records carry it absolute; the runner therefore matches the executable's file name
  (`<target>-<hash>`) against the `executable` of the build's `compiler-artifact` records.

### Attribution against cargo's "targets failed" summary (T046)

Probe: the same scratch workspace (members `fx` and `fz`) run through the phase-4 runner
(`STORY_TEST_ONLY=cargo`, `STORY_TEST_RESULT` set, its own `STORY_CARGO_TARGET_DIR`), with three test targets
(`crates/fx/tests/a.rs` failing, `crates/fx/tests/b.rs` passing, `crates/fz/tests/flaky.rs` failing).

```text
error: 2 targets failed:
    `-p fx --test a`
    `-p fz --test flaky`
story-test: cargo: failed test binary crates/fx/tests/a.rs (fx)
story-test: cargo: failed test binary crates/fz/tests/flaky.rs (fz)
story-test: cargo: assertion failures
story-test: cargo: exit 1
```

Result file: `test_targets` lists the three test targets, `failed_binaries` is
`[{"package":"fx","src":"crates/fx/tests/a.rs"},{"package":"fz","src":"crates/fz/tests/flaky.rs"}]`: under
`--no-fail-fast` every failing test binary is attributed, and the attribution agrees with cargo's summary.

Second probe, adding a failing inline unit test in `crates/fz/src/lib.rs` and a failing doc-test in
`crates/fx/src/lib.rs`:

```text
error: 4 targets failed:
    `-p fx --test a`
    `-p fz --lib`
    `-p fz --test flaky`
    `-p fx --doc`
```

`failed_binaries` stays the two `--test` targets. The `--lib` unit-test binary (`target.kind` lib, as #62's
kitty-core supervisor test) and the doc-test add no entry, as D12 defines `test_targets[]` (`target.kind` test) and
the doc-test case; the suite exit stays 1, and such a failure never satisfies FR-016's condition 3.

## Red evidence (T042)

`red.sh 4 phase` on the red commit `30b2ad9` recorded exit 1 (`tests_only` true, `red-phase.log`). The selection was
all four suites (the red commit changes `tooling/speckit/test/**`, a shared input): contract 0, cargo 0 (no #62
failure in that run), mission-shell 0, node 1. The node suite's four changed files each gave exit 1 on assertions:
`story-suites.test.mjs` (49 cases: "exports no compileRed" / "exports no countBase"), `story-test-exit.test.mjs`
(16 cases: the runner made no `--no-run --message-format=json` build, no `--no-fail-fast` run and recorded no
`test_targets`, `failed_binaries`, `build_errors`, `unattributed` or `orphan_tests`), `story-test-fixtures.test.mjs`
(12 cases: `tdd-check.json` has no `final_tests_on_base_counted`; the three amendment-5 fixtures also show the raw base
exit 0 for an overlaid test of a crate no workspace member holds), `tdd-check.test.mjs` (9 D12 cases: no
`final_tests_on_base_counted` or `final_tests_on_base_reason`, and the nested run of `story-test-exit.test.mjs`
failing for the same reason).
