//! The preferences snapshot and patch (contract § PreferencesSnapshot, § PreferencesPatch).

use std::collections::BTreeMap;

use serde_json::Value;

use super::canonical::Canonical;
use super::decode::DecodeError;
use super::tools::ToolId;

/// The owning scope of a preference field (FR-022).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Scope {
    Application,
    Device,
    Project,
}

impl Scope {
    pub fn as_str(self) -> &'static str {
        unimplemented!("phase 2 scaffold")
    }

    pub fn from_name(_name: &str) -> Option<Scope> {
        unimplemented!("phase 2 scaffold")
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Theme {
    System,
    Light,
    Dark,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Density {
    Comfortable,
    Compact,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum ReducedMotion {
    System,
    Reduce,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum StartupOpen {
    Projects,
    LastProject,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Provider {
    Automatic,
    SpecKitty,
    SpecKit,
}

/// One dashboard widget entry.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Widget {
    pub id: String,
    pub visible: bool,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Appearance {
    pub theme: Option<Theme>,
    pub density: Option<Density>,
    pub reduced_motion: Option<ReducedMotion>,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Startup {
    pub open: Option<StartupOpen>,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct ApplicationPrefs {
    pub appearance: Option<Appearance>,
    pub startup: Option<Startup>,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct ToolPrefs {
    pub custom_location: Option<String>,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct DevicePrefs {
    pub tools: Option<BTreeMap<ToolId, ToolPrefs>>,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct DashboardPrefs {
    pub widgets: Option<Vec<Widget>>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ProjectPrefs {
    pub project_id: String,
    pub provider: Option<Provider>,
    pub dashboard: Option<DashboardPrefs>,
}

/// The preferences snapshot (FR-021).
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct PreferencesSnapshot {
    pub application: Option<ApplicationPrefs>,
    pub device: Option<DevicePrefs>,
    pub project: Option<ProjectPrefs>,
}

/// A preference field, named by its patch path (field ownership table).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Field {
    Theme,
    Density,
    ReducedMotion,
    StartupOpen,
    CustomLocation(ToolId),
    Provider,
    DashboardWidgets,
}

impl Field {
    /// The patch path, for example `appearance.theme` or `tools.git.customLocation`.
    pub fn path(self) -> String {
        unimplemented!("phase 2 scaffold")
    }

    /// The scope that owns the field.
    pub fn owner(self) -> Scope {
        unimplemented!("phase 2 scaffold")
    }
}

/// The owning scope of a patch path, by pattern (`tools.<any>.customLocation` is device-owned), or `None` when the
/// path names no field.
pub fn field_owner(_path: &str) -> Option<Scope> {
    unimplemented!("phase 2 scaffold")
}

/// A value set by a patch.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum FieldValue {
    Theme(Theme),
    Density(Density),
    ReducedMotion(ReducedMotion),
    StartupOpen(StartupOpen),
    Location(String),
    Provider(Provider),
    Widgets(Vec<Widget>),
}

/// A validated preferences patch. `set` is in code-point order of its paths, `reset` in input order.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PreferencesPatch {
    pub scope: Scope,
    pub project_id: Option<String>,
    pub set: Vec<(Field, FieldValue)>,
    pub reset: Vec<Field>,
}

/// A patch without `projectId` (the `studio-settings-patch` detail and the apply entry point's argument).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PatchDetail {
    pub scope: Scope,
    pub set: Vec<(Field, FieldValue)>,
    pub reset: Vec<Field>,
}

/// Decodes a preferences snapshot.
pub fn decode_snapshot(_value: &Value) -> Result<PreferencesSnapshot, DecodeError> {
    unimplemented!("phase 2 scaffold")
}

/// Validates a preferences patch with the FR-024 step order.
pub fn validate_patch(_value: &Value) -> Result<PreferencesPatch, DecodeError> {
    unimplemented!("phase 2 scaffold")
}

/// Decodes a patch detail (`projectId` present is `malformed-patch`).
pub fn decode_patch_detail(_value: &Value) -> Result<PatchDetail, DecodeError> {
    unimplemented!("phase 2 scaffold")
}

impl Canonical for PreferencesSnapshot {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}

impl Canonical for PreferencesPatch {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}

impl Canonical for PatchDetail {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}
