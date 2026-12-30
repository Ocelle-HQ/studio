//! The FR-016 mapping from the core's health to the `mission-status` observation (plan D14).

use crate::status::CoreStatus;

use super::tools::{Availability, Reason};

/// The availability and reason of the `mission-status` row for a core status (spec FR-016 table).
pub fn mission_status_health(_status: &CoreStatus) -> (Availability, Option<Reason>) {
    unimplemented!("phase 2 scaffold")
}
