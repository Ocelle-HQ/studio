//! The canonical writer against literal bytes (contract § Canonical form; review phase 2 round 1, R1-01).
//!
//! The parity harness compares a decoded value with `expect.canonical` through the same writer, so a layout or key
//! order defect in the writer cancels out there. These tests pin the writer's output to independent byte strings:
//! "two runtimes agree on a value when their canonical strings are byte-equal", so the bytes are the contract.

use std::fs;
use std::path::{Path, PathBuf};

use serde_json::{json, Map, Value};
use studio_core::settings::canonical::{canonical_string, Canonical};
use studio_core::settings::capabilities::decode_capabilities;
use studio_core::settings::envelope::{decode_envelope, decode_test_tool_request, Outcome};
use studio_core::settings::prefs::{decode_snapshot, validate_patch};
use studio_core::settings::tools::decode_inventory;
use studio_core::settings::validate::{validate_result, EntryPoint, HostRequest};

fn fixtures_dir() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../contracts/studio/settings/fixtures")
}

/// The `input` of the named fixture.
fn fixture_input(stem: &str) -> Value {
    let path = fixtures_dir().join(format!("{stem}.json"));
    let text = fs::read_to_string(&path).unwrap_or_else(|e| panic!("cannot read {stem}.json: {e}"));
    let value: Value =
        serde_json::from_str(&text).unwrap_or_else(|e| panic!("{stem}.json: not JSON: {e}"));
    value
        .get("input")
        .cloned()
        .unwrap_or_else(|| panic!("{stem}.json has no input"))
}

/// An object whose members keep the given order (`serde_json` has `preserve_order` on in this workspace), so the
/// writer, not the map, has to sort them.
fn object(members: &[(&str, Value)]) -> Value {
    let mut map = Map::new();
    for (key, value) in members {
        map.insert((*key).to_owned(), value.clone());
    }
    Value::Object(map)
}

// ---- The writer ------------------------------------------------------------------------------------------------

#[test]
fn writes_no_insignificant_whitespace() {
    let value = object(&[
        ("a", json!(1)),
        ("b", json!([1, 2, {"c": "d e"}])),
        ("f", json!({})),
        ("g", json!([])),
    ]);
    assert_eq!(
        canonical_string(&value),
        r#"{"a":1,"b":[1,2,{"c":"d e"}],"f":{},"g":[]}"#
    );
}

#[test]
fn sorts_keys_by_code_point_at_every_nesting_level() {
    let inner = object(&[
        ("zeta", json!(1)),
        ("Zeta", json!(2)),
        ("alpha", json!(3)),
        ("a", json!(4)),
    ]);
    let value = object(&[
        (
            "tools",
            object(&[("spec-kitty", inner.clone()), ("git", inner)]),
        ),
        ("schemaVersion", json!(1)),
        (
            "application",
            object(&[("startup", json!({})), ("appearance", json!({}))]),
        ),
    ]);
    assert_eq!(
        canonical_string(&value),
        concat!(
            r#"{"application":{"appearance":{},"startup":{}},"schemaVersion":1,"#,
            r#""tools":{"git":{"Zeta":2,"a":4,"alpha":3,"zeta":1},"#,
            r#""spec-kitty":{"Zeta":2,"a":4,"alpha":3,"zeta":1}}}"#
        )
    );
}

#[test]
fn sorts_a_key_above_u_ffff_after_a_key_in_the_private_use_area() {
    // By code point U+E000 < U+1F600. By UTF-16 code unit the astral key (a surrogate pair, 0xD83D...) would sort
    // first, which is the order the contract rules out.
    let value = object(&[
        ("\u{1F600}", json!("astral")),
        ("\u{E000}", json!("private")),
        ("\u{FFFD}", json!("replacement")),
        ("z", json!("ascii")),
    ]);
    assert_eq!(
        canonical_string(&value),
        "{\"z\":\"ascii\",\"\u{E000}\":\"private\",\"\u{FFFD}\":\"replacement\",\"\u{1F600}\":\"astral\"}"
    );
    let nested = object(&[(
        "outer",
        object(&[("\u{1F600}", json!(1)), ("\u{E000}", json!(2))]),
    )]);
    assert_eq!(
        canonical_string(&nested),
        "{\"outer\":{\"\u{E000}\":2,\"\u{1F600}\":1}}"
    );
}

#[test]
fn writes_an_integral_schema_version_as_an_integer() {
    let value = object(&[("schemaVersion", json!(1.0)), ("reset", json!([]))]);
    assert_eq!(
        canonical_string(&value),
        r#"{"reset":[],"schemaVersion":1}"#
    );
}

#[test]
fn keeps_array_order() {
    let value = json!({"actions": ["test", "browse", "set-custom-path", "open-diagnostics"], "n": [3, 1, 2]});
    assert_eq!(
        canonical_string(&value),
        r#"{"actions":["test","browse","set-custom-path","open-diagnostics"],"n":[3,1,2]}"#
    );
}

// ---- Decoded fixtures, one per document family -----------------------------------------------------------------

#[test]
fn capabilities_desktop_has_its_literal_canonical_string() {
    let decoded = decode_capabilities(&fixture_input("desktop")).expect("desktop decodes");
    assert_eq!(
        decoded.canonical_string(),
        concat!(
            r#"{"capabilities":["diagnostics.read","settings.read","settings.write","tools.browse","#,
            r#""tools.edit-path","tools.observe","tools.scan","tools.test"],"schemaVersion":1}"#
        )
    );
}

#[test]
fn capabilities_float_schema_version_is_written_as_one() {
    let decoded = decode_capabilities(&fixture_input("capabilities-schema-version-float"))
        .expect("capabilities-schema-version-float decodes");
    assert_eq!(
        decoded.canonical_string(),
        r#"{"capabilities":["tools.observe"],"schemaVersion":1}"#
    );
}

#[test]
fn inventory_desktop_has_its_literal_canonical_string() {
    let decoded =
        decode_inventory(&fixture_input("inventory-desktop")).expect("inventory-desktop decodes");
    assert_eq!(
        decoded.canonical_string(),
        concat!(
            r#"{"lastCompletedScanAt":"2026-10-01T09:31:00Z","scan":"complete","schemaVersion":1,"tools":["#,
            r#"{"actions":["test","browse","set-custom-path","open-diagnostics"],"availability":"available","#,
            r#""kind":"cli","lastCheckedAt":"2026-10-01T09:30:00Z","location":"/usr/bin/git","#,
            r#""purpose":"version-control","requirement":"optional","#,
            r#""source":{"kind":"automatic","via":"search-path"},"tool":"git","version":"2.43.0"},"#,
            r#"{"actions":["test","browse","set-custom-path","reset-to-automatic","open-diagnostics"],"#,
            r#""availability":"available","kind":"cli","lastCheckedAt":"2026-10-01T09:30:00Z","#,
            r#""location":"/usr/local/bin/spec-kitty","purpose":"mission-workflow","requiredVersion":">=0.9","#,
            r#""requirement":"required","source":{"kind":"custom"},"tool":"spec-kitty","version":"0.9.2"},"#,
            r#"{"actions":["open-diagnostics"],"availability":"available","kind":"service","#,
            r#""lastCheckedAt":"2026-10-01T09:31:00Z","purpose":"mission-status","requiredVersion":"1.x","#,
            r#""requirement":"required","source":{"kind":"automatic","via":"default-location"},"#,
            r#""tool":"mission-status","version":"1.4.0"},"#,
            r#"{"actions":["test","browse","set-custom-path","open-setup-guidance"],"availability":"untested","#,
            r#""kind":"cli","purpose":"spec-kit","requirement":"optional","#,
            r#""source":{"kind":"automatic","via":"environment"},"tool":"specify"}]}"#
        )
    );
}

#[test]
fn snapshot_desktop_has_its_literal_canonical_string() {
    let decoded =
        decode_snapshot(&fixture_input("snapshot-desktop")).expect("snapshot-desktop decodes");
    assert_eq!(
        decoded.canonical_string(),
        concat!(
            r#"{"application":{"appearance":{"density":"compact","reducedMotion":"reduce","theme":"dark"},"#,
            r#""startup":{"open":"last-project"}},"#,
            r#""device":{"tools":{"git":{"customLocation":"/usr/bin/git"},"#,
            r#""spec-kitty":{"customLocation":"C:\\Program Files\\Git\\bin\\git.exe"}}},"#,
            r#""project":{"dashboard":{"widgets":[{"id":"missions","visible":true},{"id":"tools","visible":false}]},"#,
            r#""projectId":"project-example-1","provider":"spec-kitty"},"schemaVersion":1}"#
        )
    );
}

#[test]
fn patch_theme_has_its_literal_canonical_string() {
    let decoded = validate_patch(&fixture_input("patch-theme")).expect("patch-theme validates");
    assert_eq!(
        decoded.canonical_string(),
        r#"{"reset":[],"schemaVersion":1,"scope":"application","set":{"appearance.theme":"dark"}}"#
    );
}

#[test]
fn result_test_ok_value_has_its_literal_canonical_string() {
    let input = fixture_input("result-test-ok");
    let capabilities = decode_capabilities(&fixture_input("desktop"))
        .expect("desktop decodes")
        .capabilities;
    let issued = decode_envelope(&input["issued"]).expect("issued decodes");
    let request = decode_test_tool_request(&input["request"]).expect("request decodes");
    let outcome = validate_result(
        EntryPoint::TestTool,
        &capabilities,
        &issued,
        Some(&HostRequest::TestTool(request)),
        &input["result"],
    );
    let value = match outcome {
        Outcome::Ok { value: Some(value) } => value,
        Outcome::Ok { value: None } => panic!("result-test-ok has no value"),
        Outcome::Failed { code } => panic!("result-test-ok failed with {}", code.as_str()),
    };
    assert_eq!(
        value.canonical_string(),
        concat!(
            r#"{"actions":["test","browse","set-custom-path","reset-to-automatic"],"availability":"available","#,
            r#""kind":"cli","lastCheckedAt":"2026-10-01T09:30:00Z","location":"/usr/bin/git","#,
            r#""purpose":"version-control","requirement":"optional","source":{"kind":"custom"},"#,
            r#""tool":"git","version":"2.43.0"}"#
        )
    );
}
