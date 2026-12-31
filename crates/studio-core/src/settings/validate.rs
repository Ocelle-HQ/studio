//! The result validator (plan D7, contract § SettingsResult).
//!
//! `validate_result` decodes a host answer as the entry point's `SettingsResult<T>` and checks the echo, the codes the
//! host may send, the snapshot project rules, the test-tool identity and the `tools.edit-path` location rule. It
//! returns the host's outcome or `malformed-answer`, which is a validator outcome, not a decode code.

use serde_json::Value;

use super::canonical::Canonical;
use super::capabilities::{Capability, CapabilitySet};
use super::decode::{
    invalid, object, pointer_child, reject_unknown, required, schema_version, string, DecodeError,
};
use super::envelope::{
    BrowseRequest, BrowseValue, FailureCode, Outcome, RequestEnvelope, SettingsResult,
    TestToolRequest,
};
use super::prefs::{decode_snapshot_at, PreferencesSnapshot};
use super::tools::{
    decode_inventory_at, decode_location, decode_observation_at, ToolInventory, ToolObservation,
};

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
        match self {
            EntryPoint::ReadPreferences => "readPreferences",
            EntryPoint::ApplyPreferencesPatch => "applyPreferencesPatch",
            EntryPoint::ReadToolInventory => "readToolInventory",
            EntryPoint::RescanTools => "rescanTools",
            EntryPoint::TestTool => "testTool",
            EntryPoint::BrowseExecutable => "browseExecutable",
        }
    }

    pub fn from_name(name: &str) -> Option<EntryPoint> {
        EntryPoint::ALL.into_iter().find(|e| e.as_str() == name)
    }

    /// True when a host may answer `code` from this entry point: `host-failed` and `not-permitted` everywhere,
    /// `cancelled` from browse only, the FR-024 codes from apply only. The shell's own codes never.
    pub fn host_may_answer(self, code: FailureCode) -> bool {
        match code {
            FailureCode::HostFailed | FailureCode::NotPermitted => true,
            FailureCode::Cancelled => self == EntryPoint::BrowseExecutable,
            FailureCode::MalformedPatch
            | FailureCode::InvalidScope
            | FailureCode::UnknownTool
            | FailureCode::UnknownField
            | FailureCode::InvalidValue => self == EntryPoint::ApplyPreferencesPatch,
            FailureCode::CapabilityMissing
            | FailureCode::NotAvailable
            | FailureCode::MalformedAnswer
            | FailureCode::Stale => false,
        }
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
    entry_point: EntryPoint,
    value: &Value,
) -> Result<SettingsResult<ResultValue>, DecodeError> {
    let root = "";
    let result = object(value, root)?;
    reject_unknown(
        result,
        &["schemaVersion", "requestId", "projectId", "outcome"],
        root,
    )?;
    schema_version(result, root)?;
    let request_id = string(
        required(result, "requestId", root)?,
        &pointer_child(root, "requestId"),
    )?
    .to_owned();
    let project_id = result
        .get("projectId")
        .map(|id| string(id, &pointer_child(root, "projectId")).map(str::to_owned))
        .transpose()?;
    let outcome = decode_outcome(
        entry_point,
        required(result, "outcome", root)?,
        &pointer_child(root, "outcome"),
    )?;
    Ok(SettingsResult {
        request_id,
        project_id,
        outcome,
    })
}

/// The `outcome` tagged union: the discriminator `ok` first, then that variant's keys.
fn decode_outcome(
    entry_point: EntryPoint,
    value: &Value,
    path: &str,
) -> Result<Outcome<ResultValue>, DecodeError> {
    let outcome = object(value, path)?;
    match required(outcome, "ok", path)?.as_bool() {
        Some(true) => {
            reject_unknown(outcome, &["ok", "value"], path)?;
            let at_value = pointer_child(path, "value");
            let value = match (entry_point, outcome.get("value")) {
                (EntryPoint::ApplyPreferencesPatch, None) => None,
                (EntryPoint::ApplyPreferencesPatch, Some(_)) => return Err(invalid(at_value)),
                (_, None) => return Err(invalid(path)),
                (_, Some(value)) => Some(decode_value(entry_point, value, &at_value)?),
            };
            Ok(Outcome::Ok { value })
        }
        Some(false) => {
            reject_unknown(outcome, &["ok", "code"], path)?;
            let at_code = pointer_child(path, "code");
            let code = required(outcome, "code", path)?
                .as_str()
                .and_then(FailureCode::from_name)
                .ok_or_else(|| invalid(at_code))?;
            Ok(Outcome::Failed { code })
        }
        None => Err(invalid(pointer_child(path, "ok"))),
    }
}

fn decode_value(
    entry_point: EntryPoint,
    value: &Value,
    path: &str,
) -> Result<ResultValue, DecodeError> {
    Ok(match entry_point {
        EntryPoint::ReadPreferences => ResultValue::Snapshot(decode_snapshot_at(value, path)?),
        EntryPoint::ReadToolInventory | EntryPoint::RescanTools => {
            ResultValue::Inventory(decode_inventory_at(value, path)?)
        }
        EntryPoint::TestTool => ResultValue::Observation(decode_observation_at(value, path, None)?),
        EntryPoint::BrowseExecutable => {
            let browse = object(value, path)?;
            reject_unknown(browse, &["location"], path)?;
            let location = decode_location(
                required(browse, "location", path)?,
                &pointer_child(path, "location"),
            )?;
            ResultValue::Browse(BrowseValue { location })
        }
        // Apply has no value; a value there is rejected before this point.
        EntryPoint::ApplyPreferencesPatch => return Err(invalid(path)),
    })
}

/// Validates a host answer: the host's outcome, or `malformed-answer`.
pub fn validate_result(
    entry_point: EntryPoint,
    capabilities: &CapabilitySet,
    issued: &RequestEnvelope,
    request: Option<&HostRequest>,
    answer: &Value,
) -> Outcome<ResultValue> {
    let malformed = Outcome::Failed {
        code: FailureCode::MalformedAnswer,
    };
    let Ok(result) = decode_settings_result(entry_point, answer) else {
        return malformed;
    };
    if result.request_id != issued.request_id || result.project_id != issued.project_id {
        return malformed;
    }
    let edit_path = capabilities.contains(Capability::ToolsEditPath);
    let accepted = match &result.outcome {
        Outcome::Failed { code } => entry_point.host_may_answer(*code),
        Outcome::Ok { value: None } => entry_point == EntryPoint::ApplyPreferencesPatch,
        Outcome::Ok { value: Some(value) } => match value {
            ResultValue::Snapshot(snapshot) => {
                let project_matches = match (&snapshot.project, &issued.project_id) {
                    (Some(project), Some(bound)) => project.project_id == *bound,
                    // `project` under a binding of none, or no `project` under a project binding.
                    (Some(_), None) | (None, Some(_)) => false,
                    (None, None) => true,
                };
                project_matches && (edit_path || snapshot.device.is_none())
            }
            ResultValue::Inventory(inventory) => {
                edit_path || inventory.tools.iter().all(|row| row.location.is_none())
            }
            ResultValue::Observation(observation) => {
                let same_tool = matches!(
                    request,
                    Some(HostRequest::TestTool(request)) if request.tool == observation.tool
                );
                same_tool && (edit_path || observation.location.is_none())
            }
            ResultValue::Browse(_) => true,
        },
    };
    if accepted {
        result.outcome
    } else {
        malformed
    }
}

impl Canonical for ResultValue {
    fn canonical_value(&self) -> Value {
        match self {
            ResultValue::Snapshot(snapshot) => snapshot.canonical_value(),
            ResultValue::Inventory(inventory) => inventory.canonical_value(),
            ResultValue::Observation(observation) => observation.canonical_value(),
            ResultValue::Browse(browse) => browse.canonical_value(),
        }
    }
}
