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
| `supervisor::spawn_supervisor_with_hooks(config: SupervisorConfig, hooks: SupervisorHooks, sink: Arc<dyn StatusSink>, runtime: &Handle) -> SupervisorHandle` | new function | `spawn_supervisor` keeps its signature and calls it with `SupervisorHooks::default()`. `SupervisorConfig` gains no field (operator decision D2), so no struct literal changes: `src/facade.rs` and the four in the tests (two in `tests/supervision.rs`, one in `tests/panic_status.rs`, one in `tests/pin_unreadable.rs`) stay as they are | FR-008, FR-009 |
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
- A YAML-led served contract is refused as `Actual::Unparseable`, a final mismatch, before its value is built, when it
  nests collections deeper than 128, as the YAML parser reads them (`"nesting deeper than 128"`), when it has a `%TAG`
  directive (`"%TAG directive"`; the parser would copy the directive's prefix into every node that uses its handle),
  when its aliases expand to more than 6,291,456 YAML parser events in total (`"alias expansion over 6291456 events"`;
  each alias counts the events of its anchor's node, including the expansion of aliases inside it, and an alias to its
  own enclosing anchor is refused the same way) or to more than 4,194,304 bytes of scalar values, keys included
  (`"alias expansion over 4194304 bytes"`, counted the same way), or when a reused anchor name lets a later anchor take
  over the node an earlier alias resolved to (`"alias expansion through a reused anchor name"`) (R6; operator decisions
  R2-01 (b) refined and weighted, R2-02 as changed by U16 (refuse every `%TAG`), U18 (b), U19 (a)). A `%TAG`
  directive in the first two documents is checked first and decides, unless 129 open collections come before it;
  otherwise the first of these in document order decides. A contract that shares objects through anchors and aliases is
  admitted within that budget, which is as many events as the densest document within the 4 MiB size cap holds and as
  many scalar bytes as that cap.

The root `README.md` core section is updated to match: `RouteMatch` in its wildcard list, a hint-table row for a
supervisor panic, the broken-pin paragraph rewritten for `PinUnreadable` and `Digest::is_unavailable`, and short
entries for `classify` and the stream generation that link to the crate README.
