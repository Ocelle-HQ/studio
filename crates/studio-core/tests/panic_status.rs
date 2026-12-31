//! FR-005, SC-002 (Studio #31): after a supervisor panic the published status becomes the terminal `Stopped` +
//! `SupervisorPanicked` within 1 s; a retry then does nothing and `stop()` reports the panic; a quit is unchanged.
//!
//! Its own test binary, with the panic counter of `tests/panic_probe.rs`: each test panics on purpose and checks that
//! the counter saw exactly its own panic, by its message.
#![cfg(unix)]

mod common;

use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use common::*;
use studio_core::discovery::{Discovery, MissingReason, ServiceMissing};
use studio_core::supervisor::TokioSleeper;
use studio_core::{
    connection_state_hint, spawn_supervisor, Core, CoreStatus, DegradedReason, PortPicker,
    StatusSink, Subscription, SupervisionState, SupervisorConfig, SupervisorPanicked,
};

/// The bound of SC-002.
const TERMINAL_WITHIN: Duration = Duration::from_secs(1);

/// A path that is never launched: both panics happen before any spawn.
fn never_launched() -> PathBuf {
    PathBuf::from("/nonexistent/studio-fake-service")
}

fn terminal(generation: u64) -> CoreStatus {
    CoreStatus {
        state: SupervisionState::Stopped,
        degraded: DegradedReason::SupervisorPanicked,
        generation,
        attempt: 0,
        left_initial_start: true,
    }
}

/// How many recorded panics carry `message`.
fn panics_saying(message: &str) -> usize {
    recorded_panics()
        .iter()
        .filter(|r| r.message == message)
        .count()
}

/// Receives until a `Stopped` status arrives, failing when none arrives within [`TERMINAL_WITHIN`] of `since`.
async fn until_stopped(
    subscription: &mut Subscription,
    seen: &mut Vec<CoreStatus>,
    since: impl Fn() -> Instant,
) -> Duration {
    loop {
        let next = tokio::time::timeout(TERMINAL_WITHIN * 2, subscription.receiver.recv()).await;
        match next {
            Ok(Ok(status)) => {
                let stopped = status.state == SupervisionState::Stopped;
                seen.push(status);
                if stopped {
                    let took = since().elapsed();
                    eprintln!("panic_status: terminal status {took:?} after the panic");
                    assert!(
                        took <= TERMINAL_WITHIN,
                        "terminal status after {took:?}; seen {seen:?}"
                    );
                    return took;
                }
            }
            other => panic!("no terminal status: {other:?}; seen {seen:?}"),
        }
    }
}

/// Retry and stop after the terminal status: no discovery runs, nothing is published, `stop()` reports the panic.
async fn retry_and_stop_change_nothing(
    core: &Core,
    subscription: &mut Subscription,
    discoveries: &AtomicUsize,
    expected: &CoreStatus,
) {
    let before = discoveries.load(Ordering::SeqCst);
    core.retry();
    for _ in 0..50 {
        tokio::task::yield_now().await;
    }
    assert_eq!(
        discoveries.load(Ordering::SeqCst),
        before,
        "a retry ran discovery"
    );
    assert_eq!(core.status(), *expected);
    let stopped = within("stop answers", core.stop()).await;
    assert_eq!(stopped, Err(SupervisorPanicked));
    for _ in 0..50 {
        tokio::task::yield_now().await;
    }
    assert_eq!(discoveries.load(Ordering::SeqCst), before);
    assert_eq!(core.status(), *expected);
    assert!(
        matches!(
            subscription.receiver.try_recv(),
            Err(tokio::sync::broadcast::error::TryRecvError::Empty)
        ),
        "nothing is published after the terminal status"
    );
}

// ---- A panic before any publish: `Discovery::locate` --------------------------------------------------------------

const LOCATE_PANIC: &str = "deliberate panic in Discovery::locate";

struct PanickingDiscovery {
    calls: Arc<AtomicUsize>,
}

impl Discovery for PanickingDiscovery {
    fn locate(&self) -> Result<PathBuf, ServiceMissing> {
        self.calls.fetch_add(1, Ordering::SeqCst);
        panic!("{LOCATE_PANIC}");
    }
}

/// Records every published status, in order.
#[derive(Default)]
struct RecordingSink(Mutex<Vec<CoreStatus>>);

impl StatusSink for RecordingSink {
    fn publish(&self, status: CoreStatus) {
        self.0
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner())
            .push(status);
    }
}

/// A picker that never finds a port: every start fails before a launch.
struct NoPorts;

impl PortPicker for NoPorts {
    fn pick(&self, _exclude: &[u16]) -> std::io::Result<u16> {
        Err(std::io::Error::new(
            std::io::ErrorKind::AddrNotAvailable,
            "no port in this test",
        ))
    }
}

#[tokio::test(flavor = "current_thread")]
async fn a_panic_in_discovery_before_any_publish_ends_in_the_terminal_status_of_generation_1() {
    let _ = panic_counter();
    let calls = Arc::new(AtomicUsize::new(0));
    let rig = CoreRig::new(&["ready"], None);
    let started = Instant::now();
    let (core, mut subscription) = Core::start(rig.config(Arc::new(PanickingDiscovery {
        calls: calls.clone(),
    })))
    .expect("the core starts");
    let mut seen = vec![subscription.initial.clone()];
    until_stopped(&mut subscription, &mut seen, || started).await;

    let expected = terminal(1);
    assert_eq!(seen.last(), Some(&expected), "seen {seen:?}");
    assert_eq!(
        seen.len(),
        2,
        "Starting, then the terminal status: {seen:?}"
    );
    assert_eq!(core.status(), expected);
    assert_eq!(
        connection_state_hint(&core.status()),
        Some("degraded: service-missing")
    );
    assert_eq!(calls.load(Ordering::SeqCst), 1);
    assert_eq!(panics_saying(LOCATE_PANIC), 1, "the counter saw the panic");

    retry_and_stop_change_nothing(&core, &mut subscription, &calls, &expected).await;

    // A quit (no panic) publishes today's status: the `Stopped` with no reason, and nothing after it.
    let sink = Arc::new(RecordingSink::default());
    let config = rig.config(Arc::new(FixedDiscovery(never_launched())));
    let handle = spawn_supervisor(
        SupervisorConfig {
            project_root: config.project_root,
            discovery: config.discovery,
            contract: config.contract,
            timings: config.timings,
            policy: config.policy,
            ports: Arc::new(NoPorts),
            clock: config.clock,
            sleeper: Arc::new(TokioSleeper),
            env_passthrough: Vec::new(),
        },
        sink.clone(),
        &tokio::runtime::Handle::current(),
    );
    assert_eq!(within("join", handle.join()).await, Ok(()));
    let published: Vec<String> = sink
        .0
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
        .iter()
        .map(project)
        .collect();
    assert_eq!(
        published,
        [
            "Starting g1 a0",
            "Crashed g1 a0",
            "Backoff(500ms) g1 a0",
            "Stopped g1 a0"
        ]
    );
    let last = sink
        .0
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
        .last()
        .cloned();
    assert_eq!(
        last,
        Some(CoreStatus {
            state: SupervisionState::Stopped,
            degraded: DegradedReason::None,
            generation: 1,
            attempt: 0,
            left_initial_start: true,
        })
    );
    assert_eq!(panics_saying(LOCATE_PANIC), 1, "the quit panicked nothing");
}

// ---- A panic after `Starting`: `PortPicker::pick` -----------------------------------------------------------------

const PICK_PANIC: &str = "deliberate panic in PortPicker::pick";

/// Fails its first pick (the start crashes and backs off) and panics on the second, in the start of generation 2.
struct PanickingPicker {
    calls: AtomicUsize,
    panicked_at: Mutex<Option<Instant>>,
}

impl PortPicker for PanickingPicker {
    fn pick(&self, _exclude: &[u16]) -> std::io::Result<u16> {
        if self.calls.fetch_add(1, Ordering::SeqCst) == 0 {
            return Err(std::io::Error::new(
                std::io::ErrorKind::AddrNotAvailable,
                "the first pick fails",
            ));
        }
        *self
            .panicked_at
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner()) = Some(Instant::now());
        panic!("{PICK_PANIC}");
    }
}

/// Finds the never-launched path and counts its calls.
struct CountingDiscovery {
    calls: Arc<AtomicUsize>,
}

impl Discovery for CountingDiscovery {
    fn locate(&self) -> Result<PathBuf, ServiceMissing> {
        self.calls.fetch_add(1, Ordering::SeqCst);
        Ok(never_launched())
    }
}

#[tokio::test(flavor = "current_thread")]
async fn a_panic_in_the_port_picker_after_starting_ends_in_the_terminal_status_of_the_last_generation(
) {
    let _ = panic_counter();
    let calls = Arc::new(AtomicUsize::new(0));
    let picker = Arc::new(PanickingPicker {
        calls: AtomicUsize::new(0),
        panicked_at: Mutex::new(None),
    });
    let rig = CoreRig::new(&["ready"], None);
    let mut config = rig.config(Arc::new(CountingDiscovery {
        calls: calls.clone(),
    }));
    config.ports = picker.clone();
    let started = Instant::now();
    let (core, mut subscription) = Core::start(config).expect("the core starts");
    let mut seen = vec![subscription.initial.clone()];
    let since = || {
        picker
            .panicked_at
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner())
            .unwrap_or(started)
    };
    until_stopped(&mut subscription, &mut seen, since).await;

    let sequence: Vec<String> = seen.iter().map(project).collect();
    assert_eq!(
        sequence,
        [
            "Starting g1 a0",
            "Crashed g1 a0",
            "Backoff(500ms) g1 a0",
            "Starting g2 a0",
            "Stopped g2 a0 [unknown]",
        ]
    );
    let expected = terminal(2);
    assert_eq!(seen.last(), Some(&expected));
    assert_eq!(core.status(), expected);
    assert_eq!(
        connection_state_hint(&core.status()),
        Some("degraded: service-missing")
    );
    assert_eq!(picker.calls.load(Ordering::SeqCst), 2);
    assert_eq!(calls.load(Ordering::SeqCst), 2);
    assert_eq!(panics_saying(PICK_PANIC), 1, "the counter saw the panic");

    retry_and_stop_change_nothing(&core, &mut subscription, &calls, &expected).await;
    assert_eq!(picker.calls.load(Ordering::SeqCst), 2);
}

#[test]
fn the_hint_of_the_terminal_status_is_degraded_service_missing() {
    let status = terminal(1);
    assert_eq!(
        connection_state_hint(&status),
        Some("degraded: service-missing")
    );
    // The service-missing row itself is unchanged.
    let missing = CoreStatus {
        degraded: DegradedReason::ServiceMissing(ServiceMissing {
            reason: MissingReason::NotFound,
            detail: String::new(),
        }),
        ..status
    };
    assert_eq!(
        connection_state_hint(&missing),
        Some("degraded: service-missing")
    );
}
