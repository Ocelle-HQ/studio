//! Serialization-only types of the Spec Kit read model 0.1 (`contracts/spec-kit/read-model/openapi.yaml`, research
//! R9, FR-005 and FR-005a).
//!
//! - Each object schema is a struct with `deny_unknown_fields` and camelCase wire names.
//! - Each discriminated union is an internally tagged enum with kebab-case tags and one named struct per variant;
//!   the variant struct does not carry the discriminator.
//! - An optional field is an `Option` that is skipped when absent; nothing in this contract is ever `null`.
//! - Integers are `u32` (`Count`, 0 to 1000000) or `u64` (`Size` and `Seq`, up to 9007199254740991). These types check
//!   shape only: no range is checked here. ajv in the contract gate is the range oracle, and the provider validates a
//!   document against the schema before it serves it (R9, PLAN-CONTRACT-1-008 (a)).
//!
//! This module reads nothing (FR-020): no file, process or network access, and no reader. Field references are to
//! `specs/018-spec-kit-read-model/data-model.md`. `tests/spec_kit_wire.rs` round-trips every example and compares
//! each struct's field set with the generated bundle.

use serde::{Deserialize, Serialize};

// ---------------------------------------------------------------------------------------------------------------
// Shared values

/// A value the project may or may not record (data-model.md: `Project.specKitVersion`, `Project.integration`,
/// `FeatureSummary.title`; research R6). Discriminated on `state`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "state",
    rename_all = "kebab-case",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub enum StringValue {
    /// `state: known`.
    Known(KnownString),
    /// `state: unknown`.
    Unknown(UnknownValue),
}

/// The known branch of [`StringValue`]: `value` is a string of 1 to 128 characters.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct KnownString {
    pub value: String,
}

/// The unknown branch of [`StringValue`], with the reason the value is unknown (data-model.md § Unknown reasons).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct UnknownValue {
    pub reason: UnknownReason,
}

/// Why a [`StringValue`] is unknown. The coherence check limits each field to its own subset.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum UnknownReason {
    NoMarker,
    Unreadable,
    NotRecorded,
}

// ---------------------------------------------------------------------------------------------------------------
// Project (`getProject`)

/// The project document (data-model.md: `Project.*`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Project {
    /// `Project.schemaVersion`: pattern `^0\.[0-9]+$`.
    pub schema_version: String,
    /// `Project.kind` (R6).
    pub kind: ProjectKind,
    /// `Project.specKitVersion`.
    pub spec_kit_version: StringValue,
    /// `Project.integration`.
    pub integration: StringValue,
    /// `Project.constitution`.
    pub constitution: Constitution,
    /// `Project.featureDirectory`: a `RelPath`, normally `specs`.
    pub feature_directory: String,
    /// `Project.featureCount`: a `Count`.
    pub feature_count: u32,
}

/// `Project.kind`: the only project kind of this contract version.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum ProjectKind {
    SpecKit,
}

/// `Project.constitution`, discriminated on `state`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "state",
    rename_all = "kebab-case",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub enum Constitution {
    /// `state: present`.
    Present(ConstitutionPresent),
    /// `state: absent`.
    Absent(ConstitutionAbsent),
}

/// The present branch of [`Constitution`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ConstitutionPresent {
    /// A `RelPath`.
    pub path: String,
}

/// The absent branch of [`Constitution`]: no field besides the discriminator.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ConstitutionAbsent {}

// ---------------------------------------------------------------------------------------------------------------
// Feature list (`listFeatures`) and feature (`getFeature`)

/// `listFeatures`: the summaries, ordered by `id` ascending.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct FeatureList {
    pub schema_version: String,
    pub features: Vec<FeatureSummary>,
}

/// One entry of [`FeatureList`] (data-model.md: `FeatureSummary.*`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct FeatureSummary {
    /// `FeatureSummary.id`: the directory name.
    pub id: String,
    /// `FeatureSummary.title`: the spec's first heading, or unknown.
    pub title: StringValue,
    /// `FeatureSummary.path`: a `RelPath`.
    pub path: String,
    /// `FeatureSummary.stage`.
    pub stage: Stage,
    /// `FeatureSummary.documentCount`: a `Count`.
    pub document_count: u32,
    /// `FeatureSummary.taskCount`.
    pub task_count: TaskCount,
}

/// `FeatureSummary.taskCount`: two `Count`s.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct TaskCount {
    pub total: u32,
    pub checked: u32,
}

/// `getFeature`: every field of [`FeatureSummary`], plus its documents, unknown entries and checklists.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct FeatureDetail {
    pub schema_version: String,
    pub id: String,
    pub title: StringValue,
    pub path: String,
    pub stage: Stage,
    pub document_count: u32,
    pub task_count: TaskCount,
    pub documents: Vec<DocumentRef>,
    pub unknown: Vec<UnknownEntry>,
    pub checklists: Vec<ChecklistSummary>,
}

// ---------------------------------------------------------------------------------------------------------------
// Stage and evidence (FR-003, FR-003a)

/// A feature's stage (data-model.md: `Stage.*`; contracts/stage-derivation.md), discriminated on `state`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "state",
    rename_all = "kebab-case",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub enum Stage {
    /// `state: known`.
    Known(StageKnown),
    /// `state: unknown`.
    Unknown(StageUnknown),
}

/// The known branch of [`Stage`]: `Stage.value` and at least one piece of `Stage.evidence`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct StageKnown {
    pub value: StageValue,
    pub evidence: Vec<Evidence>,
}

/// The unknown branch of [`Stage`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct StageUnknown {
    pub evidence: Vec<Evidence>,
}

/// `Stage.value`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum StageValue {
    Specified,
    Clarified,
    Planned,
    Tasked,
    Implementing,
    Done,
}

/// One piece of stage evidence (contracts/stage-derivation.md), discriminated on `kind`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "kind",
    rename_all = "kebab-case",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub enum Evidence {
    /// `kind: document-present`.
    DocumentPresent(EvidenceDocumentPresent),
    /// `kind: section-present`.
    SectionPresent(EvidenceSectionPresent),
    /// `kind: task-count`.
    TaskCount(EvidenceTaskCount),
    /// `kind: checklist-state`.
    ChecklistState(EvidenceChecklistState),
    /// `kind: workflow-run`.
    WorkflowRun(EvidenceWorkflowRun),
    /// `kind: unknown-content`.
    UnknownContent(EvidenceUnknownContent),
}

/// A spec, plan or tasks document is present.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct EvidenceDocumentPresent {
    pub document: EvidenceDocument,
    pub path: String,
}

/// The documents [`EvidenceDocumentPresent`] names.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum EvidenceDocument {
    Spec,
    Plan,
    Tasks,
}

/// A section of a document is present: the clarifications of the spec.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct EvidenceSectionPresent {
    pub document: SectionDocument,
    pub section: Section,
    pub path: String,
    /// A `Count`.
    pub line: u32,
}

/// The document an [`EvidenceSectionPresent`] names.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum SectionDocument {
    Spec,
}

/// The section an [`EvidenceSectionPresent`] names.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum Section {
    Clarifications,
}

/// The task counts of the tasks document, with the lines it could not read as tasks.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct EvidenceTaskCount {
    pub path: String,
    pub total: u32,
    pub checked: u32,
    pub unknown_lines: u32,
}

/// The counts of one checklist.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct EvidenceChecklistState {
    pub path: String,
    pub total: u32,
    pub checked: u32,
}

/// A workflow run that names the feature.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct EvidenceWorkflowRun {
    pub run_id: String,
    pub state: RunState,
}

/// Content the reader could not classify.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct EvidenceUnknownContent {
    pub path: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub line: Option<u32>,
    pub raw_kind: RawKind,
}

// ---------------------------------------------------------------------------------------------------------------
// Documents (`listDocuments`, `getDocumentContent`)

/// One document of a feature (data-model.md: `DocumentRef.*`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct DocumentRef {
    /// `DocumentRef.kind`.
    pub kind: DocumentKind,
    /// `DocumentRef.path`: a `RelPath`.
    pub path: String,
    /// `DocumentRef.size`: a `Size`, in bytes.
    pub size: u64,
}

/// `DocumentRef.kind`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum DocumentKind {
    Spec,
    Plan,
    Tasks,
    Research,
    DataModel,
    Quickstart,
    Checklist,
    Contract,
    Other,
    Unknown,
}

/// `listDocuments`: equal to the feature's `FeatureDetail.documents`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct DocumentList {
    pub schema_version: String,
    pub documents: Vec<DocumentRef>,
}

/// `getDocumentContent`, discriminated on `encoding`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "encoding",
    rename_all = "kebab-case",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub enum DocumentContent {
    /// `encoding: utf-8`.
    #[serde(rename = "utf-8")]
    Text(DocumentContentText),
    /// `encoding: binary`.
    Binary(DocumentContentBinary),
}

/// A UTF-8 document. When `truncated`, `text` holds at most 262144 UTF-8 bytes and `size` is the original size (R7).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct DocumentContentText {
    pub schema_version: String,
    pub path: String,
    pub size: u64,
    pub truncated: bool,
    pub text: String,
}

/// A document that is not UTF-8 text: its path and size only.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct DocumentContentBinary {
    pub schema_version: String,
    pub path: String,
    pub size: u64,
}

// ---------------------------------------------------------------------------------------------------------------
// Tasks (`getTasks`)

/// `getTasks`, discriminated on `state`. Absent is a success, not a refusal.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "state",
    rename_all = "kebab-case",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub enum Tasks {
    /// `state: present`.
    Present(TasksPresent),
    /// `state: absent`.
    Absent(TasksAbsent),
}

/// The feature has a tasks document.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct TasksPresent {
    pub schema_version: String,
    pub path: String,
    pub groups: Vec<TaskGroup>,
    pub unknown: Vec<UnknownEntry>,
}

/// The feature has no tasks document.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct TasksAbsent {
    pub schema_version: String,
}

/// One heading of the tasks document and the tasks under it.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct TaskGroup {
    pub title: String,
    pub line: u32,
    pub tasks: Vec<Task>,
}

/// One task line, with the stock template's optional markers.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Task {
    pub line: u32,
    pub checked: bool,
    pub text: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub parallel: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub story: Option<String>,
}

// ---------------------------------------------------------------------------------------------------------------
// Unknown entries (FR-004) and checklists

/// Content the reader could not classify (data-model.md: `UnknownEntry.*`). The raw text is never copied.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct UnknownEntry {
    /// `UnknownEntry.path`: a `RelPath`.
    pub path: String,
    /// `UnknownEntry.rawKind`.
    pub raw_kind: RawKind,
    /// `UnknownEntry.line`: an optional `Count`.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub line: Option<u32>,
}

/// `UnknownEntry.rawKind` and `EvidenceUnknownContent.rawKind`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum RawKind {
    File,
    Section,
    TaskLine,
    FrontMatter,
}

/// The counts of one checklist of a feature.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ChecklistSummary {
    pub path: String,
    pub total: u32,
    pub checked: u32,
}

// ---------------------------------------------------------------------------------------------------------------
// Workflow runs (`listWorkflowRuns`)

/// `listWorkflowRuns`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct WorkflowRunList {
    pub schema_version: String,
    pub runs: Vec<WorkflowRun>,
}

/// One workflow run (data-model.md: `WorkflowRun.*`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct WorkflowRun {
    /// `WorkflowRun.id`: 1 to 128 characters.
    pub id: String,
    /// `WorkflowRun.workflow`: 1 to 128 characters.
    pub workflow: String,
    /// `WorkflowRun.state`.
    pub state: RunState,
    /// `WorkflowRun.featureId`: optional.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub feature_id: Option<String>,
    /// `WorkflowRun.startedAt`: optional RFC 3339 date-time.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub started_at: Option<String>,
    /// `WorkflowRun.endedAt`: optional RFC 3339 date-time.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ended_at: Option<String>,
    /// `WorkflowRun.steps`.
    pub steps: Vec<WorkflowStep>,
}

/// One step of a [`WorkflowRun`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct WorkflowStep {
    pub id: String,
    pub state: RunState,
}

/// `WorkflowRun.state`, `WorkflowStep.state` and `EvidenceWorkflowRun.state`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum RunState {
    Running,
    Completed,
    Failed,
    Paused,
    Unknown,
}

// ---------------------------------------------------------------------------------------------------------------
// Change stream (`streamChanges`)

/// One event of the change stream (data-model.md: `ChangeEvent.*`; research R5), discriminated on `kind`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "kind",
    rename_all = "kebab-case",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub enum ChangeEvent {
    /// `kind: changed`.
    Changed(ChangeEventChanged),
    /// `kind: reset`.
    Reset(ChangeEventReset),
}

/// The files of `resource` changed.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ChangeEventChanged {
    pub schema_version: String,
    /// `ChangeEvent.seq`: a `Seq`, from 1.
    pub seq: u64,
    /// `ChangeEvent.resource`.
    pub resource: ResourceRef,
}

/// Read everything again.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ChangeEventReset {
    pub schema_version: String,
    /// `ChangeEvent.seq`: a `Seq`, from 1.
    pub seq: u64,
    /// `ChangeEvent.reason`.
    pub reason: ResetReason,
}

/// `ChangeEvent.reason`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum ResetReason {
    Opened,
    Gap,
    ProviderRestart,
    Overflow,
}

/// The resource a change or a refusal names (data-model.md: `ResourceRef.type`), discriminated on `type`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(
    tag = "type",
    rename_all = "kebab-case",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub enum ResourceRef {
    /// `type: project`.
    Project(ResourceProject),
    /// `type: feature-list`.
    FeatureList(ResourceFeatureList),
    /// `type: feature`.
    Feature(ResourceFeature),
    /// `type: documents`.
    Documents(ResourceDocuments),
    /// `type: document`.
    Document(ResourceDocument),
    /// `type: tasks`.
    Tasks(ResourceTasks),
    /// `type: workflow-runs`.
    WorkflowRuns(ResourceWorkflowRuns),
}

/// `{ type: project }`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ResourceProject {}

/// `{ type: feature-list }`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ResourceFeatureList {}

/// `{ type: feature, featureId }`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ResourceFeature {
    pub feature_id: String,
}

/// `{ type: documents, featureId }`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ResourceDocuments {
    pub feature_id: String,
}

/// `{ type: document, featureId, path }`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ResourceDocument {
    pub feature_id: String,
    pub path: String,
}

/// `{ type: tasks, featureId }`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ResourceTasks {
    pub feature_id: String,
}

/// `{ type: workflow-runs }`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct ResourceWorkflowRuns {}

// ---------------------------------------------------------------------------------------------------------------
// Errors

/// The 404 `application/problem+json` body of `getFeature`, `listDocuments`, `getDocumentContent` and `getTasks`
/// (data-model.md § Errors: `NotFound.type`, `NotFound.title`, `NotFound.resource`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct NotFound {
    pub schema_version: String,
    /// `NotFound.type`.
    pub r#type: ProblemType,
    /// `NotFound.title`: 1 to 256 characters.
    pub title: String,
    /// `NotFound.resource`.
    pub resource: ResourceRef,
}

/// `NotFound.type`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum ProblemType {
    NotFound,
}
