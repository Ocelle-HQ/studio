//! FR-005a, SC-007, research R8 and R9: the Rust side of the Spec Kit read model 0.1 against the generated JSON.
//!
//! - Every example of `contracts/fixtures/spec-kit.examples.json` round-trips through `studio_core::spec_kit`
//!   (document → struct → `Value`) to a `Value` equal to the document's own (R8).
//! - Every struct's and variant struct's field set, read from serde's derive (a capturing `Deserializer`, R9), equals
//!   the `properties` of its component schema or `oneOf` branch in `contracts/fixtures/spec-kit.openapi.json`, the
//!   union's discriminator excluded.
//! - Every fixture document of `contracts/fixtures/spec-kit.fixtures.json` (each situation's reads and each
//!   replacement of the change script) round-trips the same way, read as the response schema its operation names in
//!   `contracts/fixtures/spec-kit.routes.json` (SC-007, FR-005a).
//! - Per class (examples, fixtures, compared schemas), the number processed equals the `count` `generate.mjs` wrote,
//!   and that count is at least 1, so a moved or emptied input never passes a loop that ran zero times.
//!
//! Inputs are JSON only, read with `serde_json`; never YAML and never a Spec Kit file.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt;
use std::path::PathBuf;

use serde::de::{self, DeserializeOwned, Visitor};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use studio_core::spec_kit::*;

// ---------------------------------------------------------------------------------------------------------------
// Inputs

fn fixtures_dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../contracts/fixtures")
}

fn read_json(name: &str) -> Value {
    let path = fixtures_dir().join(name);
    let text = std::fs::read_to_string(&path)
        .unwrap_or_else(|e| panic!("read contracts/fixtures/{name}: {e}"));
    serde_json::from_str(&text).unwrap_or_else(|e| panic!("parse contracts/fixtures/{name}: {e}"))
}

fn bundle() -> Value {
    read_json("spec-kit.openapi.json")
}

fn examples() -> Value {
    read_json("spec-kit.examples.json")
}

/// A generated file that may not exist yet: a missing file reads as `Null`, whose count of 0 the floor rejects.
fn read_json_if_present(name: &str) -> Value {
    if fixtures_dir().join(name).exists() {
        read_json(name)
    } else {
        Value::Null
    }
}

/// The component schemas of the bundle, by name.
fn components(bundle: &Value) -> &serde_json::Map<String, Value> {
    bundle["components"]["schemas"]
        .as_object()
        .expect("the bundle has components.schemas")
}

/// The count `generate.mjs` wrote for a class, read as an unsigned integer (absent or malformed reads as 0, which the
/// floor rejects).
fn count_of(value: &Value) -> u64 {
    value.as_u64().unwrap_or(0)
}

// ---------------------------------------------------------------------------------------------------------------
// The field set from serde (R9): a Deserializer that records what the derive passes to `deserialize_struct`.

#[derive(Debug)]
enum Capture {
    Struct {
        name: &'static str,
        fields: &'static [&'static str],
    },
    Other(String),
}

impl fmt::Display for Capture {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Capture::Struct { name, fields } => write!(f, "captured struct {name} {fields:?}"),
            Capture::Other(msg) => f.write_str(msg),
        }
    }
}

impl std::error::Error for Capture {}

impl de::Error for Capture {
    fn custom<T: fmt::Display>(msg: T) -> Self {
        Capture::Other(msg.to_string())
    }
}

struct FieldCapture;

impl<'de> de::Deserializer<'de> for FieldCapture {
    type Error = Capture;

    fn deserialize_any<V: Visitor<'de>>(self, _visitor: V) -> Result<V::Value, Capture> {
        Err(Capture::Other(
            "the type does not deserialize as a struct".to_owned(),
        ))
    }

    fn deserialize_struct<V: Visitor<'de>>(
        self,
        name: &'static str,
        fields: &'static [&'static str],
        _visitor: V,
    ) -> Result<V::Value, Capture> {
        Err(Capture::Struct { name, fields })
    }

    serde::forward_to_deserialize_any! {
        bool i8 i16 i32 i64 i128 u8 u16 u32 u64 u128 f32 f64 char str string bytes byte_buf option unit
        unit_struct newtype_struct seq tuple tuple_struct map enum identifier ignored_any
    }
}

/// The struct name and the wire field names serde's derive declares for `T`.
fn serde_fields<T: DeserializeOwned>() -> (&'static str, Vec<&'static str>) {
    match T::deserialize(FieldCapture) {
        Err(Capture::Struct { name, fields }) => (name, fields.to_vec()),
        Err(Capture::Other(msg)) => panic!(
            "{}: no struct field list from serde: {msg}",
            std::any::type_name::<T>()
        ),
        Ok(_) => panic!("{}: deserialized from nothing", std::any::type_name::<T>()),
    }
}

macro_rules! fields_of {
    ($($ty:ty),* $(,)?) => {
        vec![$(serde_fields::<$ty>()),*]
    };
}

/// Every struct and variant struct of `studio_core::spec_kit`, with its field set read from serde.
fn rust_structs() -> Vec<(&'static str, Vec<&'static str>)> {
    fields_of![
        Project,
        KnownString,
        UnknownValue,
        ConstitutionPresent,
        ConstitutionAbsent,
        FeatureList,
        FeatureSummary,
        TaskCount,
        FeatureDetail,
        StageKnown,
        StageUnknown,
        EvidenceDocumentPresent,
        EvidenceSectionPresent,
        EvidenceTaskCount,
        EvidenceChecklistState,
        EvidenceWorkflowRun,
        EvidenceUnknownContent,
        DocumentRef,
        DocumentList,
        DocumentContentText,
        DocumentContentBinary,
        TasksPresent,
        TasksAbsent,
        TaskGroup,
        Task,
        UnknownEntry,
        ChecklistSummary,
        WorkflowRunList,
        WorkflowRun,
        WorkflowStep,
        ChangeEventChanged,
        ChangeEventReset,
        ResourceProject,
        ResourceFeatureList,
        ResourceFeature,
        ResourceDocuments,
        ResourceDocument,
        ResourceTasks,
        ResourceWorkflowRuns,
        NotFound,
    ]
}

// ---------------------------------------------------------------------------------------------------------------
// The round trip (R8): document → struct → Value, compared with the document's own Value.

type RoundTrip = fn(&Value) -> Result<Value, String>;

fn round_trip<T: DeserializeOwned + Serialize>(document: &Value) -> Result<Value, String> {
    let parsed: T = T::deserialize(document).map_err(|e| format!("deserialize: {e}"))?;
    serde_json::to_value(&parsed).map_err(|e| format!("serialize: {e}"))
}

macro_rules! round_trips {
    ($($ty:ident),* $(,)?) => {
        vec![$((stringify!($ty), round_trip::<$ty> as RoundTrip)),*]
    };
}

/// The types a document of the contract can be read as: the non-variant structs and the unions. A variant struct's
/// document is read through its union, which carries the discriminator.
fn rust_documents() -> BTreeMap<&'static str, RoundTrip> {
    round_trips![
        Project,
        StringValue,
        Constitution,
        FeatureList,
        FeatureSummary,
        TaskCount,
        FeatureDetail,
        Stage,
        Evidence,
        DocumentRef,
        DocumentList,
        DocumentContent,
        Tasks,
        TaskGroup,
        Task,
        UnknownEntry,
        ChecklistSummary,
        WorkflowRunList,
        WorkflowRun,
        WorkflowStep,
        ChangeEvent,
        ResourceRef,
        NotFound,
    ]
    .into_iter()
    .collect()
}

/// The union a component is a `oneOf` branch of (the dereferenced branch carries the component's `title`), with its
/// discriminator property.
fn parent_union<'a>(bundle: &'a Value, component: &str) -> Option<(&'a str, &'a str)> {
    components(bundle).iter().find_map(|(name, schema)| {
        let branches = schema.get("oneOf")?.as_array()?;
        branches
            .iter()
            .any(|b| b.get("title").and_then(Value::as_str) == Some(component))
            .then(|| {
                let disc = schema["discriminator"]["propertyName"]
                    .as_str()
                    .unwrap_or("");
                (name.as_str(), disc)
            })
    })
}

// ---------------------------------------------------------------------------------------------------------------
// Helpers under test: the per-class floor and the field-set comparison.

/// Passes when `count` is at least 1 and `processed` equals it.
fn check_floor(class: &str, processed: usize, count: u64) -> Result<(), String> {
    if count == 0 {
        return Err(format!(
            "{class}: the generated count is 0 (processed {processed}); an empty or moved input never passes"
        ));
    }
    if processed as u64 != count {
        return Err(format!(
            "{class}: processed {processed}, but the generated count is {count}"
        ));
    }
    Ok(())
}

/// Compares the field set serde reports for `rust` with the properties of `schema`; a field on one side only fails,
/// naming the struct, the schema and the field.
fn compare_fields(
    rust: &str,
    schema: &str,
    rust_fields: &[&str],
    schema_fields: &[&str],
) -> Result<(), String> {
    let r: BTreeSet<&str> = rust_fields.iter().copied().collect();
    let s: BTreeSet<&str> = schema_fields.iter().copied().collect();
    let mut problems = Vec::new();
    for f in r.difference(&s) {
        problems.push(format!(
            "struct {rust} / schema {schema}: field `{f}` is in Rust only"
        ));
    }
    for f in s.difference(&r) {
        problems.push(format!(
            "struct {rust} / schema {schema}: field `{f}` is in the schema only"
        ));
    }
    if problems.is_empty() {
        Ok(())
    } else {
        Err(problems.join("\n"))
    }
}

/// Compares one component schema or branch with the Rust struct of the same name, recording the struct as matched.
fn compare_one<'a>(
    structs: &BTreeMap<&'a str, Vec<&'a str>>,
    matched: &mut BTreeSet<&'a str>,
    rust: &str,
    schema: &str,
    props: Vec<&str>,
    failures: &mut Vec<String>,
) {
    match structs.get_key_value(rust) {
        Some((name, fields)) => {
            matched.insert(name);
            if let Err(e) = compare_fields(rust, schema, fields, &props) {
                failures.push(e);
            }
        }
        None => failures.push(format!(
            "schema {schema}: no Rust struct named {rust} in studio_core::spec_kit"
        )),
    }
}

fn property_names<'a>(schema: &'a Value, discriminator: Option<&str>) -> Vec<&'a str> {
    schema
        .get("properties")
        .and_then(Value::as_object)
        .map(|props| {
            props
                .keys()
                .map(String::as_str)
                .filter(|k| Some(*k) != discriminator)
                .collect()
        })
        .unwrap_or_default()
}

// ---------------------------------------------------------------------------------------------------------------
// The wire tests

#[test]
fn every_example_round_trips_to_equivalent_json() {
    let bundle = bundle();
    let examples = examples();
    let documents = rust_documents();
    let entries = examples["examples"]
        .as_object()
        .expect("spec-kit.examples.json has an examples object");

    let mut failures = Vec::new();
    let mut processed = 0usize;
    for (key, example) in entries {
        let schema = example["schema"].as_str().unwrap_or("");
        let reader = documents.get(schema).map(|rt| (schema, *rt)).or_else(|| {
            parent_union(&bundle, schema)
                .and_then(|(union, _)| documents.get(union).map(|rt| (union, *rt)))
        });
        let Some((read_as, rt)) = reader else {
            failures.push(format!("{key}: no Rust type reads schema {schema}"));
            continue;
        };
        processed += 1;
        match rt(&example["value"]) {
            Ok(back) if back == example["value"] => {}
            Ok(back) => failures.push(format!(
                "{key} (read as {read_as}): not equivalent after the round trip\n  document: {}\n  back:     {back}",
                example["value"]
            )),
            Err(e) => failures.push(format!("{key} (read as {read_as}): {e}")),
        }
    }

    assert!(
        failures.is_empty(),
        "{} of {} examples fail the round trip:\n{}",
        failures.len(),
        entries.len(),
        failures.join("\n")
    );
    let floor = check_floor("examples", processed, count_of(&examples["count"]));
    assert_eq!(floor, Ok(()));
}

#[test]
fn every_struct_field_set_equals_its_component_schema_or_branch() {
    let bundle = bundle();
    let structs: BTreeMap<&str, Vec<&str>> = rust_structs().into_iter().collect();
    let documents = rust_documents();

    let mut failures = Vec::new();
    let mut matched: BTreeSet<&str> = BTreeSet::new();
    let mut compared = 0usize;
    for (name, schema) in components(&bundle) {
        compared += 1;
        if let Some(branches) = schema.get("oneOf").and_then(Value::as_array) {
            let disc = schema["discriminator"]["propertyName"].as_str();
            if disc.is_none() {
                failures.push(format!("union {name}: no discriminator"));
            }
            if !documents.contains_key(name.as_str()) {
                failures.push(format!(
                    "union {name}: no Rust enum named {name} in studio_core::spec_kit"
                ));
            }
            for branch in branches {
                let title = branch["title"].as_str().unwrap_or("");
                compare_one(
                    &structs,
                    &mut matched,
                    title,
                    &format!("{name}.oneOf[{title}]"),
                    property_names(branch, disc),
                    &mut failures,
                );
            }
        } else {
            let disc = parent_union(&bundle, name).map(|(_, d)| d);
            compare_one(
                &structs,
                &mut matched,
                name,
                name,
                property_names(schema, disc),
                &mut failures,
            );
        }
    }

    for name in structs.keys() {
        if !matched.contains(name) {
            failures.push(format!("struct {name}: no component schema of that name"));
        }
    }

    assert!(
        failures.is_empty(),
        "{} field-set problems:\n{}",
        failures.len(),
        failures.join("\n")
    );
    let floor = check_floor("schemas", compared, count_of(&bundle["x-count"]));
    assert_eq!(floor, Ok(()));
}

#[test]
fn every_fixture_document_round_trips_to_equivalent_json() {
    let routes = read_json("spec-kit.routes.json");
    let fixtures = read_json_if_present("spec-kit.fixtures.json");
    let documents = rust_documents();
    let response_schema: BTreeMap<&str, &str> = routes["routes"]
        .as_array()
        .expect("spec-kit.routes.json has a routes array")
        .iter()
        .filter_map(|r| Some((r["operationId"].as_str()?, r["responseSchema"].as_str()?)))
        .collect();

    // Every read of every situation, then every replacement, each with a label that names it.
    let mut entries: Vec<(String, &Value)> = Vec::new();
    if let Some(situations) = fixtures["situations"].as_object() {
        for (name, reads) in situations {
            for (i, read) in reads.as_array().into_iter().flatten().enumerate() {
                entries.push((format!("situation {name} read {i}"), read));
            }
        }
    }
    if let Some(replacements) = fixtures["replacements"].as_object() {
        for (id, read) in replacements {
            entries.push((format!("replacement {id}"), read));
        }
    }

    let mut failures = Vec::new();
    let mut processed = 0usize;
    for (label, read) in &entries {
        let op = read["op"].as_str().unwrap_or("");
        let Some(schema) = response_schema.get(op) else {
            failures.push(format!(
                "{label}: the operation {op:?} names no response schema in the routes"
            ));
            continue;
        };
        let Some(rt) = documents.get(schema) else {
            failures.push(format!("{label}: no Rust type reads schema {schema}"));
            continue;
        };
        processed += 1;
        match rt(&read["document"]) {
            Ok(back) if back == read["document"] => {}
            Ok(back) => failures.push(format!(
                "{label} ({op}, read as {schema}): not equivalent after the round trip\n  document: {}\n  back:     {back}",
                read["document"]
            )),
            Err(e) => failures.push(format!("{label} ({op}, read as {schema}): {e}")),
        }
    }

    assert!(
        failures.is_empty(),
        "{} of {} fixture documents fail the round trip:\n{}",
        failures.len(),
        entries.len(),
        failures.join("\n")
    );
    let floor = check_floor("fixtures", processed, count_of(&fixtures["count"]));
    assert_eq!(floor, Ok(()));
}

// ---------------------------------------------------------------------------------------------------------------
// The helpers themselves, from literal lists (R9 "Red tests"). They guard the comparisons above against a helper
// that always passes.

#[test]
fn floor_fails_on_zero_documents() {
    let err = check_floor("examples", 0, 0).unwrap_err();
    assert!(err.contains("count is 0"), "{err}");
}

#[test]
fn floor_fails_on_a_count_mismatch() {
    let err = check_floor("examples", 3, 4).unwrap_err();
    assert!(
        err.contains("processed 3") && err.contains("count is 4"),
        "{err}"
    );
    assert_eq!(check_floor("examples", 4, 4), Ok(()));
}

#[test]
fn field_comparison_fails_on_a_rust_only_field() {
    let err =
        compare_fields("Probe", "ProbeSchema", &["path", "extraField"], &["path"]).unwrap_err();
    assert_eq!(
        err,
        "struct Probe / schema ProbeSchema: field `extraField` is in Rust only"
    );
}

#[test]
fn field_comparison_fails_on_a_schema_only_field() {
    let err = compare_fields("Probe", "ProbeSchema", &["path"], &["path", "line"]).unwrap_err();
    assert_eq!(
        err,
        "struct Probe / schema ProbeSchema: field `line` is in the schema only"
    );
    assert_eq!(
        compare_fields("Probe", "ProbeSchema", &["line", "path"], &["path", "line"]),
        Ok(())
    );
}

#[test]
fn the_field_capture_reads_the_wire_names_from_serde() {
    #[derive(Deserialize)]
    #[serde(deny_unknown_fields, rename_all = "camelCase")]
    #[allow(dead_code)]
    struct Probe {
        run_id: u32,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        unknown_lines: Option<u32>,
    }
    assert_eq!(
        serde_fields::<Probe>(),
        ("Probe", vec!["runId", "unknownLines"])
    );
}
