//! Tools, observations and the inventory (contract § ToolObservation, § ToolInventory), and the derived rules.

use serde_json::Value;

use super::canonical::Canonical;
use super::capabilities::CapabilitySet;
use super::decode::DecodeError;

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
        unimplemented!("phase 2 scaffold")
    }

    pub fn from_name(_name: &str) -> Option<ToolId> {
        unimplemented!("phase 2 scaffold")
    }

    pub fn kind(self) -> ToolKind {
        unimplemented!("phase 2 scaffold")
    }

    pub fn requirement(self) -> Requirement {
        unimplemented!("phase 2 scaffold")
    }

    /// The tool's fixed purpose key.
    pub fn purpose(self) -> &'static str {
        unimplemented!("phase 2 scaffold")
    }
}

impl ToolKind {
    pub fn as_str(self) -> &'static str {
        unimplemented!("phase 2 scaffold")
    }
}

impl Requirement {
    pub fn as_str(self) -> &'static str {
        unimplemented!("phase 2 scaffold")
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
    pub fn as_str(self) -> &'static str {
        unimplemented!("phase 2 scaffold")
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
        unimplemented!("phase 2 scaffold")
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
    pub fn as_str(self) -> &'static str {
        unimplemented!("phase 2 scaffold")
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
        unimplemented!("phase 2 scaffold")
    }

    pub fn from_name(_name: &str) -> Option<Action> {
        unimplemented!("phase 2 scaffold")
    }

    /// True for the mutating or probing actions (`test`, `browse`, `set-custom-path`, `reset-to-automatic`).
    pub fn is_mutating(self) -> bool {
        unimplemented!("phase 2 scaffold")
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
    pub fn as_str(self) -> &'static str {
        unimplemented!("phase 2 scaffold")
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
        unimplemented!("phase 2 scaffold")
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
pub fn decode_observation(_value: &Value) -> Result<ToolObservation, DecodeError> {
    unimplemented!("phase 2 scaffold")
}

/// Decodes a tool inventory.
pub fn decode_inventory(_value: &Value) -> Result<ToolInventory, DecodeError> {
    unimplemented!("phase 2 scaffold")
}

/// The viewing impact of an observation (FR-019).
pub fn viewing_impact(_observation: &ToolObservation) -> Impact {
    unimplemented!("phase 2 scaffold")
}

/// True iff the row lists `action` and the capabilities grant it (FR-017).
pub fn offer_action(
    _observation: &ToolObservation,
    _capabilities: &CapabilitySet,
    _action: Action,
) -> bool {
    unimplemented!("phase 2 scaffold")
}

/// The offered actions, in the row's order.
pub fn offered_actions(
    _observation: &ToolObservation,
    _capabilities: &CapabilitySet,
) -> Vec<Action> {
    unimplemented!("phase 2 scaffold")
}

/// The totals of FR-018, counted by availability alone.
pub fn inventory_totals(_inventory: &ToolInventory) -> InventoryTotals {
    unimplemented!("phase 2 scaffold")
}

/// The FR-022 absolute location syntax.
pub fn is_absolute_location(_text: &str) -> bool {
    unimplemented!("phase 2 scaffold")
}

impl Canonical for ToolObservation {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}

impl Canonical for ToolInventory {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}
