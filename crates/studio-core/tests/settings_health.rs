//! FR-016 (plan D14): the mapping from the core's health (`CoreStatus`) to the availability and reason of the
//! `mission-status` observation, built from outside the crate.
//!
//! `SupervisionState`, `DegradedReason` and `MissingReason` are `#[non_exhaustive]`, so the expected table below needs
//! a wildcard arm; it pins today's variants only. Totality over future variants is the compile-time property of
//! `mission_status_health` itself, which names every variant with no wildcard.

use std::time::Duration;

use studio_core::contract::{digest_of, Actual, Mismatch};
use studio_core::discovery::{MissingReason, ServiceMissing};
use studio_core::endpoint::ServiceEndpoint;
use studio_core::settings::health::mission_status_health;
use studio_core::settings::tools::{Availability, Reason};
use studio_core::status::{CoreStatus, DegradedReason, SupervisionState};

fn status(state: SupervisionState, degraded: DegradedReason) -> CoreStatus {
    CoreStatus {
        state,
        degraded,
        generation: 1,
        attempt: 0,
        left_initial_start: true,
    }
}

fn missing(reason: MissingReason) -> DegradedReason {
    DegradedReason::ServiceMissing(ServiceMissing {
        reason,
        detail: "synthetic detail".to_owned(),
    })
}

fn mismatch() -> DegradedReason {
    let digest = digest_of(b"{}").expect("the digest of a fixed document");
    DegradedReason::ContractMismatch(Mismatch {
        expected: digest,
        actual: Actual::Status { status: 500 },
    })
}

/// Every `SupervisionState` variant of today.
fn states() -> Vec<(&'static str, SupervisionState)> {
    vec![
        ("Starting", SupervisionState::Starting),
        (
            "Ready",
            SupervisionState::Ready {
                endpoint: ServiceEndpoint::loopback(4001).expect("a non-zero port"),
            },
        ),
        ("Crashed", SupervisionState::Crashed),
        (
            "Backoff",
            SupervisionState::Backoff {
                delay: Duration::from_millis(250),
            },
        ),
        ("Stopped", SupervisionState::Stopped),
    ]
}

/// Every `DegradedReason` variant of today, with each `MissingReason` under `ServiceMissing`.
fn reasons() -> Vec<(&'static str, DegradedReason)> {
    vec![
        ("None", DegradedReason::None),
        ("ServiceMissing(NotFound)", missing(MissingReason::NotFound)),
        (
            "ServiceMissing(CannotExecute)",
            missing(MissingReason::CannotExecute),
        ),
        ("ServiceMissing(Crashing)", missing(MissingReason::Crashing)),
        ("ContractMismatch", mismatch()),
        ("SupervisorPanicked", DegradedReason::SupervisorPanicked),
    ]
}

/// The spec FR-016 table, first matching row wins. The wildcard arms exist only because the enums are
/// `#[non_exhaustive]`; a new variant must get a row in the spec before it gets one here.
fn expected(state: &SupervisionState, degraded: &DegradedReason) -> (Availability, Option<Reason>) {
    match degraded {
        DegradedReason::ServiceMissing(ServiceMissing { reason, .. }) => match reason {
            MissingReason::NotFound => (Availability::Unavailable, Some(Reason::NotFound)),
            MissingReason::CannotExecute => {
                (Availability::Unavailable, Some(Reason::CannotExecute))
            }
            MissingReason::Crashing => (Availability::Unavailable, Some(Reason::Crashing)),
            other => panic!("a MissingReason this test does not know: {other:?}"),
        },
        DegradedReason::ContractMismatch(_) => {
            (Availability::Incompatible, Some(Reason::ContractMismatch))
        }
        // FR-019 (phase 4 OP-05, option A): a dedicated reason is the follow-up, Studio #217.
        DegradedReason::SupervisorPanicked => (Availability::Unavailable, Some(Reason::Crashing)),
        DegradedReason::None => match state {
            SupervisionState::Ready { .. } => (Availability::Available, None),
            SupervisionState::Starting
            | SupervisionState::Crashed
            | SupervisionState::Backoff { .. } => (Availability::Pending, None),
            SupervisionState::Stopped => (Availability::Untested, None),
            other => panic!("a SupervisionState this test does not know: {other:?}"),
        },
        other => panic!("a DegradedReason this test does not know: {other:?}"),
    }
}

fn assert_row(degraded: DegradedReason, want: (Availability, Option<Reason>), label: &str) {
    for (name, state) in states() {
        let got = mission_status_health(&status(state, degraded.clone()));
        assert_eq!(got, want, "{label} with state {name}");
    }
}

#[test]
fn service_missing_not_found_is_unavailable_not_found_in_any_state() {
    assert_row(
        missing(MissingReason::NotFound),
        (Availability::Unavailable, Some(Reason::NotFound)),
        "ServiceMissing(NotFound)",
    );
}

#[test]
fn service_missing_cannot_execute_is_unavailable_cannot_execute_in_any_state() {
    assert_row(
        missing(MissingReason::CannotExecute),
        (Availability::Unavailable, Some(Reason::CannotExecute)),
        "ServiceMissing(CannotExecute)",
    );
}

#[test]
fn service_missing_crashing_is_unavailable_crashing_in_any_state() {
    assert_row(
        missing(MissingReason::Crashing),
        (Availability::Unavailable, Some(Reason::Crashing)),
        "ServiceMissing(Crashing)",
    );
}

#[test]
fn contract_mismatch_is_incompatible_contract_mismatch_in_any_state() {
    assert_row(
        mismatch(),
        (Availability::Incompatible, Some(Reason::ContractMismatch)),
        "ContractMismatch",
    );
}

#[test]
fn supervisor_panicked_is_unavailable_crashing_in_any_state() {
    assert_row(
        DegradedReason::SupervisorPanicked,
        (Availability::Unavailable, Some(Reason::Crashing)),
        "SupervisorPanicked",
    );
}

#[test]
fn ready_without_a_reason_is_available_with_no_reason() {
    let ready = SupervisionState::Ready {
        endpoint: ServiceEndpoint::loopback(4002).expect("a non-zero port"),
    };
    assert_eq!(
        mission_status_health(&status(ready, DegradedReason::None)),
        (Availability::Available, None)
    );
}

#[test]
fn starting_crashed_and_backoff_without_a_reason_are_pending() {
    for (name, state) in [
        ("Starting", SupervisionState::Starting),
        ("Crashed", SupervisionState::Crashed),
        (
            "Backoff",
            SupervisionState::Backoff {
                delay: Duration::from_secs(4),
            },
        ),
    ] {
        assert_eq!(
            mission_status_health(&status(state, DegradedReason::None)),
            (Availability::Pending, None),
            "{name} without a reason"
        );
    }
}

#[test]
fn stopped_without_a_reason_is_untested() {
    assert_eq!(
        mission_status_health(&status(SupervisionState::Stopped, DegradedReason::None)),
        (Availability::Untested, None)
    );
}

#[test]
fn every_combination_of_todays_variants_maps_as_the_table_says() {
    let mut checked = 0;
    for (state_name, state) in states() {
        for (reason_name, degraded) in reasons() {
            let want = expected(&state, &degraded);
            let got = mission_status_health(&status(state.clone(), degraded));
            assert_eq!(got, want, "{reason_name} with state {state_name}");
            checked += 1;
        }
    }
    assert_eq!(checked, 30, "5 states times 6 reasons");
}

#[test]
fn generation_attempt_and_initial_start_do_not_change_the_mapping() {
    for (state_name, state) in states() {
        for (reason_name, degraded) in reasons() {
            let want = expected(&state, &degraded);
            for left_initial_start in [false, true] {
                for (generation, attempt) in [(1, 0), (7, 2)] {
                    let input = CoreStatus {
                        state: state.clone(),
                        degraded: degraded.clone(),
                        generation,
                        attempt,
                        left_initial_start,
                    };
                    assert_eq!(
                        mission_status_health(&input),
                        want,
                        "{reason_name} with state {state_name}, generation {generation}, attempt {attempt}, \
                         left_initial_start {left_initial_start}"
                    );
                }
            }
        }
    }
}
