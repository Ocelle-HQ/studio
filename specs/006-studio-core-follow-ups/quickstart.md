# Quickstart: validating the studio-core follow-ups

Prerequisites: the crate rename (`specs/005-rust-crate-rename`) and op 004 are on `main`; Rust toolchain from
`rust-toolchain.toml`; Linux for the ownership-scan and readiness-race tests.

## Whole gate

```sh
cargo fmt --all --check
cargo clippy --workspace --all-targets --frozen -- -D warnings
cargo test --workspace --frozen
```

Expected: all pass; the test count is the base count plus the new tests, none ignored.

## Per requirement

| Run | Expected |
|---|---|
| `cargo test -p studio-core --test routes_classify` | every table route, the stream, and each edge-case shape of the spec give the listed result; every target `ReadRequest::target` builds and `forward` accepts classifies as its operation (FR-001, SPEC-3-01) |
| `for i in $(seq 100); do cargo test -q -p studio-core --test panic_status || echo FAIL; done` | no FAIL; terminal state within 1 s (SC-002) |
| `cargo test -p studio-core --test pin_unreadable` | facade and supervisor both report `PinUnreadable` (FR-002/003/010) |
| `cargo test -p studio-core --test stream_generation` | live and ended streams report their generation; differs after a restart (FR-004) |
| `cargo test -p studio-core --test endpoint_port_zero` | `loopback(0)` is `Err(ZeroPort)` (FR-011) |
| 100× `--test retry_drain` | exactly one discovery per double retry; a retry after observed `Stopped` honoured (SC-006) |
| `--test parse_bound` | 4 MiB of `[` fails within budget + 100 ms; `{`/`[`-led documents not tried as YAML (SC-003) |
| `--test owner_scan_blocking` | timer lateness ≤ 50 ms while a 300 ms probe runs (SC-004) |
| `--test spawn_transient` | one `ETXTBSY` then success → ready; persistent `ETXTBSY` → cannot execute after 2 attempts (FR-009) |
| `--test test_dirs` | existing / symlinked / foreign claim directory refused with its path named (FR-012) |
| 100× `--test readiness_race` | no failure (SC-008) |

## Packaging evidence (FR-013 to FR-015)

```sh
cargo build --release --workspace
ls target/release            # no studio-fake-service (SC-005)
cargo build -p studio-core --examples
ls target/debug/examples     # studio-fake-service present
grep -rn "tests/" crates/studio-core/examples   # no match (FR-014)
```

Record the outputs, redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`, in the phase 4 evidence.
