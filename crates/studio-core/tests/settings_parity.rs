//! The settings fixture harness (plan D11, contract § Fixture format; FR-002 to FR-006, FR-020, SC-002, SC-004).
//!
//! It walks `contracts/studio/settings/fixtures/` (found from `CARGO_MANIFEST_DIR`), rejects any fixture that breaks
//! the fixture format, and checks every fixture against `studio_core::settings`: the canonical form or the first
//! error, the derived values, and the result validator's outcome. Failures name the fixture file and the pointer.
//! The two controls of plan D13 and the FR-020 dashboard check run on every run.

use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::path::{Path, PathBuf};

use serde_json::{json, Map, Value};
use studio_core::settings::canonical::{canonical_string, Canonical};
use studio_core::settings::capabilities::{decode_capabilities, CapabilitySet};
use studio_core::settings::decode::{DecodeCode, DecodeError};
use studio_core::settings::envelope::{
    decode_browse_request, decode_envelope, decode_intent_payload, decode_test_tool_request,
    IntentName, Outcome,
};
use studio_core::settings::prefs::{decode_snapshot, validate_patch};
use studio_core::settings::tools::{
    decode_inventory, decode_observation, inventory_totals, is_absolute_location, offered_actions,
    viewing_impact, Availability, ToolInventory, ToolObservation,
};
use studio_core::settings::validate::{validate_result, EntryPoint, HostRequest};

/// The minimum fixture names of the contract (§ Minimum fixture names). Every fixture of the published set is in it.
const MINIMUM: &[&str] = &[
    "capabilities-host-label-escapes",
    "capabilities-host-label-not-string",
    "capabilities-host-label",
    "capabilities-schema-version-2",
    "capabilities-schema-version-float",
    "capabilities-unknown-key",
    "capabilities-unknown-name",
    "dashboard",
    "degraded",
    "desktop",
    "envelope-empty-project-id",
    "envelope-empty-request-id",
    "envelope-missing-request-id",
    "envelope-none",
    "envelope-project",
    "envelope-unknown-key",
    "first-error-duplicate-then-bad",
    "first-error-two-bad-elements",
    "first-error-two-bad-fields",
    "first-error-unknown-and-bad-field",
    "first-error-unknown-astral",
    "first-error-unknown-keys-reversed",
    "intent-open-diagnostics-extra-key",
    "intent-open-diagnostics",
    "intent-open-setup-guidance-unknown-tool",
    "intent-open-setup-guidance",
    "intent-patch-theme",
    "intent-patch-with-project-id",
    "intent-rescan-extra-key",
    "intent-rescan",
    "intent-tool-browse-unknown-tool",
    "intent-tool-browse",
    "intent-tool-test-custom",
    "intent-tool-test-relative",
    "invalid-scope",
    "invalid-value",
    "inventory-dashboard",
    "inventory-desktop",
    "inventory-duplicate-tool",
    "inventory-empty",
    "inventory-missing-tools",
    "inventory-partial",
    "inventory-running",
    "inventory-unknown-field",
    "inventory-unknown-tool",
    "malformed-patch",
    "no-capabilities",
    "observation-bad-time",
    "observation-duplicate-action",
    "observation-incompatible-wrong-reason",
    "observation-kind-mismatch",
    "observation-null-optional",
    "observation-permission-denied",
    "observation-purpose-mismatch",
    "observation-reason-on-available",
    "observation-requirement-mismatch",
    "observation-source-bad-kind",
    "observation-source-foreign-key",
    "observation-time-empty-fraction",
    "observation-time-lower-case",
    "observation-time-shape-only",
    "observation-unavailable-no-reason",
    "observation-unknown-action",
    "observation-untested-with-time",
    "observation-untested",
    "optional-only",
    "patch-drive-relative",
    "patch-empty",
    "patch-location-empty-tool",
    "patch-location-posix",
    "patch-location-tool-with-dots-under-application",
    "patch-location-tool-with-dots",
    "patch-location-unc",
    "patch-location-windows",
    "patch-location-with-space-arg",
    "patch-project-id-missing",
    "patch-reset-duplicate",
    "patch-reset-location",
    "patch-reset-number",
    "patch-scope-not-string",
    "patch-set-and-reset",
    "patch-set-array",
    "patch-set-wrong-type",
    "patch-theme",
    "patch-unknown-keys-astral",
    "patch-unknown-tool-under-project",
    "patch-widgets-duplicate",
    "patch-widgets-unknown-key",
    "patch-widgets",
    "request-browse-unknown-key",
    "request-browse",
    "request-test-bad-candidate-kind",
    "request-test-candidate-foreign-key",
    "request-test-custom",
    "result-apply-not-permitted",
    "result-apply-ok",
    "result-apply-with-value",
    "result-browse-cancelled",
    "result-browse-ok",
    "result-browse-relative-location",
    "result-echo-mismatch",
    "result-echo-project-added",
    "result-echo-project-dropped",
    "result-echo-project-mismatch",
    "result-inventory-location-without-edit-path",
    "result-inventory-ok",
    "result-malformed-value",
    "result-read-cancelled",
    "result-rescan-ok",
    "result-shell-code-from-host",
    "result-snapshot-device-without-edit-path",
    "result-snapshot-ok",
    "result-snapshot-project-mismatch",
    "result-snapshot-project-missing",
    "result-snapshot-project-under-none",
    "result-snapshot-without-value",
    "result-test-location-without-edit-path",
    "result-test-not-permitted",
    "result-test-ok",
    "result-test-tool-mismatch",
    "result-test-without-request",
    "snapshot-application-absent",
    "snapshot-application-foreign-key",
    "snapshot-dashboard",
    "snapshot-desktop",
    "snapshot-device-tools-table-order",
    "snapshot-device-unknown-tool",
    "snapshot-device-unknown-tools-smallest",
    "snapshot-empty-objects",
    "snapshot-no-project",
    "snapshot-project-empty-id",
    "snapshot-project-location-key",
    "snapshot-project-missing-id",
    "totals",
    "unknown-field",
    "unknown-tool",
];

const TOP_KEYS: &[&str] = &["name", "document", "tags", "input", "expect"];
const RESULT_INPUT_KEYS: &[&str] = &["issued", "request", "capabilities", "result"];
const DERIVED_KEYS: &[&str] = &["totals", "impact", "offer"];

fn fixtures_dir() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../contracts/studio/settings/fixtures")
}

/// One fixture file: its file name and its parsed content.
#[derive(Clone)]
struct Fixture {
    file: String,
    value: Value,
}

impl Fixture {
    fn stem(&self) -> &str {
        self.file.strip_suffix(".json").unwrap_or(&self.file)
    }

    fn document(&self) -> &str {
        self.value
            .get("document")
            .and_then(Value::as_str)
            .unwrap_or("")
    }

    fn input(&self) -> &Value {
        self.value.get("input").unwrap_or(&Value::Null)
    }

    fn expect(&self) -> &Value {
        self.value.get("expect").unwrap_or(&Value::Null)
    }

    fn is_valid(&self) -> bool {
        self.expect().get("ok") == Some(&Value::Bool(true))
    }

    fn has_tag(&self, tag: &str) -> bool {
        self.value
            .get("tags")
            .and_then(Value::as_array)
            .is_some_and(|tags| tags.iter().any(|t| t.as_str() == Some(tag)))
    }
}

fn load_fixtures() -> Vec<Fixture> {
    let dir = fixtures_dir();
    let entries =
        fs::read_dir(&dir).unwrap_or_else(|e| panic!("cannot list {}: {e}", dir.display()));
    let mut files: Vec<String> = entries
        .map(|entry| {
            entry
                .expect("a directory entry")
                .file_name()
                .into_string()
                .expect("a UTF-8 file name")
        })
        .filter(|name| name.ends_with(".json"))
        .collect();
    files.sort();
    files
        .into_iter()
        .map(|file| {
            let text = fs::read_to_string(dir.join(&file))
                .unwrap_or_else(|e| panic!("cannot read {file}: {e}"));
            let value: Value =
                serde_json::from_str(&text).unwrap_or_else(|e| panic!("{file}: not JSON: {e}"));
            Fixture { file, value }
        })
        .collect()
}

fn fixture<'a>(fixtures: &'a [Fixture], stem: &str) -> &'a Fixture {
    fixtures
        .iter()
        .find(|f| f.stem() == stem)
        .unwrap_or_else(|| panic!("no fixture {stem}.json"))
}

// ---- Fixture format --------------------------------------------------------------------------------------------

fn is_kebab(name: &str) -> bool {
    !name.is_empty()
        && name.split('-').all(|part| {
            !part.is_empty()
                && part
                    .chars()
                    .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
        })
}

fn known_kind(kind: &str) -> bool {
    matches!(
        kind,
        "capabilities"
            | "inventory"
            | "observation"
            | "snapshot"
            | "patch"
            | "envelope"
            | "request:testTool"
            | "request:browseExecutable"
    ) || kind
        .strip_prefix("result:")
        .is_some_and(|name| EntryPoint::ALL.iter().any(|e| e.as_str() == name))
        || kind
            .strip_prefix("intent:")
            .is_some_and(|name| IntentName::ALL.iter().any(|i| i.as_str() == name))
}

fn only_keys(object: &Map<String, Value>, allowed: &[&str], at: &str) -> Result<(), String> {
    match object.keys().find(|k| !allowed.contains(&k.as_str())) {
        Some(key) => Err(format!("unknown fixture key {key:?} in {at}")),
        None => Ok(()),
    }
}

/// The fixture format rules of the contract. `capability_fixtures` are the names of the valid capability fixtures.
fn check_format(f: &Fixture, capability_fixtures: &BTreeSet<String>) -> Result<(), String> {
    let top = f.value.as_object().ok_or("the fixture is not an object")?;
    only_keys(top, TOP_KEYS, "the fixture")?;
    for key in ["name", "document", "input", "expect"] {
        if !top.contains_key(key) {
            return Err(format!("missing fixture key {key:?}"));
        }
    }
    let name = top["name"].as_str().ok_or("name is not a string")?;
    if name != f.stem() {
        return Err(format!(
            "name {name:?} differs from the file stem {:?}",
            f.stem()
        ));
    }
    if !is_kebab(name) {
        return Err(format!("name {name:?} is not kebab case"));
    }
    let kind = top["document"].as_str().ok_or("document is not a string")?;
    if !known_kind(kind) {
        return Err(format!("unknown document kind {kind:?}"));
    }
    if let Some(tags) = top.get("tags") {
        let tags = tags.as_array().ok_or("tags is not an array")?;
        if tags.iter().any(|t| t.as_str() != Some("dashboard")) {
            return Err("tags may hold only \"dashboard\"".to_owned());
        }
    }
    let expect = top["expect"].as_object().ok_or("expect is not an object")?;
    if kind.starts_with("result:") {
        only_keys(expect, &["outcome"], "expect")?;
        let outcome = expect
            .get("outcome")
            .and_then(Value::as_object)
            .ok_or("a result fixture needs expect.outcome")?;
        match outcome.get("ok") {
            Some(Value::Bool(true)) => only_keys(outcome, &["ok", "canonical"], "expect.outcome")?,
            Some(Value::Bool(false)) => {
                only_keys(outcome, &["ok", "code"], "expect.outcome")?;
                if !outcome.get("code").is_some_and(Value::is_string) {
                    return Err("a failed outcome needs a string code".to_owned());
                }
            }
            _ => return Err("expect.outcome.ok is not a boolean".to_owned()),
        }
        let input = top["input"]
            .as_object()
            .ok_or("a result input is not an object")?;
        only_keys(input, RESULT_INPUT_KEYS, "input")?;
        for key in ["issued", "result"] {
            if !input.contains_key(key) {
                return Err(format!("a result input needs {key:?}"));
            }
        }
        if let Some(name) = input.get("capabilities") {
            let name = name.as_str().ok_or("input.capabilities is not a string")?;
            if !capability_fixtures.contains(name) {
                return Err(format!(
                    "input.capabilities {name:?} names no capability fixture"
                ));
            }
        }
        return Ok(());
    }
    match expect.get("ok") {
        Some(Value::Bool(true)) => {
            only_keys(
                expect,
                &["ok", "canonical", "canonicalString", "derived"],
                "expect",
            )?;
            if !expect.contains_key("canonical") {
                return Err("a valid fixture needs expect.canonical".to_owned());
            }
            if expect
                .get("canonicalString")
                .is_some_and(|text| !text.is_string())
            {
                return Err("expect.canonicalString is not a string".to_owned());
            }
        }
        Some(Value::Bool(false)) => {
            only_keys(expect, &["ok", "code", "path"], "expect")?;
            if !expect.get("code").is_some_and(Value::is_string)
                || !expect.get("path").is_some_and(Value::is_string)
            {
                return Err("an invalid fixture needs a string code and a string path".to_owned());
            }
        }
        _ => return Err("expect.ok is not a boolean".to_owned()),
    }
    if let Some(derived) = expect.get("derived") {
        if kind != "inventory" && kind != "observation" {
            return Err(format!("expect.derived on a {kind} fixture"));
        }
        let derived = derived
            .as_object()
            .ok_or("expect.derived is not an object")?;
        only_keys(derived, DERIVED_KEYS, "expect.derived")?;
        if derived.contains_key("totals") && kind != "inventory" {
            return Err("totals belong to an inventory".to_owned());
        }
        if let Some(offer) = derived.get("offer") {
            let offer = offer
                .as_object()
                .ok_or("expect.derived.offer is not an object")?;
            if let Some(name) = offer.keys().find(|k| !capability_fixtures.contains(*k)) {
                return Err(format!("offer key {name:?} names no capability fixture"));
            }
        }
    }
    Ok(())
}

// ---- Comparison ------------------------------------------------------------------------------------------------

fn escape(token: &str) -> String {
    token.replace('~', "~0").replace('/', "~1")
}

fn same_leaf(a: &Value, b: &Value) -> bool {
    match (a, b) {
        (Value::Number(x), Value::Number(y)) => x.as_f64() == y.as_f64(),
        _ => a == b,
    }
}

/// The pointer of the first place where `got` and `want` differ, or `None` when they are equal.
fn first_difference(got: &Value, want: &Value, at: &str) -> Option<String> {
    match (got, want) {
        (Value::Object(a), Value::Object(b)) => {
            let keys: BTreeSet<&String> = a.keys().chain(b.keys()).collect();
            keys.into_iter().find_map(|key| {
                let here = format!("{at}/{}", escape(key));
                match (a.get(key), b.get(key)) {
                    (Some(x), Some(y)) => first_difference(x, y, &here),
                    _ => Some(here),
                }
            })
        }
        (Value::Array(a), Value::Array(b)) => (0..a.len().max(b.len())).find_map(|i| {
            let here = format!("{at}/{i}");
            match (a.get(i), b.get(i)) {
                (Some(x), Some(y)) => first_difference(x, y, &here),
                _ => Some(here),
            }
        }),
        _ if same_leaf(got, want) => None,
        _ => Some(at.to_owned()),
    }
}

fn describe(value: Option<&Value>) -> String {
    value.map_or_else(|| "nothing".to_owned(), Value::to_string)
}

fn lookup<'a>(value: &'a Value, pointer: &str) -> Option<&'a Value> {
    value.pointer(pointer)
}

/// Compares two values by their canonical strings; a mismatch names the pointer of the first difference.
fn compare(what: &str, got: &Value, want: &Value) -> Result<(), String> {
    if canonical_string(got) == canonical_string(want) {
        return Ok(());
    }
    match first_difference(got, want, "") {
        Some(at) => Err(format!(
            "{what} differs at {at:?}: got {}, expected {}",
            describe(lookup(got, &at)),
            describe(lookup(want, &at))
        )),
        None => Err(format!(
            "{what}: canonical strings differ: got {}, expected {}",
            canonical_string(got),
            canonical_string(want)
        )),
    }
}

// ---- Decoding by kind ------------------------------------------------------------------------------------------

/// A decoded fixture input: its canonical value and the rows the derived values are computed from.
struct Decoded {
    canonical: Value,
    inventory: Option<ToolInventory>,
    observations: Vec<ToolObservation>,
}

impl Decoded {
    fn plain(canonical: Value) -> Self {
        Self {
            canonical,
            inventory: None,
            observations: Vec::new(),
        }
    }
}

fn decode_kind(kind: &str, input: &Value) -> Result<Decoded, DecodeError> {
    Ok(match kind {
        "capabilities" => Decoded::plain(decode_capabilities(input)?.canonical_value()),
        "inventory" => {
            let inventory = decode_inventory(input)?;
            Decoded {
                canonical: inventory.canonical_value(),
                observations: inventory.tools.clone(),
                inventory: Some(inventory),
            }
        }
        "observation" => {
            let observation = decode_observation(input)?;
            Decoded {
                canonical: observation.canonical_value(),
                inventory: None,
                observations: vec![observation],
            }
        }
        "snapshot" => Decoded::plain(decode_snapshot(input)?.canonical_value()),
        "patch" => Decoded::plain(validate_patch(input)?.canonical_value()),
        "envelope" => Decoded::plain(decode_envelope(input)?.canonical_value()),
        "request:testTool" => Decoded::plain(decode_test_tool_request(input)?.canonical_value()),
        "request:browseExecutable" => {
            Decoded::plain(decode_browse_request(input)?.canonical_value())
        }
        other => {
            let name = other
                .strip_prefix("intent:")
                .and_then(IntentName::from_name)
                .unwrap_or_else(|| panic!("no decoder for document kind {other:?}"));
            Decoded::plain(decode_intent_payload(name, input)?.canonical_value())
        }
    })
}

fn code_name(code: DecodeCode) -> &'static str {
    code.as_str()
}

/// The valid capability fixtures, decoded: fixture name to capability set.
fn capability_sets(fixtures: &[Fixture]) -> Result<BTreeMap<String, CapabilitySet>, String> {
    let mut sets = BTreeMap::new();
    for f in fixtures
        .iter()
        .filter(|f| f.document() == "capabilities" && f.is_valid())
    {
        let document = decode_capabilities(f.input()).map_err(|e| {
            format!(
                "{}: a valid capability fixture fails to decode: {e}",
                f.file
            )
        })?;
        sets.insert(f.stem().to_owned(), document.capabilities);
    }
    Ok(sets)
}

fn derived_value(
    key: &str,
    want: &Value,
    decoded: &Decoded,
    sets: &BTreeMap<String, CapabilitySet>,
) -> Result<Value, String> {
    match key {
        "totals" => {
            let inventory = decoded
                .inventory
                .as_ref()
                .ok_or("totals on a fixture that is not an inventory")?;
            let totals = inventory_totals(inventory);
            Ok(json!({
                "available": totals.available,
                "attention": totals.attention,
                "untested": totals.untested,
            }))
        }
        "impact" => Ok(Value::Object(
            decoded
                .observations
                .iter()
                .map(|o| {
                    (
                        o.tool.as_str().to_owned(),
                        json!(viewing_impact(o).as_str()),
                    )
                })
                .collect(),
        )),
        "offer" => {
            let mut offer = Map::new();
            for name in want.as_object().map(Map::keys).into_iter().flatten() {
                let set = sets
                    .get(name)
                    .ok_or_else(|| format!("offer key {name:?} names no capability fixture"))?;
                let rows: Map<String, Value> = decoded
                    .observations
                    .iter()
                    .map(|o| {
                        let actions: Vec<Value> = offered_actions(o, set)
                            .into_iter()
                            .map(|a| json!(a.as_str()))
                            .collect();
                        (o.tool.as_str().to_owned(), Value::Array(actions))
                    })
                    .collect();
                offer.insert(name.clone(), Value::Object(rows));
            }
            Ok(Value::Object(offer))
        }
        other => Err(format!("unknown derived key {other:?}")),
    }
}

fn check_decoded(f: &Fixture, sets: &BTreeMap<String, CapabilitySet>) -> Result<(), String> {
    let expect = f.expect();
    let decoded = decode_kind(f.document(), f.input());
    if f.is_valid() {
        let decoded = decoded.map_err(|e| {
            format!(
                "expected a valid {}, got {} at {:?}",
                f.document(),
                code_name(e.code),
                e.path
            )
        })?;
        compare(
            "the canonical form",
            &decoded.canonical,
            &expect["canonical"],
        )?;
        // The literal bytes, where the fixture pins them (string escaping; contract § Canonical form).
        if let Some(want) = expect.get("canonicalString").and_then(Value::as_str) {
            let got = canonical_string(&decoded.canonical);
            if got != want {
                return Err(format!(
                    "the canonical string differs: got {got:?}, expected {want:?}"
                ));
            }
        }
        if let Some(derived) = expect.get("derived").and_then(Value::as_object) {
            for (key, want) in derived {
                let got = derived_value(key, want, &decoded, sets)?;
                compare(&format!("derived {key}"), &got, want)?;
            }
        }
        Ok(())
    } else {
        let want_code = expect["code"].as_str().unwrap_or("");
        let want_path = expect["path"].as_str().unwrap_or("");
        match decoded {
            Ok(decoded) => Err(format!(
                "expected {want_code} at {want_path:?}, but it decoded to {}",
                canonical_string(&decoded.canonical)
            )),
            Err(e) if code_name(e.code) == want_code && e.path == want_path => Ok(()),
            Err(e) => Err(format!(
                "expected {want_code} at {want_path:?}, got {} at {:?}",
                code_name(e.code),
                e.path
            )),
        }
    }
}

fn outcome_value(outcome: &Outcome<impl Canonical>) -> Value {
    match outcome {
        Outcome::Ok { value: Some(value) } => {
            json!({ "ok": true, "canonical": value.canonical_value() })
        }
        Outcome::Ok { value: None } => json!({ "ok": true }),
        Outcome::Failed { code } => json!({ "ok": false, "code": code.as_str() }),
    }
}

fn check_result(f: &Fixture, sets: &BTreeMap<String, CapabilitySet>) -> Result<(), String> {
    let name = f.document().strip_prefix("result:").unwrap_or("");
    let entry =
        EntryPoint::from_name(name).ok_or_else(|| format!("unknown entry point {name:?}"))?;
    let input = f.input();
    let issued = decode_envelope(&input["issued"])
        .map_err(|e| format!("input.issued does not decode: {e}"))?;
    let request = match (entry, input.get("request")) {
        (EntryPoint::TestTool, Some(request)) => Some(HostRequest::TestTool(
            decode_test_tool_request(request)
                .map_err(|e| format!("input.request does not decode: {e}"))?,
        )),
        (EntryPoint::BrowseExecutable, Some(request)) => Some(HostRequest::Browse(
            decode_browse_request(request)
                .map_err(|e| format!("input.request does not decode: {e}"))?,
        )),
        // No request: the validator gets none (a testTool answer is then `malformed-answer`).
        (_, Some(_)) => return Err(format!("a {name} fixture takes no input.request")),
        (_, None) => None,
    };
    let set_name = input
        .get("capabilities")
        .and_then(Value::as_str)
        .unwrap_or("desktop");
    let set = sets
        .get(set_name)
        .ok_or_else(|| format!("no capability fixture {set_name:?}"))?;
    let outcome = validate_result(entry, set, &issued, request.as_ref(), &input["result"]);
    compare(
        "the outcome",
        &outcome_value(&outcome),
        &f.expect()["outcome"],
    )
}

/// Checks one fixture: its format, then its expectation. The error names the fixture file.
fn check_fixture(
    f: &Fixture,
    capability_fixtures: &BTreeSet<String>,
    sets: &BTreeMap<String, CapabilitySet>,
) -> Result<(), String> {
    check_format(f, capability_fixtures)
        .and_then(|()| {
            if f.document().starts_with("result:") {
                check_result(f, sets)
            } else {
                check_decoded(f, sets)
            }
        })
        .map_err(|message| format!("{}: {message}", f.file))
}

/// The names of the valid capability fixtures, read from the fixture format alone.
fn capability_fixture_names(fixtures: &[Fixture]) -> BTreeSet<String> {
    fixtures
        .iter()
        .filter(|f| f.document() == "capabilities" && f.is_valid())
        .map(|f| f.stem().to_owned())
        .collect()
}

struct Harness {
    fixtures: Vec<Fixture>,
    names: BTreeSet<String>,
    sets: BTreeMap<String, CapabilitySet>,
}

impl Harness {
    fn load() -> Self {
        let fixtures = load_fixtures();
        let names = capability_fixture_names(&fixtures);
        let sets = capability_sets(&fixtures).unwrap_or_else(|e| panic!("{e}"));
        Self {
            fixtures,
            names,
            sets,
        }
    }

    fn check(&self, f: &Fixture) -> Result<(), String> {
        check_fixture(f, &self.names, &self.sets)
    }
}

// ---- Tests -----------------------------------------------------------------------------------------------------

#[test]
fn every_fixture_matches_its_expectation() {
    let harness = Harness::load();
    assert!(
        harness.fixtures.len() >= MINIMUM.len(),
        "found {} fixtures in {}, fewer than the minimum list",
        harness.fixtures.len(),
        fixtures_dir().display()
    );
    let failures: Vec<String> = harness
        .fixtures
        .iter()
        .filter_map(|f| harness.check(f).err())
        .collect();
    assert!(
        failures.is_empty(),
        "{} of {} fixtures fail:\n{}",
        failures.len(),
        harness.fixtures.len(),
        failures.join("\n")
    );
}

#[test]
fn fixture_set_holds_the_minimum_list_and_every_availability() {
    let fixtures = load_fixtures();
    let stems: BTreeSet<&str> = fixtures.iter().map(Fixture::stem).collect();
    let missing: Vec<&&str> = MINIMUM.iter().filter(|n| !stems.contains(**n)).collect();
    assert!(missing.is_empty(), "minimum fixtures missing: {missing:?}");

    let mut seen = BTreeSet::new();
    for f in fixtures
        .iter()
        .filter(|f| f.document() == "inventory" && f.is_valid())
    {
        let inventory = decode_inventory(f.input())
            .unwrap_or_else(|e| panic!("{}: a valid inventory fails to decode: {e}", f.file));
        seen.extend(inventory.tools.iter().map(|o| o.availability.as_str()));
    }
    let all: BTreeSet<&str> = Availability::ALL.iter().map(|a| a.as_str()).collect();
    assert_eq!(
        seen, all,
        "the valid inventory fixtures must hold a row of each availability (FR-004)"
    );
}

#[test]
fn harness_accepts_a_conforming_fixture_and_rejects_each_broken_rule() {
    let harness = Harness::load();
    let base = fixture(&harness.fixtures, "observation-untested").clone();
    let result = fixture(&harness.fixtures, "result-test-not-permitted").clone();
    let invalid = fixture(&harness.fixtures, "envelope-unknown-key").clone();
    assert_eq!(
        harness.check(&base),
        Ok(()),
        "the unchanged observation fixture passes"
    );
    assert_eq!(
        harness.check(&result),
        Ok(()),
        "the unchanged result fixture passes"
    );
    assert_eq!(
        harness.check(&invalid),
        Ok(()),
        "the unchanged invalid fixture passes"
    );

    type Mutation = fn(&mut Value);
    let cases: Vec<(&str, &Fixture, Mutation, &str)> = vec![
        (
            "unknown top-level key",
            &base,
            |v| {
                v["comment"] = json!("x");
            },
            "unknown fixture key \"comment\"",
        ),
        (
            "name differs from stem",
            &base,
            |v| {
                v["name"] = json!("observation-other");
            },
            "differs from the file stem",
        ),
        (
            "unknown expect key",
            &base,
            |v| {
                v["expect"]["note"] = json!(1);
            },
            "unknown fixture key \"note\" in expect",
        ),
        (
            "unknown derived key",
            &base,
            |v| {
                v["expect"]["derived"]["score"] = json!(1);
            },
            "unknown fixture key \"score\" in expect.derived",
        ),
        (
            "missing canonical",
            &base,
            |v| {
                v["expect"].as_object_mut().map(|e| e.remove("canonical"));
            },
            "needs expect.canonical",
        ),
        (
            "offer key names no capability fixture",
            &base,
            |v| {
                v["expect"]["derived"]["offer"]["laptop"] = json!({});
            },
            "offer key \"laptop\"",
        ),
        (
            "unknown document kind",
            &base,
            |v| {
                v["document"] = json!("observations");
            },
            "unknown document kind",
        ),
        (
            "unknown tag",
            &base,
            |v| {
                v["tags"] = json!(["desktop"]);
            },
            "tags may hold only",
        ),
        (
            "missing path",
            &invalid,
            |v| {
                v["expect"].as_object_mut().map(|e| e.remove("path"));
            },
            "needs a string code and a string path",
        ),
        (
            "unknown result input key",
            &result,
            |v| {
                v["input"]["answer"] = json!({});
            },
            "unknown fixture key \"answer\" in input",
        ),
        (
            "result capabilities names no fixture",
            &result,
            |v| {
                v["input"]["capabilities"] = json!("laptop");
            },
            "names no capability fixture",
        ),
        (
            "result expect with ok",
            &result,
            |v| {
                v["expect"]["ok"] = json!(false);
            },
            "unknown fixture key \"ok\" in expect",
        ),
    ];
    for (label, original, mutate, needle) in cases {
        let mut copy = original.clone();
        mutate(&mut copy.value);
        match harness.check(&copy) {
            Ok(()) => panic!("{label}: the harness accepted a broken fixture"),
            Err(message) => {
                assert!(
                    message.starts_with(&copy.file),
                    "{label}: {message:?} names the file"
                );
                assert!(
                    message.contains(needle),
                    "{label}: {message:?} names the rule ({needle:?})"
                );
            }
        }
    }
}

/// Control 1 of plan D13: a key renamed in an in-memory copy of `inventory-desktop` is `unknown-field` at the renamed
/// key's pointer, and the harness reports the file and the pointer.
#[test]
fn control_renamed_key_is_unknown_field_at_its_pointer() {
    let harness = Harness::load();
    let original = fixture(&harness.fixtures, "inventory-desktop");
    assert_eq!(
        harness.check(original),
        Ok(()),
        "the unchanged fixture passes"
    );

    let mut copy = original.clone();
    let row = copy.value["input"]["tools"][0]
        .as_object_mut()
        .expect("the first row is an object");
    let value = row
        .remove("lastCheckedAt")
        .expect("the first row has lastCheckedAt");
    row.insert("lastCheckAt".to_owned(), value);

    let error =
        decode_inventory(&copy.value["input"]).expect_err("the renamed key must not decode");
    assert_eq!(
        error,
        DecodeError::new(DecodeCode::UnknownField, "/tools/0/lastCheckAt")
    );

    let message = harness
        .check(&copy)
        .expect_err("the harness must fail the renamed copy");
    assert!(message.contains("inventory-desktop.json"), "{message}");
    assert!(message.contains("/tools/0/lastCheckAt"), "{message}");
    assert!(message.contains("unknown-field"), "{message}");
}

/// Control 2 of plan D13: one value of `degraded` changed without changing `expect` fails, naming the file and the
/// pointer.
#[test]
fn control_changed_value_names_the_file_and_the_pointer() {
    let harness = Harness::load();
    let original = fixture(&harness.fixtures, "degraded");
    assert_eq!(
        harness.check(original),
        Ok(()),
        "the unchanged fixture passes"
    );

    let mut copy = original.clone();
    assert_eq!(
        copy.value["input"]["tools"][2]["reason"],
        json!("not-found")
    );
    copy.value["input"]["tools"][2]["reason"] = json!("cannot-execute");

    let message = harness
        .check(&copy)
        .expect_err("the harness must fail the changed copy");
    assert!(message.contains("degraded.json"), "{message}");
    assert!(message.contains("\"/tools/2/reason\""), "{message}");
    assert!(
        message.contains("cannot-execute") && message.contains("not-found"),
        "{message}"
    );
}

fn collect_violations(value: &Value, at: &str, out: &mut Vec<String>) {
    match value {
        Value::Object(map) => {
            for (key, member) in map {
                let here = format!("{at}/{}", escape(key));
                if key == "location" || key == "customLocation" {
                    out.push(format!("a location at {here}"));
                }
                if key == "actions" {
                    for (i, action) in member.as_array().into_iter().flatten().enumerate() {
                        if matches!(
                            action.as_str(),
                            Some("test" | "browse" | "set-custom-path" | "reset-to-automatic")
                        ) {
                            out.push(format!("a mutating action {action} at {here}/{i}"));
                        }
                    }
                }
                collect_violations(member, &here, out);
            }
        }
        Value::Array(items) => {
            for (i, item) in items.iter().enumerate() {
                collect_violations(item, &format!("{at}/{i}"), out);
            }
        }
        _ => {}
    }
}

/// FR-020, SC-004: no fixture tagged `dashboard` carries a location or a mutating or probing action, in its input or
/// in what it decodes to.
#[test]
fn dashboard_fixtures_carry_no_paths_or_mutations() {
    let fixtures = load_fixtures();
    let tagged: Vec<&Fixture> = fixtures.iter().filter(|f| f.has_tag("dashboard")).collect();
    let stems: BTreeSet<&str> = tagged.iter().map(|f| f.stem()).collect();
    for required in ["inventory-dashboard", "snapshot-dashboard"] {
        assert!(
            stems.contains(required),
            "{required} must be tagged dashboard"
        );
    }
    let mut violations = Vec::new();
    for f in tagged {
        collect_violations(f.input(), "", &mut violations);
        collect_violations(f.expect(), "/expect", &mut violations);
        match f.document() {
            "inventory" => {
                let inventory = decode_inventory(f.input())
                    .unwrap_or_else(|e| panic!("{}: does not decode: {e}", f.file));
                for (i, row) in inventory.tools.iter().enumerate() {
                    if row.location.is_some() {
                        violations.push(format!("{}: decoded row {i} has a location", f.file));
                    }
                    if row.actions.iter().any(|a| a.is_mutating()) {
                        violations.push(format!(
                            "{}: decoded row {i} permits a mutating action",
                            f.file
                        ));
                    }
                }
            }
            "snapshot" => {
                let snapshot = decode_snapshot(f.input())
                    .unwrap_or_else(|e| panic!("{}: does not decode: {e}", f.file));
                if snapshot.device.is_some() {
                    violations.push(format!("{}: decoded snapshot has a device scope", f.file));
                }
            }
            "capabilities" => {
                decode_capabilities(f.input())
                    .unwrap_or_else(|e| panic!("{}: does not decode: {e}", f.file));
            }
            other => violations.push(format!("{}: unexpected dashboard kind {other}", f.file)),
        }
    }
    assert!(violations.is_empty(), "{}", violations.join("\n"));
}

/// FR-022: the absolute location syntax, the same on every platform.
#[test]
fn absolute_location_syntax() {
    for valid in [
        "/usr/bin/git",
        "/",
        "/usr/bin/git --version",
        "C:\\Program Files\\Git\\bin\\git.exe",
        "c:/tools/git.exe",
        "\\\\tools.example\\share\\git.exe",
        "\\\\server\\share",
    ] {
        assert!(is_absolute_location(valid), "{valid:?} is absolute");
    }
    for invalid in [
        "",
        "git",
        "./git",
        "bin/git",
        "C:git",
        "C:",
        "1:\\git",
        "~/bin/git",
        "\\\\",
        "\\\\server",
        "\\\\server\\",
        "\\\\\\share",
        "\\git",
    ] {
        assert!(
            !is_absolute_location(invalid),
            "{invalid:?} is not absolute"
        );
    }
}

/// `expect.canonicalString` is compared byte for byte: one escape spelled differently (`\u001f` as `\u001F`) fails,
/// naming the file.
#[test]
fn canonical_string_pin_is_compared_byte_for_byte() {
    let harness = Harness::load();
    let original = fixture(&harness.fixtures, "capabilities-host-label-escapes");
    assert_eq!(
        harness.check(original),
        Ok(()),
        "the unchanged fixture passes"
    );
    let mut copy = original.clone();
    let pinned = copy.value["expect"]["canonicalString"]
        .as_str()
        .expect("the fixture pins a canonical string")
        .to_owned();
    assert!(pinned.contains("\\u001f"), "{pinned}");
    copy.value["expect"]["canonicalString"] = json!(pinned.replace("\\u001f", "\\u001F"));
    let message = harness
        .check(&copy)
        .expect_err("the harness must fail the changed copy");
    assert!(
        message.starts_with("capabilities-host-label-escapes.json"),
        "{message}"
    );
    assert!(message.contains("canonical string differs"), "{message}");
}
