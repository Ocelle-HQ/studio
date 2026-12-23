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
