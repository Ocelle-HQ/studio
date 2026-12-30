//! The canonical form (contract § Canonical form): compact JSON, object keys sorted by code point.
//!
//! `serde_json` has `preserve_order` on in this workspace, so the writer sorts keys explicitly (plan D4).

use serde_json::Value;

/// A decoded value that has a canonical JSON form.
pub trait Canonical {
    /// The canonical value: optional fields omitted when absent, empty all-optional objects omitted, no `null`.
    fn canonical_value(&self) -> Value;

    /// The canonical string of [`Canonical::canonical_value`].
    fn canonical_string(&self) -> String {
        canonical_string(&self.canonical_value())
    }
}

/// Writes `value` as compact JSON with object keys sorted by code point.
pub fn canonical_string(_value: &Value) -> String {
    unimplemented!("phase 2 scaffold")
}
