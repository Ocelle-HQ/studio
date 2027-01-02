//! Decode errors, JSON Pointers and the shared decode helpers (contract § Decode order and errors).
//!
//! Every decoder reads a parsed [`serde_json::Value`] and reports the first error as `{ code, path }`, where `path`
//! is a JSON Pointer (RFC 6901). serde derive is not used to decode (plan D3). The check order is the contract's:
//! the JSON type, a tagged union's discriminator, then unknown keys (the smallest by code point), then the known keys
//! in table order, arrays by index.

use std::cmp::Ordering;
use std::fmt;

use serde_json::{Map, Value};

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
        match self {
            DecodeCode::MalformedPatch => "malformed-patch",
            DecodeCode::InvalidScope => "invalid-scope",
            DecodeCode::UnknownTool => "unknown-tool",
            DecodeCode::UnknownField => "unknown-field",
            DecodeCode::InvalidValue => "invalid-value",
        }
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
        write!(f, "{} at {:?}", self.code.as_str(), self.path)
    }
}

impl std::error::Error for DecodeError {}

/// The pointer to member `token` of the value at `parent` (`~` and `/` escaped as RFC 6901 says).
pub fn pointer_child(parent: &str, token: &str) -> String {
    let mut out = String::with_capacity(parent.len() + token.len() + 1);
    out.push_str(parent);
    out.push('/');
    for c in token.chars() {
        match c {
            '~' => out.push_str("~0"),
            '/' => out.push_str("~1"),
            other => out.push(other),
        }
    }
    out
}

/// The pointer to element `index` of the array at `parent`.
pub fn pointer_index(parent: &str, index: usize) -> String {
    format!("{parent}/{index}")
}

/// True when `value` is a JSON number whose `f64` value is 1 (`1`, `1.0`, `1e0`).
pub fn schema_version_is_one(value: &Value) -> bool {
    value.as_f64() == Some(1.0)
}

/// True when `text` has the shape of an RFC 3339 UTC time with a `Z` suffix and optional fractional seconds:
/// `YYYY-MM-DDTHH:MM:SS[.f+]Z`. Only the shape is checked; values are carried, never compared with a clock.
pub fn is_utc_time(text: &str) -> bool {
    let b = text.as_bytes();
    let digits = |range: std::ops::Range<usize>| b[range].iter().all(u8::is_ascii_digit);
    if b.len() < 20
        || !digits(0..4)
        || b[4] != b'-'
        || !digits(5..7)
        || b[7] != b'-'
        || !digits(8..10)
        || b[10] != b'T'
        || !digits(11..13)
        || b[13] != b':'
        || !digits(14..16)
        || b[16] != b':'
        || !digits(17..19)
    {
        return false;
    }
    match &b[19..] {
        [b'Z'] => true,
        [b'.', fraction @ .., b'Z'] => {
            !fraction.is_empty() && fraction.iter().all(u8::is_ascii_digit)
        }
        _ => false,
    }
}

// ---- Helpers shared by the decoders -----------------------------------------------------------------------------

pub(crate) type Object = Map<String, Value>;

/// Compares two keys by Unicode code point, as `char` sequences (contract § Decode order and errors, step 3).
pub(crate) fn code_point_order(a: &str, b: &str) -> Ordering {
    a.chars().cmp(b.chars())
}

/// The keys of `object` sorted by code point.
pub(crate) fn sorted_keys(object: &Object) -> Vec<&String> {
    let mut keys: Vec<&String> = object.keys().collect();
    keys.sort_by(|a, b| code_point_order(a, b));
    keys
}

pub(crate) fn invalid(path: impl Into<String>) -> DecodeError {
    DecodeError::new(DecodeCode::InvalidValue, path)
}

/// The value as an object, else `code` at `path`.
pub(crate) fn object_or<'a>(
    value: &'a Value,
    path: &str,
    code: DecodeCode,
) -> Result<&'a Object, DecodeError> {
    value
        .as_object()
        .ok_or_else(|| DecodeError::new(code, path))
}

/// The value as an object, else `invalid-value` at `path`.
pub(crate) fn object<'a>(value: &'a Value, path: &str) -> Result<&'a Object, DecodeError> {
    object_or(value, path, DecodeCode::InvalidValue)
}

/// The smallest key of `object` (by code point) that `known` rejects.
pub(crate) fn smallest_unknown(object: &Object, known: impl Fn(&str) -> bool) -> Option<&String> {
    object
        .keys()
        .filter(|key| !known(key))
        .min_by(|a, b| code_point_order(a, b))
}

/// Rejects the smallest key outside `allowed` with `code` at `<path>/<key>`.
pub(crate) fn reject_unknown_with(
    object: &Object,
    allowed: &[&str],
    path: &str,
    code: DecodeCode,
) -> Result<(), DecodeError> {
    match smallest_unknown(object, |key| allowed.contains(&key)) {
        Some(key) => Err(DecodeError::new(code, pointer_child(path, key))),
        None => Ok(()),
    }
}

/// Rejects the smallest key outside `allowed` as `unknown-field`.
pub(crate) fn reject_unknown(
    object: &Object,
    allowed: &[&str],
    path: &str,
) -> Result<(), DecodeError> {
    reject_unknown_with(object, allowed, path, DecodeCode::UnknownField)
}

/// A required member: missing is `invalid-value` at the object's pointer.
pub(crate) fn required<'a>(
    object: &'a Object,
    key: &str,
    path: &str,
) -> Result<&'a Value, DecodeError> {
    object.get(key).ok_or_else(|| invalid(path))
}

/// The value as a string, else `invalid-value` at `path` (`null` included).
pub(crate) fn string<'a>(value: &'a Value, path: &str) -> Result<&'a str, DecodeError> {
    value.as_str().ok_or_else(|| invalid(path))
}

/// The value as a non-empty string, else `invalid-value` at `path`.
pub(crate) fn non_empty_string<'a>(value: &'a Value, path: &str) -> Result<&'a str, DecodeError> {
    match value.as_str() {
        Some(text) if !text.is_empty() => Ok(text),
        _ => Err(invalid(path)),
    }
}

/// An optional string member: absent is `None`, anything but a string (`null` included) is `invalid-value`.
pub(crate) fn optional_string(
    object: &Object,
    key: &str,
    path: &str,
) -> Result<Option<String>, DecodeError> {
    object
        .get(key)
        .map(|value| string(value, &pointer_child(path, key)).map(str::to_owned))
        .transpose()
}

/// A string from a closed set, else `invalid-value` at `path`.
pub(crate) fn one_of<T>(
    value: &Value,
    path: &str,
    parse: impl Fn(&str) -> Option<T>,
) -> Result<T, DecodeError> {
    value.as_str().and_then(parse).ok_or_else(|| invalid(path))
}

/// An optional member from a closed set.
pub(crate) fn optional_one_of<T>(
    object: &Object,
    key: &str,
    path: &str,
    parse: impl Fn(&str) -> Option<T>,
) -> Result<Option<T>, DecodeError> {
    object
        .get(key)
        .map(|value| one_of(value, &pointer_child(path, key), &parse))
        .transpose()
}

/// The required `schemaVersion` of a top-level document: missing is `invalid-value` at the object, a numeric value
/// other than 1 is `invalid-value` at `/schemaVersion`.
pub(crate) fn schema_version(object: &Object, path: &str) -> Result<(), DecodeError> {
    let value = required(object, "schemaVersion", path)?;
    if schema_version_is_one(value) {
        Ok(())
    } else {
        Err(invalid(pointer_child(path, "schemaVersion")))
    }
}

/// An optional RFC 3339 UTC time member.
pub(crate) fn optional_time(
    object: &Object,
    key: &str,
    path: &str,
) -> Result<Option<String>, DecodeError> {
    match object.get(key) {
        None => Ok(None),
        Some(value) => {
            let at = pointer_child(path, key);
            match value.as_str() {
                Some(text) if is_utc_time(text) => Ok(Some(text.to_owned())),
                _ => Err(invalid(at)),
            }
        }
    }
}
