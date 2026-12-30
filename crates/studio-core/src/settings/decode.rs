//! Decode errors, JSON Pointers and the shared decode helpers (contract § Decode order and errors).
//!
//! Every decoder reads a parsed [`serde_json::Value`] and reports the first error as `{ code, path }`, where `path`
//! is a JSON Pointer (RFC 6901). serde derive is not used to decode (plan D3).

use std::fmt;

use serde_json::Value;

/// A decode error code (contract § Decode order and errors).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum DecodeCode {
    MalformedPatch,
    InvalidScope,
    UnknownTool,
    UnknownField,
    InvalidValue,
}

impl DecodeCode {
    /// The wire spelling.
    pub fn as_str(self) -> &'static str {
        unimplemented!("phase 2 scaffold")
    }
}

/// The first error of a decode: its code and the JSON Pointer to the offending value (or to the object for a missing
/// key).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DecodeError {
    pub code: DecodeCode,
    pub path: String,
}

impl DecodeError {
    pub fn new(code: DecodeCode, path: impl Into<String>) -> Self {
        Self {
            code,
            path: path.into(),
        }
    }
}

impl fmt::Display for DecodeError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{:?} at {:?}", self.code, self.path)
    }
}

impl std::error::Error for DecodeError {}

/// The pointer to member `token` of the value at `parent` (`~` and `/` escaped as RFC 6901 says).
pub fn pointer_child(_parent: &str, _token: &str) -> String {
    unimplemented!("phase 2 scaffold")
}

/// The pointer to element `index` of the array at `parent`.
pub fn pointer_index(_parent: &str, _index: usize) -> String {
    unimplemented!("phase 2 scaffold")
}

/// True when `value` is a JSON number whose `f64` value is 1 (`1`, `1.0`, `1e0`).
pub fn schema_version_is_one(_value: &Value) -> bool {
    unimplemented!("phase 2 scaffold")
}

/// True when `text` has the shape of an RFC 3339 UTC time with a `Z` suffix and optional fractional seconds.
pub fn is_utc_time(_text: &str) -> bool {
    unimplemented!("phase 2 scaffold")
}
