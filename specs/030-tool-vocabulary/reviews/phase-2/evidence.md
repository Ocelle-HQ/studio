# Phase 2 evidence: Rust vocabulary in `studio_core::settings`

Paths are repository-relative. Command output is quoted after `tooling/speckit/bin/redact-sandbox-paths.sh`.

- Base: `df372862` (`base.sha`).
- Scaffold: `d6da93a9` `chore(030-tool-vocabulary): phase 2 scaffold`, recorded by `scaffold.sh 2`. It adds the
  `studio_core::settings` modules with their public types and signatures; every function body is `unimplemented!`.
  It changes no test file.
- Red: `2452c4e6` `test(settings): red parity and health tests`, recorded by `red.sh 2 phase` (`tests_only: true`,
  `red: true`, exit 1; `red-phase.log`). All 16 new tests fail, and each fails by reaching an `unimplemented!` scaffold
  body (`settings/health.rs`, `settings/capabilities.rs`, `settings/tools.rs`), so the behaviour is missing. None
  fails on syntax, an import or setup. Every test target that existed before passes in the same run.
- Tested candidate: `e03a17c4` `feat(030-tool-vocabulary): phase 2 — Rust vocabulary in studio_core::settings`, run
  with a clean working tree.

## Operator decisions applied

- **ARCH-009.** `contracts/studio/settings/README.md` is the authority. Where it differs from `data-model.md`, the
  implementation follows the README and its fixtures.
- **Operator-stated rule U2 (2026-12-30).** `PreferencesSnapshot.project.projectId` must be a non-empty string. If
  it is missing, the error is `invalid-value` at `/project`. If it is not a string or is empty, the error is
  `invalid-value` at `/project/projectId`. `decode_snapshot` enforces the rule (`prefs.rs`, `decode_project`), and
  the fixtures `snapshot-project-empty-id` and `snapshot-project-missing-id` pin it. Both pass.

## T017: checks on `e03a17c4`

| Command | Result |
|---|---|
| `cargo test -p studio-core --test settings_parity` | 7 passed, exit 0 |
| `cargo test -p studio-core --test settings_health` | 9 passed, exit 0 |
| `cargo fmt --all --check` | no output, exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | no warning, exit 0 |
| `cargo test -p studio-core` | every target ok, exit 0 |
| `cargo test --workspace --frozen` (what CI runs) | every target ok, exit 0 |

`settings_parity` and `settings_health`:

```
test absolute_location_syntax ... ok
test control_renamed_key_is_unknown_field_at_its_pointer ... ok
test control_changed_value_names_the_file_and_the_pointer ... ok
test fixture_set_holds_the_minimum_list_and_every_availability ... ok
test dashboard_fixtures_carry_no_paths_or_mutations ... ok
test harness_accepts_a_conforming_fixture_and_rejects_each_broken_rule ... ok
test every_fixture_matches_its_expectation ... ok
test result: ok. 7 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.02s
test ready_without_a_reason_is_available_with_no_reason ... ok
test every_combination_of_todays_variants_maps_as_the_table_says ... ok
test contract_mismatch_is_incompatible_contract_mismatch_in_any_state ... ok
test service_missing_cannot_execute_is_unavailable_cannot_execute_in_any_state ... ok
test generation_attempt_and_initial_start_do_not_change_the_mapping ... ok
test service_missing_crashing_is_unavailable_crashing_in_any_state ... ok
test starting_crashed_and_backoff_without_a_reason_are_pending ... ok
test service_missing_not_found_is_unavailable_not_found_in_any_state ... ok
test stopped_without_a_reason_is_untested ... ok
test result: ok. 9 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
exit=0
```

`cargo fmt --all --check`:

```
exit=0
```

`cargo clippy --workspace --all-targets --frozen -- -D warnings` (tail):

```
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 1.52s
exit=0
```

`cargo test -p studio-core` (each target's summary, in run order):

```
     Running unittests src/lib.rs
test result: ok. 62 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 4.11s
     Running tests/config_defaults.rs
test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.03s
     Running tests/contract_check.rs
test result: ok. 10 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 1.21s
     Running tests/discovery.rs
test result: ok. 19 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.03s
     Running tests/host_exit.rs
test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.17s
     Running tests/latency.rs
test result: ok. 0 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 0.00s
     Running tests/panic_isolation.rs
test result: ok. 3 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
     Running tests/panic_probe.rs
test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.09s
     Running tests/reads.rs
test result: ok. 14 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 2.17s
     Running tests/settings_health.rs
test result: ok. 9 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
     Running tests/settings_parity.rs
test result: ok. 7 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s
     Running tests/status_mapping.rs
test result: ok. 15 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.61s
     Running tests/stream.rs
test result: ok. 23 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.86s
     Running tests/supervision.rs
test result: ok. 28 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 2.04s
     Running tests/workspace.rs
test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s
test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
exit=0
```

## T017: SC-005 (quickstart § 5) and the D5 static check

The SC-005 `grep` over the two test files prints nothing (grep exit 1 means no match):

```
$ grep -nE 'std::process|Command::new|std::net|TcpStream|UdpSocket|home_dir|temp_dir' \
    crates/studio-core/tests/settings_parity.rs crates/studio-core/tests/settings_health.rs
exit=1
```

Every file read in those tests resolves from `CARGO_MANIFEST_DIR`. `settings_health.rs` reads no file. In
`settings_parity.rs`, the only reads are `fs::read_dir` and `fs::read_to_string`, on `fixtures_dir()`, which is
`CARGO_MANIFEST_DIR/../../contracts/studio/settings/fixtures`:

```
crates/studio-core/tests/settings_parity.rs:3://! It walks `contracts/studio/settings/fixtures/` (found from `CARGO_MANIFEST_DIR`), rejects any fixture that breaks
crates/studio-core/tests/settings_parity.rs:20:use studio_core::settings::prefs::{decode_snapshot, validate_patch};
crates/studio-core/tests/settings_parity.rs:161:    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../contracts/studio/settings/fixtures")
crates/studio-core/tests/settings_parity.rs:206:        fs::read_dir(&dir).unwrap_or_else(|e| panic!("cannot list {}: {e}", dir.display()));
crates/studio-core/tests/settings_parity.rs:221:            let text = fs::read_to_string(dir.join(&file))
```

The offline run passes:

```
$ CARGO_NET_OFFLINE=true cargo test -p studio-core --offline --test settings_parity --test settings_health
test result: ok. 9 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
test result: ok. 7 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s
exit=0
```

`command -v git spec-kitty mission-status specify` only shows which tools this machine has. Only `git` is present,
and no test starts any of them:

```
/usr/bin/git
exit=0
```

The D5 check over the module (`studio-core` depends on `tokio` with the `process` feature, so no gate enforces this)
prints nothing:

```
$ grep -rnE 'std::process|std::fs|std::net|tokio|hyper' crates/studio-core/src/settings/
exit=1
```

`health.rs` imports only the `CoreStatus`, `DegradedReason`, `SupervisionState` and `MissingReason` types. The phase
does not change `status.rs` or `discovery.rs`.

## Fixtures

No fixture was changed. The harness enumerates 125 fixtures. The minimum list pinned in `settings_parity.rs` holds
the 125 stems of the published set; phase 1 evidence records that every fixture is in the README's minimum list. All
125 pass.

## Interpretations where the README leaves a choice (for phase 3 parity)

No fixture pins these. The TypeScript side should make the same choices:

1. Patch ownership by pattern: `tools.<any>.customLocation`, where `<any>` is any non-empty text between `tools.` and
   `.customLocation`, dots included. Such a path is device-owned. Its tool part is checked in the `unknown-tool`
   step. `tools..customLocation` is `unknown-field`.
2. A `dashboard.widgets` value in a patch is decoded in the `invalid-value` step with the widget decoder. That
   decoder reports an unknown key inside a widget object as `unknown-field`, at
   `/set/dashboard.widgets/<i>/<key>`.
3. Snapshot `device.tools`: an unknown tool id is `unknown-tool` at the smallest such key by code point. The known
   tool entries are then decoded in tool-table order (`git`, `spec-kitty`, `mission-status`, `specify`).
4. Times are checked by shape only: `YYYY-MM-DDTHH:MM:SS`, then optional `.` with one or more digits, then `Z`, with
   upper-case `T` and `Z`. No range check is made.
5. `validate_result` answers `malformed-answer` for a `testTool` answer when `request` is absent or is not a
   `TestToolRequest`, because the identity rule cannot hold.

## Note on the local run

During the phase, one `cargo test --workspace` run in this checkout failed in `studio-stub`
(`the_default_fixtures_directory_is_the_studio_one_and_the_old_one_is_not_read`, with
`mission-status.routes.json: No such file`). The cause was a stale `studio-stub` binary in the shared target
directory. It was built from a temporary worktree that no longer exists, and that worktree's `CARGO_MANIFEST_DIR` is
compiled into `WORKSPACE_FIXTURES`. The test passes on `base.sha`. After `cargo clean -p studio-stub` it passes on
the candidate. The workspace run above was made after that.
