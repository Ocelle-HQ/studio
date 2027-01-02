//! Studio #20 (research R8, FR-024, FR-016): the stub's per-project scenarios. The core launches the service after
//! `env_clear()` with only `--mission-status.project-root=<root>` and `--mission-status.port=<n>`, so the stub's
//! command-line selection is unreachable; each scenario is selected by the file `studio-stub.scenario.json` in
//! `<root>/.studio-stub/fixtures`, next to the fixture copy. Every test launches the real binary exactly that way and
//! reads it through `studio-core`'s own client, so a scenario is judged by the core's rules.
//!
//! Scratch roots are fresh directories under the system temp directory, removed on drop (research R8).

use std::io::{BufRead, BufReader, Read};
use std::net::{SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::mpsc::{self, Receiver};
use std::time::{Duration, Instant};

use serde_json::{json, Value};
use studio_core::sse::{RawChange, StreamDiagnostic, UnavailableReason};
use studio_core::{
    ContractClient, ReadOutcome, ReadRequest, ServiceEndpoint, StreamEvent, StreamScope, Timings,
};

const STUB: &str = env!("CARGO_BIN_EXE_studio-stub");
const MISSION_ID: &str = "01JZAB3C4D5E6F7G8H9JKMNPQR";
const SCENARIO_FILE: &str = "studio-stub.scenario.json";
const STUB_PID_FILE: &str = "stub.pid";
const CHILD_PID_FILE: &str = "child.pid";
/// How long a test waits for anything the stub should do at once.
const PROMPT: Duration = Duration::from_secs(10);

// ---- Scratch projects -------------------------------------------------------------------------------------------

/// A fresh project root under the system temp directory, removed on drop (also while a failing test unwinds).
struct Scratch {
    root: PathBuf,
}

impl Scratch {
    /// A project whose `.studio-stub/fixtures` holds a copy of the workspace fixtures and, when given, the scenario.
    fn project(label: &str, scenario: Option<Value>) -> Self {
        static NEXT: AtomicUsize = AtomicUsize::new(0);
        let n = NEXT.fetch_add(1, Ordering::SeqCst);
        let root = std::env::temp_dir().join(format!(
            "studio-stub-scenario-{label}-{}-{n}",
            std::process::id()
        ));
        assert!(
            !root.exists(),
            "the scratch root {} already exists",
            root.display()
        );
        let fixtures = root.join(".studio-stub").join("fixtures");
        std::fs::create_dir_all(&fixtures).expect("create the scratch fixtures directory");
        let root = std::fs::canonicalize(&root).expect("canonical scratch root");
        let source = workspace_fixtures();
        for name in ["routes", "examples", "fixtures", "changes", "openapi"] {
            let file = format!("mission-status.{name}.json");
            std::fs::copy(
                source.join(&file),
                root.join(".studio-stub/fixtures").join(&file),
            )
            .expect("copy a fixture file");
        }
        if let Some(scenario) = scenario {
            std::fs::write(
                root.join(".studio-stub/fixtures").join(SCENARIO_FILE),
                serde_json::to_vec_pretty(&scenario).expect("scenario serializes"),
            )
            .expect("write the scenario");
        }
        Scratch { root }
    }

    fn fixtures(&self) -> PathBuf {
        self.root.join(".studio-stub").join("fixtures")
    }
}

impl Drop for Scratch {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.root);
    }
}

fn workspace_fixtures() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../contracts/fixtures")
}

fn oracle(name: &str) -> Value {
    let path = workspace_fixtures().join(format!("mission-status.{name}.json"));
    let text =
        std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("read {}: {e}", path.display()));
    serde_json::from_str(&text).expect("fixture file is JSON")
}

// ---- The launched stub -----------------------------------------------------------------------------------------

/// The stub as the core launches it: `env_clear()`, the project root as the working directory, and exactly the two
/// launch arguments. Killed on drop, with the child of the pid-and-child scenario when it wrote its pid file.
struct Launched {
    child: Child,
    port: u16,
    started: Instant,
    lines: Receiver<String>,
    fixtures: PathBuf,
}

impl Launched {
    fn start(project: &Scratch) -> Self {
        let probe = std::net::TcpListener::bind("127.0.0.1:0").expect("binds a probe port");
        let port = probe.local_addr().expect("probe address").port();
        drop(probe);
        let mut root_arg = std::ffi::OsString::from("--mission-status.project-root=");
        root_arg.push(project.root.as_os_str());
        let started = Instant::now();
        let mut child = Command::new(STUB)
            .env_clear()
            .current_dir(&project.root)
            .arg(root_arg)
            .arg(format!("--mission-status.port={port}"))
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .expect("studio-stub starts");
        let stdout = child.stdout.take().expect("stdout piped");
        let (tx, lines) = mpsc::channel();
        std::thread::spawn(move || {
            for line in BufReader::new(stdout).lines() {
                let Ok(line) = line else { return };
                if tx.send(line).is_err() {
                    return;
                }
            }
        });
        Launched {
            child,
            port,
            started,
            lines,
            fixtures: project.fixtures(),
        }
    }

    /// Waits up to `limit` for the `listening` line and returns the announced address.
    fn listening(&self, limit: Duration) -> SocketAddr {
        let line = self
            .lines
            .recv_timeout(limit)
            .unwrap_or_else(|e| panic!("no `listening` line within {limit:?}: {e}"));
        let addr: SocketAddr = line
            .strip_prefix("listening ")
            .unwrap_or_else(|| panic!("announcement: {line:?}"))
            .parse()
            .expect("the announced address parses");
        assert_eq!(
            addr.port(),
            self.port,
            "the stub serves the port it was given"
        );
        addr
    }

    fn client(&self) -> ContractClient {
        let timings = Timings {
            read_timeout: Duration::from_secs(5),
            idle_limit: Duration::from_secs(5),
            ..Timings::default()
        };
        ContractClient::new(
            ServiceEndpoint::loopback(self.port).expect("a non-zero port"),
            &timings,
        )
    }

    /// Waits for the process to exit by itself, within `limit`, and returns its code and stderr.
    fn exit_within(mut self, limit: Duration) -> (Option<i32>, String) {
        let deadline = Instant::now() + limit;
        loop {
            if let Some(status) = self.child.try_wait().expect("try_wait") {
                let mut stderr = String::new();
                if let Some(mut pipe) = self.child.stderr.take() {
                    let _ = pipe.read_to_string(&mut stderr);
                }
                return (status.code(), stderr);
            }
            assert!(
                Instant::now() < deadline,
                "the stub did not exit within {limit:?}"
            );
            std::thread::sleep(Duration::from_millis(10));
        }
    }
}

impl Drop for Launched {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
        if let Some(pid) = read_pid(&self.fixtures.join(CHILD_PID_FILE)) {
            kill_pid(pid);
        }
    }
}

#[cfg(unix)]
fn kill_pid(pid: u32) {
    let _ = Command::new("kill")
        .args(["-9", &pid.to_string()])
        .stderr(Stdio::null())
        .status();
}

#[cfg(windows)]
fn kill_pid(pid: u32) {
    let _ = Command::new("taskkill")
        .args(["/F", "/PID", &pid.to_string()])
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status();
}

/// The pid in `path`: one decimal number, an optional trailing newline. `None` when the file is absent or partial.
fn read_pid(path: &Path) -> Option<u32> {
    std::fs::read_to_string(path).ok()?.trim_end().parse().ok()
}

/// Waits up to `limit` for both pid files and returns `(stub, child)`.
fn wait_for_pid_files(fixtures: &Path, limit: Duration) -> (u32, u32) {
    let deadline = Instant::now() + limit;
    loop {
        let stub = read_pid(&fixtures.join(STUB_PID_FILE));
        let child = read_pid(&fixtures.join(CHILD_PID_FILE));
        if let (Some(stub), Some(child)) = (stub, child) {
            return (stub, child);
        }
        assert!(
            Instant::now() < deadline,
            "the pid files were not both written within {limit:?} (stub {stub:?}, child {child:?})"
        );
        std::thread::sleep(Duration::from_millis(10));
    }
}

fn scenario(operations: Value) -> Option<Value> {
    Some(json!({ "operations": operations }))
}

fn mission() -> StreamScope {
    StreamScope::Mission {
        mission_id: MISSION_ID.to_owned(),
        cursor: None,
    }
}

async fn first_item(client: &ContractClient) -> StreamEvent {
    let mut stream = tokio::time::timeout(PROMPT, client.open_stream(mission()))
        .await
        .expect("the stream opens in time")
        .expect("a valid scope");
    tokio::time::timeout(PROMPT, stream.next())
        .await
        .expect("a first item in time")
        .expect("the stream has a first item")
}

async fn read_project(client: &ContractClient) -> (u16, Option<String>, Vec<u8>) {
    let request = ReadRequest {
        operation_id: "getProject",
        path: &[],
        query: &[],
    };
    match tokio::time::timeout(PROMPT, client.read(&request))
        .await
        .expect("the read answers in time")
    {
        ReadOutcome::Answer {
            status,
            content_type,
            body,
        } => (
            status,
            content_type.map(|v| v.to_str().expect("ASCII content type").to_owned()),
            body.to_vec(),
        ),
        other => panic!("expected an answer, got {other:?}"),
    }
}

fn unavailable(reason: UnavailableReason) -> StreamEvent {
    StreamEvent::Unavailable {
        reason,
        status: None,
        body: None,
    }
}

fn default_project() -> Value {
    oracle("examples")["Project.example"]["value"].clone()
}

/// The first `changes.json` item as a mission-scoped stream relays it.
fn first_change() -> RawChange {
    let item = &oracle("changes")["items"][0];
    RawChange {
        event: item["event"].as_str().expect("an event").to_owned(),
        cursor: item["scopedId"].as_str().map(str::to_owned),
        data: serde_json::to_vec(&item["data"])
            .expect("data serializes")
            .into(),
    }
}

// ---- Stream scenarios -------------------------------------------------------------------------------------------

#[tokio::test]
async fn a_malformed_stream_frame_is_selected_from_the_project() {
    let project = Scratch::project(
        "malformed-frame",
        scenario(json!({ "streamEvents": ["malformed-frame"] })),
    );
    let stub = Launched::start(&project);
    stub.listening(PROMPT);
    assert_eq!(
        first_item(&stub.client()).await,
        unavailable(UnavailableReason::MalformedFrame)
    );
}

#[tokio::test]
async fn malformed_change_data_is_selected_from_the_project() {
    let project = Scratch::project(
        "malformed-data",
        scenario(json!({ "streamEvents": ["malformed-data"] })),
    );
    let stub = Launched::start(&project);
    stub.listening(PROMPT);
    assert_eq!(
        first_item(&stub.client()).await,
        unavailable(UnavailableReason::MalformedData)
    );
}

#[tokio::test]
async fn an_unknown_event_kind_comes_first_and_the_stream_goes_on() {
    let project = Scratch::project(
        "unknown-event",
        scenario(json!({ "streamEvents": ["unknown-event"] })),
    );
    let stub = Launched::start(&project);
    stub.listening(PROMPT);
    let mut stream = tokio::time::timeout(PROMPT, stub.client().open_stream(mission()))
        .await
        .expect("opens in time")
        .expect("a valid scope");
    let first = tokio::time::timeout(PROMPT, stream.next())
        .await
        .expect("a first item in time");
    assert_eq!(
        first,
        Some(StreamEvent::Diagnostic(StreamDiagnostic::UnknownEvent {
            event: "studio-stub-unknown".to_owned()
        }))
    );
    let second = tokio::time::timeout(PROMPT, stream.next())
        .await
        .expect("a second item in time");
    assert_eq!(second, Some(StreamEvent::Change(first_change())));
}

// ---- Read scenarios and per-request sequencing ------------------------------------------------------------------

#[tokio::test]
async fn a_malformed_read_body_is_selected_from_the_project() {
    let project = Scratch::project(
        "malformed-body",
        scenario(json!({ "getProject": ["malformed-body"] })),
    );
    let stub = Launched::start(&project);
    stub.listening(PROMPT);
    let client = stub.client();
    // A one-step sequence: its step repeats for every later request.
    for n in 1..=2 {
        let (status, content_type, body) = read_project(&client).await;
        assert_eq!(status, 200, "request {n}");
        assert_eq!(
            content_type.as_deref(),
            Some("application/json"),
            "request {n}"
        );
        assert!(!body.is_empty(), "request {n}: a body");
        assert!(
            serde_json::from_slice::<Value>(&body).is_err(),
            "request {n}: the body is not JSON: {}",
            String::from_utf8_lossy(&body)
        );
    }
}

#[tokio::test]
async fn reads_follow_the_sequence_one_request_at_a_time() {
    let project = Scratch::project(
        "sequence-read",
        scenario(json!({ "getProject": ["malformed-body", "default"] })),
    );
    let stub = Launched::start(&project);
    stub.listening(PROMPT);
    let client = stub.client();
    let (status, _, body) = read_project(&client).await;
    assert_eq!(status, 200);
    assert!(
        serde_json::from_slice::<Value>(&body).is_err(),
        "the first read is malformed"
    );
    // The next read is valid, and so is every one after the end of the sequence.
    for n in 2..=3 {
        let (status, content_type, body) = read_project(&client).await;
        assert_eq!(status, 200, "request {n}");
        assert_eq!(
            content_type.as_deref(),
            Some("application/json"),
            "request {n}"
        );
        let value: Value = serde_json::from_slice(&body).expect("a JSON body");
        assert_eq!(value, default_project(), "request {n}");
    }
}

#[tokio::test]
async fn streams_follow_the_sequence_one_open_at_a_time() {
    let project = Scratch::project(
        "sequence-stream",
        scenario(json!({ "streamEvents": ["malformed-frame", "default"] })),
    );
    let stub = Launched::start(&project);
    stub.listening(PROMPT);
    let client = stub.client();
    assert_eq!(
        first_item(&client).await,
        unavailable(UnavailableReason::MalformedFrame)
    );
    // The reopen replays `changes.json` from its first item.
    assert_eq!(
        first_item(&client).await,
        StreamEvent::Change(first_change())
    );
}

#[tokio::test]
async fn a_step_that_does_not_fit_its_operation_stops_the_stub_before_it_listens() {
    // A stream step on a read operation cannot be served: the stub refuses the scenario at load.
    let project = Scratch::project(
        "misfit",
        scenario(json!({ "getProject": ["malformed-frame"] })),
    );
    let stub = Launched::start(&project);
    let (code, stderr) = stub.exit_within(PROMPT);
    assert_eq!(code, Some(1), "stderr: {stderr}");
    assert!(
        stderr.contains("getProject"),
        "stderr names the operation: {stderr}"
    );
    let root = project.root.display().to_string();
    assert!(!stderr.contains(&root), "no path on stderr: {stderr}");
}

// ---- The pid-and-child scenario ---------------------------------------------------------------------------------

#[tokio::test]
async fn pid_and_child_writes_both_pids_and_refuses_connections_until_the_serve_delay_ends() {
    const DELAY: Duration = Duration::from_millis(3000);
    let project = Scratch::project(
        "pid-and-child",
        Some(json!({ "pidAndChild": { "serveDelayMs": DELAY.as_millis() as u64 } })),
    );
    let stub = Launched::start(&project);
    let (stub_pid, child_pid) = wait_for_pid_files(&project.fixtures(), Duration::from_secs(2));
    assert_eq!(
        stub_pid,
        stub.child.id(),
        "stub.pid holds the stub's own pid"
    );
    assert_ne!(child_pid, stub_pid, "the child has its own pid");
    assert_ne!(child_pid, 0);
    #[cfg(target_os = "linux")]
    {
        // The child is the stub's own, and it is running.
        let stat = std::fs::read_to_string(format!("/proc/{child_pid}/stat"))
            .expect("the child is running");
        let after = &stat[stat.rfind(')').expect("a stat line") + 1..];
        let mut fields = after.split_whitespace();
        let state = fields.next().expect("a state");
        let ppid: u32 = fields.next().expect("a ppid").parse().expect("a number");
        assert_ne!(state, "Z", "the child is not a zombie");
        assert_eq!(ppid, stub_pid, "the stub started the child");
    }
    // Before the delay ends, nothing accepts connections on the port.
    let refused = TcpStream::connect_timeout(
        &SocketAddr::from(([127, 0, 0, 1], stub.port)),
        Duration::from_millis(500),
    );
    let at = stub.started.elapsed();
    match refused {
        Err(e) => assert_eq!(e.kind(), std::io::ErrorKind::ConnectionRefused, "{e}"),
        Ok(_) => panic!("a connection was accepted {at:?} after the start"),
    }
    assert!(
        at < DELAY,
        "the refusal was checked before the delay ended ({at:?})"
    );
    // After it, the stub listens and serves.
    stub.listening(DELAY + PROMPT);
    assert!(
        stub.started.elapsed() >= DELAY,
        "listening after {:?}, before the {DELAY:?} delay",
        stub.started.elapsed()
    );
    let (status, _, body) = read_project(&stub.client()).await;
    assert_eq!(status, 200);
    assert_eq!(
        serde_json::from_slice::<Value>(&body).expect("JSON"),
        default_project()
    );
}

#[tokio::test]
async fn pid_and_child_without_a_delay_serves_once_both_pids_are_written() {
    let project = Scratch::project("pid-and-child-now", Some(json!({ "pidAndChild": {} })));
    let stub = Launched::start(&project);
    stub.listening(PROMPT);
    // Both files exist by the time the stub announces itself.
    let stub_pid = read_pid(&project.fixtures().join(STUB_PID_FILE));
    let child_pid = read_pid(&project.fixtures().join(CHILD_PID_FILE));
    assert_eq!(stub_pid, Some(stub.child.id()));
    assert!(
        child_pid.is_some_and(|pid| Some(pid) != stub_pid),
        "child pid {child_pid:?}"
    );
    let (status, _, _) = read_project(&stub.client()).await;
    assert_eq!(status, 200);
}
