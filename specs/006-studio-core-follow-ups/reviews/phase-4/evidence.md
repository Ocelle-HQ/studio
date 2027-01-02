# Phase 4 evidence: tests and packaging

Phase base: f22923a0. Operator decision D3 applies throughout: the claim code the tests use stays in
`tests/common/claims.rs` (the plain `pub mod claims;` of `tests/common/mod.rs`), changed in place and never deleted, and
the fake service example has its own byte-identical copy, `examples/support/claims.rs`. No test file `#[path]`-includes
a file that is missing on the base, and no existing test binary other than the shared `tests/common/` modules changed.

Scaffold commit: 9fda09c2 (`scaffold.sh 4` reported `recorded: true`, `tests_touched: false`). It adds only
`crates/studio-core/examples/support/claims.rs`: the code of `tests/common/claims.rs` unchanged, a module doc comment
written for both copies (it names no path containing `tests/`), and `check_claim_dir(path, euid)` and
`create_fresh(path)` with `unimplemented!("Studio #31: ...")` bodies. Nothing references the file, and
`examples/support/` has no `main.rs`, so cargo builds no new target.

Red commit: 73a50b5a (tests only; `red.sh 4 phase` reported `tests_only: true`, `red: true`, `recorded: true`, exit 1).
It adds `tests/test_dirs.rs` and `tests/packaging.rs`, and the stubs D3 places in the red commit, because `scaffold.sh`
refuses test files: `tests/common/claims.rs` gains the two claim stubs and is then byte-identical to the scaffold's copy,
and `tests/common/mod.rs` gains `scratch_name` and `check_fake_service` as `unimplemented!` stubs. `TempDir::new` and
`fake_service()` were not changed there. It also records `scaffold.sha`. In `red-phase.log` exactly the 17 new tests
fail, each because the behaviour is missing, none for a build or setup reason; the 285 existing tests pass:

- `test_dirs` (11 of 11): the nine `check_claim_dir` and `create_fresh` cases and the `scratch_name` case panic on
  their stubs (`not implemented: Studio #31: ...`; in the refusal cases the stub's message does not name the path).
  The `TempDir` case fails because today's name, `studio-core-dirs-<pid>-<n>`, has no random component of 16 hex
  digits.
- `packaging` (6 of 6): the manifest case finds one `[[bin]]` for `studio-fake-service`; the locator case gets
  `<target>/debug/studio-fake-service`, not `<target>/debug/examples/studio-fake-service`; the supervised run leaves
  `requests-0.log`; the three staleness cases panic on the `check_fake_service` stub.

Green commit: 1cab4f6f (T046 to T051), the tested candidate. After the red commit, `tests/test_dirs.rs` and
`tests/packaging.rs` did not change at all. `tests/common/` changed only by the stub bodies, the new `TempDir::new`
and the new `fake_service()` (`evidence-diffs.log`). No red assertion changed. `tests/readiness_race.rs` (T050) is new
in the green commit: FR-017 asks no failing-first test for FR-016.

| Check | Log | Result |
|---|---|---|
| `cargo fmt --all --check` | `evidence-fmt.log` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | `evidence-clippy.log` | exit 0, no warning |
| `cargo test --workspace --frozen` | `evidence-test.log` | exit 0: 305 passed, 0 failed, 1 ignored (the `host_process_for_the_parent_death_test` helper, ignored on the base too). That is the base's 285 plus the 20 new tests (11 + 6 + 3) |
| `npm run hygiene` | `evidence-hygiene.log` | exit 0, 0 findings, sync-check in sync |
| `pnpm lint` | `evidence-lint.log` | exit 0 |
| `cargo build -p studio-core --examples --frozen` | `evidence-examples.log` | exit 0 |
| `test_dirs`, 1 run (quickstart) | `evidence-test_dirs.log` | 11 passed |
| `packaging`, 1 run (quickstart) | `evidence-packaging.log` | 6 passed |
| `readiness_race`, 100 runs under load (quickstart loop) | `evidence-readiness_race.log` | 100 of 100 passed (3 tests each). Recorded in research.md R11 |
| quickstart § Packaging evidence, fresh `CARGO_TARGET_DIR` | `evidence-packaging-evidence.log` | the release build's executables are `studio-dashboard`, `studio-desktop` and `studio-stub`; no `studio-fake-service` and no file matching `*fake*` anywhere in `release/` (SC-005); `debug/examples` holds `studio-fake-service` after the examples build; `grep -rn "tests/" crates/studio-core/examples` has no match (FR-014) |
| two concurrent `cargo test -p studio-core --frozen` runs | `evidence-concurrent.log` | both exit 0, 240 passed each, sharing `<tmp>/studio-core-test-ports-<euid>` |
| `git diff 73a50b5a HEAD -- tests/test_dirs.rs tests/packaging.rs tests/common/` | `evidence-diffs.log` | only `tests/common/claims.rs` and `tests/common/mod.rs` changed (stub bodies, `TempDir::new`, `fake_service()`); the two test files are unchanged (analysis C2) |
| `cmp` of `tests/common/claims.rs` and `examples/support/claims.rs` at 73a50b5a and at HEAD | `evidence-diffs.log` | identical at both (D3) |
| `git diff --stat f22923a0 HEAD -- contracts/ crates/studio-core/src/` | `evidence-diffs.log` | only the moved `src/bin/studio-fake-service.rs`; no contract change and no library source change |

"Under load" means the full gate (`cargo test --workspace --frozen -q`) ran in a loop alongside the 100 runs, in the same
target directory. The loop was in its first iteration when the runs started. It completed 2 iterations with no failure
and was stopped after the runs. FR-015 has a test: `packaging` asserts that a supervised run leaves `requests.log`
(which the tests read) and no `requests-*.log`.

Notes for the review:

- **The pid check of the scratch names (T044).** `test_dirs` checks that the process id does not occur in a scratch
  name outside its random component, and that the random component is not the pid. It does not search the random
  component itself for the pid. Sixteen random hex digits contain a short decimal pid by chance often enough (about 6%
  for a two-digit pid, which a container can have) that a plain `name.contains(pid)` would fail at random. Today's
  `<label>-<pid>-<counter>` name is still refused, by both checks: it has no 16-hex-digit component, and its pid is
  outside one. The comment on `assert_unpredictable` in `test_dirs.rs` gives the reason too.
- **Case (c) of `readiness_race`.** The test's server waits with `wait_gone` (`/proc/<pid>/stat` shows `Z`, or
  `/proc/<pid>` is gone) before it binds the picked port. An extra `gone(pid)` assertion straight after `wait_gone`
  failed in an early local run and was dropped before the green commit. A process the supervisor is reaping can show
  state `X` for a moment, and `gone` reads `X` as alive. The server answers the matching contract (a control check at
  the end gets `CheckOutcome::Match`). The supervisor checks `try_wait` after every match, so the outcome is the exit
  on every attempt: `service exited: exit status: 1`.
- **Mode 0700** is asserted for directories made through `DirBuilder::mode(0o700)`, so a umask that strips owner bits
  would fail the checks. No common umask does that.
- The routing record `route.json` lists six paths. The tasks also name `crates/studio-core/Cargo.toml`,
  `crates/studio-core/examples/support/claims.rs`, `crates/studio-core/tests/common/claims.rs` and the moved
  `src/bin/studio-fake-service.rs`, all in the Rust host stack; the implement role's scope check allows them.

`tdd-check.sh 4` runs last, after the evidence and tick commits. Its outputs are not part of these commits.
