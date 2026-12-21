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

Unchanged on purpose: `ContractClient::forward` (same refusals, same error), `Core::retry`/`stop` signatures,
`SupervisionState` (no new variant), the `ConnectionState` strings in `packages/mission-shell/src/client/port.ts`.

## Host guidance (goes into `crates/studio-core/README.md`)

- Match `Actual` with a wildcard arm; treat `PinUnreadable` as "this installation is broken" (reinstall), not as an
  incompatible service.
- Compare `stream.generation()` with `core.status().generation`; drop a stream whose generation is older.
- Classify every proxied `GET` with `classify`; forward only `Read`/`Stream`, answer `NoMatch` locally.
- After `DegradedReason::SupervisorPanicked` the core cannot recover; restart the host's core.
