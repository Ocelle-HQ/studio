# Phase 2, fixes for review round 2

Round 2 is an operator round (OP-01, OP-02) on top of round 1 (R1-01). The operator's decisions are in the approved
tasks (plan f72c2937, tasks 24ac349d): T017 (D1), T018 "Fix round (OP-01)" and T026 "Redo after the OP-01 fix
commit".

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| OP-01 | fixed: fix commit a1b6ef7b changes only the eight test files T018 names. The 10 `loopback` calls of seven existing test files become `ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], port))).expect("a non-zero port")` with their existing argument, and `endpoint_port_zero.rs` line 8 becomes `assert_eq!(ServiceEndpoint::loopback(0).err(), Some(EndpointError::ZeroPort));` (D1). This also resolves R1-01. Every existing test binary now builds and passes on the phase base (evidence.md, "Existing test binaries on the phase base"). No assertion changes what it checks. The red commit is not rewritten, and `red-commits`, `scaffold.sha`, `base.sha` and `src/` are unchanged. T026 is redone at a1b6ef7b. | none: this is a test-build fix, not a behaviour defect. T018 says the fix commit is not recorded with `red.sh`. `tdd-check.sh 2` checks the final tests against the base and the scaffold. | crates/studio-core/tests/{common/mod.rs, reads.rs, stream.rs, latency.rs, status_mapping.rs, contract_check.rs, routes_classify.rs, endpoint_port_zero.rs}; reviews/phase-2/evidence.md and evidence-*.log |
| OP-02 | fixed: resolved for phase 3 by the D2 tasks change (24ac349d). `SupervisorConfig` gains no field, and the hooks go through the hidden `spawn_supervisor_with_hooks`, so the four existing literals stay unchanged. No phase 2 code change. | none: this is a tasks change for phase 3 and does not change phase 2 behaviour | specs/006-studio-core-follow-ups/tasks.md (phase 3, Decision D2) |

Tested candidate: a1b6ef7b. At that commit `cargo fmt --all --check`, `cargo clippy --workspace --all-targets --frozen
-- -D warnings`, `cargo test --workspace --frozen` (265 passed, 1 ignored) and `npm run hygiene` all exit 0.
`tdd-check.sh 2` runs after this commit.
