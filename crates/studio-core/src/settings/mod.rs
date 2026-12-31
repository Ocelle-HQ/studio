//! The Studio settings vocabulary (`contracts/studio/settings/README.md`): capabilities, tool observations and the
//! inventory, the preferences snapshot and patch, the request envelope, results and intent payloads.
//!
//! Pure: no process, file, socket or runtime use (plan D5). Hosts 016 and 017 build and validate settings documents
//! with it.

pub mod canonical;
pub mod capabilities;
pub mod decode;
pub mod envelope;
pub mod health;
pub mod prefs;
pub mod tools;
pub mod validate;

pub use canonical::{canonical_string, Canonical};
pub use capabilities::{decode_capabilities, Capability, CapabilityDocument, CapabilitySet};
pub use decode::{DecodeCode, DecodeError};
pub use envelope::{
    decode_browse_request, decode_envelope, decode_intent_payload, decode_test_tool_request,
    BrowseRequest, BrowseValue, Candidate, FailureCode, IntentName, IntentPayload, Outcome,
    RequestEnvelope, SettingsResult, TestToolRequest,
};
pub use health::mission_status_health;
pub use prefs::{
    decode_patch_detail, decode_snapshot, field_owner, validate_patch, Field, FieldValue,
    PatchDetail, PreferencesPatch, PreferencesSnapshot, Scope,
};
pub use tools::{
    decode_inventory, decode_observation, inventory_totals, is_absolute_location, offer_action,
    offered_actions, viewing_impact, Action, Availability, Impact, InventoryTotals, Reason, ToolId,
    ToolInventory, ToolObservation,
};
pub use validate::{decode_settings_result, validate_result, EntryPoint, HostRequest, ResultValue};
