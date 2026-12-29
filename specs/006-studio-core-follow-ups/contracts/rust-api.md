# Public Rust API delta: `studio_core`

This is the interface the hosts (#20, #21) build on. No `contracts/` (wire) change.

| Item | Kind | Semver | Requirement |
|---|---|---|---|
| `pub fn classify(target: &str) -> RouteMatch` (crate root and `routes`) | new | minor | FR-001 |
| `pub enum RouteMatch { Read { operation_id }, Stream, NoMatch }` (`#[non_exhaustive]`) | new | minor | FR-001 |
| `Digest::is_unavailable(&self) -> bool` | new | minor | FR-002 |
| `Actual::PinUnreadable { detail: String }` | new variant of `#[non_exhaustive]` enum | minor | FR-003, FR-010 |
| `ChangeStream::endpoint(&self) -> ServiceEndpoint`, `ChangeStream::generation(&self) -> u64` | new | minor | FR-004 |
| `DegradedReason::SupervisorPanicked` | new variant of `#[non_exhaustive]` enum | minor | FR-005 |
| `connection_state_hint`: `(Stopped, SupervisorPanicked)` → `Some("degraded: service-missing")` | behaviour | minor | FR-005 |
| `ServiceEndpoint::loopback(u16) -> Result<ServiceEndpoint, EndpointError>` | **changed signature** | **major** | FR-011 |

Hidden (`#[doc(hidden)]`, test seams, not part of the documented API, exempt from semver):

| Item | Kind | Note | Requirement |
|---|---|---|---|
| `SupervisorConfig::hooks: SupervisorHooks` | new field of a hidden struct | breaks struct literals of `SupervisorConfig`; the five in the workspace (`src/facade.rs`; in the tests two in `tests/supervision.rs`, one in `tests/panic_status.rs`, one in `tests/pin_unreadable.rs`) gain `hooks: SupervisorHooks::default()` as allowed mechanical edits (FR-017: edited, not weakened). The four test edits do not build on the phase 3 base: open question OP-02 in tasks.md | FR-008, FR-009 |
| `SupervisorHooks { ownership_probe, spawn_fault }` with `impl Default` (production behaviour) | new | `Default`: procfs scan on Linux, `None` elsewhere; no injected spawn fault | FR-008, FR-009 |
| `routes::all_operations() -> impl Iterator<Item = &'static RouteEntry>` | new | every table entry, for the classifier's table checks in `tests/` | FR-001 |

Unchanged on purpose: `ContractClient::forward` (same refusals, same error), `Core::retry`/`stop` signatures,
`SupervisionState` (no new variant), the `ConnectionState` strings in `packages/mission-shell/src/client/port.ts`.

## Host guidance (goes into `crates/studio-core/README.md`)

- Match `Actual` with a wildcard arm; treat `PinUnreadable` as "this installation is broken" (reinstall), not as an
  incompatible service.
- Compare `stream.generation()` with `core.status().generation`; drop a stream whose generation is older.
- Classify every proxied `GET` with `classify`; forward only `Read`/`Stream`, answer `NoMatch` locally.
- After `DegradedReason::SupervisorPanicked` the core cannot recover; restart the host's core.
- `TransportFailure::Timeout` during the start check also covers a served contract whose parse outlived the
  remaining start budget (R6); the attempt ends as budget spent, not as a contract mismatch.

The root `README.md` core section is updated to match: `RouteMatch` in its wildcard list, a hint-table row for a
supervisor panic, the broken-pin paragraph rewritten for `PinUnreadable` and `Digest::is_unavailable`, and short
entries for `classify` and the stream generation that link to the crate README.
