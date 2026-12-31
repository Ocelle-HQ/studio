//! The FR-016 mapping from the core's health to the `mission-status` observation (plan D14).
//!
//! The match names every variant of `DegradedReason`, `MissingReason` and `SupervisionState` with no wildcard or
//! catch-all arm, so a new core variant is a compile error here and needs a row in the spec's FR-016 table. The core
//! types are not changed.

use crate::discovery::MissingReason;
use crate::status::{CoreStatus, DegradedReason, SupervisionState};

use super::tools::{Availability, Reason};

/// The availability and reason of the `mission-status` row for a core status (spec FR-016 table: the reason first,
/// then the state; the first matching row wins). The mapping sets no time, source, version, location or action.
pub fn mission_status_health(status: &CoreStatus) -> (Availability, Option<Reason>) {
    match &status.degraded {
        DegradedReason::ServiceMissing(missing) => match missing.reason {
            MissingReason::NotFound => (Availability::Unavailable, Some(Reason::NotFound)),
            MissingReason::CannotExecute => {
                (Availability::Unavailable, Some(Reason::CannotExecute))
            }
            MissingReason::Crashing => (Availability::Unavailable, Some(Reason::Crashing)),
        },
        DegradedReason::ContractMismatch(_) => {
            (Availability::Incompatible, Some(Reason::ContractMismatch))
        }
        DegradedReason::SupervisorPanicked => {
            unimplemented!("OP-05: the FR-019 row for a supervisor panic")
        }
        DegradedReason::None => match &status.state {
            SupervisionState::Ready { .. } => (Availability::Available, None),
            // The supervisor is still retrying and has not declared the service missing.
            SupervisionState::Starting
            | SupervisionState::Crashed
            | SupervisionState::Backoff { .. } => (Availability::Pending, None),
            // A host stop without a reason says nothing about the service.
            SupervisionState::Stopped => (Availability::Untested, None),
        },
    }
}
