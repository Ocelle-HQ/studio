//! Capability names, the capability set and the capability document (contract § CapabilityDocument).

use std::collections::BTreeSet;

use serde_json::Value;

use super::canonical::{Canonical, ObjectBuilder};
use super::decode::{
    code_point_order, object, pointer_child, pointer_index, reject_unknown, required,
    schema_version, string, DecodeError,
};

/// A known capability name (FR-008). No name grants running a command line (FR-012).
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum Capability {
    SettingsRead,
    SettingsWrite,
    ToolsObserve,
    ToolsScan,
    ToolsTest,
    ToolsBrowse,
    ToolsEditPath,
    DiagnosticsRead,
}

impl Capability {
    /// Every known name, in the contract's table order.
    pub const ALL: [Capability; 8] = [
        Capability::SettingsRead,
        Capability::SettingsWrite,
        Capability::ToolsObserve,
        Capability::ToolsScan,
        Capability::ToolsTest,
        Capability::ToolsBrowse,
        Capability::ToolsEditPath,
        Capability::DiagnosticsRead,
    ];

    /// The wire name.
    pub fn as_str(self) -> &'static str {
        match self {
            Capability::SettingsRead => "settings.read",
            Capability::SettingsWrite => "settings.write",
            Capability::ToolsObserve => "tools.observe",
            Capability::ToolsScan => "tools.scan",
            Capability::ToolsTest => "tools.test",
            Capability::ToolsBrowse => "tools.browse",
            Capability::ToolsEditPath => "tools.edit-path",
            Capability::DiagnosticsRead => "diagnostics.read",
        }
    }

    /// The capability of a wire name, or `None` for an unknown name (names are case-sensitive).
    pub fn from_name(name: &str) -> Option<Capability> {
        Capability::ALL.into_iter().find(|c| c.as_str() == name)
    }
}

/// The set of known capability names a host grants. It holds the names only and has no label (FR-009).
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct CapabilitySet {
    names: BTreeSet<Capability>,
}

impl CapabilitySet {
    /// The empty set (the shell's fallback, FR-010).
    pub fn empty() -> Self {
        Self::default()
    }

    /// True when the set grants `capability`.
    pub fn contains(&self, capability: Capability) -> bool {
        self.names.contains(&capability)
    }

    /// The granted names, in a stable order.
    pub fn iter(&self) -> impl Iterator<Item = Capability> + '_ {
        self.names.iter().copied()
    }

    pub fn len(&self) -> usize {
        self.names.len()
    }

    pub fn is_empty(&self) -> bool {
        self.names.is_empty()
    }
}

impl FromIterator<Capability> for CapabilitySet {
    fn from_iter<I: IntoIterator<Item = Capability>>(iter: I) -> Self {
        Self {
            names: iter.into_iter().collect(),
        }
    }
}

/// A decoded capability document: the set and, apart from it, the display-only label.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CapabilityDocument {
    pub capabilities: CapabilitySet,
    pub host_label: Option<String>,
}

/// Decodes a capability document: unknown names are dropped, an unknown key is `unknown-field`.
pub fn decode_capabilities(value: &Value) -> Result<CapabilityDocument, DecodeError> {
    let root = "";
    let document = object(value, root)?;
    reject_unknown(
        document,
        &["schemaVersion", "capabilities", "hostLabel"],
        root,
    )?;
    schema_version(document, root)?;
    let at = pointer_child(root, "capabilities");
    let names = required(document, "capabilities", root)?
        .as_array()
        .ok_or_else(|| super::decode::invalid(&at))?;
    let mut capabilities = BTreeSet::new();
    for (i, name) in names.iter().enumerate() {
        let name = string(name, &pointer_index(&at, i))?;
        // An unknown name is the one tolerated unknown (FR-008): dropped, not an error.
        if let Some(capability) = Capability::from_name(name) {
            capabilities.insert(capability);
        }
    }
    let host_label = document
        .get("hostLabel")
        .map(|label| string(label, &pointer_child(root, "hostLabel")).map(str::to_owned))
        .transpose()?;
    Ok(CapabilityDocument {
        capabilities: CapabilitySet {
            names: capabilities,
        },
        host_label,
    })
}

impl Canonical for CapabilityDocument {
    fn canonical_value(&self) -> Value {
        let mut names: Vec<&str> = self.capabilities.iter().map(Capability::as_str).collect();
        names.sort_by(|a, b| code_point_order(a, b));
        ObjectBuilder::new()
            .put("schemaVersion", 1)
            .put("capabilities", names)
            .put_opt("hostLabel", self.host_label.clone())
            .build()
    }
}
