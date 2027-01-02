//! FR-016 (Studio #31, User Story 6 scenario 5, SC-008): the readiness race through the public start path,
//! `Core::start`, with a real child (the fake service) and an injected `PortPicker`, using only modes the fake
//! already has:
//!
//! - (a) `ready` answers the matching contract at once: the start is ready;
//! - (b) `never-ready` never binds its port, so readiness never comes within a short start budget: the budget is
//!   spent, which ends the start (no further launch), and the policy gives up;
//! - (c) `exit-at-start` exits at once without listening, and the test's own server answers the matching contract on
//!   the picked port only once the child is seen to have exited (`/proc/<pid>/stat` shows `Z`, or `/proc/<pid>` is
//!   gone): the outcome is the exit.
//!
//! Through `Core::start` the supervisor races the child's `wait()` during every check, so no public-path test can
//! make an exit and a matching answer arrive at the same moment; that tie stays with the unit tests of
//! `src/supervisor/mod.rs` (PLAN-CORRECTNESS-1-003 (a)), and op 004's unit test is not duplicated here.
#![cfg(target_os = "linux")]

mod common;

use std::sync::Arc;
use std::time::{Duration, Instant};

use common::*;
use studio_core::client::ContractClient;
use studio_core::discovery::MissingReason;
use studio_core::supervisor::{PortPicker, CAUSE_BUDGET};
use studio_core::{CheckOutcome, ContractPin, Core, CoreStatus, DegradedReason, ServiceEndpoint};

fn start(rig: &CoreRig) -> (Core, Watcher) {
    let (core, subscription) =
        Core::start(rig.config(Arc::new(FixedDiscovery(fake_service())))).expect("the core starts");
    (core, Watcher::new(subscription))
}

/// The cause of a `Stopped` + `ServiceMissing(Crashing)` status.
fn crash_cause(status: &CoreStatus) -> String {
    match &status.degraded {
        DegradedReason::ServiceMissing(m) => {
            assert_eq!(m.reason, MissingReason::Crashing, "{status:?}");
            m.detail.clone()
        }
        other => panic!("expected ServiceMissing(Crashing), got {other:?}"),
    }
}

// ---- (a) a matching answer before the budget runs out ------------------------------------------------------------

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn a_service_that_answers_the_matching_contract_at_once_is_ready() {
    let rig = CoreRig::new(&["ready"], None);
    let (core, mut watcher) = start(&rig);
    within(
        "ready",
        watcher.wait_for_nth("the service is ready", "Ready", 1),
    )
    .await;
    assert_eq!(
        watcher.sequence(),
        strings(&["Starting g1 a0", "Ready g1 a0"])
    );
    let endpoint = core.ready_endpoint().expect("ready has an endpoint");
    assert_eq!(
        rig.ports.picked(),
        vec![endpoint.port()],
        "the injected picker chose the port"
    );
    assert_eq!(rig.launch(0)["mode"], "ready");

    within("stop", core.stop()).await.expect("stop succeeds");
    wait_gone("the service", rig.launch_pid(0), Duration::from_secs(1)).await;
    assert_no_panics();
}

// ---- (b) readiness that never comes within the budget ------------------------------------------------------------

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn a_service_that_is_not_ready_when_the_budget_runs_out_is_a_failed_start() {
    let mut rig = CoreRig::new(&["never-ready"], None);
    let budget = Duration::from_millis(300);
    rig.timings.start_timeout = budget;
    // One failed start is enough to give up, so the scenario is the first start only.
    rig.policy.give_up_at = 1;
    let started = Instant::now();
    let (core, mut watcher) = start(&rig);
    within(
        "give-up",
        watcher.wait_for_nth("the supervisor gives up", "Stopped", 1),
    )
    .await;
    let elapsed = started.elapsed();
    assert_eq!(
        watcher.sequence(),
        strings(&[
            "Starting g1 a0",
            "Crashed g1 a0",
            "Stopped g1 a0 [missing:Crashing]"
        ])
    );
    let stopped = watcher.seen.last().expect("a last status");
    assert_eq!(crash_cause(stopped), CAUSE_BUDGET);
    assert!(
        elapsed >= budget,
        "the start ended when its budget ran out, not before: {elapsed:?}"
    );
    // A spent budget ends the start: the launch is not retried on another port.
    assert_eq!(rig.ports.picked().len(), 1, "{:?}", rig.ports.picked());
    assert_eq!(rig.launch(0)["mode"], "never-ready");
    assert!(!rig.launch_exists(1), "no second launch");
    wait_no_fakes(
        "the silent service is stopped",
        &rig.root,
        Duration::from_secs(1),
    )
    .await;
    within("stop", core.stop()).await.expect("stop succeeds");
    assert_no_panics();
}

// ---- (c) the exit is seen before the matching answer --------------------------------------------------------------

/// The rig's claiming picker, which also reports every port it hands out.
struct ReportingPorts {
    claims: Arc<claims::ClaimingPorts>,
    picked: tokio::sync::mpsc::UnboundedSender<u16>,
}

impl PortPicker for ReportingPorts {
    fn pick(&self, exclude: &[u16]) -> std::io::Result<u16> {
        let port = self.claims.pick(exclude)?;
        let _ = self.picked.send(port);
        Ok(port)
    }
}

/// The test's own server: every connection gets `answer` after its request head was read, then is closed. Aborted
/// on drop.
struct ContractServer(tokio::task::JoinHandle<()>);

impl Drop for ContractServer {
    fn drop(&mut self) {
        self.0.abort();
    }
}

fn serve_contract(listener: std::net::TcpListener, answer: Vec<u8>) -> ContractServer {
    use tokio::io::{AsyncReadExt as _, AsyncWriteExt as _};
    listener.set_nonblocking(true).expect("non-blocking");
    let listener = tokio::net::TcpListener::from_std(listener).expect("tokio listener");
    ContractServer(tokio::spawn(async move {
        let mut connections = tokio::task::JoinSet::new();
        while let Ok((mut stream, _)) = listener.accept().await {
            let answer = answer.clone();
            connections.spawn(async move {
                let mut head = Vec::new();
                let mut buf = [0u8; 1024];
                while !head.windows(4).any(|w| w == b"\r\n\r\n") {
                    match stream.read(&mut buf).await {
                        Ok(0) | Err(_) => return,
                        Ok(n) => head.extend_from_slice(&buf[..n]),
                    }
                }
                let _ = stream.write_all(&answer).await;
                let _ = stream.shutdown().await;
            });
            while connections.try_join_next().is_some() {}
        }
    }))
}

/// The pid launch `n` recorded, once its record exists (written whole, by rename, before the fake exits).
async fn launch_pid(rig_root: &std::path::Path, n: usize) -> i32 {
    let path = rig_root.join(format!("launch-{n}.json"));
    within("the launch record is written", async {
        while !path.exists() {
            tokio::time::sleep(Duration::from_millis(2)).await;
        }
    })
    .await;
    let text = std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("launch-{n}.json: {e}"));
    let record: serde_json::Value = serde_json::from_str(&text).expect("the launch record is JSON");
    record["pid"].as_i64().expect("pid") as i32
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn a_child_that_exited_before_the_matching_answer_ends_with_the_exit() {
    let mut rig = CoreRig::new(&["exit-at-start"], None);
    rig.policy.give_up_at = 1;
    let (tx, mut picked) = tokio::sync::mpsc::unbounded_channel();
    let mut config = rig.config(Arc::new(FixedDiscovery(fake_service())));
    config.ports = Arc::new(ReportingPorts {
        claims: rig.ports.clone(),
        picked: tx,
    });
    let bundle = std::fs::read(fixtures_dir().join("mission-status.openapi.json"))
        .expect("read the pinned bundle");
    let answer = http_ok("application/yaml", &bundle);

    let (core, subscription) = Core::start(config).expect("the core starts");
    let mut watcher = Watcher::new(subscription);

    // Every launch of the start exits at once; for each, the test serves the matching contract on the picked port
    // only after the child has exited.
    let mut servers = Vec::new();
    for n in 0..studio_core::supervisor::MAX_ATTEMPTS as usize {
        let port = within("a port is picked", picked.recv())
            .await
            .expect("the picker is alive");
        let root = rig.root.clone();
        let answer = answer.clone();
        servers.push(tokio::spawn(async move {
            let pid = launch_pid(&root, n).await;
            // Returns once `/proc/<pid>/stat` shows `Z` or `/proc/<pid>` is gone: the exit is observable.
            wait_gone("the child exits", pid, Duration::from_secs(2)).await;
            let listener = std::net::TcpListener::bind(("127.0.0.1", port))
                .unwrap_or_else(|e| panic!("serve on the picked port {port}: {e}"));
            (port, serve_contract(listener, answer))
        }));
    }
    let mut served = Vec::new();
    for server in servers {
        served.push(
            within("a server is up", server)
                .await
                .expect("the server task"),
        );
    }

    within(
        "give-up",
        watcher.wait_for_nth("the supervisor gives up", "Stopped", 1),
    )
    .await;
    assert_eq!(
        watcher.sequence(),
        strings(&[
            "Starting g1 a0",
            "Starting g2 a1",
            "Starting g3 a2",
            "Crashed g3 a0",
            "Stopped g3 a0 [missing:Crashing]"
        ])
    );
    let stopped = watcher.seen.last().expect("a last status");
    assert_eq!(
        crash_cause(stopped),
        "service exited: exit status: 1",
        "the outcome is the exit, not the matching answer"
    );
    for (n, (port, _)) in served.iter().enumerate() {
        assert_eq!(
            rig.launch(n)["argv"][1],
            format!("--mission-status.port={port}"),
            "launch {n} ran on the port the test served"
        );
    }
    // Positive control: the test's server answers the matching contract.
    let (port, _) = served.last().expect("a server");
    let endpoint = ServiceEndpoint::try_from(std::net::SocketAddr::from(([127, 0, 0, 1], *port)))
        .expect("a non-zero port");
    let outcome = within(
        "the control check",
        ContractClient::new(endpoint, &test_timings()).check_contract(&ContractPin::embedded()),
    )
    .await;
    assert!(
        matches!(outcome, CheckOutcome::Match { .. }),
        "the served contract matches: {outcome:?}"
    );

    within("stop", core.stop()).await.expect("stop succeeds");
    assert_no_panics();
}
