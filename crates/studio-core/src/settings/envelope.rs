//! The request envelope, host requests, settings results and intent payloads (contract § RequestEnvelope, § Host
//! requests, § SettingsResult, § Intent payloads).

use serde_json::Value;

use super::canonical::{Canonical, ObjectBuilder};
use super::decode::{
    invalid, non_empty_string, object, pointer_child, reject_unknown, required, schema_version,
    DecodeError, Object,
};
use super::prefs::{decode_patch_detail, PatchDetail};
use super::tools::{decode_location, decode_tool, optional_tool, ToolId};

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
        match self {
            FailureCode::CapabilityMissing => "capability-missing",
            FailureCode::NotAvailable => "not-available",
            FailureCode::HostFailed => "host-failed",
            FailureCode::MalformedAnswer => "malformed-answer",
            FailureCode::Cancelled => "cancelled",
            FailureCode::Stale => "stale",
            FailureCode::NotPermitted => "not-permitted",
            FailureCode::MalformedPatch => "malformed-patch",
            FailureCode::InvalidScope => "invalid-scope",
            FailureCode::UnknownTool => "unknown-tool",
            FailureCode::UnknownField => "unknown-field",
            FailureCode::InvalidValue => "invalid-value",
        }
    }

    pub fn from_name(name: &str) -> Option<FailureCode> {
        FailureCode::ALL.into_iter().find(|c| c.as_str() == name)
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
        match self {
            IntentName::SettingsPatch => "studio-settings-patch",
            IntentName::ToolTest => "studio-tool-test",
            IntentName::ToolBrowse => "studio-tool-browse",
            IntentName::ToolsRescan => "studio-tools-rescan",
            IntentName::OpenSetupGuidance => "studio-open-setup-guidance",
            IntentName::OpenDiagnostics => "studio-open-diagnostics",
        }
    }

    pub fn from_name(name: &str) -> Option<IntentName> {
        IntentName::ALL.into_iter().find(|i| i.as_str() == name)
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
pub fn decode_envelope(value: &Value) -> Result<RequestEnvelope, DecodeError> {
    let root = "";
    let envelope = object(value, root)?;
    reject_unknown(envelope, &["requestId", "projectId"], root)?;
    let request_id = non_empty_string(
        required(envelope, "requestId", root)?,
        &pointer_child(root, "requestId"),
    )?
    .to_owned();
    let project_id = envelope
        .get("projectId")
        .map(|id| non_empty_string(id, &pointer_child(root, "projectId")).map(str::to_owned))
        .transpose()?;
    Ok(RequestEnvelope {
        request_id,
        project_id,
    })
}

/// Decodes a `testTool` host request.
pub fn decode_test_tool_request(value: &Value) -> Result<TestToolRequest, DecodeError> {
    let root = "";
    let request = object(value, root)?;
    reject_unknown(request, &["tool", "candidate"], root)?;
    test_tool_fields(request, root)
}

/// Decodes a `browseExecutable` host request.
pub fn decode_browse_request(value: &Value) -> Result<BrowseRequest, DecodeError> {
    let root = "";
    let request = object(value, root)?;
    reject_unknown(request, &["tool"], root)?;
    let tool = decode_tool(
        required(request, "tool", root)?,
        &pointer_child(root, "tool"),
    )?;
    Ok(BrowseRequest { tool })
}

/// `tool` then `candidate`, after the caller has checked the object's keys.
fn test_tool_fields(object_value: &Object, path: &str) -> Result<TestToolRequest, DecodeError> {
    let tool = decode_tool(
        required(object_value, "tool", path)?,
        &pointer_child(path, "tool"),
    )?;
    let candidate = decode_candidate(
        required(object_value, "candidate", path)?,
        &pointer_child(path, "candidate"),
    )?;
    Ok(TestToolRequest { tool, candidate })
}

/// The `candidate` tagged union: the discriminator `kind` first, then that variant's keys.
fn decode_candidate(value: &Value, path: &str) -> Result<Candidate, DecodeError> {
    let candidate = object(value, path)?;
    match required(candidate, "kind", path)?.as_str() {
        Some("automatic") => {
            reject_unknown(candidate, &["kind"], path)?;
            Ok(Candidate::Automatic)
        }
        Some("custom") => {
            reject_unknown(candidate, &["kind", "location"], path)?;
            let location = decode_location(
                required(candidate, "location", path)?,
                &pointer_child(path, "location"),
            )?;
            Ok(Candidate::Custom { location })
        }
        _ => Err(invalid(pointer_child(path, "kind"))),
    }
}

/// Decodes the detail of intent `name`. Each detail starts with `schemaVersion: 1`; the patch detail uses the patch
/// codes.
pub fn decode_intent_payload(
    name: IntentName,
    value: &Value,
) -> Result<IntentPayload, DecodeError> {
    let root = "";
    Ok(match name {
        IntentName::SettingsPatch => IntentPayload::SettingsPatch(decode_patch_detail(value)?),
        IntentName::ToolTest => {
            let detail = intent_detail(value, &["schemaVersion", "tool", "candidate"])?;
            IntentPayload::ToolTest(test_tool_fields(detail, root)?)
        }
        IntentName::ToolBrowse => {
            let detail = intent_detail(value, &["schemaVersion", "tool"])?;
            IntentPayload::ToolBrowse(BrowseRequest {
                tool: decode_tool(
                    required(detail, "tool", root)?,
                    &pointer_child(root, "tool"),
                )?,
            })
        }
        IntentName::ToolsRescan => {
            intent_detail(value, &["schemaVersion"])?;
            IntentPayload::ToolsRescan
        }
        IntentName::OpenSetupGuidance => {
            let detail = intent_detail(value, &["schemaVersion", "tool"])?;
            IntentPayload::OpenSetupGuidance {
                tool: optional_tool(detail, "tool", root)?,
            }
        }
        IntentName::OpenDiagnostics => {
            let detail = intent_detail(value, &["schemaVersion", "tool"])?;
            IntentPayload::OpenDiagnostics {
                tool: optional_tool(detail, "tool", root)?,
            }
        }
    })
}

/// An intent detail object: its keys checked against `allowed`, then its `schemaVersion`.
fn intent_detail<'a>(value: &'a Value, allowed: &[&str]) -> Result<&'a Object, DecodeError> {
    let root = "";
    let detail = object(value, root)?;
    reject_unknown(detail, allowed, root)?;
    schema_version(detail, root)?;
    Ok(detail)
}

impl Canonical for RequestEnvelope {
    fn canonical_value(&self) -> Value {
        ObjectBuilder::new()
            .put("requestId", self.request_id.clone())
            .put_opt("projectId", self.project_id.clone())
            .build()
    }
}

impl Canonical for Candidate {
    fn canonical_value(&self) -> Value {
        match self {
            Candidate::Automatic => ObjectBuilder::new().put("kind", "automatic").build(),
            Candidate::Custom { location } => ObjectBuilder::new()
                .put("kind", "custom")
                .put("location", location.clone())
                .build(),
        }
    }
}

impl Canonical for TestToolRequest {
    fn canonical_value(&self) -> Value {
        ObjectBuilder::new()
            .put("tool", self.tool.as_str())
            .put("candidate", self.candidate.canonical_value())
            .build()
    }
}

impl Canonical for BrowseRequest {
    fn canonical_value(&self) -> Value {
        ObjectBuilder::new().put("tool", self.tool.as_str()).build()
    }
}

impl Canonical for BrowseValue {
    fn canonical_value(&self) -> Value {
        ObjectBuilder::new()
            .put("location", self.location.clone())
            .build()
    }
}

impl Canonical for IntentPayload {
    fn canonical_value(&self) -> Value {
        let detail = ObjectBuilder::new().put("schemaVersion", 1);
        match self {
            IntentPayload::SettingsPatch(patch) => patch.canonical_value(),
            IntentPayload::ToolTest(request) => detail
                .put("tool", request.tool.as_str())
                .put("candidate", request.candidate.canonical_value())
                .build(),
            IntentPayload::ToolBrowse(request) => detail.put("tool", request.tool.as_str()).build(),
            IntentPayload::ToolsRescan => detail.build(),
            IntentPayload::OpenSetupGuidance { tool } | IntentPayload::OpenDiagnostics { tool } => {
                detail.put_opt("tool", tool.map(ToolId::as_str)).build()
            }
        }
    }
}

impl<T: Canonical> Canonical for Outcome<T> {
    fn canonical_value(&self) -> Value {
        match self {
            Outcome::Ok { value } => ObjectBuilder::new()
                .put("ok", true)
                .put_opt("value", value.as_ref().map(Canonical::canonical_value))
                .build(),
            Outcome::Failed { code } => ObjectBuilder::new()
                .put("ok", false)
                .put("code", code.as_str())
                .build(),
        }
    }
}

impl<T: Canonical> Canonical for SettingsResult<T> {
    fn canonical_value(&self) -> Value {
        ObjectBuilder::new()
            .put("schemaVersion", 1)
            .put("requestId", self.request_id.clone())
            .put_opt("projectId", self.project_id.clone())
            .put("outcome", self.outcome.canonical_value())
            .build()
    }
}
