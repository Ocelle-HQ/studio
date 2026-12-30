//! Capability names, the capability set and the capability document (contract § CapabilityDocument).

use std::collections::BTreeSet;

use serde_json::Value;

use super::canonical::Canonical;
use super::decode::DecodeError;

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
        unimplemented!("phase 2 scaffold")
    }

    /// The capability of a wire name, or `None` for an unknown name.
    pub fn from_name(_name: &str) -> Option<Capability> {
        unimplemented!("phase 2 scaffold")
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
    pub fn contains(&self, _capability: Capability) -> bool {
        unimplemented!("phase 2 scaffold")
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
    fn from_iter<I: IntoIterator<Item = Capability>>(_iter: I) -> Self {
        unimplemented!("phase 2 scaffold")
    }
}

/// A decoded capability document: the set and, apart from it, the display-only label.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CapabilityDocument {
    pub capabilities: CapabilitySet,
    pub host_label: Option<String>,
}

/// Decodes a capability document: unknown names are dropped, an unknown key is `unknown-field`.
pub fn decode_capabilities(_value: &Value) -> Result<CapabilityDocument, DecodeError> {
    unimplemented!("phase 2 scaffold")
}

impl Canonical for CapabilityDocument {
    fn canonical_value(&self) -> Value {
        unimplemented!("phase 2 scaffold")
    }
}
