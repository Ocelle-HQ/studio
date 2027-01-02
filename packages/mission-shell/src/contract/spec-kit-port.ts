/**
 * The Spec Kit port's own vocabulary (018 contracts/client-port.md § Port, research R17), written by hand. This file is
 * the independent side of the FR-011 coverage test, whose other side is the generated schema: a list generated from the
 * schema would compare the schema with itself, so none of these is generated. The schema-derived constants live in
 * spec-kit.generated.ts. src/client/spec-kit/ spells none of these words: it compares against the names here.
 */

/** Port method to operationId; `subscribe` is `streamChanges`. */
export const SPEC_KIT_CLIENT_OPERATIONS = {
  getProject: 'getProject',
  listFeatures: 'listFeatures',
  getFeature: 'getFeature',
  listDocuments: 'listDocuments',
  getDocumentContent: 'getDocumentContent',
  getTasks: 'getTasks',
  listWorkflowRuns: 'listWorkflowRuns',
  subscribe: 'streamChanges',
} as const;

/** The reads of the port: every method but `subscribe`. */
export const SPEC_KIT_READ_OPS = ['getProject', 'listFeatures', 'getFeature', 'listDocuments', 'getDocumentContent', 'getTasks', 'listWorkflowRuns'] as const;

/** The reads that declare a 404 refusal (data-model.md § Errors). */
export const SPEC_KIT_NOT_FOUND_OPS = ['getFeature', 'listDocuments', 'getDocumentContent', 'getTasks'] as const;

/** The kinds of a `SpecKitChange`: the schema's change event kinds and the port-only `failed`. */
export const SPEC_KIT_CHANGE_KINDS = ['changed', 'reset', 'failed'] as const;

/** The `type` of each `ResourceRef` the port knows. */
export const SPEC_KIT_RESOURCE_TYPES = ['project', 'feature-list', 'feature', 'documents', 'document', 'tasks', 'workflow-runs'] as const;

/** The failure kinds of the stub's `fail` option. */
export const SPEC_KIT_FAILURE_KINDS = ['service-missing', 'transport', 'malformed', 'unsupported-version', 'not-found'] as const;

/**
 * The words the port's code produces or compares, by name, so that src/client/spec-kit/ holds no literal of them
 * (research R17). Each value is a member of one of the lists above, or the reason `unavailable` of a stream's `failed`.
 */
export const SPEC_KIT_WORDS = {
  /** Change kinds. */
  reset: 'reset',
  failed: 'failed',
  /** Failure kinds. */
  serviceMissing: 'service-missing',
  transport: 'transport',
  malformed: 'malformed',
  unsupportedVersion: 'unsupported-version',
  notFound: 'not-found',
  /** The reason of a stream's `failed` when the provider cannot serve it. */
  unavailable: 'unavailable',
  /** The resource types a NotFound body names (data-model.md § Errors). */
  feature: 'feature',
  document: 'document',
} as const;

/** The titles of the two NotFound bodies (data-model.md § Errors), as the contract's examples write them. */
export const SPEC_KIT_NOT_FOUND_TITLES = {
  feature: 'No such feature',
  document: 'No such document',
} as const;
