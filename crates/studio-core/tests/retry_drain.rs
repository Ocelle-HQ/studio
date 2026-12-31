//! FR-006 (Studio #31, User Story 5 scenarios 4 and 7, SC-006): retries queued before the supervisor publishes
//! `Stopped` are drained, so two retries sent back to back give exactly one discovery; a retry sent after the host
//! has observed a `Stopped` is always honoured.
//!
//! The discovery count is read only after `handle.stop()` has returned: the supervisor processes its commands in
//! order, so every earlier retry has run by then and the count does not depend on timing. The accepted window between
//! the drain and the `Stopped` publish (research.md R5) is not asserted either way.
#![cfg(unix)]

mod common;

use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Condvar, Mutex};
use std::time::Duration;

use common::*;
use studio_core::discovery::{Discovery, MissingReason, ServiceMissing};
use studio_core::status::{CoreStatus, DegradedReason, SupervisionState};
use studio_core::supervisor::{spawn_supervisor_with_hooks, SupervisorHooks};
use studio_core::supervisor::{StatusSink, SupervisorConfig};

fn lock<T>(m: &Mutex<T>) -> std::sync::MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

/// A discovery that counts its calls. The first `locate()` fails at once; every later one waits until the gate is
/// open (at most [`HARNESS_DEADLINE`]) and then fails. The gate, once opened, stays open.
struct GatedDiscovery {
    calls: AtomicUsize,
    open: Mutex<bool>,
    opened: Condvar,
}

impl GatedDiscovery {
    fn new() -> Arc<Self> {
        Arc::new(Self {
            calls: AtomicUsize::new(0),
            open: Mutex::new(false),
            opened: Condvar::new(),
        })
    }

    fn open_for_good(&self) {
        *lock(&self.open) = true;
        self.opened.notify_all();
    }

    fn calls(&self) -> usize {
        self.calls.load(Ordering::SeqCst)
    }
}

impl Discovery for GatedDiscovery {
    fn locate(&self) -> Result<PathBuf, ServiceMissing> {
        let call = self.calls.fetch_add(1, Ordering::SeqCst) + 1;
        if call > 1 {
            let open = lock(&self.open);
            // Bounded: a gate that is never opened lets the call fail after the deadline instead of hanging.
            let _ = self
                .opened
                .wait_timeout_while(open, HARNESS_DEADLINE, |open| !*open)
                .unwrap_or_else(|poisoned| poisoned.into_inner());
        }
        Err(ServiceMissing {
            reason: MissingReason::NotFound,
            detail: format!("gated discovery, call {call}"),
        })
    }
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

    fn stopped_count(&self) -> usize {
        self.all()
            .iter()
            .filter(|s| s.state == SupervisionState::Stopped)
            .count()
    }

    /// Waits until at least `n` `Stopped` statuses were published, failing by name at the harness deadline.
    async fn wait_stopped(&self, what: &str, n: usize) {
        within(what, async {
            while self.stopped_count() < n {
                tokio::time::sleep(Duration::from_millis(2)).await;
            }
        })
        .await
    }
}

fn supervisor_config(rig: &CoreRig, discovery: Arc<dyn Discovery>) -> SupervisorConfig {
    let config = rig.config(discovery);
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

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn a_double_retry_runs_one_discovery_and_a_later_retry_runs_one_more() {
    let rig = CoreRig::new(&["ready"], None);
    let discovery = GatedDiscovery::new();
    let sink = Arc::new(RecordingSink::default());
    let handle = spawn_supervisor_with_hooks(
        supervisor_config(&rig, discovery.clone()),
        SupervisorHooks::default(),
        sink.clone(),
        &tokio::runtime::Handle::current(),
    );
    sink.wait_stopped("the first Stopped", 1).await;

    // Scenario 4: two retries back to back. The supervisor takes the first and waits in `locate()` until the gate
    // opens, so the second is queued before the next `Stopped` is published.
    handle.retry();
    handle.retry();
    discovery.open_for_good();
    sink.wait_stopped("the Stopped after the double retry", 2)
        .await;

    // Scenario 7: one retry after the host has observed that `Stopped` is honoured.
    handle.retry();
    sink.wait_stopped("the Stopped after the single retry", 3)
        .await;

    within("stop", handle.stop()).await.expect("stop succeeds");
    // Read only now: every earlier command has been processed.
    assert_eq!(
        discovery.calls(),
        3,
        "one discovery at the start, one for the double retry, one for the single retry; statuses {:?}",
        sink.all()
    );
    let stopped: Vec<CoreStatus> = sink
        .all()
        .into_iter()
        .filter(|s| s.state == SupervisionState::Stopped)
        .collect();
    assert_eq!(stopped.len(), 3, "{stopped:?}");
    for status in &stopped {
        match &status.degraded {
            DegradedReason::ServiceMissing(m) => assert_eq!(m.reason, MissingReason::NotFound),
            other => panic!("expected the service to be missing, got {other:?}"),
        }
    }
    assert_no_panics();
}
