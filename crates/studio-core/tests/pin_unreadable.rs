//! FR-002, FR-003, FR-010 (Studio #31, User Story 3 and User Story 5 scenario 6): a pin that cannot be parsed is its
//! own mismatch kind, `Actual::PinUnreadable`, with the placeholder `expected` digest for which
//! `Digest::is_unavailable` is true. The facade and the low-level supervisor report it alike; an unparseable *served*
//! contract stays `Actual::Unparseable`.
#![cfg(target_os = "linux")]

mod common;

use std::sync::{Arc, Mutex};
use std::time::Duration;

use common::*;
use studio_core::client::ContractClient;
use studio_core::contract::{digest_of, Actual, CheckOutcome, ContractPin, Mismatch};
use studio_core::status::{connection_state_hint, CoreStatus, DegradedReason, SupervisionState};
use studio_core::supervisor::{spawn_supervisor, StatusSink, SupervisorConfig};
use studio_core::Core;

/// Not JSON and not YAML: `ContractPin::digest` fails on it.
const BROKEN: &[u8] = b"{: [unclosed";

/// A pin that cannot be parsed, and the parse error's detail it carries.
fn broken_pin() -> (ContractPin, String) {
    let pin = ContractPin::from_document(BROKEN.to_vec());
    let detail = match pin.digest() {
        Err(e) => e.detail,
        Ok(d) => panic!("positive control: the pin must be broken, it hashes to {d}"),
    };
    assert!(!detail.is_empty());
    (pin, detail)
}

/// The mismatch of a `Stopped` + `ContractMismatch` status.
fn contract_mismatch(status: &CoreStatus) -> Mismatch {
    assert_eq!(status.state, SupervisionState::Stopped, "{status:?}");
    match &status.degraded {
        DegradedReason::ContractMismatch(m) => m.clone(),
        other => panic!("expected a contract mismatch, got {other:?}"),
    }
}

/// Asserts the pin-unreadable kind: the placeholder `expected` and `PinUnreadable` naming the parse error.
fn assert_pin_unreadable(mismatch: &Mismatch, pin_detail: &str) {
    match &mismatch.actual {
        Actual::PinUnreadable { detail } => {
            assert!(detail.contains(pin_detail), "detail {detail:?}")
        }
        other => panic!("expected Actual::PinUnreadable, got {other:?}"),
    }
    assert!(
        mismatch.expected.is_unavailable(),
        "the expected digest of an unreadable pin is the placeholder, got {}",
        mismatch.expected
    );
}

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

impl RecordingSink {
    fn all(&self) -> Vec<CoreStatus> {
        self.0
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner())
            .clone()
    }

    /// Waits for the first `Stopped` status, failing by name at the harness deadline.
    async fn first_stopped(&self, what: &str) -> CoreStatus {
        within(what, async {
            loop {
                if let Some(stopped) = self
                    .all()
                    .into_iter()
                    .find(|s| s.state == SupervisionState::Stopped)
                {
                    return stopped;
                }
                tokio::time::sleep(Duration::from_millis(5)).await;
            }
        })
        .await
    }
}

/// The supervisor's configuration for `rig`, with `pin` as the contract.
fn supervisor_config(rig: &CoreRig, pin: ContractPin) -> SupervisorConfig {
    let config = rig.config(Arc::new(FixedDiscovery(fake_service())));
    SupervisorConfig {
        project_root: config.project_root,
        discovery: config.discovery,
        contract: pin,
        timings: config.timings,
        policy: config.policy,
        ports: config.ports,
        clock: config.clock,
        sleeper: config.sleeper,
        env_passthrough: config.env_passthrough,
    }
}

// ---- User Story 3, scenarios 1 and 2: the facade --------------------------------------------------------------------

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn the_facade_reports_an_unreadable_pin_as_pin_unreadable_not_unparseable() {
    let rig = CoreRig::new(&["ready"], None);
    let (pin, pin_detail) = broken_pin();
    let discovery = ToggleDiscovery::new(fake_service(), true);
    let mut config = rig.config(discovery.clone());
    config.contract = pin;
    let (core, subscription) = Core::start(config).expect("starts");
    let watcher = Watcher::new(subscription);
    assert_eq!(watcher.sequence(), strings(&["Stopped g1 a0 [mismatch]"]));

    let status = core.status();
    let mismatch = contract_mismatch(&status);
    assert_pin_unreadable(&mismatch, &pin_detail);
    assert!(status.left_initial_start);
    assert_eq!(
        connection_state_hint(&status),
        Some("degraded: contract-mismatch")
    );
    // Nothing was launched.
    assert_eq!(discovery.calls(), 0);
    assert!(!rig.launch_exists(0));
    assert_no_panics();
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn only_the_placeholder_of_an_unreadable_pin_is_unavailable() {
    // The digest a served contract reports in a digest mismatch is a digest of real content: not unavailable.
    let rig = CoreRig::new(&["serve-modified"], None);
    let (core, subscription) =
        Core::start(rig.config(Arc::new(FixedDiscovery(fake_service())))).expect("starts");
    let mut watcher = Watcher::new(subscription);
    within("mismatch", watcher.wait_for_nth("stopped", "Stopped", 1)).await;
    let mismatch = contract_mismatch(&core.status());
    let served = match mismatch.actual {
        Actual::Digest(d) => d,
        other => panic!("expected a digest mismatch, got {other:?}"),
    };
    assert_ne!(served, mismatch.expected);
    assert!(!served.is_unavailable(), "served digest {served}");
    assert!(
        !mismatch.expected.is_unavailable(),
        "the embedded pin's digest {}",
        mismatch.expected
    );
    let empty = digest_of(b"{}").expect("a digest");
    assert!(!empty.is_unavailable(), "digest of {{}}: {empty}");

    // The placeholder of an unreadable pin is.
    let (pin, pin_detail) = broken_pin();
    let mut config = rig.config(Arc::new(FixedDiscovery(fake_service())));
    config.contract = pin;
    let (broken, _subscription) = Core::start(config).expect("starts");
    let mismatch = contract_mismatch(&broken.status());
    assert_pin_unreadable(&mismatch, &pin_detail);
    within("stop", core.stop()).await.expect("stop succeeds");
    assert_no_panics();
}

// ---- User Story 3, scenario 3: an unparseable served contract -------------------------------------------------------

#[tokio::test]
async fn a_readable_pin_and_an_unparseable_served_contract_stay_unparseable() {
    let running = stub(StubSpec {
        document: Doc::Bytes(BROKEN.to_vec()),
        ..StubSpec::default()
    })
    .await;
    let pin = ContractPin::embedded();
    let pinned = pin.digest().expect("the embedded pin is readable");
    let client = ContractClient::new(running.endpoint, &test_timings());
    let outcome = within("check_contract", client.check_contract(&pin)).await;
    let mismatch = match outcome {
        CheckOutcome::Mismatch(m) => m,
        other => panic!("expected a mismatch, got {other:?}"),
    };
    match &mismatch.actual {
        Actual::Unparseable { detail } => assert!(!detail.is_empty()),
        other => panic!("expected Actual::Unparseable, got {other:?}"),
    }
    assert_eq!(mismatch.expected, pinned);
    assert!(
        !mismatch.expected.is_unavailable(),
        "a readable pin has a real expected digest"
    );
    assert_no_panics();
}

// ---- Edge case: an unreadable pin and an unreachable service --------------------------------------------------------

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn an_unreadable_pin_with_an_unreachable_service_reports_the_pin() {
    let (pin, pin_detail) = broken_pin();

    // The facade: a service that never listens; the pin is checked first, so nothing is launched.
    let rig = CoreRig::new(&["never-ready"], None);
    let mut config = rig.config(Arc::new(FixedDiscovery(fake_service())));
    config.contract = pin.clone();
    let (core, _subscription) = Core::start(config).expect("starts");
    assert_pin_unreadable(&contract_mismatch(&core.status()), &pin_detail);
    assert!(!rig.launch_exists(0));

    // The supervisor: the launched service never listens, and the first check still reports the pin.
    let rig = CoreRig::new(&["never-ready"], None);
    let sink = Arc::new(RecordingSink::default());
    let handle = spawn_supervisor(
        supervisor_config(&rig, pin),
        sink.clone(),
        &tokio::runtime::Handle::current(),
    );
    let stopped = sink.first_stopped("the pin outcome").await;
    assert_pin_unreadable(&contract_mismatch(&stopped), &pin_detail);
    within("stop", handle.stop()).await.expect("stop succeeds");
    wait_no_fakes("the service", &rig.root, Duration::from_secs(2)).await;
    assert_no_panics();
}

// ---- User Story 5, scenario 6: the low-level supervisor -------------------------------------------------------------

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn the_supervisor_reports_an_unparseable_pin_as_pin_unreadable_not_cannot_execute() {
    let rig = CoreRig::new(&["ready"], None);
    let (pin, pin_detail) = broken_pin();
    let sink = Arc::new(RecordingSink::default());
    let handle = spawn_supervisor(
        supervisor_config(&rig, pin),
        sink.clone(),
        &tokio::runtime::Handle::current(),
    );
    let stopped = sink.first_stopped("the start ends").await;
    let mismatch = contract_mismatch(&stopped);
    assert_pin_unreadable(&mismatch, &pin_detail);
    assert_eq!(
        stopped,
        CoreStatus {
            state: SupervisionState::Stopped,
            degraded: DegradedReason::ContractMismatch(mismatch),
            generation: 1,
            attempt: 0,
            left_initial_start: true,
        }
    );
    assert_eq!(
        connection_state_hint(&stopped),
        Some("degraded: contract-mismatch")
    );
    // The supervisor checks the pin while polling the launched service, and stops the service again.
    within("stop", handle.stop()).await.expect("stop succeeds");
    wait_no_fakes("the service", &rig.root, Duration::from_secs(2)).await;
    assert_no_panics();
}
