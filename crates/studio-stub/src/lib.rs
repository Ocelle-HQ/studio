//! `studio-stub`: a loopback HTTP and SSE stand-in for spec-kitty's Mission Status service, normative contract
//! `contracts/stub-http.md`, extended by `contracts/stub-http-delta.md` of the kitty-core mission.
//!
//! - Reads serve the route's default example, or a selected example or fixture whose schema fits the route
//!   (`X-Studio-Stub-Fixture` wins over `X-Studio-Stub-Example`); refusals are `application/problem+json` with the
//!   example's own status.
//! - `GET /api/v1/events` replays `changes.json` deterministically, then sends heartbeats. A scoped request with a
//!   `streamCursor` or `Last-Event-ID` cursor resumes after the matching item, or after the last `log-truncated`.
//! - One guard layer applies the upstream service's Host, Origin and `Forwarded` rules to every route.
//! - `GET /__stub/last-request` reports the most recent `/api/v1` request.
//! - `GET /api/v1/openapi.yaml` serves the document given to [`Fixtures::with_openapi_document`] byte for byte as
//!   `application/yaml`, or `404 {"code":"no-openapi-document"}` when there is none.
//! - [`Fixtures::with_selections`] picks a scenario per operation without request headers. The order is: the fixture
//!   header, the example header, the start-up selection, then the route's default (or the stream).
//!
//! - A per-project scenario (Studio #20, research R8) is the file `studio-stub.scenario.json` in the fixtures
//!   directory, read by [`Fixtures::load`] when it exists (see "Scenarios" below).
//!
//! Every fixture file is read once, by [`Fixtures::load`], before the router exists. No request value is ever
//! used to build a filesystem path (F-38): handlers only look values up in memory.
//!
//! # Scenarios
//!
//! The core launches the service after `env_clear()` with only `--mission-status.project-root=<root>` and
//! `--mission-status.port=<n>`, so the command-line selections cannot reach a stub it supervises. A test project
//! therefore carries its scenario next to its fixture copy, in `<root>/.studio-stub/fixtures/studio-stub.scenario.json`:
//!
//! ```json
//! {
//!   "operations": {
//!     "getProject": ["malformed-body", "default"],
//!     "streamEvents": ["unknown-event"]
//!   },
//!   "pidAndChild": { "serveDelayMs": 5000 }
//! }
//! ```
//!
//! - `operations` maps an `operationId` to a sequence of steps, one per request: the n-th request to the operation
//!   (every request that passed the guard counts) gets the n-th step, and every request after the end of the sequence
//!   gets its last step. A selection header still wins over the step. The steps:
//!   - `default`: the usual rules (the start-up selection, else the route's default or the replay of `changes.json`);
//!   - `malformed-body` (reads): `200 application/json` with a body that is not JSON;
//!   - `malformed-frame` (the stream): `200 text/event-stream` whose first frame is not UTF-8, then heartbeats;
//!   - `malformed-data` (the stream): a `status-transition` frame whose data is not one JSON value, then heartbeats;
//!   - `unknown-event` (the stream): a frame of the unknown kind `studio-stub-unknown`, then the usual replay.
//! - `pidAndChild` (test-only; the stub is never in a release build, FR-019): before it listens, the stub writes its
//!   pid to `stub.pid` in the fixtures directory and starts a child (itself, with the internal argument
//!   [`PID_CHILD_FLAG`]) that writes its own pid to `child.pid` there and then sleeps until it is killed. Once both
//!   files exist the stub waits `serveDelayMs` (default 0) and only then binds its port, so a connection is refused
//!   until the delay ends and a host test can act while the core is still starting.
//!
//! A scenario that names an unknown operation, an unknown step or a step that does not fit the operation's kind is
//! refused at load. The pid files are written whole (a temporary file, then a rename): one decimal number and a newline.

use std::collections::BTreeMap;
use std::convert::Infallible;
use std::ffi::OsString;
use std::path::Path;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use axum::body::{Body, Bytes};
use axum::extract::{Request, State};
use axum::http::header::{ALLOW, CACHE_CONTROL, CONTENT_TYPE};
use axum::http::{HeaderMap, StatusCode};
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, MethodRouter};
use axum::Router;
use http_body_util::channel::Channel;
use hyper_util::rt::{TokioIo, TokioTimer};
use hyper_util::service::TowerToHyperService;
use serde::Deserialize;
use serde_json::{json, Value};

/// The server URL prefix every contract path is relative to.
pub const API_PREFIX: &str = "/api/v1";
/// The contract document, served byte for byte (stub-http-delta.md).
pub const OPENAPI_PATH: &str = "/api/v1/openapi.yaml";
/// The test-support route; not part of the contract.
pub const LAST_REQUEST_PATH: &str = "/__stub/last-request";
const FIXTURE_HEADER: &str = "x-studio-stub-fixture";
const EXAMPLE_HEADER: &str = "x-studio-stub-example";
const JSON: &str = "application/json";
const YAML: &str = "application/yaml";
const PROBLEM_JSON: &str = "application/problem+json";
const HEARTBEAT: &[u8] = b": heartbeat\n\n";
/// Headers whose values `/__stub/last-request` never echoes (CODE-SEC-002): the name is kept, the value is replaced.
const REDACTED_HEADERS: [&str; 4] = [
    "authorization",
    "proxy-authorization",
    "cookie",
    "set-cookie",
];
const REDACTED: &str = "[redacted]";
/// The per-project scenario file in the fixtures directory (Studio #20).
pub const SCENARIO_FILE: &str = "studio-stub.scenario.json";
/// The pid-and-child scenario's pid file of the stub itself, in the fixtures directory.
pub const STUB_PID_FILE: &str = "stub.pid";
/// The pid-and-child scenario's pid file of the child, in the fixtures directory.
pub const CHILD_PID_FILE: &str = "child.pid";
/// The internal argument that makes the binary the pid-and-child scenario's child: `--studio-stub-pid-child=<file>`.
pub const PID_CHILD_FLAG: &str = "--studio-stub-pid-child=";
/// How long the stub waits for its child's pid file.
const CHILD_PID_WAIT: Duration = Duration::from_secs(5);
/// A read body that is not JSON (`malformed-body`).
const MALFORMED_BODY: &[u8] = b"{\"studio-stub\": \"malformed";
/// A frame that is not UTF-8 (`malformed-frame`).
const MALFORMED_FRAME: &[u8] = b"event: status-transition\ndata: \xff\xfe\n\n";
/// A known event whose data is not one JSON value (`malformed-data`).
const MALFORMED_DATA: &[u8] = b"event: status-transition\ndata: {\"studio-stub\":\n\n";
/// An event of a kind the contract does not declare (`unknown-event`).
const UNKNOWN_EVENT: &[u8] = b"event: studio-stub-unknown\ndata: {}\n\n";

/// One `routes.json` entry (data-model RouteEntry).
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Route {
    operation_id: String,
    method: String,
    path: String,
    kind: String,
    response_schema: Option<String>,
    default_example: Option<String>,
    refusals: BTreeMap<String, Vec<u16>>,
}

/// One `examples.json` or `fixtures.json` entry.
#[derive(Debug, Clone, Deserialize)]
struct Entry {
    schema: String,
    value: Value,
}

/// `changes.json`: the `{ missionId, items }` envelope (data-model ChangeItem, A4).
#[derive(Debug, Clone, Deserialize)]
struct Changes {
    items: Vec<ChangeItem>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ChangeItem {
    event: String,
    scoped_id: Option<String>,
    data: Value,
    delay_ms: u64,
}

/// One change, pre-rendered as the bytes written on a mission-scoped and on an unscoped stream.
#[derive(Debug)]
struct Frame {
    scoped_id: Option<String>,
    truncated: bool,
    delay_ms: u64,
    scoped: Bytes,
    unscoped: Bytes,
}

/// The four fixture files, parsed and checked once at start-up, and the optional scenario.
#[derive(Debug)]
pub struct Fixtures {
    routes: Vec<Route>,
    examples: BTreeMap<String, Entry>,
    fixtures: BTreeMap<String, Entry>,
    frames: Vec<Frame>,
    openapi: Option<Bytes>,
    selections: BTreeMap<String, Selection>,
    /// Per operation, the scenario's steps, one per request.
    sequences: BTreeMap<String, Vec<Step>>,
    pid_and_child: Option<PidAndChild>,
}

/// One step of a scenario sequence (see the crate documentation, "Scenarios").
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Step {
    Default,
    MalformedBody,
    MalformedFrame,
    MalformedData,
    UnknownEvent,
}

impl Step {
    fn parse(name: &str) -> Option<Step> {
        Some(match name {
            "default" => Step::Default,
            "malformed-body" => Step::MalformedBody,
            "malformed-frame" => Step::MalformedFrame,
            "malformed-data" => Step::MalformedData,
            "unknown-event" => Step::UnknownEvent,
            _ => return None,
        })
    }

    /// Whether the step can be served on a route of `kind` (`read` or `stream`).
    fn fits(self, kind: &str) -> bool {
        match self {
            Step::Default => true,
            Step::MalformedBody => kind == "read",
            Step::MalformedFrame | Step::MalformedData | Step::UnknownEvent => kind == "stream",
        }
    }
}

/// The scenario file as written.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
struct ScenarioFile {
    #[serde(default)]
    operations: BTreeMap<String, Vec<String>>,
    pid_and_child: Option<PidAndChildFile>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
struct PidAndChildFile {
    #[serde(default)]
    serve_delay_ms: u64,
}

/// The pid-and-child scenario: write both pid files, then wait `serve_delay` before listening.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PidAndChild {
    pub serve_delay: Duration,
}

/// A start-up scenario choice for one operation: an `examples.json` entry or a `fixtures.json` entry.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Selection {
    Example(String),
    Fixture(String),
}

impl Fixtures {
    /// Reads `mission-status.{routes,examples,fixtures,changes}.json` from `dir`, and [`SCENARIO_FILE`] when it exists.
    /// This is the only fixture file access.
    pub fn load(dir: &Path) -> Result<Self, String> {
        let read = |name: &str| -> Result<Value, String> {
            let path = dir.join(format!("mission-status.{name}.json"));
            let text =
                std::fs::read_to_string(&path).map_err(|e| format!("{}: {e}", path.display()))?;
            serde_json::from_str(&text).map_err(|e| format!("{}: {e}", path.display()))
        };
        let fixtures = Self::from_values(
            read("routes")?,
            read("examples")?,
            read("fixtures")?,
            read("changes")?,
        )?;
        let path = dir.join(SCENARIO_FILE);
        match std::fs::read_to_string(&path) {
            Ok(text) => {
                let scenario =
                    serde_json::from_str(&text).map_err(|e| format!("{SCENARIO_FILE}: {e}"))?;
                fixtures.with_scenario(scenario)
            }
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(fixtures),
            Err(e) => Err(format!("{}: {e}", path.display())),
        }
    }

    /// Applies a scenario (the contents of [`SCENARIO_FILE`]; see the crate documentation, "Scenarios"). Every
    /// operation must exist, every sequence must be non-empty, and every step must fit its operation's kind.
    pub fn with_scenario(mut self, scenario: Value) -> Result<Self, String> {
        let scenario: ScenarioFile =
            serde_json::from_value(scenario).map_err(|e| format!("{SCENARIO_FILE}: {e}"))?;
        for (operation, names) in scenario.operations {
            let route = self
                .routes
                .iter()
                .find(|r| r.operation_id == operation)
                .ok_or_else(|| format!("{SCENARIO_FILE}: unknown operation {operation}"))?;
            if names.is_empty() {
                return Err(format!("{SCENARIO_FILE}: {operation}: an empty sequence"));
            }
            let mut steps = Vec::with_capacity(names.len());
            for name in &names {
                let step = Step::parse(name)
                    .ok_or_else(|| format!("{SCENARIO_FILE}: {operation}: unknown step {name}"))?;
                if !step.fits(&route.kind) {
                    return Err(format!(
                        "{SCENARIO_FILE}: {operation}: step {name} does not fit a {} operation",
                        route.kind
                    ));
                }
                steps.push(step);
            }
            self.sequences.insert(operation, steps);
        }
        self.pid_and_child = scenario.pid_and_child.map(|p| PidAndChild {
            serve_delay: Duration::from_millis(p.serve_delay_ms),
        });
        Ok(self)
    }

    /// The scenario's pid-and-child part, when it has one.
    pub fn pid_and_child(&self) -> Option<&PidAndChild> {
        self.pid_and_child.as_ref()
    }

    /// Builds the fixtures from already-parsed file contents (tests use this for synthetic variants).
    pub fn from_values(
        routes: Value,
        examples: Value,
        fixtures: Value,
        changes: Value,
    ) -> Result<Self, String> {
        let routes: Vec<Route> =
            serde_json::from_value(routes).map_err(|e| format!("routes: {e}"))?;
        let examples: BTreeMap<String, Entry> =
            serde_json::from_value(examples).map_err(|e| format!("examples: {e}"))?;
        let fixtures: BTreeMap<String, Entry> =
            serde_json::from_value(fixtures).map_err(|e| format!("fixtures: {e}"))?;
        let changes: Changes =
            serde_json::from_value(changes).map_err(|e| format!("changes: {e}"))?;
        // Axum refuses to route two templates of the same shape (a duplicate path, or `{missionId}` against `{id}` at
        // one position) by panicking when the router is built, so the conflict is caught here, at load.
        let mut shapes: BTreeMap<String, &str> = BTreeMap::new();
        for route in &routes {
            if route.method != "GET" {
                return Err(format!(
                    "{}: only GET routes are served, not {}",
                    route.operation_id, route.method
                ));
            }
            if route.kind != "read" && route.kind != "stream" {
                return Err(format!(
                    "{}: unknown kind {}",
                    route.operation_id, route.kind
                ));
            }
            axum_path(&route.path)?;
            if route.path == "/openapi.yaml" {
                return Err(format!(
                    "{}: route template {} conflicts with the contract document route",
                    route.operation_id, route.path
                ));
            }
            if let Some(first) = shapes.insert(template_shape(&route.path), &route.path) {
                return Err(format!(
                    "{}: route template {} conflicts with {first}",
                    route.operation_id, route.path
                ));
            }
            if let Some(key) = &route.default_example {
                if !examples.contains_key(key) {
                    return Err(format!(
                        "{}: default example {key} does not exist",
                        route.operation_id
                    ));
                }
            }
        }
        let frames = changes
            .items
            .iter()
            .map(Frame::render)
            .collect::<Result<_, _>>()?;
        Ok(Fixtures {
            routes,
            examples,
            fixtures,
            frames,
            openapi: None,
            selections: BTreeMap::new(),
            sequences: BTreeMap::new(),
            pid_and_child: None,
        })
    }

    /// Serves `doc` at `GET /api/v1/openapi.yaml`, unchanged.
    pub fn with_openapi_document(mut self, doc: Bytes) -> Self {
        self.openapi = Some(doc);
        self
    }

    /// Chooses a scenario per operation for requests without a selection header. Each choice is checked by the
    /// header rule: the operation and the entry exist, and the entry's schema is the route's `responseSchema` or a
    /// declared refusal whose own `status` is allowed. A second choice for one operation is an error.
    pub fn with_selections(mut self, sel: Vec<(String, Selection)>) -> Result<Self, String> {
        for (operation, choice) in sel {
            let route = self
                .routes
                .iter()
                .find(|r| r.operation_id == operation)
                .ok_or_else(|| format!("unknown operation {operation}"))?;
            let (pool, name) = match &choice {
                Selection::Example(name) => (&self.examples, name),
                Selection::Fixture(name) => (&self.fixtures, name),
            };
            let entry = pool
                .get(name)
                .ok_or_else(|| format!("{operation}: no such entry {name}"))?;
            if outcome(route, entry).is_none() {
                return Err(format!(
                    "{operation}: {name} ({}) does not fit the operation",
                    entry.schema
                ));
            }
            if self.selections.insert(operation.clone(), choice).is_some() {
                return Err(format!("{operation}: selected more than once"));
            }
        }
        Ok(self)
    }
}

impl Fixtures {
    /// CODE-SEC-003: a time scale is usable when it is finite, not negative, and every scaled scripted delay still fits
    /// in a `Duration` (checked on the largest delay), so a stream task can never panic on it.
    pub fn check_time_scale(&self, time_scale: f64) -> Result<(), String> {
        if !(time_scale.is_finite() && time_scale >= 0.0) {
            return Err("--time-scale must be a finite number >= 0".into());
        }
        let largest = self.frames.iter().map(|f| f.delay_ms).max().unwrap_or(0);
        scaled_delay(largest, time_scale).map(|_| ()).ok_or_else(|| {
            format!("--time-scale {time_scale} scales the {largest} ms delay beyond the longest duration")
        })
    }
}

/// `delay_ms × time_scale` as a `Duration`, or `None` when it is not representable.
fn scaled_delay(delay_ms: u64, time_scale: f64) -> Option<Duration> {
    Duration::try_from_secs_f64(delay_ms as f64 * time_scale / 1000.0).ok()
}

impl Frame {
    fn render(item: &ChangeItem) -> Result<Frame, String> {
        let data = serde_json::to_string(&item.data).map_err(|e| format!("changes: {e}"))?;
        let unscoped = format!("event: {}\ndata: {data}\n\n", item.event);
        let scoped = match &item.scoped_id {
            Some(id) => format!("event: {}\nid: {id}\ndata: {data}\n\n", item.event),
            None => unscoped.clone(),
        };
        Ok(Frame {
            scoped_id: item.scoped_id.clone(),
            truncated: item.event == "log-truncated",
            delay_ms: item.delay_ms,
            scoped: Bytes::from(scoped),
            unscoped: Bytes::from(unscoped),
        })
    }
}

/// Runtime options; `port` is the port the listener is actually bound to (the guard checks against it).
#[derive(Debug, Clone)]
pub struct Options {
    pub port: u16,
    pub heartbeat: Duration,
    pub time_scale: f64,
}

struct Stub {
    fixtures: Fixtures,
    heartbeat: Duration,
    time_scale: f64,
    hosts: [String; 2],
    origins: [String; 2],
    last_request: Mutex<Option<Value>>,
    /// Per route, the number of requests that reached it (for the scenario sequences).
    requests: Vec<AtomicUsize>,
}

/// The whole stub as an axum router: one route per `routes.json` entry, the test-support route, and the guard
/// layer over all of them (the fallback included).
pub fn app(fixtures: Fixtures, options: Options) -> Router {
    let port = options.port;
    let fixtures_len = fixtures.routes.len();
    let stub = Arc::new(Stub {
        fixtures,
        heartbeat: options.heartbeat,
        time_scale: options.time_scale,
        hosts: [format!("127.0.0.1:{port}"), format!("localhost:{port}")],
        origins: [
            format!("http://127.0.0.1:{port}"),
            format!("http://localhost:{port}"),
        ],
        last_request: Mutex::new(None),
        requests: (0..fixtures_len).map(|_| AtomicUsize::new(0)).collect(),
    });
    let mut router = Router::new();
    for (index, route) in stub.fixtures.routes.iter().enumerate() {
        let path = axum_path(&route.path).expect("checked at load");
        router = router.route(&path, route_handler(index));
    }
    router
        .route(OPENAPI_PATH, get_only(get(openapi_document)))
        .route(LAST_REQUEST_PATH, get_only(get(last_request)))
        .layer(middleware::from_fn_with_state(stub.clone(), record))
        .layer(middleware::from_fn_with_state(stub.clone(), guard))
        .with_state(stub)
}

/// Serves `router` on `listener`, one HTTP/1.1 connection per task, until the future is dropped or the listener fails
/// for good (the returned error; see [`accept_error_is_fatal`]).
///
/// `axum::serve` gives hyper no timer, so hyper's header-read timeout never fires and a client that sends half a
/// request header holds its connection forever (CODE-SEC-001). This loop serves through hyper directly with a Tokio
/// timer, so a connection whose request header is not complete within `header_read_timeout` is closed. The timeout
/// covers the request header only: an open event stream is not affected.
pub async fn run_server(
    listener: tokio::net::TcpListener,
    router: Router,
    header_read_timeout: Duration,
) -> Result<(), String> {
    let mut reports = ErrorReports::default();
    loop {
        let stream = match listener.accept().await {
            Ok((stream, _peer)) => stream,
            Err(e) => {
                // A dead listener never recovers, so serving on would only spin: stop and let the process exit
                // non-zero. Anything else (EMFILE, an aborted connection) is transient: report it (rate-limited),
                // back off briefly instead of spinning, and retry.
                if accept_error_is_fatal(&e) {
                    return Err(format!("accept: {e}"));
                }
                if reports.should_report(Instant::now()) {
                    eprintln!(
                        "studio-stub: accept: {e} (retrying; {} similar suppressed so far)",
                        reports.suppressed()
                    );
                }
                tokio::time::sleep(Duration::from_millis(50)).await;
                continue;
            }
        };
        let service = TowerToHyperService::new(router.clone());
        tokio::spawn(async move {
            // A connection error (a reset, a malformed request, the header timeout) only ends that connection.
            let _ = hyper::server::conn::http1::Builder::new()
                .timer(TokioTimer::new())
                .header_read_timeout(header_read_timeout)
                .serve_connection(TokioIo::new(stream), service)
                .await;
        });
    }
}

/// An accept error that cannot clear by retrying: a bad or closed listener descriptor (`EBADF`, `EINVAL`) or a
/// listener that is not a connected-capable socket. Descriptor or memory exhaustion (`EMFILE`, `ENFILE`, `ENOMEM`)
/// and per-connection aborts are not fatal.
fn accept_error_is_fatal(e: &std::io::Error) -> bool {
    use std::io::ErrorKind;
    const EBADF: i32 = 9;
    const EINVAL: i32 = 22;
    matches!(e.raw_os_error(), Some(EBADF | EINVAL))
        || matches!(e.kind(), ErrorKind::InvalidInput | ErrorKind::NotConnected)
}

/// Rate limit for accept-error reports: the first is reported, then at most one per second.
#[derive(Debug, Default)]
struct ErrorReports {
    last: Option<Instant>,
    suppressed: u64,
}

impl ErrorReports {
    fn should_report(&mut self, now: Instant) -> bool {
        match self.last {
            Some(last) if now.duration_since(last) < Duration::from_secs(1) => {
                self.suppressed += 1;
                false
            }
            _ => {
                self.last = Some(now);
                true
            }
        }
    }

    /// How many reports the limiter has swallowed so far.
    fn suppressed(&self) -> u64 {
        self.suppressed
    }
}

/// The template with every `{param}` segment reduced to `{}`: two templates with the same shape cannot both be routed.
fn template_shape(template: &str) -> String {
    template
        .split('/')
        .map(|segment| {
            if segment.starts_with('{') && segment.ends_with('}') {
                "{}"
            } else {
                segment
            }
        })
        .collect::<Vec<_>>()
        .join("/")
}

/// `/api/v1` plus the contract's template. Axum 0.8 uses the same `{param}` syntax, so each segment is checked to
/// be a literal or a whole-segment `{name}` and the template is kept as it is.
fn axum_path(template: &str) -> Result<String, String> {
    let segments_ok = |rest: &str| {
        rest.split('/').all(|segment| {
            match segment.strip_prefix('{').and_then(|s| s.strip_suffix('}')) {
                Some(name) => !name.is_empty() && name.chars().all(|c| c.is_ascii_alphanumeric()),
                None => !segment.is_empty() && !segment.contains(['{', '}', '*', ':']),
            }
        })
    };
    match template.strip_prefix('/') {
        Some(rest) if segments_ok(rest) => Ok(format!("{API_PREFIX}{template}")),
        _ => Err(format!("unsupported path template {template}")),
    }
}

/// GET only: every other method, HEAD included (axum would route it to GET), is a 405 that advertises `GET` alone.
fn route_handler(index: usize) -> MethodRouter<Arc<Stub>> {
    get_only(get(
        move |State(stub): State<Arc<Stub>>, req: Request| async move {
            serve(&stub, index, req.headers(), req.uri().query())
        },
    ))
}

/// Refuses HEAD and every unrouted method with [`method_not_allowed`]. Axum's own 405 would advertise `GET,HEAD`, but
/// HEAD is refused (CODE-CONTRACT-003).
fn get_only(router: MethodRouter<Arc<Stub>>) -> MethodRouter<Arc<Stub>> {
    router.head(method_not_allowed).fallback(method_not_allowed)
}

async fn method_not_allowed() -> Response {
    (StatusCode::METHOD_NOT_ALLOWED, [(ALLOW, "GET")]).into_response()
}

fn body(status: StatusCode, content_type: &'static str, value: &Value) -> Response {
    let bytes = serde_json::to_vec(value).expect("a JSON value serialises");
    (status, [(CONTENT_TYPE, content_type)], bytes).into_response()
}

/// The selection rule shared by reads and the events route (stub-http.md "Reads", R2-06, R3-02, A5, A23).
fn serve(stub: &Stub, index: usize, headers: &HeaderMap, query: Option<&str>) -> Response {
    let route = &stub.fixtures.routes[index];
    let step = next_step(stub, index);
    let header = |name: &str| {
        headers
            .get(name)
            .map(|v| String::from_utf8_lossy(v.as_bytes()).into_owned())
    };
    let selected = if let Some(name) = header(FIXTURE_HEADER) {
        match stub.fixtures.fixtures.get(&name) {
            Some(entry) => entry,
            None => return body(StatusCode::NOT_FOUND, JSON, &json!({"code": "no-fixture"})),
        }
    } else if let Some(key) = header(EXAMPLE_HEADER) {
        match stub.fixtures.examples.get(&key) {
            Some(entry) => entry,
            None => return body(StatusCode::NOT_FOUND, JSON, &json!({"code": "no-example"})),
        }
    } else if step == Step::MalformedBody {
        return (StatusCode::OK, [(CONTENT_TYPE, JSON)], MALFORMED_BODY).into_response();
    } else if let Some(lead) = stream_lead(step) {
        let scoped = mission_scoped(query);
        return stream(stub, scoped, lead);
    } else if let Some(entry) =
        stub.fixtures
            .selections
            .get(&route.operation_id)
            .and_then(|choice| match choice {
                Selection::Example(name) => stub.fixtures.examples.get(name),
                Selection::Fixture(name) => stub.fixtures.fixtures.get(name),
            })
    {
        entry
    } else if route.kind == "stream" {
        let scoped = mission_scoped(query);
        let from = if scoped {
            resume_index(
                &stub.fixtures.frames,
                resume_cursor(headers, query).as_deref(),
            )
        } else {
            0
        };
        return stream(stub, scoped, Lead::Replay { from });
    } else {
        match route
            .default_example
            .as_ref()
            .and_then(|key| stub.fixtures.examples.get(key))
        {
            Some(entry) => entry,
            None => {
                let refusal = json!({"code": "no-example", "operationId": route.operation_id});
                return body(StatusCode::NOT_IMPLEMENTED, JSON, &refusal);
            }
        }
    };
    match outcome(route, selected) {
        Some((status, content_type)) => body(status, content_type, &selected.value),
        None => {
            let mismatch = json!({"code": "schema-mismatch", "schema": selected.schema, "operationId": route.operation_id});
            body(StatusCode::BAD_REQUEST, JSON, &mismatch)
        }
    }
}

/// The scenario step of this request to route `index`: the n-th request gets the n-th step, and every request after
/// the end of the sequence the last one. `Default` when the operation has no sequence.
fn next_step(stub: &Stub, index: usize) -> Step {
    let route = &stub.fixtures.routes[index];
    let Some(steps) = stub.fixtures.sequences.get(&route.operation_id) else {
        return Step::Default;
    };
    let n = stub.requests[index].fetch_add(1, Ordering::SeqCst);
    steps
        .get(n)
        .or_else(|| steps.last())
        .copied()
        .unwrap_or(Step::Default)
}

/// What a stream sends before its heartbeats.
enum Lead {
    /// `changes.json` from item `from`.
    Replay { from: usize },
    /// One scenario frame, then the replay from the start.
    FrameThenReplay(&'static [u8]),
    /// One scenario frame only.
    Frame(&'static [u8]),
}

/// The lead of a stream scenario step; `None` for the other steps.
fn stream_lead(step: Step) -> Option<Lead> {
    match step {
        Step::MalformedFrame => Some(Lead::Frame(MALFORMED_FRAME)),
        Step::MalformedData => Some(Lead::Frame(MALFORMED_DATA)),
        Step::UnknownEvent => Some(Lead::FrameThenReplay(UNKNOWN_EVENT)),
        Step::Default | Step::MalformedBody => None,
    }
}

/// How `entry` is served on `route`: a `responseSchema` match is a 200; a declared refusal schema whose own `status`
/// is allowed is that status as `application/problem+json`; anything else does not fit (`None`).
fn outcome(route: &Route, entry: &Entry) -> Option<(StatusCode, &'static str)> {
    if route.response_schema.as_deref() == Some(entry.schema.as_str()) {
        return Some((StatusCode::OK, JSON));
    }
    let status = entry.value.get("status").and_then(Value::as_u64)?;
    let allowed = route.refusals.get(&entry.schema)?;
    if !allowed.iter().any(|s| u64::from(*s) == status) {
        return None;
    }
    let code = StatusCode::from_u16(u16::try_from(status).ok()?).ok()?;
    Some((code, PROBLEM_JSON))
}

/// A request is mission-scoped when its query carries a non-empty `missionId`.
fn mission_scoped(query: Option<&str>) -> bool {
    query.unwrap_or("").split('&').any(|pair| {
        pair.split_once('=')
            .is_some_and(|(key, value)| key == "missionId" && !value.is_empty())
    })
}

/// The resume cursor of a request: a non-empty `streamCursor` query value, else a non-empty `Last-Event-ID` header.
fn resume_cursor(headers: &HeaderMap, query: Option<&str>) -> Option<String> {
    let from_query = query.unwrap_or("").split('&').find_map(|pair| {
        let (key, value) = pair.split_once('=')?;
        (key == "streamCursor" && !value.is_empty()).then(|| percent_decode(value))
    });
    from_query.or_else(|| {
        headers
            .get("last-event-id")
            .map(|v| String::from_utf8_lossy(v.as_bytes()).into_owned())
            .filter(|v| !v.is_empty())
    })
}

/// `%XX` escapes only (the ids contain `:`, which clients encode); a malformed escape is kept as it is.
fn percent_decode(value: &str) -> String {
    let bytes = value.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        let hex = |b: u8| (b as char).to_digit(16);
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Some(hi), Some(lo)) = (hex(bytes[i + 1]), hex(bytes[i + 2])) {
                out.push((hi * 16 + lo) as u8);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Where a mission-scoped stream starts (stub-http.md "Resume"): after the item whose `scopedId` equals the cursor;
/// for any other non-empty cursor, after the last `log-truncated` item (from the start when there is none); with no
/// cursor, from the start.
fn resume_index(frames: &[Frame], cursor: Option<&str>) -> usize {
    let Some(cursor) = cursor else {
        return 0;
    };
    match frames
        .iter()
        .position(|f| f.scoped_id.as_deref() == Some(cursor))
    {
        Some(at) => at + 1,
        None => frames
            .iter()
            .rposition(|f| f.truncated)
            .map_or(0, |at| at + 1),
    }
}

/// `200 text/event-stream`: the lead (a scenario frame, the changes after their scaled delays, or both), then a
/// heartbeat every interval until the client goes away (the send fails once the body is dropped).
fn stream(stub: &Stub, scoped: bool, lead: Lead) -> Response {
    let (mut tx, rx) = Channel::<Bytes, Infallible>::new(8);
    let (first, from) = match lead {
        Lead::Replay { from } => (None, Some(from)),
        Lead::FrameThenReplay(frame) => (Some(frame), Some(0)),
        Lead::Frame(frame) => (Some(frame), None),
    };
    let first = first.map(|frame| (Duration::ZERO, Bytes::from_static(frame)));
    let replay = stub
        .fixtures
        .frames
        .iter()
        .skip(from.unwrap_or(usize::MAX))
        .map(|f| {
            // `Fixtures::check_time_scale` rejects a scale that overflows; an unchecked caller waits "forever".
            let delay = scaled_delay(f.delay_ms, stub.time_scale).unwrap_or(Duration::MAX);
            (
                delay,
                if scoped {
                    f.scoped.clone()
                } else {
                    f.unscoped.clone()
                },
            )
        });
    let frames: Vec<(Duration, Bytes)> = first.into_iter().chain(replay).collect();
    let heartbeat = stub.heartbeat;
    tokio::spawn(async move {
        for (delay, frame) in frames {
            if !delay.is_zero() {
                tokio::time::sleep(delay).await;
            }
            if tx.send_data(frame).await.is_err() {
                return;
            }
        }
        loop {
            tokio::time::sleep(heartbeat).await;
            if tx.send_data(Bytes::from_static(HEARTBEAT)).await.is_err() {
                return;
            }
        }
    });
    let headers = [
        (CONTENT_TYPE, "text/event-stream"),
        (CACHE_CONTROL, "no-cache"),
    ];
    (StatusCode::OK, headers, Body::new(rx)).into_response()
}

/// F-32: the upstream service's request rules, applied as one layer to every route.
async fn guard(State(stub): State<Arc<Stub>>, req: Request, next: Next) -> Response {
    let headers = req.headers();
    // Exactly one Host, and at most one Origin: a repeated header cannot smuggle a second value past the first.
    let mut hosts = headers.get_all("host").iter();
    let host_ok = match (hosts.next(), hosts.next()) {
        (Some(h), None) => stub.hosts.iter().any(|ok| h == ok.as_str()),
        _ => false,
    };
    let mut origins = headers.get_all("origin").iter();
    let origin_ok = match (origins.next(), origins.next()) {
        (None, _) => true,
        (Some(o), None) => stub.origins.iter().any(|ok| o == ok.as_str()),
        (Some(_), Some(_)) => false,
    };
    let forwarded = headers
        .keys()
        .any(|name| name == "forwarded" || name.as_str().starts_with("x-forwarded-"));
    let rule = if !host_ok {
        "host"
    } else if !origin_ok {
        "origin"
    } else if forwarded {
        "forwarded"
    } else {
        return next.run(req).await;
    };
    body(StatusCode::FORBIDDEN, JSON, &json!({ "code": rule }))
}

/// F-28: remembers `{ method, path, headers }` of the most recent `/api/v1` request that passed the guard. Header
/// names are lower-case (the `http` crate normalises them); repeated headers are joined with `, `. Credential headers
/// ([`REDACTED_HEADERS`]) keep their name, but their value is reported as `[redacted]`.
async fn record(State(stub): State<Arc<Stub>>, req: Request, next: Next) -> Response {
    let path = req.uri().path();
    if path == API_PREFIX || path.starts_with(&format!("{API_PREFIX}/")) {
        let mut headers = serde_json::Map::new();
        for name in req.headers().keys() {
            if REDACTED_HEADERS.contains(&name.as_str()) {
                headers.insert(name.as_str().to_owned(), Value::from(REDACTED));
                continue;
            }
            let values: Vec<String> = req
                .headers()
                .get_all(name)
                .iter()
                .map(|v| String::from_utf8_lossy(v.as_bytes()).into_owned())
                .collect();
            headers.insert(name.as_str().to_owned(), Value::String(values.join(", ")));
        }
        let entry = json!({"method": req.method().as_str(), "path": path, "headers": headers});
        *stub.last_request.lock().expect("last-request lock") = Some(entry);
    }
    next.run(req).await
}

async fn openapi_document(State(stub): State<Arc<Stub>>) -> Response {
    match &stub.fixtures.openapi {
        Some(doc) => (StatusCode::OK, [(CONTENT_TYPE, YAML)], doc.clone()).into_response(),
        None => body(
            StatusCode::NOT_FOUND,
            JSON,
            &json!({"code": "no-openapi-document"}),
        ),
    }
}

async fn last_request(State(stub): State<Arc<Stub>>) -> Response {
    let last = stub.last_request.lock().expect("last-request lock").clone();
    match last {
        Some(entry) => body(StatusCode::OK, JSON, &entry),
        None => StatusCode::NOT_FOUND.into_response(),
    }
}

// ---- The pid-and-child scenario (portable: std processes and files, Tokio's timer) -------------------------------

/// Writes `pid` and a newline to `path` whole: a temporary file next to it, then a rename.
pub fn write_pid_file(path: &Path, pid: u32) -> std::io::Result<()> {
    let mut temporary = path.as_os_str().to_owned();
    temporary.push(".tmp");
    std::fs::write(&temporary, format!("{pid}\n"))?;
    std::fs::rename(&temporary, path)
}

/// The pid in `path`, when the file holds one whole.
fn read_pid_file(path: &Path) -> Option<u32> {
    std::fs::read_to_string(path).ok()?.trim_end().parse().ok()
}

/// The stub's half of the pid-and-child scenario: writes its own pid to [`STUB_PID_FILE`] in `dir`, starts `exe`
/// as the child with [`PID_CHILD_FLAG`] naming [`CHILD_PID_FILE`] in `dir`, and returns once the child has written
/// its own pid there (at most 5 s; otherwise the child is killed and an error returned). The child is returned and
/// never waited for: it lives until something ends the process tree. Errors name no path.
pub async fn start_pid_and_child(dir: &Path, exe: &Path) -> Result<std::process::Child, String> {
    let child_file = dir.join(CHILD_PID_FILE);
    // A pid file from an earlier run must not be taken for this child's.
    match std::fs::remove_file(&child_file) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => {
            return Err(format!("{CHILD_PID_FILE}: {}", e.kind()))
        }
        _ => {}
    }
    write_pid_file(&dir.join(STUB_PID_FILE), std::process::id())
        .map_err(|e| format!("{STUB_PID_FILE}: {}", e.kind()))?;
    let mut flag = OsString::from(PID_CHILD_FLAG);
    flag.push(child_file.as_os_str());
    let mut child = std::process::Command::new(exe)
        .arg(flag)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .spawn()
        .map_err(|e| format!("cannot start the pid child: {}", e.kind()))?;
    let deadline = Instant::now() + CHILD_PID_WAIT;
    loop {
        if read_pid_file(&child_file) == Some(child.id()) {
            return Ok(child);
        }
        let failure = match child.try_wait() {
            Ok(Some(status)) => Some(format!("the pid child exited: {status}")),
            Err(e) => Some(format!("the pid child: {}", e.kind())),
            Ok(None) if Instant::now() >= deadline => Some(format!(
                "the pid child wrote no {CHILD_PID_FILE} within {CHILD_PID_WAIT:?}"
            )),
            Ok(None) => None,
        };
        if let Some(failure) = failure {
            let _ = child.kill();
            let _ = child.wait();
            return Err(failure);
        }
        tokio::time::sleep(Duration::from_millis(10)).await;
    }
}

/// The child's half of the pid-and-child scenario: writes its own pid to `pid_file`, then sleeps until it is killed.
/// Returns only on an error.
pub fn run_pid_child(pid_file: &Path) -> std::io::Result<Infallible> {
    write_pid_file(pid_file, std::process::id())?;
    loop {
        std::thread::sleep(Duration::from_secs(3600));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Error, ErrorKind};

    /// SO-CORR-007: descriptor exhaustion and per-connection aborts are worth retrying; a dead listener never recovers.
    #[test]
    fn accept_errors_are_retried_or_fatal_by_kind() {
        let retry = [
            Error::from_raw_os_error(24), // EMFILE
            Error::from_raw_os_error(23), // ENFILE
            Error::from_raw_os_error(12), // ENOMEM
            Error::from(ErrorKind::ConnectionAborted),
            Error::from(ErrorKind::ConnectionReset),
            Error::from(ErrorKind::Interrupted),
            Error::from(ErrorKind::WouldBlock),
            Error::from(ErrorKind::TimedOut),
        ];
        let fatal = [
            Error::from_raw_os_error(9),  // EBADF
            Error::from_raw_os_error(22), // EINVAL
            Error::from(ErrorKind::InvalidInput),
            Error::from(ErrorKind::NotConnected),
        ];
        let mut ran = 0;
        for e in &retry {
            assert!(!accept_error_is_fatal(e), "retry: {e:?}");
            ran += 1;
        }
        for e in &fatal {
            assert!(accept_error_is_fatal(e), "fatal: {e:?}");
            ran += 1;
        }
        assert_eq!(ran, retry.len() + fatal.len());
    }

    /// The first accept error is reported, then at most one per second.
    #[test]
    fn accept_error_reports_are_rate_limited() {
        let t0 = Instant::now();
        let mut limit = ErrorReports::default();
        assert!(limit.should_report(t0));
        assert!(!limit.should_report(t0 + Duration::from_millis(10)));
        assert!(!limit.should_report(t0 + Duration::from_millis(999)));
        assert!(limit.should_report(t0 + Duration::from_secs(1)));
        assert!(!limit.should_report(t0 + Duration::from_millis(1500)));
        assert!(limit.should_report(t0 + Duration::from_secs(2)));
        assert_eq!(limit.suppressed(), 3);
    }
}
