//! The result validator (plan D7, contract § SettingsResult).

use serde_json::Value;

use super::canonical::Canonical;
use super::capabilities::CapabilitySet;
use super::decode::DecodeError;
use super::envelope::{
    BrowseRequest, BrowseValue, FailureCode, Outcome, RequestEnvelope, SettingsResult,
    TestToolRequest,
};
use super::prefs::PreferencesSnapshot;
use super::tools::{ToolInventory, ToolObservation};

/// The six guarded entry points (FR-028).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum EntryPoint {
    ReadPreferences,
    ApplyPreferencesPatch,
    ReadToolInventory,
    RescanTools,
    TestTool,
    BrowseExecutable,
}

impl EntryPoint {
    pub const ALL: [EntryPoint; 6] = [
        EntryPoint::ReadPreferences,
        EntryPoint::ApplyPreferencesPatch,
        EntryPoint::ReadToolInventory,
        EntryPoint::RescanTools,
        EntryPoint::TestTool,
        EntryPoint::BrowseExecutable,
    ];

    pub fn as_str(self) -> &'static str {
        unimplemented!("phase 2 scaffold")
    }

    pub fn from_name(_name: &str) -> Option<EntryPoint> {
        unimplemented!("phase 2 scaffold")
    }

    /// True when a host may answer `code` from this entry point.
    pub fn host_may_answer(self, _code: FailureCode) -> bool {
        unimplemented!("phase 2 scaffold")
    }
}

/// The success value of a result, by entry point.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ResultValue {
    Snapshot(PreferencesSnapshot),
    Inventory(ToolInventory),
    Observation(ToolObservation),
    Browse(BrowseValue),
}

/// The host request an answer belongs to (testTool and browseExecutable only).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum HostRequest {
    TestTool(TestToolRequest),
    Browse(BrowseRequest),
}

/// Decodes `value` as a `SettingsResult` of the entry point's `T`, the `value` presence rule and the browse location
/// rule included.
pub fn decode_settings_result(
    _entry_point: EntryPoint,
    _value: &Value,
) -> Result<SettingsResult<ResultValue>, DecodeError> {
    unimplemented!("phase 2 scaffold")
}

/// Validates a host answer: the host's outcome, or `malformed-answer`.
pub fn validate_result(
    _entry_point: EntryPoint,
    _capabilities: &CapabilitySet,
    _issued: &RequestEnvelope,
    _request: Option<&HostRequest>,
    _answer: &Value,
) -> Outcome<ResultValue> {
    unimplemented!("phase 2 scaffold")
}

impl Canonical for ResultValue {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}
