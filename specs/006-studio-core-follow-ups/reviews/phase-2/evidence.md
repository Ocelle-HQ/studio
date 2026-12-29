# Phase 2 evidence: remaining API

Scaffold commit: 40d783c1 (`scaffold.sh 2` reported `recorded: true`, `tests_touched: false`): `Digest::is_unavailable`
(`unimplemented!`), the unused variant `Actual::PinUnreadable { detail }`, `ChangeStream::endpoint` and
`ChangeStream::generation` (`unimplemented!`), and `ServiceEndpoint::loopback(u16) -> Result<ServiceEndpoint,
EndpointError>` returning `Ok` for every port, with `TryFrom<SocketAddr>` on a private infallible constructor. The
integration tests did not compile on the scaffold until T018, as tasks.md says.

Red commit: 8f8d1060 (tests only; `red.sh 2 phase` reported `tests_only: true`, `red: true`, `recorded: true`, exit 1).
It also holds T018: the ten `loopback` calls of the integration tests take the `Result` with `.expect(..)`, and no
assertion changed. The tenth caller is `tests/routes_classify.rs`, added in phase 1 after tasks.md listed the other
files. In `red-phase.log` all 9 new tests fail because the behaviour is missing, none for a build or setup reason:

- `pin_unreadable` (5 of 5): the facade publishes `Actual::Unparseable` and not `PinUnreadable` (two tests); the
  supervisor publishes `ServiceMissing(CannotExecute)` and not a contract mismatch (one test); and
  `not implemented: Digest::is_unavailable` (two tests).
- `stream_generation` (3 of 3): `not implemented: ChangeStream::endpoint`.
- `endpoint_port_zero` (1 of 1): `loopback(0)` is `Ok(ServiceEndpoint { port: 0, generation: 0 })`, not
  `Err(ZeroPort)`.

Every other test passed in the red run (256 passed, 1 ignored: the existing `host_process_for_the_parent_death_test`
helper, which its own test runs as a child process).

Tested candidate: 25c1cf45 (`feat(006-studio-core-follow-ups): phase 2 — Remaining API`). Each log below names it on
its first line.

| Check | Log | Result |
|---|---|---|
| `cargo fmt --all --check` | `evidence-fmt.log` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | `evidence-clippy.log` | exit 0, no warning |
| `cargo test --workspace --frozen` | `evidence-test.log` | exit 0: 265 passed, 0 failed, 1 ignored (256 at the phase base + 9 new) |
| `npm run hygiene` | `evidence-hygiene.log` | exit 0, 0 findings |
| `cargo build -p studio-core --examples --frozen` | `evidence-examples.log` | exit 0 (the crate has no example yet; the fake service moves to one in phase 4) |
| `pin_unreadable`, 1 run (quickstart loop) | `evidence-pin_unreadable.log` | 5 passed |
| `stream_generation`, 1 run (quickstart loop) | `evidence-stream_generation.log` | 3 passed |
| `endpoint_port_zero`, 1 run (quickstart loop) | `evidence-endpoint_port_zero.log` | 1 passed |
| `grep -rn "::loopback(" crates/ apps/` | `evidence-loopback-grep.log` | 14 calls, all in `crates/studio-core`. Each takes the `Result` (`.expect`) or asserts on it; none is in `apps/` or `crates/studio-stub` |
| `git diff --stat a8ab7d7d -- contracts/` | `evidence-contracts-diff.log` | empty: no contract change |

Notes for review:

- **The live stream is generation 0.** The fake service serves only the contract document and answers 404 on the
  stream route. So a stream opened through `Core` at generation N ends at once with its only item, which is the
  "never connected" case of US4 scenario 1, and scenario 2 is checked through it (generations 1 and 2). The live
  stream case runs against the in-process stub through `ServiceEndpoint::loopback`, which is generation 0, the only
  generation the public API gives outside the supervisor.
- **US3 scenario 3 is checked at `check_contract`.** No fake-service mode serves an unparseable document, so the
  readable-pin and unparseable-served-contract case runs against the stub with `ContractClient::check_contract`.
  That is the outcome the supervisor publishes as is.
- **Phase 3 has one more `SupervisorConfig` literal to edit.** `tests/pin_unreadable.rs` builds a `SupervisorConfig`
  literal for `spawn_supervisor`, like `tests/panic_status.rs` from phase 1. When phase 3 adds the hidden `hooks`
  field, both get `hooks: SupervisorHooks::default()` as the same mechanical edit. data-model.md names only the
  literals in `src/facade.rs` and `tests/supervision.rs`.
- The story tooling's builds (`red.sh`, `tdd-check.sh`) use their own target directory. When they shared one with
  the worktree, `red.sh` left a `studio-stub` binary built from its temporary worktree, which had been deleted by
  then. Cargo kept that binary as fresh, so `binary.rs` failed in the worktree until it was rebuilt. This is a
  tooling hazard, not a change of this phase.

`tdd-check.sh 2` runs last, on the final head, after this commit.
