//! The request envelope, host requests, settings results and intent payloads (contract § RequestEnvelope, § Host
//! requests, § SettingsResult, § Intent payloads).

use serde_json::Value;

use super::canonical::Canonical;
use super::decode::DecodeError;
use super::prefs::PatchDetail;
use super::tools::ToolId;

/// The request envelope the shell builds and the host echoes (FR-025).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RequestEnvelope {
    pub request_id: String,
    pub project_id: Option<String>,
}

/// The candidate a tool test probes.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Candidate {
    Automatic,
    Custom { location: String },
}

/// The `testTool` host request.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TestToolRequest {
    pub tool: ToolId,
    pub candidate: Candidate,
}

/// The `browseExecutable` host request.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BrowseRequest {
    pub tool: ToolId,
}

/// Every failure code of FR-029: the shell's own codes, the host codes and the FR-024 codes.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum FailureCode {
    CapabilityMissing,
    NotAvailable,
    HostFailed,
    MalformedAnswer,
    Cancelled,
    Stale,
    NotPermitted,
    MalformedPatch,
    InvalidScope,
    UnknownTool,
    UnknownField,
    InvalidValue,
}

impl FailureCode {
    pub const ALL: [FailureCode; 12] = [
        FailureCode::CapabilityMissing,
        FailureCode::NotAvailable,
        FailureCode::HostFailed,
        FailureCode::MalformedAnswer,
        FailureCode::Cancelled,
        FailureCode::Stale,
        FailureCode::NotPermitted,
        FailureCode::MalformedPatch,
        FailureCode::InvalidScope,
        FailureCode::UnknownTool,
        FailureCode::UnknownField,
        FailureCode::InvalidValue,
    ];

    pub fn as_str(self) -> &'static str {
        unimplemented!("phase 2 scaffold")
    }

    pub fn from_name(_name: &str) -> Option<FailureCode> {
        unimplemented!("phase 2 scaffold")
    }
}

/// The outcome of a settings request: a success with an optional value, or a failure code.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Outcome<T> {
    Ok { value: Option<T> },
    Failed { code: FailureCode },
}

/// A settings result (FR-028): the echoed envelope and the outcome.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SettingsResult<T> {
    pub request_id: String,
    pub project_id: Option<String>,
    pub outcome: Outcome<T>,
}

/// The `browseExecutable` success value.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BrowseValue {
    pub location: String,
}

/// The six `studio-` intents (FR-027).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum IntentName {
    SettingsPatch,
    ToolTest,
    ToolBrowse,
    ToolsRescan,
    OpenSetupGuidance,
    OpenDiagnostics,
}

impl IntentName {
    pub const ALL: [IntentName; 6] = [
        IntentName::SettingsPatch,
        IntentName::ToolTest,
        IntentName::ToolBrowse,
        IntentName::ToolsRescan,
        IntentName::OpenSetupGuidance,
        IntentName::OpenDiagnostics,
    ];

    pub fn as_str(self) -> &'static str {
        unimplemented!("phase 2 scaffold")
    }

    pub fn from_name(_name: &str) -> Option<IntentName> {
        unimplemented!("phase 2 scaffold")
    }
}

/// A decoded intent detail (plan D9).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum IntentPayload {
    SettingsPatch(PatchDetail),
    ToolTest(TestToolRequest),
    ToolBrowse(BrowseRequest),
    ToolsRescan,
    OpenSetupGuidance { tool: Option<ToolId> },
    OpenDiagnostics { tool: Option<ToolId> },
}

/// Decodes a request envelope.
pub fn decode_envelope(_value: &Value) -> Result<RequestEnvelope, DecodeError> {
    unimplemented!("phase 2 scaffold")
}

/// Decodes a `testTool` host request.
pub fn decode_test_tool_request(_value: &Value) -> Result<TestToolRequest, DecodeError> {
    unimplemented!("phase 2 scaffold")
}

/// Decodes a `browseExecutable` host request.
pub fn decode_browse_request(_value: &Value) -> Result<BrowseRequest, DecodeError> {
    unimplemented!("phase 2 scaffold")
}

/// Decodes the detail of intent `name`.
pub fn decode_intent_payload(
    _name: IntentName,
    _value: &Value,
) -> Result<IntentPayload, DecodeError> {
    unimplemented!("phase 2 scaffold")
}

impl Canonical for RequestEnvelope {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}

impl Canonical for TestToolRequest {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}

impl Canonical for BrowseRequest {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}

impl Canonical for BrowseValue {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}

impl Canonical for IntentPayload {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}

impl<T: Canonical> Canonical for SettingsResult<T> {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}
