//! The canonical form (contract § Canonical form): compact JSON, object keys sorted by code point.
//!
//! `serde_json` has `preserve_order` on in this workspace, so the writer sorts keys explicitly (plan D4). The values
//! the decoded types produce never hold `null` and omit absent optional fields; this writer only fixes the layout.

use serde_json::{Map, Value};

use super::decode::code_point_order;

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
pub fn canonical_string(value: &Value) -> String {
    let mut out = String::new();
    write_value(value, &mut out);
    out
}

fn write_value(value: &Value, out: &mut String) {
    match value {
        Value::Null => out.push_str("null"),
        Value::Bool(true) => out.push_str("true"),
        Value::Bool(false) => out.push_str("false"),
        Value::Number(number) => write_number(number, out),
        Value::String(text) => write_string(text, out),
        Value::Array(items) => {
            out.push('[');
            for (i, item) in items.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                write_value(item, out);
            }
            out.push(']');
        }
        Value::Object(map) => {
            let mut members: Vec<(&String, &Value)> = map.iter().collect();
            members.sort_by(|a, b| code_point_order(a.0, b.0));
            out.push('{');
            for (i, (key, member)) in members.into_iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                write_string(key, out);
                out.push(':');
                write_value(member, out);
            }
            out.push('}');
        }
    }
}

fn write_string(text: &str, out: &mut String) {
    // Serialising a `str` cannot fail.
    out.push_str(&serde_json::to_string(text).unwrap_or_default());
}

/// JavaScript number layout, so both runtimes agree: an integral value of magnitude up to 2^53 is written as an
/// integer (`1.0` becomes `1`), anything else with the shortest round-trip form.
fn write_number(number: &serde_json::Number, out: &mut String) {
    const MAX_EXACT: f64 = 9_007_199_254_740_992.0;
    match number.as_f64() {
        Some(x) if x.is_finite() && x.fract() == 0.0 && x.abs() <= MAX_EXACT => {
            out.push_str(&(x as i64).to_string());
        }
        _ => out.push_str(&number.to_string()),
    }
}

/// Builds canonical objects: inserts only present members, and reports an empty object as absent.
#[derive(Default)]
pub(crate) struct ObjectBuilder {
    map: Map<String, Value>,
}

impl ObjectBuilder {
    pub(crate) fn new() -> Self {
        Self::default()
    }

    pub(crate) fn put(mut self, key: &str, value: impl Into<Value>) -> Self {
        self.map.insert(key.to_owned(), value.into());
        self
    }

    pub(crate) fn put_opt(mut self, key: &str, value: Option<impl Into<Value>>) -> Self {
        if let Some(value) = value {
            self.map.insert(key.to_owned(), value.into());
        }
        self
    }

    /// The object, always written.
    pub(crate) fn build(self) -> Value {
        Value::Object(self.map)
    }

    /// The object, or `None` when it has no member (an all-optional object that is empty is omitted).
    pub(crate) fn build_non_empty(self) -> Option<Value> {
        if self.map.is_empty() {
            None
        } else {
            Some(Value::Object(self.map))
        }
    }
}
