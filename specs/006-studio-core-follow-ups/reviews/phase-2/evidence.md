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

Red commit 8f8d1060 made the existing callers `::loopback(..).expect("a non-zero port")`, which does not build on the
phase base (E0599), so `tdd-check.sh 2` reported `fail` (round 1, R1-01). The OP-01 fix commit a1b6ef7b (T018 fix
round, D1) does not rewrite the red commit: it changes the eight test files tasks.md names and nothing else. The ten
calls of the seven existing files become `ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], port)))
.expect("a non-zero port")` with their existing argument (`port`, `4173`, `4001`); `reads.rs` already imports
`std::net::SocketAddr`, the other six write the full path. `endpoint_port_zero.rs` line 8 asserts the same value
through `.err()`. It was not recorded with `red.sh`; `red-commits`, `scaffold.sha`, `base.sha` and every `src/` file
are unchanged (`git diff --stat 25c1cf45 HEAD -- crates/studio-core/src` is empty). The red-phase logs
(`red-phase.log`, `check-red-phase.log`) stay valid, since the red commit is unchanged.

Tested candidate: a1b6ef7b (`test(006-studio-core-follow-ups): phase 2 review round 2 — base-buildable loopback
callers (OP-01)`), whose `src/` is that of the green commit 25c1cf45. Each log below names it on its first line.

| Check | Log | Result |
|---|---|---|
| `cargo fmt --all --check` | `evidence-fmt.log` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | `evidence-clippy.log` | exit 0, no warning |
| `cargo test --workspace --frozen` | `evidence-test.log` | exit 0: 265 passed, 0 failed, 1 ignored (`latency`, ignored on the base too) |
| `npm run hygiene` | `evidence-hygiene.log` | exit 0, 0 findings, sync-check in sync |
| `cargo build -p studio-core --examples --frozen` | `evidence-examples.log` | exit 0 (the crate has no example yet; the fake service moves to one in phase 4) |
| `pin_unreadable`, 1 run (quickstart loop) | `evidence-pin_unreadable.log` | 5 passed |
| `stream_generation`, 1 run (quickstart loop) | `evidence-stream_generation.log` | 3 passed |
| `endpoint_port_zero`, 1 run (quickstart loop) | `evidence-endpoint_port_zero.log` | 1 passed |
| `grep -rn "::loopback(" crates/ apps/` | `evidence-loopback-grep.log` | 4 calls: `src/endpoint.rs`'s unit test, `endpoint_port_zero.rs` (2) and `stream_generation.rs` (1). Each takes the `Result`; no test binary that exists on the phase base calls `loopback`; none is in `apps/` or `crates/studio-stub` |
| `git diff --stat a8ab7d7d -- contracts/` | `evidence-contracts-diff.log` | empty: no contract change |

## Existing test binaries on the phase base (OP-01)

A throwaway worktree of the phase base a8ab7d7d, with its `crates/studio-core/tests/` replaced by that of a1b6ef7b,
with its own target directory. Each `tests/*.rs` that exists on the base was run with
`cargo test -p studio-core --frozen --test <name>`. Every one builds and passes there:

| Binary | Result on base + fix-commit tests |
|---|---|
| `config_defaults` | 2 passed |
| `contract_check` | 10 passed |
| `discovery` | 19 passed |
| `host_exit` | 1 passed |
| `latency` | 0 passed, 1 ignored (ignored on the base too) |
| `panic_isolation` | 3 passed |
| `panic_probe` | 1 passed |
| `panic_status` | 3 passed |
| `reads` | 14 passed |
| `routes_classify` | 8 passed |
| `status_mapping` | 15 passed |
| `stream` | 23 passed |
| `supervision` | 28 passed |
| `workspace` | 2 passed |

The three new binaries (`pin_unreadable`, `stream_generation`, `endpoint_port_zero`) are not part of this check;
`tdd-check.sh 2` builds them on the base (`check-final-tests-on-base.log`) and on the scaffold
(`check-final-tests-on-scaffold.log`).

## Tests changed after red

`git diff 8f8d1060..HEAD -- crates/studio-core/tests/` holds only the fix commit a1b6ef7b
(`git diff --stat 8f8d1060 a1b6ef7b~1 -- crates/studio-core/tests/` is empty): the T018 call-site changes and the D1
rewrite of `endpoint_port_zero.rs` line 8. No assertion changes what it checks, and no test is removed, skipped or
ignored. The `endpoint_port_zero.rs` hunk, which asserts the same value through `.err()` (rustfmt splits it over
four lines):

```diff
 fn loopback_refuses_port_zero_and_accepts_one_to_65535() {
-    assert_eq!(ServiceEndpoint::loopback(0), Err(EndpointError::ZeroPort));
+    assert_eq!(
+        ServiceEndpoint::loopback(0).err(),
+        Some(EndpointError::ZeroPort)
+    );
```

The whole diff:

```diff
diff --git a/crates/studio-core/tests/common/mod.rs b/crates/studio-core/tests/common/mod.rs
index 2b09af4f..99deb9ba 100644
--- a/crates/studio-core/tests/common/mod.rs
+++ b/crates/studio-core/tests/common/mod.rs
@@ -171,7 +171,8 @@ pub async fn stub(spec: StubSpec) -> RunningStub {
     });
     RunningStub {
         port,
-        endpoint: ServiceEndpoint::loopback(port).expect("a non-zero port"),
+        endpoint: ServiceEndpoint::try_from(std::net::SocketAddr::from(([127, 0, 0, 1], port)))
+            .expect("a non-zero port"),
         task,
     }
 }
@@ -351,7 +352,8 @@ pub async fn raw_fake(script: Vec<Step>) -> RawFake {
     });
     RawFake {
         port,
-        endpoint: ServiceEndpoint::loopback(port).expect("a non-zero port"),
+        endpoint: ServiceEndpoint::try_from(std::net::SocketAddr::from(([127, 0, 0, 1], port)))
+            .expect("a non-zero port"),
         log,
         task,
     }
diff --git a/crates/studio-core/tests/contract_check.rs b/crates/studio-core/tests/contract_check.rs
index 8880df8b..f305e85c 100644
--- a/crates/studio-core/tests/contract_check.rs
+++ b/crates/studio-core/tests/contract_check.rs
@@ -158,8 +158,13 @@ async fn transport_failures_are_reported() {
         let l = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
         l.local_addr().unwrap().port()
     };
-    let refused =
-        client(studio_core::endpoint::ServiceEndpoint::loopback(port).expect("a non-zero port"));
+    let refused = client(
+        studio_core::endpoint::ServiceEndpoint::try_from(std::net::SocketAddr::from((
+            [127, 0, 0, 1],
+            port,
+        )))
+        .expect("a non-zero port"),
+    );
     let m = mismatch(check(&refused, &ContractPin::embedded()).await);
     assert_eq!(
         m.actual,
diff --git a/crates/studio-core/tests/endpoint_port_zero.rs b/crates/studio-core/tests/endpoint_port_zero.rs
index 6133dbe8..1457ed2c 100644
--- a/crates/studio-core/tests/endpoint_port_zero.rs
+++ b/crates/studio-core/tests/endpoint_port_zero.rs
@@ -5,7 +5,10 @@ use studio_core::endpoint::{EndpointError, ServiceEndpoint};
 
 #[test]
 fn loopback_refuses_port_zero_and_accepts_one_to_65535() {
-    assert_eq!(ServiceEndpoint::loopback(0), Err(EndpointError::ZeroPort));
+    assert_eq!(
+        ServiceEndpoint::loopback(0).err(),
+        Some(EndpointError::ZeroPort)
+    );
 
     // The bounds of the accepted range, with what an accepted endpoint holds.
     for port in [1, 65535] {
diff --git a/crates/studio-core/tests/latency.rs b/crates/studio-core/tests/latency.rs
index f1e7f2c7..e696d925 100644
--- a/crates/studio-core/tests/latency.rs
+++ b/crates/studio-core/tests/latency.rs
@@ -66,7 +66,11 @@ async fn change_relay_latency() {
     }));
 
     let client = ContractClient::new(
-        studio_core::endpoint::ServiceEndpoint::loopback(port).expect("a non-zero port"),
+        studio_core::endpoint::ServiceEndpoint::try_from(std::net::SocketAddr::from((
+            [127, 0, 0, 1],
+            port,
+        )))
+        .expect("a non-zero port"),
         &test_timings(),
     );
     let scope = StreamScope::Mission {
diff --git a/crates/studio-core/tests/reads.rs b/crates/studio-core/tests/reads.rs
index 31168718..d5964ad2 100644
--- a/crates/studio-core/tests/reads.rs
+++ b/crates/studio-core/tests/reads.rs
@@ -484,7 +484,10 @@ async fn a_closed_port_is_connect_refused() {
     let port = probe.local_addr().unwrap().port();
     drop(probe);
     let outcome = read(
-        &client(ServiceEndpoint::loopback(port).expect("a non-zero port")),
+        &client(
+            ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], port)))
+                .expect("a non-zero port"),
+        ),
         project_request(),
     )
     .await;
@@ -665,7 +668,8 @@ async fn forward_refuses_traversal_separator_and_non_ascii_targets() {
 #[test]
 fn upstream_headers_are_exactly_host_and_accept() {
     let headers = upstream_request_headers(
-        &ServiceEndpoint::loopback(4173).expect("a non-zero port"),
+        &ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], 4173)))
+            .expect("a non-zero port"),
         HeaderValue::from_static("text/x"),
     );
     let names: BTreeSet<&str> = headers.keys().map(|k| k.as_str()).collect();
diff --git a/crates/studio-core/tests/routes_classify.rs b/crates/studio-core/tests/routes_classify.rs
index 7bfe9958..7392a89f 100644
--- a/crates/studio-core/tests/routes_classify.rs
+++ b/crates/studio-core/tests/routes_classify.rs
@@ -38,7 +38,8 @@ fn closed_endpoint() -> ServiceEndpoint {
     let listener = std::net::TcpListener::bind(("127.0.0.1", 0)).expect("bind a probe port");
     let port = listener.local_addr().expect("probe address").port();
     drop(listener);
-    ServiceEndpoint::loopback(port).expect("a non-zero port")
+    ServiceEndpoint::try_from(std::net::SocketAddr::from(([127, 0, 0, 1], port)))
+        .expect("a non-zero port")
 }
 
 async fn forward(target: &str) -> Result<u16, TransportFailure> {
diff --git a/crates/studio-core/tests/status_mapping.rs b/crates/studio-core/tests/status_mapping.rs
index eaffdb0e..94630728 100644
--- a/crates/studio-core/tests/status_mapping.rs
+++ b/crates/studio-core/tests/status_mapping.rs
@@ -50,7 +50,11 @@ fn states() -> Vec<(&'static str, SupervisionState)> {
         (
             "Ready",
             SupervisionState::Ready {
-                endpoint: ServiceEndpoint::loopback(4001).expect("a non-zero port"),
+                endpoint: ServiceEndpoint::try_from(std::net::SocketAddr::from((
+                    [127, 0, 0, 1],
+                    4001,
+                )))
+                .expect("a non-zero port"),
             },
         ),
         ("Crashed", SupervisionState::Crashed),
diff --git a/crates/studio-core/tests/stream.rs b/crates/studio-core/tests/stream.rs
index 32087c16..98888d5a 100644
--- a/crates/studio-core/tests/stream.rs
+++ b/crates/studio-core/tests/stream.rs
@@ -780,7 +780,10 @@ async fn a_refused_connection_and_a_silent_server_are_unavailable() {
     let port = probe.local_addr().expect("address").port();
     drop(probe);
     let mut stream = open(
-        &client(ServiceEndpoint::loopback(port).expect("a non-zero port")),
+        &client(
+            ServiceEndpoint::try_from(std::net::SocketAddr::from(([127, 0, 0, 1], port)))
+                .expect("a non-zero port"),
+        ),
         mission(None),
     )
     .await;
@@ -855,7 +858,10 @@ async fn next_is_cancel_safe_and_a_dropped_stream_closes_the_connection() {
     }
     let _server = AbortOnDrop(server);
     let live = open(
-        &client(ServiceEndpoint::loopback(port).expect("a non-zero port")),
+        &client(
+            ServiceEndpoint::try_from(std::net::SocketAddr::from(([127, 0, 0, 1], port)))
+                .expect("a non-zero port"),
+        ),
         mission(None),
     )
     .await;
```

## Notes for review

- **The live stream is generation 0.** The fake service serves only the contract document and answers 404 on the
  stream route. So a stream opened through `Core` at generation N ends at once with its only item, which is the
  "never connected" case of US4 scenario 1, and scenario 2 is checked through it (generations 1 and 2). The live
  stream case runs against the in-process stub through `ServiceEndpoint::loopback`, which is generation 0, the only
  generation the public API gives outside the supervisor.
- **US3 scenario 3 is checked at `check_contract`.** No fake-service mode serves an unparseable document, so the
  readable-pin and unparseable-served-contract case runs against the stub with `ContractClient::check_contract`.
  That is the outcome the supervisor publishes as is.
- **Phase 3 `SupervisorConfig` literals** are settled by D2 (OP-02): `SupervisorConfig` gains no field, so the four
  existing literals stay unchanged. No phase 2 code change.
- The story tooling's builds (`red.sh`, `tdd-check.sh`) use their own target directory, as does the base check above.

`tdd-check.sh 2` runs last, on the final head, after this commit.
