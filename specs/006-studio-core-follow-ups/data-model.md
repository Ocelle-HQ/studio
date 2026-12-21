# Data model: studio-core follow-ups (#31)

Types are Rust types of `studio_core`. "New" is additive; "changed" is called out.

## RouteMatch (new, `routes`)

`#[non_exhaustive] pub enum RouteMatch { Read { operation_id: &'static str }, Stream, NoMatch }`

- Produced by `classify(target: &str)`.
- `Read` names an entry of the embedded table with `kind: read`; `Stream` the `kind: stream` entry (`streamEvents`).
- Rule order: (1) `pass_through_accepts(target)` false → `NoMatch` (SPEC-3-01); (2) cut at the first `?`; (3) strip
  `/api/v1`; (4) split on `/`; (5) the first table entry whose template has the same segment count and whose literal
  segments are equal and placeholder segments non-empty wins. The table has no two templates that both match one
  path (asserted by a test over the table).

## DegradedReason (changed: one new variant)

Adds `SupervisorPanicked`. Published only by the panic watcher, with `state: Stopped`, `attempt: 0`,
`left_initial_start: true` and the last published generation. `connection_state_hint` maps it to
`"degraded: service-missing"`.

State transitions: any state → (supervisor panic) → `Stopped + SupervisorPanicked`, terminal: no later status is
published; `retry()` does nothing; `stop()`/`join()` return `SupervisorPanicked`.

## Actual (changed: one new variant)

Adds `PinUnreadable { detail: String }`, used with `expected: Digest::unavailable()`. Reported by the facade for an
unreadable pin and by the supervisor for `CheckOutcome::PinUnparseable`. `Unparseable` keeps its meaning: the served
document could not be parsed (or its parse ran past the budget, R6).

## Digest (new method)

`pub fn is_unavailable(&self) -> bool` — true exactly for the all-zero placeholder.

## ChangeStream (new accessors)

`pub fn endpoint(&self) -> ServiceEndpoint`, `pub fn generation(&self) -> u64` — the endpoint the stream was opened
against, for live and ended streams alike.

## ServiceEndpoint::loopback (changed signature)

`pub fn loopback(port: u16) -> Result<ServiceEndpoint, EndpointError>`; `Err(EndpointError::ZeroPort)` for 0.

## SupervisorConfig (hidden hooks, new)

`#[doc(hidden)]` fields with production defaults: `ownership_probe` (default: the procfs scan), `spawn` (default:
`spawner::spawn_child`), `panic_on` (default: never). Not part of the documented API.

## Test-support entities

- **Scratch directory**: created with mode 0700 by `create` (never `create_dir_all`), random name, removed at the end.
- **Port-claim directory**: `<tmp>/studio-core-test-ports`, one per user; accepted only as a real directory owned by
  the current user with no group/other write bit.
