# Data model: studio-core follow-ups (Studio #31)

Types are Rust types of `studio_core`. "New" is additive; "changed" is called out.

## RouteMatch (new, `routes`)

`#[non_exhaustive] pub enum RouteMatch { Read { operation_id: &'static str }, Stream, NoMatch }`

- Produced by `classify(target: &str)`.
- `Read` names an entry of the embedded table with `kind: read`; `Stream` the `kind: stream` entry (`streamEvents`).
- Rule order: (1) `pass_through_accepts(target)` false → `NoMatch` (SPEC-3-01); (2) cut at the first `?`; (3) strip
  `/api/v1`; (4) split on `/`; (5) the first table entry whose template has the same segment count and whose literal
  segments are equal and placeholder segments non-empty wins. The table has no two templates that both match one
  path (asserted by a test in `tests/` over `routes::all_operations()`, a `#[doc(hidden)]` iterator over every
  `RouteEntry`).

## DegradedReason (changed: one new variant)

Adds `SupervisorPanicked`. Published only by the panic watcher, with `state: Stopped`, `attempt: 0`,
`left_initial_start: true` and the generation held by `LastStatus`. `connection_state_hint` maps it to
`"degraded: service-missing"`.

`LastStatus` (private sink wrapper shared with the watcher) records the last published status. Before any publish it
holds the machine's initial generation 1 (`spawn_supervisor` starts at `generation: 1`), so a panic before the first
`Starting` (for example a host `Discovery` panicking in `locate()`) publishes generation 1. Generation 0 stays reserved
for `ServiceEndpoint::loopback`.

State transitions: any state → (supervisor panic) → `Stopped + SupervisorPanicked`, terminal: no later status is
published; `retry()` does nothing; `stop()`/`join()` return `SupervisorPanicked`.

## Actual (changed: one new variant)

Adds `PinUnreadable { detail: String }`, used with `expected: Digest::unavailable()`. Reported by the facade for an
unreadable pin and by the supervisor for `CheckOutcome::PinUnparseable`. `Unparseable` keeps its meaning: the served
document could not be parsed, including a document the pre-pass refuses (R6), with one of five details, each from the
libyaml token scan or the libyaml events pass, which run before `yaml_serde` (operator decisions U18 (b) and U19 (a),
plan.md § Operator decisions R2-01 and R2-02): collection depth above 128 (`"nesting deeper than 128"`,
PLAN-RUST-HOST-1-001 (a), counted on libyaml's start and end events, refused at the 129th open collection) or a `%TAG`
directive (`"%TAG directive"`, R2-02, U16 (refuse every `%TAG`): libyaml copies a directive's prefix into every node
that uses its handle; refused by the token scan at the directive's token, before libyaml's parser compares any `%TAG`
handles, with the events pass's DOCUMENT-START check kept as a backstop, U19 (a)), both over the first two documents, or
alias expansion over the budget, counted on the first document, in events (`"alias expansion over 6291456 events"`: the
libyaml node events of every alias's anchor added up, recursively, over `ALIAS_EXPANSION_CAP = DOCUMENT_CAP / 2 * 3`; an
alias to an anchor still open, a self-reference or an id a later anchor could take over after a reused name, gives the
same detail, analysis I25) or in bytes (`"alias expansion over 4194304 bytes"`: the parsed lengths of the scalars, keys
included, that those aliases replay, added up the same way, over `ALIAS_EXPANSION_BYTE_CAP = DOCUMENT_CAP`), or an alias
rebound through a reused anchor name (`"alias expansion through a reused anchor name"`: an anchor takes over the id an
earlier alias resolved to, which `yaml_serde` would replay in its place) (R2-01 (b), revised from (a), refined and
weighted on 2026-12-30, analysis U15 and I23; plan.md § Operator decisions R2-01 and R2-02); it stays a final mismatch.
A document whose aliases expand to at most 6,291,456 events and 4,194,304 scalar bytes, and rebind nothing, is not
refused for them; an unknown alias or a libyaml error before any of these refusals keeps `yaml_serde`'s `"not YAML (…)"`
detail, as today. A `%TAG` directive that the token scan reaches decides first; otherwise the first refusal in stream
order decides. A parse that runs past the check's deadline is **not** `Unparseable`: it is
`Transport(TransportFailure::Timeout)`, like a fetch past the deadline, so the readiness poll goes on and the attempt
ends as `BudgetSpent` (R6).

## Digest (new method)

`pub fn is_unavailable(&self) -> bool` — true exactly for the all-zero placeholder.

## ChangeStream (new accessors)

`pub fn endpoint(&self) -> ServiceEndpoint`, `pub fn generation(&self) -> u64` — the endpoint the stream was opened
against, for live and ended streams alike.

## ServiceEndpoint::loopback (changed signature)

`pub fn loopback(port: u16) -> Result<ServiceEndpoint, EndpointError>`; `Err(EndpointError::ZeroPort)` for 0.

## SupervisorHooks and spawn_supervisor_with_hooks (hidden, new); SupervisorConfig unchanged

`SupervisorConfig` is unchanged: it gains no field (operator decision D2, 2026-12-29). `SupervisorHooks` is a
`#[doc(hidden)] pub struct` (`Clone`) with `impl Default` holding the production behaviour:

- `ownership_probe: Arc<dyn Fn(i32, u16) -> Option<bool> + Send + Sync>` — default: the procfs scan on Linux,
  `None` ("cannot tell") elsewhere.
- `spawn_fault: Arc<dyn Fn(u32) -> Option<std::io::Error> + Send + Sync>` — consulted with the attempt number before
  each real spawn; default: always `None`, so every spawn goes through the spawner thread.

The hooks reach the machine through `#[doc(hidden)] pub fn spawn_supervisor_with_hooks(config: SupervisorConfig,
hooks: SupervisorHooks, sink: Arc<dyn StatusSink>, runtime: &Handle) -> SupervisorHandle` in `supervisor`.
`spawn_supervisor(config, sink, runtime)` keeps its signature and calls it with `SupervisorHooks::default()`. In the
phase 3 scaffold the new function's body is neutral (it ignores `hooks` and calls `spawn_supervisor`); the green step
inverts the delegation and keeps the hooks in the machine. Every `SupervisorConfig` literal (`src/facade.rs`; in the
tests two in `tests/supervision.rs`, one in `tests/panic_status.rs`, one in `tests/pin_unreadable.rs`) stays as it
is, so each builds on the phase 3 base and after it; the new phase 3 tests import `spawn_supervisor_with_hooks` and
`SupervisorHooks` with `use`. There is no panic hook (FR-005 is tested through a panicking `Discovery` and
`PortPicker`). Not part of the documented API; exempt from semver.

## Test-support entities

- **Scratch directory**: created by `create_fresh(path: &Path) -> std::io::Result<()>` with mode 0700 through
  `DirBuilder::create` (never `create_dir_all`, fails on an existing path), random name (at least 64 random bits, no
  process id), removed at the end. `create_fresh` and `check_claim_dir` live beside the claim code (`claim_listener`,
  `claim_path`, `release_port`, `unique_port`, `ClaimingPorts`) in `tests/common/claims.rs`, which the tests use
  through `tests/common/mod.rs`'s `pub mod claims;`, and in its byte-identical copy `examples/support/claims.rs`,
  which the fake service example includes (operator decision D3; FR-014).
- **Port-claim directory**: `<tmp>/studio-core-test-ports-<euid>`, one per user; checked by
  `check_claim_dir(path: &Path, euid: u32)`: accepted only as a real directory (not a symbolic link) whose owner is
  `euid` with no group/other write bit, otherwise refused (a panic) with the path named. When the path is missing,
  `check_claim_dir` itself creates it with `DirBuilder::new().mode(0o700).create()` and then checks it (an
  `AlreadyExists` race falls through to the check); no other public function creates it.
- **Fake-service locator**: `<target>/<profile>/examples/studio-fake-service` next to the test executable, checked by
  `check_fake_service(fake: &Path) -> Result<(), String>` against the dep-info file cargo writes beside it,
  `<target>/<profile>/examples/studio-fake-service.d` (operator decision phase 4 OP-01, phase 4 review round 2;
  plan.md § Phase 4 operator decisions OP-01 and OP-02). Refused, in this order: when the fake is missing; when the dep-info file is
  missing (stale); when the dep-info file cannot be read (not readable as UTF-8 text, or no `<target>: <inputs>` line
  with an input); when the fake is older than any file the dep-info file lists, a listed file whose time cannot be
  read counting as newer. Each refusal names the path it is about and `cargo build -p studio-core --examples`, which
  clears it whenever the examples build succeeds (a listed input deleted but still referenced makes that build fail,
  naming it). A file the dep-info file does not list (another example, a non-source file under `src/`, `tests/`) is
  not compared; the fake's inputs outside the crate (`contracts/fixtures/mission-status.{openapi,routes}.json`,
  `crates/studio-stub/src/lib.rs`) are. `Cargo.toml` and `Cargo.lock` are not listed, so not compared (known limit,
  R10).
