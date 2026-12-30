//! Tools, observations and the inventory (contract § ToolObservation, § ToolInventory), and the derived rules.

use serde_json::Value;

use super::canonical::{Canonical, ObjectBuilder};
use super::capabilities::{Capability, CapabilitySet};
use super::decode::{
    invalid, object, one_of, optional_one_of, optional_string, optional_time, pointer_child,
    pointer_index, reject_unknown, required, schema_version, string, DecodeCode, DecodeError,
    Object,
};

/// A known tool (FR-013).
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum ToolId {
    Git,
    SpecKitty,
    MissionStatus,
    Specify,
}

/// How a tool is run.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum ToolKind {
    Cli,
    Service,
}

/// Whether Studio needs a tool.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Requirement {
    Required,
    Optional,
}

impl ToolId {
    /// The tool table, in its order.
    pub const ALL: [ToolId; 4] = [
        ToolId::Git,
        ToolId::SpecKitty,
        ToolId::MissionStatus,
        ToolId::Specify,
    ];

    pub fn as_str(self) -> &'static str {
        match self {
            ToolId::Git => "git",
            ToolId::SpecKitty => "spec-kitty",
            ToolId::MissionStatus => "mission-status",
            ToolId::Specify => "specify",
        }
    }

    pub fn from_name(name: &str) -> Option<ToolId> {
        ToolId::ALL.into_iter().find(|t| t.as_str() == name)
    }

    pub fn kind(self) -> ToolKind {
        match self {
            ToolId::MissionStatus => ToolKind::Service,
            ToolId::Git | ToolId::SpecKitty | ToolId::Specify => ToolKind::Cli,
        }
    }

    pub fn requirement(self) -> Requirement {
        match self {
            ToolId::SpecKitty | ToolId::MissionStatus => Requirement::Required,
            ToolId::Git | ToolId::Specify => Requirement::Optional,
        }
    }

    /// The tool's fixed purpose key.
    pub fn purpose(self) -> &'static str {
        match self {
            ToolId::Git => "version-control",
            ToolId::SpecKitty => "mission-workflow",
            ToolId::MissionStatus => "mission-status",
            ToolId::Specify => "spec-kit",
        }
    }
}

impl ToolKind {
    pub fn as_str(self) -> &'static str {
        match self {
            ToolKind::Cli => "cli",
            ToolKind::Service => "service",
        }
    }
}

impl Requirement {
    pub fn as_str(self) -> &'static str {
        match self {
            Requirement::Required => "required",
            Requirement::Optional => "optional",
        }
    }
}

/// How an automatic source found the tool.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Via {
    SearchPath,
    Environment,
    DefaultLocation,
}

impl Via {
    pub const ALL: [Via; 3] = [Via::SearchPath, Via::Environment, Via::DefaultLocation];

    pub fn as_str(self) -> &'static str {
        match self {
            Via::SearchPath => "search-path",
            Via::Environment => "environment",
            Via::DefaultLocation => "default-location",
        }
    }
}

/// Where the observed tool came from.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Source {
    Automatic { via: Via },
    Custom,
}

/// The availability of a tool (FR-014).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Availability {
    Untested,
    Pending,
    Available,
    Unavailable,
    Incompatible,
}

impl Availability {
    pub const ALL: [Availability; 5] = [
        Availability::Untested,
        Availability::Pending,
        Availability::Available,
        Availability::Unavailable,
        Availability::Incompatible,
    ];

    pub fn as_str(self) -> &'static str {
        match self {
            Availability::Untested => "untested",
            Availability::Pending => "pending",
            Availability::Available => "available",
            Availability::Unavailable => "unavailable",
            Availability::Incompatible => "incompatible",
        }
    }
}

/// Why a tool is unavailable or incompatible (FR-015).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Reason {
    NotFound,
    PermissionDenied,
    CannotExecute,
    Crashing,
    ContractMismatch,
}

impl Reason {
    pub const ALL: [Reason; 5] = [
        Reason::NotFound,
        Reason::PermissionDenied,
        Reason::CannotExecute,
        Reason::Crashing,
        Reason::ContractMismatch,
    ];

    pub fn as_str(self) -> &'static str {
        match self {
            Reason::NotFound => "not-found",
            Reason::PermissionDenied => "permission-denied",
            Reason::CannotExecute => "cannot-execute",
            Reason::Crashing => "crashing",
            Reason::ContractMismatch => "contract-mismatch",
        }
    }
}

/// A permitted action (FR-017).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Action {
    Test,
    Browse,
    SetCustomPath,
    ResetToAutomatic,
    OpenSetupGuidance,
    OpenDiagnostics,
}

impl Action {
    pub const ALL: [Action; 6] = [
        Action::Test,
        Action::Browse,
        Action::SetCustomPath,
        Action::ResetToAutomatic,
        Action::OpenSetupGuidance,
        Action::OpenDiagnostics,
    ];

    pub fn as_str(self) -> &'static str {
        match self {
            Action::Test => "test",
            Action::Browse => "browse",
            Action::SetCustomPath => "set-custom-path",
            Action::ResetToAutomatic => "reset-to-automatic",
            Action::OpenSetupGuidance => "open-setup-guidance",
            Action::OpenDiagnostics => "open-diagnostics",
        }
    }

    pub fn from_name(name: &str) -> Option<Action> {
        Action::ALL.into_iter().find(|a| a.as_str() == name)
    }

    /// True for the mutating or probing actions (`test`, `browse`, `set-custom-path`, `reset-to-automatic`).
    pub fn is_mutating(self) -> bool {
        match self {
            Action::Test | Action::Browse | Action::SetCustomPath | Action::ResetToAutomatic => {
                true
            }
            Action::OpenSetupGuidance | Action::OpenDiagnostics => false,
        }
    }
}

/// One tool's row. `purpose`, `kind` and `requirement` follow from `tool` (checked on decode, written on encode).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ToolObservation {
    pub tool: ToolId,
    pub source: Source,
    pub version: Option<String>,
    pub required_version: Option<String>,
    pub availability: Availability,
    pub reason: Option<Reason>,
    pub last_checked_at: Option<String>,
    pub location: Option<String>,
    pub actions: Vec<Action>,
}

/// The scan state of an inventory (FR-018).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum ScanState {
    Never,
    Running,
    Partial,
    Complete,
}

impl ScanState {
    pub const ALL: [ScanState; 4] = [
        ScanState::Never,
        ScanState::Running,
        ScanState::Partial,
        ScanState::Complete,
    ];

    pub fn as_str(self) -> &'static str {
        match self {
            ScanState::Never => "never",
            ScanState::Running => "running",
            ScanState::Partial => "partial",
            ScanState::Complete => "complete",
        }
    }
}

/// The tool inventory: at most one row per tool.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ToolInventory {
    pub scan: ScanState,
    pub last_completed_scan_at: Option<String>,
    pub tools: Vec<ToolObservation>,
}

/// What an observation means for viewing missions (FR-019).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Impact {
    None,
    Unknown,
    Reduced,
    Blocked,
}

impl Impact {
    pub fn as_str(self) -> &'static str {
        match self {
            Impact::None => "none",
            Impact::Unknown => "unknown",
            Impact::Reduced => "reduced",
            Impact::Blocked => "blocked",
        }
    }
}

/// The inventory totals of FR-018; they add up to the number of rows.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct InventoryTotals {
    pub available: usize,
    pub attention: usize,
    pub untested: usize,
}

/// Decodes a tool observation.
pub fn decode_observation(value: &Value) -> Result<ToolObservation, DecodeError> {
    decode_observation_at(value, "", None)
}

/// Decodes a tool inventory.
pub fn decode_inventory(value: &Value) -> Result<ToolInventory, DecodeError> {
    decode_inventory_at(value, "")
}

/// A tool id: not a string is `invalid-value`, an unknown string is `unknown-tool`.
pub(crate) fn decode_tool(value: &Value, path: &str) -> Result<ToolId, DecodeError> {
    let name = string(value, path)?;
    ToolId::from_name(name).ok_or_else(|| DecodeError::new(DecodeCode::UnknownTool, path))
}

/// An optional tool id member.
pub(crate) fn optional_tool(
    object: &Object,
    key: &str,
    path: &str,
) -> Result<Option<ToolId>, DecodeError> {
    object
        .get(key)
        .map(|value| decode_tool(value, &pointer_child(path, key)))
        .transpose()
}

/// An absolute location (FR-022), else `invalid-value` at `path`.
pub(crate) fn decode_location(value: &Value, path: &str) -> Result<String, DecodeError> {
    match value.as_str() {
        Some(text) if is_absolute_location(text) => Ok(text.to_owned()),
        _ => Err(invalid(path)),
    }
}

const OBSERVATION_KEYS: &[&str] = &[
    "tool",
    "purpose",
    "kind",
    "requirement",
    "source",
    "version",
    "requiredVersion",
    "availability",
    "reason",
    "lastCheckedAt",
    "location",
    "actions",
];

/// Decodes an observation at `path`. `seen` holds the tools of the earlier inventory rows: a repeated tool is
/// `invalid-value` at this row's `tool`, checked when `tool` is decoded, before the later fields.
pub(crate) fn decode_observation_at(
    value: &Value,
    path: &str,
    seen: Option<&mut Vec<ToolId>>,
) -> Result<ToolObservation, DecodeError> {
    let row = object(value, path)?;
    reject_unknown(row, OBSERVATION_KEYS, path)?;

    let at_tool = pointer_child(path, "tool");
    let tool = decode_tool(required(row, "tool", path)?, &at_tool)?;
    if let Some(seen) = seen {
        if seen.contains(&tool) {
            return Err(invalid(at_tool));
        }
        seen.push(tool);
    }
    fixed(row, "purpose", path, tool.purpose())?;
    fixed(row, "kind", path, tool.kind().as_str())?;
    fixed(row, "requirement", path, tool.requirement().as_str())?;
    let source = decode_source(
        required(row, "source", path)?,
        &pointer_child(path, "source"),
    )?;
    let version = optional_string(row, "version", path)?;
    let required_version = optional_string(row, "requiredVersion", path)?;
    let availability = one_of(
        required(row, "availability", path)?,
        &pointer_child(path, "availability"),
        |name| Availability::ALL.into_iter().find(|a| a.as_str() == name),
    )?;

    let at_reason = pointer_child(path, "reason");
    let reason = optional_one_of(row, "reason", path, |name| {
        Reason::ALL.into_iter().find(|r| r.as_str() == name)
    })?;
    match (availability, reason) {
        (Availability::Unavailable, Some(Reason::ContractMismatch)) => {
            return Err(invalid(at_reason))
        }
        (Availability::Unavailable, Some(_)) => {}
        (Availability::Incompatible, Some(Reason::ContractMismatch)) => {}
        (Availability::Incompatible, Some(_)) => return Err(invalid(at_reason)),
        // A reason is required for these two: a rule about the object as a whole, at its pointer.
        (Availability::Unavailable | Availability::Incompatible, None) => {
            return Err(invalid(path))
        }
        (_, Some(_)) => return Err(invalid(at_reason)),
        (_, None) => {}
    }

    let last_checked_at = optional_time(row, "lastCheckedAt", path)?;
    if availability == Availability::Untested && last_checked_at.is_some() {
        return Err(invalid(pointer_child(path, "lastCheckedAt")));
    }
    let location = row
        .get("location")
        .map(|value| decode_location(value, &pointer_child(path, "location")))
        .transpose()?;
    let actions = decode_actions(
        required(row, "actions", path)?,
        &pointer_child(path, "actions"),
    )?;

    Ok(ToolObservation {
        tool,
        source,
        version,
        required_version,
        availability,
        reason,
        last_checked_at,
        location,
        actions,
    })
}

/// A required member that must equal the tool table's value.
fn fixed(row: &Object, key: &str, path: &str, expected: &str) -> Result<(), DecodeError> {
    match required(row, key, path)?.as_str() {
        Some(text) if text == expected => Ok(()),
        _ => Err(invalid(pointer_child(path, key))),
    }
}

/// The `source` tagged union: the discriminator `kind` first, then that variant's keys.
fn decode_source(value: &Value, path: &str) -> Result<Source, DecodeError> {
    let source = object(value, path)?;
    let at_kind = pointer_child(path, "kind");
    match required(source, "kind", path)?.as_str() {
        Some("automatic") => {
            reject_unknown(source, &["kind", "via"], path)?;
            let via = one_of(
                required(source, "via", path)?,
                &pointer_child(path, "via"),
                |name| Via::ALL.into_iter().find(|v| v.as_str() == name),
            )?;
            Ok(Source::Automatic { via })
        }
        Some("custom") => {
            reject_unknown(source, &["kind"], path)?;
            Ok(Source::Custom)
        }
        _ => Err(invalid(at_kind)),
    }
}

fn decode_actions(value: &Value, path: &str) -> Result<Vec<Action>, DecodeError> {
    let items = value.as_array().ok_or_else(|| invalid(path))?;
    let mut actions = Vec::with_capacity(items.len());
    for (i, item) in items.iter().enumerate() {
        let at = pointer_index(path, i);
        let action = one_of(item, &at, Action::from_name)?;
        if actions.contains(&action) {
            return Err(invalid(at));
        }
        actions.push(action);
    }
    Ok(actions)
}

pub(crate) fn decode_inventory_at(value: &Value, path: &str) -> Result<ToolInventory, DecodeError> {
    let inventory = object(value, path)?;
    reject_unknown(
        inventory,
        &["schemaVersion", "scan", "lastCompletedScanAt", "tools"],
        path,
    )?;
    schema_version(inventory, path)?;
    let scan = one_of(
        required(inventory, "scan", path)?,
        &pointer_child(path, "scan"),
        |name| ScanState::ALL.into_iter().find(|s| s.as_str() == name),
    )?;
    let last_completed_scan_at = optional_time(inventory, "lastCompletedScanAt", path)?;
    let at_tools = pointer_child(path, "tools");
    let rows = required(inventory, "tools", path)?
        .as_array()
        .ok_or_else(|| invalid(&at_tools))?;
    let mut seen = Vec::new();
    let mut tools = Vec::with_capacity(rows.len());
    for (i, row) in rows.iter().enumerate() {
        tools.push(decode_observation_at(
            row,
            &pointer_index(&at_tools, i),
            Some(&mut seen),
        )?);
    }
    Ok(ToolInventory {
        scan,
        last_completed_scan_at,
        tools,
    })
}

/// The viewing impact of an observation (FR-019).
pub fn viewing_impact(observation: &ToolObservation) -> Impact {
    match observation.availability {
        Availability::Available => Impact::None,
        Availability::Untested | Availability::Pending => Impact::Unknown,
        Availability::Unavailable | Availability::Incompatible => {
            match observation.tool.requirement() {
                Requirement::Optional => Impact::Reduced,
                Requirement::Required => Impact::Blocked,
            }
        }
    }
}

/// True iff the row lists `action` and the capabilities grant it (FR-017).
pub fn offer_action(
    observation: &ToolObservation,
    capabilities: &CapabilitySet,
    action: Action,
) -> bool {
    observation.actions.contains(&action)
        && match action {
            Action::Test => capabilities.contains(Capability::ToolsTest),
            Action::Browse => capabilities.contains(Capability::ToolsBrowse),
            Action::SetCustomPath | Action::ResetToAutomatic => {
                capabilities.contains(Capability::ToolsEditPath)
                    && capabilities.contains(Capability::SettingsWrite)
            }
            Action::OpenSetupGuidance | Action::OpenDiagnostics => true,
        }
}

/// The offered actions, in the row's order.
pub fn offered_actions(observation: &ToolObservation, capabilities: &CapabilitySet) -> Vec<Action> {
    observation
        .actions
        .iter()
        .copied()
        .filter(|action| offer_action(observation, capabilities, *action))
        .collect()
}

/// The totals of FR-018, counted by availability alone.
pub fn inventory_totals(inventory: &ToolInventory) -> InventoryTotals {
    let mut totals = InventoryTotals::default();
    for row in &inventory.tools {
        match row.availability {
            Availability::Available => totals.available += 1,
            Availability::Unavailable | Availability::Incompatible => totals.attention += 1,
            Availability::Untested | Availability::Pending => totals.untested += 1,
        }
    }
    totals
}

/// The FR-022 absolute location syntax: a non-empty string that starts with `/`, or with `[A-Za-z]:\` or
/// `[A-Za-z]:/`, or with `\\` followed by a non-empty server, `\` and a non-empty share. The whole string is one
/// location, spaces included.
pub fn is_absolute_location(text: &str) -> bool {
    let bytes = text.as_bytes();
    if bytes.first() == Some(&b'/') {
        return true;
    }
    if let [drive, b':', b'\\' | b'/', ..] = bytes {
        return drive.is_ascii_alphabetic();
    }
    if let Some(rest) = text.strip_prefix("\\\\") {
        if let Some((server, after)) = rest.split_once('\\') {
            let share = after.split('\\').next().unwrap_or("");
            return !server.is_empty() && !share.is_empty();
        }
    }
    false
}

impl Canonical for Source {
    fn canonical_value(&self) -> Value {
        match self {
            Source::Automatic { via } => ObjectBuilder::new()
                .put("kind", "automatic")
                .put("via", via.as_str())
                .build(),
            Source::Custom => ObjectBuilder::new().put("kind", "custom").build(),
        }
    }
}

impl Canonical for ToolObservation {
    fn canonical_value(&self) -> Value {
        let actions: Vec<&str> = self.actions.iter().map(|a| a.as_str()).collect();
        ObjectBuilder::new()
            .put("tool", self.tool.as_str())
            .put("purpose", self.tool.purpose())
            .put("kind", self.tool.kind().as_str())
            .put("requirement", self.tool.requirement().as_str())
            .put("source", self.source.canonical_value())
            .put_opt("version", self.version.clone())
            .put_opt("requiredVersion", self.required_version.clone())
            .put("availability", self.availability.as_str())
            .put_opt("reason", self.reason.map(Reason::as_str))
            .put_opt("lastCheckedAt", self.last_checked_at.clone())
            .put_opt("location", self.location.clone())
            .put("actions", actions)
            .build()
    }
}

impl Canonical for ToolInventory {
    fn canonical_value(&self) -> Value {
        let tools: Vec<Value> = self.tools.iter().map(Canonical::canonical_value).collect();
        ObjectBuilder::new()
            .put("schemaVersion", 1)
            .put("scan", self.scan.as_str())
            .put_opt("lastCompletedScanAt", self.last_completed_scan_at.clone())
            .put("tools", tools)
            .build()
    }
}
