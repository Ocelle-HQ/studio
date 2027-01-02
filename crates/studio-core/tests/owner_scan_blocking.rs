//! FR-008 (Studio #31, User Story 5 scenario 2, SC-004; research.md R7): the listening-socket ownership scan does not
//! run on an async worker thread. An injected `SupervisorHooks::ownership_probe` records that it ran and blocks
//! 300 ms; on a current-thread runtime an unrelated timer must keep firing on time (at most 50 ms late) meanwhile.
#![cfg(target_os = "linux")]

mod common;

use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use common::*;
use studio_core::status::{CoreStatus, SupervisionState};
use studio_core::supervisor::{spawn_supervisor_with_hooks, SupervisorHooks};
use studio_core::supervisor::{StatusSink, SupervisorConfig};

/// How long the injected probe blocks.
const SCAN: Duration = Duration::from_millis(300);
/// The timer's period.
const TICK: Duration = Duration::from_millis(10);
/// SC-004: the most a tick may be late while the scan runs.
const MAX_LATE: Duration = Duration::from_millis(50);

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

#[tokio::test(flavor = "current_thread")]
async fn the_ownership_scan_does_not_stall_a_current_thread_runtime() {
    let rig = CoreRig::new(&["ready"], None);
    let calls = Arc::new(AtomicUsize::new(0));
    let window: Arc<Mutex<Option<(Instant, Instant)>>> = Arc::new(Mutex::new(None));
    let (probe_calls, probe_window) = (calls.clone(), window.clone());
    let hooks = SupervisorHooks {
        ownership_probe: Arc::new(move |pgid: i32, port: u16| -> Option<bool> {
            let _ = (pgid, port);
            probe_calls.fetch_add(1, Ordering::SeqCst);
            let began = Instant::now();
            std::thread::sleep(SCAN); // NOSONAR S7488: deliberate; supervisor moves it off the runtime (FR-008, SC-004)
            *lock(&probe_window) = Some((began, Instant::now()));
            // The launched service owns its listener.
            Some(true)
        }),
        ..SupervisorHooks::default()
    };

    // The unrelated timer: every tick records when it was due and how late it fired.
    let ticks: Arc<Mutex<Vec<(Instant, Duration)>>> = Arc::new(Mutex::new(Vec::new()));
    let timer_ticks = ticks.clone();
    let timer = tokio::spawn(async move {
        loop {
            let due = Instant::now() + TICK;
            tokio::time::sleep_until(tokio::time::Instant::from_std(due)).await;
            let late = Instant::now().saturating_duration_since(due);
            lock(&timer_ticks).push((due, late));
        }
    });

    let sink = Arc::new(RecordingSink::default());
    let handle = spawn_supervisor_with_hooks(
        supervisor_config(&rig),
        hooks,
        sink.clone(),
        &tokio::runtime::Handle::current(),
    );
    let outcome = sink.first_outcome("the start ends").await;
    timer.abort();

    assert!(
        calls.load(Ordering::SeqCst) >= 1,
        "the injected ownership probe never ran; outcome {outcome:?}"
    );
    assert!(
        matches!(outcome.state, SupervisionState::Ready { .. }),
        "expected Ready, got {outcome:?}"
    );
    let (began, ended) = lock(&window).expect("the probe recorded its window");
    let during: Vec<Duration> = lock(&ticks)
        .iter()
        .filter(|(due, _)| *due >= began && *due <= ended)
        .map(|(_, late)| *late)
        .collect();
    assert!(
        !during.is_empty(),
        "no timer tick was due while the scan ran"
    );
    let worst = during.iter().copied().max().unwrap_or_default();
    // The measured lateness, for the repeat evidence of research.md R11.
    eprintln!(
        "timing: owner_scan_blocking: worst lateness {worst:?} over {} ticks during the scan",
        during.len()
    );
    assert!(
        worst <= MAX_LATE,
        "a timer tick fired {worst:?} late while the scan ran (limit {MAX_LATE:?}; {} ticks due during the scan)",
        during.len()
    );

    within("stop", handle.stop()).await.expect("stop succeeds");
    wait_no_fakes("the service", &rig.root, Duration::from_secs(2)).await;
    assert_no_panics();
}
