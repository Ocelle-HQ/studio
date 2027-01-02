//! Studio core: the shared host core used by Ocelle Studio (desktop) and Ocelle Studio (dashboard).
//!
//! `Core` (module `facade`) supervises one status service per project and relays its contract; the rest of the
//! public surface of `kitty-specs/kitty-core-01M50D10/contracts/kitty-core-api.md` is re-exported here.
//!
//! # Contract mismatches
//!
//! [`contract::Actual`] is `#[non_exhaustive]`: match it with a wildcard arm. Handle
//! [`contract::Actual::PinUnreadable`] as a broken installation (the pinned contract the host was built with cannot
//! be parsed; reinstall), not as an incompatible service. Its `Mismatch::expected` is a placeholder for which
//! [`Digest::is_unavailable`] is true: do not display it or compare it with a real digest; show the `detail`.
//! `Actual::Unparseable` keeps its meaning: the *served* contract could not be parsed.
//!
//! # Stream generations
//!
//! A [`ChangeStream`] reports the endpoint and the service generation it was opened against
//! ([`ChangeStream::endpoint`], [`ChangeStream::generation`]), also when it ended at once with its only item. After
//! a restart, [`CoreStatus::generation`] moves on: drop a stream whose generation is older and open a new one.

pub mod client;
pub mod contract;
pub mod discovery;
pub mod endpoint;
pub mod facade;
pub mod forward;
pub mod routes;
pub mod settings;
pub mod spec_kit;
pub mod sse;
pub mod status;
pub mod supervisor;

pub use client::{ContractClient, ReadOutcome, Timings, TransportFailure};
pub use contract::{digest_of, CheckOutcome, ContractPin, Digest, Mismatch};
pub use discovery::{DefaultDiscovery, Discovery, ServiceMissing};
pub use endpoint::ServiceEndpoint;
pub use facade::{Core, CoreConfig, StartError, Subscription};
pub use forward::upstream_request_headers;
pub use routes::{classify, read_operations, ReadRequest, RouteMatch};
pub use sse::{ChangeStream, StreamEvent, StreamOpenError, StreamScope};
pub use status::{connection_state_hint, CoreStatus, DegradedReason, SupervisionState};
pub use supervisor::{
    spawn_supervisor, BoxSleep, Clock, LoopbackPortPicker, ManualClock, MonotonicClock, PortPicker,
    RestartPolicy, Sleeper, StatusSink, SupervisorConfig, SupervisorHandle, SupervisorPanicked,
    TokioSleeper,
};

/// The version of this crate, as declared in its `Cargo.toml`.
pub fn version() -> &'static str {
    env!("CARGO_PKG_VERSION")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn version_is_the_manifest_version() {
        assert_eq!(version(), "0.0.0");
    }
}
