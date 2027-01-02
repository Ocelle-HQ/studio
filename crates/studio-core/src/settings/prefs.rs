//! The preferences snapshot and patch (contract § PreferencesSnapshot, § PreferencesPatch).

use std::collections::BTreeMap;

use serde_json::Value;

use super::canonical::{Canonical, ObjectBuilder};
use super::decode::{
    code_point_order, invalid, non_empty_string, object, object_or, one_of, optional_one_of,
    pointer_child, pointer_index, reject_unknown, reject_unknown_with, required, schema_version,
    schema_version_is_one, smallest_unknown, sorted_keys, DecodeCode, DecodeError, Object,
};
use super::tools::{decode_location, ToolId};

/// The owning scope of a preference field (FR-022).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Scope {
    Application,
    Device,
    Project,
}

impl Scope {
    pub const ALL: [Scope; 3] = [Scope::Application, Scope::Device, Scope::Project];

    pub fn as_str(self) -> &'static str {
        match self {
            Scope::Application => "application",
            Scope::Device => "device",
            Scope::Project => "project",
        }
    }

    pub fn from_name(name: &str) -> Option<Scope> {
        Scope::ALL.into_iter().find(|s| s.as_str() == name)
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

/// The wire spellings of the closed preference values.
macro_rules! spelled {
    ($name:ident { $($variant:ident => $text:literal),+ $(,)? }) => {
        impl $name {
            pub const ALL: &'static [$name] = &[$($name::$variant),+];

            pub fn as_str(self) -> &'static str {
                match self {
                    $($name::$variant => $text),+
                }
            }

            pub fn from_name(name: &str) -> Option<$name> {
                $name::ALL.iter().copied().find(|v| v.as_str() == name)
            }
        }
    };
}

spelled!(Theme { System => "system", Light => "light", Dark => "dark" });
spelled!(Density { Comfortable => "comfortable", Compact => "compact" });
spelled!(ReducedMotion { System => "system", Reduce => "reduce" });
spelled!(StartupOpen { Projects => "projects", LastProject => "last-project" });
spelled!(Provider { Automatic => "automatic", SpecKitty => "spec-kitty", SpecKit => "spec-kit" });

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
    /// The fields with a fixed path, in the field ownership table's order.
    const FIXED: [(&'static str, Field); 6] = [
        ("appearance.theme", Field::Theme),
        ("appearance.density", Field::Density),
        ("appearance.reducedMotion", Field::ReducedMotion),
        ("startup.open", Field::StartupOpen),
        ("provider", Field::Provider),
        ("dashboard.widgets", Field::DashboardWidgets),
    ];

    /// The patch path, for example `appearance.theme` or `tools.git.customLocation`.
    pub fn path(self) -> String {
        match self {
            Field::CustomLocation(tool) => format!("tools.{}.customLocation", tool.as_str()),
            fixed => Field::FIXED
                .iter()
                .find(|(_, field)| *field == fixed)
                .map(|(path, _)| (*path).to_owned())
                .unwrap_or_default(),
        }
    }

    /// The scope that owns the field.
    pub fn owner(self) -> Scope {
        match self {
            Field::Theme | Field::Density | Field::ReducedMotion | Field::StartupOpen => {
                Scope::Application
            }
            Field::CustomLocation(_) => Scope::Device,
            Field::Provider | Field::DashboardWidgets => Scope::Project,
        }
    }

    /// The field a patch path names, or `None` (an unknown field, or a location field of an unknown tool).
    pub fn from_path(path: &str) -> Option<Field> {
        if let Some((_, field)) = Field::FIXED.iter().find(|(p, _)| *p == path) {
            return Some(*field);
        }
        location_tool(path)
            .and_then(ToolId::from_name)
            .map(Field::CustomLocation)
    }
}

/// The `<tool id>` of a `tools.<tool id>.customLocation` path: any non-empty text between the prefix and the
/// suffix (ownership is by pattern).
fn location_tool(path: &str) -> Option<&str> {
    path.strip_prefix("tools.")
        .and_then(|rest| rest.strip_suffix(".customLocation"))
        .filter(|tool| !tool.is_empty())
}

/// The owning scope of a patch path, by pattern (`tools.<any>.customLocation` is device-owned), or `None` when the
/// path names no field.
pub fn field_owner(path: &str) -> Option<Scope> {
    if location_tool(path).is_some() {
        return Some(Scope::Device);
    }
    Field::FIXED
        .iter()
        .find(|(p, _)| *p == path)
        .map(|(_, field)| field.owner())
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

// ---- Snapshot ---------------------------------------------------------------------------------------------------

/// Decodes a preferences snapshot.
pub fn decode_snapshot(value: &Value) -> Result<PreferencesSnapshot, DecodeError> {
    decode_snapshot_at(value, "")
}

pub(crate) fn decode_snapshot_at(
    value: &Value,
    path: &str,
) -> Result<PreferencesSnapshot, DecodeError> {
    let snapshot = object(value, path)?;
    reject_unknown(
        snapshot,
        &["schemaVersion", "application", "device", "project"],
        path,
    )?;
    schema_version(snapshot, path)?;
    let application = snapshot
        .get("application")
        .map(|v| decode_application(v, &pointer_child(path, "application")))
        .transpose()?;
    let device = snapshot
        .get("device")
        .map(|v| decode_device(v, &pointer_child(path, "device")))
        .transpose()?;
    let project = snapshot
        .get("project")
        .map(|v| decode_project(v, &pointer_child(path, "project")))
        .transpose()?;
    Ok(PreferencesSnapshot {
        application,
        device,
        project,
    })
}

fn decode_application(value: &Value, path: &str) -> Result<ApplicationPrefs, DecodeError> {
    let application = object(value, path)?;
    reject_unknown(application, &["appearance", "startup"], path)?;
    let appearance = application
        .get("appearance")
        .map(|value| {
            let at = pointer_child(path, "appearance");
            let appearance = object(value, &at)?;
            reject_unknown(appearance, &["theme", "density", "reducedMotion"], &at)?;
            Ok(Appearance {
                theme: optional_one_of(appearance, "theme", &at, Theme::from_name)?,
                density: optional_one_of(appearance, "density", &at, Density::from_name)?,
                reduced_motion: optional_one_of(
                    appearance,
                    "reducedMotion",
                    &at,
                    ReducedMotion::from_name,
                )?,
            })
        })
        .transpose()?;
    let startup = application
        .get("startup")
        .map(|value| {
            let at = pointer_child(path, "startup");
            let startup = object(value, &at)?;
            reject_unknown(startup, &["open"], &at)?;
            Ok(Startup {
                open: optional_one_of(startup, "open", &at, StartupOpen::from_name)?,
            })
        })
        .transpose()?;
    Ok(ApplicationPrefs {
        appearance,
        startup,
    })
}

fn decode_device(value: &Value, path: &str) -> Result<DevicePrefs, DecodeError> {
    let device = object(value, path)?;
    reject_unknown(device, &["tools"], path)?;
    let tools = device
        .get("tools")
        .map(|value| {
            let at = pointer_child(path, "tools");
            let tools = object(value, &at)?;
            // An unknown tool id is an unknown key of this object, reported as `unknown-tool`.
            reject_unknown_with(tools, &tool_names(), &at, DecodeCode::UnknownTool)?;
            let mut entries = BTreeMap::new();
            for tool in ToolId::ALL {
                let Some(entry) = tools.get(tool.as_str()) else {
                    continue;
                };
                let at_tool = pointer_child(&at, tool.as_str());
                let entry = object(entry, &at_tool)?;
                reject_unknown(entry, &["customLocation"], &at_tool)?;
                let custom_location = entry
                    .get("customLocation")
                    .map(|v| decode_location(v, &pointer_child(&at_tool, "customLocation")))
                    .transpose()?;
                entries.insert(tool, ToolPrefs { custom_location });
            }
            Ok(entries)
        })
        .transpose()?;
    Ok(DevicePrefs { tools })
}

fn tool_names() -> [&'static str; 4] {
    ToolId::ALL.map(ToolId::as_str)
}

fn decode_project(value: &Value, path: &str) -> Result<ProjectPrefs, DecodeError> {
    let project = object(value, path)?;
    reject_unknown(project, &["projectId", "provider", "dashboard"], path)?;
    // Operator-stated rule U2: a required, non-empty string.
    let project_id = non_empty_string(
        required(project, "projectId", path)?,
        &pointer_child(path, "projectId"),
    )?
    .to_owned();
    let provider = optional_one_of(project, "provider", path, Provider::from_name)?;
    let dashboard = project
        .get("dashboard")
        .map(|value| {
            let at = pointer_child(path, "dashboard");
            let dashboard = object(value, &at)?;
            reject_unknown(dashboard, &["widgets"], &at)?;
            let widgets = dashboard
                .get("widgets")
                .map(|v| decode_widgets(v, &pointer_child(&at, "widgets")))
                .transpose()?;
            Ok(DashboardPrefs { widgets })
        })
        .transpose()?;
    Ok(ProjectPrefs {
        project_id,
        provider,
        dashboard,
    })
}

/// `{ id: non-empty string, visible: boolean }[]` with unique ids; a repeated id is `invalid-value` at the later
/// element's `id`, checked before its later fields.
fn decode_widgets(value: &Value, path: &str) -> Result<Vec<Widget>, DecodeError> {
    let items = value.as_array().ok_or_else(|| invalid(path))?;
    let mut widgets: Vec<Widget> = Vec::with_capacity(items.len());
    for (i, item) in items.iter().enumerate() {
        let at = pointer_index(path, i);
        let widget = object(item, &at)?;
        reject_unknown(widget, &["id", "visible"], &at)?;
        let at_id = pointer_child(&at, "id");
        let id = non_empty_string(required(widget, "id", &at)?, &at_id)?;
        if widgets.iter().any(|w| w.id == id) {
            return Err(invalid(at_id));
        }
        let visible = required(widget, "visible", &at)?
            .as_bool()
            .ok_or_else(|| invalid(pointer_child(&at, "visible")))?;
        widgets.push(Widget {
            id: id.to_owned(),
            visible,
        });
    }
    Ok(widgets)
}

// ---- Patch ------------------------------------------------------------------------------------------------------

/// Validates a preferences patch with the FR-024 step order.
pub fn validate_patch(value: &Value) -> Result<PreferencesPatch, DecodeError> {
    let checked = check_patch(value, PatchKind::Patch)?;
    Ok(PreferencesPatch {
        scope: checked.scope,
        project_id: checked.project_id,
        set: checked.set,
        reset: checked.reset,
    })
}

/// Decodes a patch detail (`projectId` present is `malformed-patch`).
pub fn decode_patch_detail(value: &Value) -> Result<PatchDetail, DecodeError> {
    decode_patch_detail_at(value, "")
}

pub(crate) fn decode_patch_detail_at(
    value: &Value,
    path: &str,
) -> Result<PatchDetail, DecodeError> {
    let checked = check_patch_at(value, path, PatchKind::Detail)?;
    Ok(PatchDetail {
        scope: checked.scope,
        set: checked.set,
        reset: checked.reset,
    })
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum PatchKind {
    /// A full patch: `projectId` follows the scope rule.
    Patch,
    /// A patch detail: `projectId` is a forbidden top-level key; the apply entry point fills it.
    Detail,
}

struct CheckedPatch {
    scope: Scope,
    project_id: Option<String>,
    set: Vec<(Field, FieldValue)>,
    reset: Vec<Field>,
}

fn check_patch(value: &Value, kind: PatchKind) -> Result<CheckedPatch, DecodeError> {
    check_patch_at(value, "", kind)
}

fn malformed(path: impl Into<String>) -> DecodeError {
    DecodeError::new(DecodeCode::MalformedPatch, path)
}

fn invalid_scope(path: impl Into<String>) -> DecodeError {
    DecodeError::new(DecodeCode::InvalidScope, path)
}

/// The FR-024 step order across the whole patch: every `malformed-patch` check, then `invalid-scope`,
/// `unknown-tool`, `unknown-field` and `invalid-value`. Within a step, `set` entries in code-point order of their
/// keys, then `reset` entries in input order.
fn check_patch_at(value: &Value, path: &str, kind: PatchKind) -> Result<CheckedPatch, DecodeError> {
    // Step 1: malformed-patch.
    let patch = object_or(value, path, DecodeCode::MalformedPatch)?;
    let allowed: &[&str] = match kind {
        PatchKind::Patch => &["schemaVersion", "scope", "projectId", "set", "reset"],
        PatchKind::Detail => &["schemaVersion", "scope", "set", "reset"],
    };
    if let Some(key) = smallest_unknown(patch, |key| allowed.contains(&key)) {
        return Err(malformed(pointer_child(path, key)));
    }
    match patch.get("schemaVersion") {
        None => return Err(malformed(path)),
        Some(version) if !schema_version_is_one(version) => {
            return Err(malformed(pointer_child(path, "schemaVersion")))
        }
        Some(_) => {}
    }
    let scope_name = match patch.get("scope") {
        None => return Err(malformed(path)),
        Some(scope) => scope
            .as_str()
            .ok_or_else(|| malformed(pointer_child(path, "scope")))?,
    };
    let at_set = pointer_child(path, "set");
    let empty = Object::new();
    let set = match patch.get("set") {
        None => &empty,
        Some(set) => set.as_object().ok_or_else(|| malformed(&at_set))?,
    };
    let at_reset = pointer_child(path, "reset");
    let mut reset: Vec<&str> = Vec::new();
    if let Some(entries) = patch.get("reset") {
        let entries = entries.as_array().ok_or_else(|| malformed(&at_reset))?;
        for (i, entry) in entries.iter().enumerate() {
            reset.push(
                entry
                    .as_str()
                    .ok_or_else(|| malformed(pointer_index(&at_reset, i)))?,
            );
        }
    }
    if let Some(i) = reset.iter().position(|entry| set.contains_key(*entry)) {
        return Err(malformed(pointer_index(&at_reset, i)));
    }
    if set.is_empty() && reset.is_empty() {
        return Err(malformed(path));
    }
    let set_keys = sorted_keys(set);

    // Step 2: invalid-scope.
    let scope =
        Scope::from_name(scope_name).ok_or_else(|| invalid_scope(pointer_child(path, "scope")))?;
    let project_id = match kind {
        PatchKind::Detail => None,
        PatchKind::Patch => {
            let at = pointer_child(path, "projectId");
            match (scope, patch.get("projectId")) {
                (Scope::Project, None) => return Err(invalid_scope(path)),
                (Scope::Project, Some(id)) => match id.as_str() {
                    Some(id) if !id.is_empty() => Some(id.to_owned()),
                    _ => return Err(invalid_scope(at)),
                },
                (_, Some(_)) => return Err(invalid_scope(at)),
                (_, None) => None,
            }
        }
    };
    let foreign = |entry: &str| field_owner(entry).is_some_and(|owner| owner != scope);
    first_entry(&set_keys, &reset, &at_set, &at_reset, foreign)
        .map_or(Ok(()), |at| Err(invalid_scope(at)))?;

    // Step 3: unknown-tool (a location field of a tool outside the tool table).
    let unknown_tool =
        |entry: &str| location_tool(entry).is_some_and(|tool| ToolId::from_name(tool).is_none());
    first_entry(&set_keys, &reset, &at_set, &at_reset, unknown_tool).map_or(Ok(()), |at| {
        Err(DecodeError::new(DecodeCode::UnknownTool, at))
    })?;

    // Step 4: unknown-field.
    let unknown_field = |entry: &str| field_owner(entry).is_none();
    first_entry(&set_keys, &reset, &at_set, &at_reset, unknown_field).map_or(Ok(()), |at| {
        Err(DecodeError::new(DecodeCode::UnknownField, at))
    })?;

    // Step 5: invalid-value. Every entry now names a known field of the patch's scope.
    let mut fields = Vec::with_capacity(set_keys.len());
    for key in &set_keys {
        let at = pointer_child(&at_set, key);
        let field = Field::from_path(key).ok_or_else(|| invalid(&at))?;
        fields.push((field, decode_field_value(field, &set[key.as_str()], &at)?));
    }
    let mut reset_fields: Vec<Field> = Vec::with_capacity(reset.len());
    for (i, entry) in reset.iter().enumerate() {
        let at = pointer_index(&at_reset, i);
        let field = Field::from_path(entry).ok_or_else(|| invalid(&at))?;
        if reset_fields.contains(&field) {
            return Err(invalid(at));
        }
        reset_fields.push(field);
    }
    Ok(CheckedPatch {
        scope,
        project_id,
        set: fields,
        reset: reset_fields,
    })
}

/// The pointer of the first entry (`set` keys in code-point order, then `reset` in order) that `matches`.
fn first_entry(
    set_keys: &[&String],
    reset: &[&str],
    at_set: &str,
    at_reset: &str,
    matches: impl Fn(&str) -> bool,
) -> Option<String> {
    set_keys
        .iter()
        .find(|key| matches(key))
        .map(|key| pointer_child(at_set, key))
        .or_else(|| {
            reset
                .iter()
                .position(|entry| matches(entry))
                .map(|i| pointer_index(at_reset, i))
        })
}

fn decode_field_value(field: Field, value: &Value, path: &str) -> Result<FieldValue, DecodeError> {
    Ok(match field {
        Field::Theme => FieldValue::Theme(one_of(value, path, Theme::from_name)?),
        Field::Density => FieldValue::Density(one_of(value, path, Density::from_name)?),
        Field::ReducedMotion => {
            FieldValue::ReducedMotion(one_of(value, path, ReducedMotion::from_name)?)
        }
        Field::StartupOpen => FieldValue::StartupOpen(one_of(value, path, StartupOpen::from_name)?),
        Field::CustomLocation(_) => FieldValue::Location(decode_location(value, path)?),
        Field::Provider => FieldValue::Provider(one_of(value, path, Provider::from_name)?),
        Field::DashboardWidgets => FieldValue::Widgets(decode_widgets(value, path)?),
    })
}

// ---- Canonical form ---------------------------------------------------------------------------------------------

fn widgets_value(widgets: &[Widget]) -> Value {
    Value::Array(
        widgets
            .iter()
            .map(|w| {
                ObjectBuilder::new()
                    .put("id", w.id.clone())
                    .put("visible", w.visible)
                    .build()
            })
            .collect(),
    )
}

impl FieldValue {
    fn canonical_value(&self) -> Value {
        match self {
            FieldValue::Theme(v) => v.as_str().into(),
            FieldValue::Density(v) => v.as_str().into(),
            FieldValue::ReducedMotion(v) => v.as_str().into(),
            FieldValue::StartupOpen(v) => v.as_str().into(),
            FieldValue::Location(v) => v.clone().into(),
            FieldValue::Provider(v) => v.as_str().into(),
            FieldValue::Widgets(v) => widgets_value(v),
        }
    }
}

impl Canonical for PreferencesSnapshot {
    fn canonical_value(&self) -> Value {
        let application = self.application.as_ref().and_then(|application| {
            let appearance = application.appearance.as_ref().and_then(|a| {
                ObjectBuilder::new()
                    .put_opt("theme", a.theme.map(Theme::as_str))
                    .put_opt("density", a.density.map(Density::as_str))
                    .put_opt("reducedMotion", a.reduced_motion.map(ReducedMotion::as_str))
                    .build_non_empty()
            });
            let startup = application.startup.as_ref().and_then(|s| {
                ObjectBuilder::new()
                    .put_opt("open", s.open.map(StartupOpen::as_str))
                    .build_non_empty()
            });
            ObjectBuilder::new()
                .put_opt("appearance", appearance)
                .put_opt("startup", startup)
                .build_non_empty()
        });
        let device = self.device.as_ref().and_then(|device| {
            let tools = device.tools.as_ref().and_then(|tools| {
                tools
                    .iter()
                    .fold(ObjectBuilder::new(), |builder, (tool, prefs)| {
                        let entry = ObjectBuilder::new()
                            .put_opt("customLocation", prefs.custom_location.clone())
                            .build_non_empty();
                        builder.put_opt(tool.as_str(), entry)
                    })
                    .build_non_empty()
            });
            ObjectBuilder::new()
                .put_opt("tools", tools)
                .build_non_empty()
        });
        let project = self.project.as_ref().map(|project| {
            let dashboard = project.dashboard.as_ref().and_then(|d| {
                ObjectBuilder::new()
                    .put_opt("widgets", d.widgets.as_deref().map(widgets_value))
                    .build_non_empty()
            });
            ObjectBuilder::new()
                .put("projectId", project.project_id.clone())
                .put_opt("provider", project.provider.map(Provider::as_str))
                .put_opt("dashboard", dashboard)
                .build()
        });
        ObjectBuilder::new()
            .put("schemaVersion", 1)
            .put_opt("application", application)
            .put_opt("device", device)
            .put_opt("project", project)
            .build()
    }
}

/// The canonical patch body: always both `set` (keys in code-point order) and `reset` (input order).
fn patch_value(
    scope: Scope,
    project_id: Option<&str>,
    set: &[(Field, FieldValue)],
    reset: &[Field],
) -> Value {
    let mut entries: Vec<(String, Value)> = set
        .iter()
        .map(|(field, value)| (field.path(), value.canonical_value()))
        .collect();
    entries.sort_by(|a, b| code_point_order(&a.0, &b.0));
    let set: serde_json::Map<String, Value> = entries.into_iter().collect();
    let reset: Vec<Value> = reset.iter().map(|f| Value::from(f.path())).collect();
    ObjectBuilder::new()
        .put("schemaVersion", 1)
        .put("scope", scope.as_str())
        .put_opt("projectId", project_id.map(str::to_owned))
        .put("set", Value::Object(set))
        .put("reset", reset)
        .build()
}

impl Canonical for PreferencesPatch {
    fn canonical_value(&self) -> Value {
        patch_value(
            self.scope,
            self.project_id.as_deref(),
            &self.set,
            &self.reset,
        )
    }
}

impl Canonical for PatchDetail {
    fn canonical_value(&self) -> Value {
        patch_value(self.scope, None, &self.set, &self.reset)
    }
}
