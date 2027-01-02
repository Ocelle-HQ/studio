//! FR-009 (Studio #31, User Story 5 scenario 3; research.md R8): a spawn that fails with a transient error (`ETXTBSY`,
//! `EAGAIN`) is retried once, immediately; a second transient failure, or any other spawn error, is reported as
//! "cannot execute", as before.
//!
//! The attempts are counted only through the injected `SupervisorHooks::spawn_fault`, which is consulted before each
//! real spawn: a spawn error leaves no other trace (no failure-log entry, no launch record).
#![cfg(target_os = "linux")]

mod common;

use std::io;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use common::*;
use studio_core::discovery::MissingReason;
use studio_core::status::{CoreStatus, DegradedReason, SupervisionState};
use studio_core::supervisor::{spawn_supervisor_with_hooks, SupervisorHooks};
use studio_core::supervisor::{StatusSink, SupervisorConfig};

fn lock<T>(m: &Mutex<T>) -> std::sync::MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

#[derive(Default)]
struct RecordingSink(Mutex<Vec<CoreStatus>>);

impl StatusSink for RecordingSink {
    fn publish(&self, status: CoreStatus) {
        lock(&self.0).push(status);
    }
}

impl RecordingSink {
    fn all(&self) -> Vec<CoreStatus> {
        lock(&self.0).clone()
    }

    /// The first `Ready` or `Stopped`, failing by name at the harness deadline.
    async fn first_outcome(&self, what: &str) -> CoreStatus {
        within(what, async {
            loop {
                if let Some(status) = self.all().into_iter().find(|s| {
                    matches!(
                        s.state,
                        SupervisionState::Ready { .. } | SupervisionState::Stopped
                    )
                }) {
                    return status;
                }
                tokio::time::sleep(Duration::from_millis(5)).await;
            }
        })
        .await
    }
}

fn supervisor_config(rig: &CoreRig) -> SupervisorConfig {
    let config = rig.config(Arc::new(FixedDiscovery(fake_service())));
    SupervisorConfig {
        project_root: config.project_root,
        discovery: config.discovery,
        contract: config.contract,
        timings: config.timings,
        policy: config.policy,
        ports: config.ports,
        clock: config.clock,
        sleeper: config.sleeper,
        env_passthrough: config.env_passthrough,
    }
}

/// A fault injector that fails the attempts named in `faults` with the given OS error and records every attempt
/// number it is asked about.
fn injector(faults: &[(u32, i32)]) -> (SupervisorHooks, Arc<Mutex<Vec<u32>>>) {
    let faults = faults.to_vec();
    let asked = Arc::new(Mutex::new(Vec::new()));
    let seen = asked.clone();
    let hooks = SupervisorHooks {
        spawn_fault: Arc::new(move |attempt: u32| -> Option<io::Error> {
            lock(&seen).push(attempt);
            faults
                .iter()
                .find(|(at, _)| *at == attempt)
                .map(|(_, errno)| io::Error::from_raw_os_error(*errno))
        }),
        ..SupervisorHooks::default()
    };
    (hooks, asked)
}

/// Starts a `ready` service with `faults` injected and returns the first outcome and the attempts asked about.
async fn start_with_faults(faults: &[(u32, i32)]) -> (CoreStatus, Vec<u32>) {
    let rig = CoreRig::new(&["ready"], None);
    let (hooks, asked) = injector(faults);
    let sink = Arc::new(RecordingSink::default());
    let handle = spawn_supervisor_with_hooks(
        supervisor_config(&rig),
        hooks,
        sink.clone(),
        &tokio::runtime::Handle::current(),
    );
    let outcome = sink.first_outcome("the start ends").await;
    within("stop", handle.stop()).await.expect("stop succeeds");
    wait_no_fakes("the service", &rig.root, Duration::from_secs(2)).await;
    let asked = lock(&asked).clone();
    (outcome, asked)
}

fn assert_ready(outcome: &CoreStatus) {
    assert!(
        matches!(outcome.state, SupervisionState::Ready { .. }),
        "expected Ready, got {outcome:?}"
    );
}

fn assert_cannot_execute(outcome: &CoreStatus) {
    assert_eq!(outcome.state, SupervisionState::Stopped, "{outcome:?}");
    match &outcome.degraded {
        DegradedReason::ServiceMissing(m) => {
            assert_eq!(m.reason, MissingReason::CannotExecute, "{m:?}");
            assert!(m.detail.contains("cannot start the service"), "{m:?}");
        }
        other => panic!("expected the service to be missing, got {other:?}"),
    }
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn text_file_busy_once_is_retried_and_the_start_succeeds() {
    let (outcome, asked) = start_with_faults(&[(1, libc::ETXTBSY)]).await;
    assert_eq!(asked, vec![1, 2], "the injector is asked before each spawn");
    assert_ready(&outcome);
    assert_no_panics();
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn resource_unavailable_once_is_retried_and_the_start_succeeds() {
    let (outcome, asked) = start_with_faults(&[(1, libc::EAGAIN)]).await;
    assert_eq!(asked, vec![1, 2], "the injector is asked before each spawn");
    assert_ready(&outcome);
    assert_no_panics();
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn a_second_transient_error_is_cannot_execute_with_no_third_attempt() {
    let (outcome, asked) = start_with_faults(&[(1, libc::ETXTBSY), (2, libc::EAGAIN)]).await;
    assert_eq!(asked, vec![1, 2], "exactly two attempts, no third");
    assert_cannot_execute(&outcome);
    assert_no_panics();
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn a_non_transient_error_is_cannot_execute_after_one_attempt() {
    let (outcome, asked) = start_with_faults(&[(1, libc::EACCES)]).await;
    assert_eq!(asked, vec![1], "a non-transient error is not retried");
    assert_cannot_execute(&outcome);
    assert_no_panics();
}

/// Regression (T039, PLAN-CI-PERF-1-001): a real `ETXTBSY`. A private copy of the fake service is held open for
/// writing, so every spawn of it fails with "text file busy", and the start reports "cannot execute" (the base did
/// so too). The shared fake service is never opened for writing: other tests launch it in parallel.
#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn a_busy_executable_is_still_cannot_execute() {
    let rig = CoreRig::new(&["ready"], None);
    let scratch = TempDir::new("busy-fake");
    let copy = scratch.path().join("studio-fake-service");
    std::fs::copy(fake_service(), &copy).expect("copy the fake service");
    let writer = std::fs::OpenOptions::new()
        .write(true)
        .open(&copy)
        .expect("open the copy for writing");
    let defaults = supervisor_config(&rig);
    let config = SupervisorConfig {
        discovery: Arc::new(FixedDiscovery(copy.clone())),
        ..defaults
    };
    let sink = Arc::new(RecordingSink::default());
    let handle = spawn_supervisor_with_hooks(
        config,
        SupervisorHooks::default(),
        sink.clone(),
        &tokio::runtime::Handle::current(),
    );
    let outcome = sink.first_outcome("the start ends").await;
    assert_cannot_execute(&outcome);
    let busy = io::Error::from_raw_os_error(libc::ETXTBSY).to_string();
    match &outcome.degraded {
        DegradedReason::ServiceMissing(m) => assert!(m.detail.contains(&busy), "{m:?}"),
        other => panic!("expected the service to be missing, got {other:?}"),
    }
    within("stop", handle.stop()).await.expect("stop succeeds");
    drop(writer);
    assert!(!rig.launch_exists(0), "nothing was launched");
    assert_no_panics();
}
