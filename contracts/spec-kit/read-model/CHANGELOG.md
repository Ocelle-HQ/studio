# Changelog

All changes to the Spec Kit read model are recorded here, newest first. The version is `info.version` of
`openapi.yaml`; every document carries its major.minor as `schemaVersion`.

While the major is 0, every schema change is breaking and raises the minor: adding, removing or renaming a field, an
operation, an enum value or a change-event resource type; changing optionality, a type or a range; changing the stage
derivation table. A consumer accepts only the exact major.minor it was built for and reports any other as
`unsupported-version` (research R2, `contracts/spec-kit/README.md`).

## 0.1.0

Initial version (mission 018).

### Added

- Eight operations: `getProject`, `listFeatures`, `getFeature`, `listDocuments`, `getDocumentContent`, `getTasks`,
  `listWorkflowRuns` and the change stream `streamChanges`.
- `getFeature`, `listDocuments`, `getDocumentContent` and `getTasks` declare a 404 `NotFound` body with a `feature`
  or `document` resource.
- The derived stage (`specified`, `clarified`, `planned`, `tasked`, `implementing`, `done`, or `unknown`) with its
  evidence, following the normative table in `stage-derivation.md` and its machine form `stage-derivation.yaml`.
- Unknown content as `UnknownEntry` values and `unknown-content` evidence; explicit unknowns for the Spec Kit
  version, the integration and a feature title.
- Document content truncated at `DOCUMENT_TEXT_CAP`, 262144 UTF-8 bytes, with the original size.
- The change stream: `changed` with a resource reference and `reset` (`opened`, `gap`, `provider-restart`,
  `overflow`), numbered by `seq` within one subscription.
