/**
 * Every literal of the Studio settings vocabulary (contracts/studio/settings/README.md), spelled once, here. The shell
 * and the screens use these constants and the unions derived from them; the data-driven gate allow-lists this
 * directory (`**\/src/contract/**`). Each array keeps the contract table's order.
 */

/** The schema version of every top-level settings document. */
export const SCHEMA_VERSION = 1;

/** The known tools, in tool table order (FR-013). */
export const TOOL_IDS = ['git', 'spec-kitty', 'mission-status', 'specify'] as const;
export type ToolId = (typeof TOOL_IDS)[number];

export const TOOL_KINDS = ['cli', 'service'] as const;
export type ToolKind = (typeof TOOL_KINDS)[number];

export const REQUIREMENTS = ['required', 'optional'] as const;
export type Requirement = (typeof REQUIREMENTS)[number];

/** The fixed row of each tool (tool table, FR-013). */
export const TOOL_TABLE: Readonly<Record<ToolId, { readonly kind: ToolKind; readonly requirement: Requirement; readonly purpose: string }>> = {
  git: { kind: 'cli', requirement: 'optional', purpose: 'version-control' },
  'spec-kitty': { kind: 'cli', requirement: 'required', purpose: 'mission-workflow' },
  'mission-status': { kind: 'service', requirement: 'required', purpose: 'mission-status' },
  specify: { kind: 'cli', requirement: 'optional', purpose: 'spec-kit' },
};

/** The known capability names (FR-008). No name grants running a command line (FR-012). */
export const CAPABILITIES = [
  'settings.read',
  'settings.write',
  'tools.observe',
  'tools.scan',
  'tools.test',
  'tools.browse',
  'tools.edit-path',
  'diagnostics.read',
] as const;
export type Capability = (typeof CAPABILITIES)[number];

export const SOURCE_KINDS = ['automatic', 'custom'] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

export const VIAS = ['search-path', 'environment', 'default-location'] as const;
export type Via = (typeof VIAS)[number];

export const AVAILABILITIES = ['untested', 'pending', 'available', 'unavailable', 'incompatible'] as const;
export type Availability = (typeof AVAILABILITIES)[number];

export const REASONS = ['not-found', 'permission-denied', 'cannot-execute', 'crashing', 'contract-mismatch'] as const;
export type Reason = (typeof REASONS)[number];

/** The permitted actions (FR-017); the first four are mutating or probing, the last two navigation. */
export const ACTIONS = [
  'test',
  'browse',
  'set-custom-path',
  'reset-to-automatic',
  'open-setup-guidance',
  'open-diagnostics',
] as const;
export type Action = (typeof ACTIONS)[number];

/** The mutating or probing actions (FR-020: never offered in dashboard mode). */
export const MUTATING_ACTIONS: readonly Action[] = ['test', 'browse', 'set-custom-path', 'reset-to-automatic'];

export const SCAN_STATES = ['never', 'running', 'partial', 'complete'] as const;
export type ScanState = (typeof SCAN_STATES)[number];

export const IMPACTS = ['none', 'unknown', 'reduced', 'blocked'] as const;
export type Impact = (typeof IMPACTS)[number];

export const SCOPES = ['application', 'device', 'project'] as const;
export type Scope = (typeof SCOPES)[number];

export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export const DENSITIES = ['comfortable', 'compact'] as const;
export type Density = (typeof DENSITIES)[number];

export const REDUCED_MOTIONS = ['system', 'reduce'] as const;
export type ReducedMotion = (typeof REDUCED_MOTIONS)[number];

export const STARTUP_OPENS = ['projects', 'last-project'] as const;
export type StartupOpen = (typeof STARTUP_OPENS)[number];

export const PROVIDERS = ['automatic', 'spec-kitty', 'spec-kit'] as const;
export type Provider = (typeof PROVIDERS)[number];

/** The fields with a fixed patch path, in field ownership table order, with their owning scope (FR-022). */
export const FIXED_FIELDS = [
  'appearance.theme',
  'appearance.density',
  'appearance.reducedMotion',
  'startup.open',
  'provider',
  'dashboard.widgets',
] as const;
export type FixedField = (typeof FIXED_FIELDS)[number];

export const FIXED_FIELD_OWNERS: Readonly<Record<FixedField, Scope>> = {
  'appearance.theme': 'application',
  'appearance.density': 'application',
  'appearance.reducedMotion': 'application',
  'startup.open': 'application',
  provider: 'project',
  'dashboard.widgets': 'project',
};

/** The device field pattern `tools.<tool id>.customLocation`. */
export const LOCATION_FIELD_PREFIX = 'tools.';
export const LOCATION_FIELD_SUFFIX = '.customLocation';

/** The decode error codes (contract § Decode order and errors); the last five are also the FR-024 patch codes. */
export const DECODE_CODES = ['malformed-patch', 'invalid-scope', 'unknown-tool', 'unknown-field', 'invalid-value'] as const;
export type DecodeCode = (typeof DECODE_CODES)[number];

/** Every failure code of FR-029: the shell's own codes, the host codes and the FR-024 codes. */
export const FAILURE_CODES = [
  'capability-missing',
  'not-available',
  'host-failed',
  'malformed-answer',
  'cancelled',
  'stale',
  'not-permitted',
  ...DECODE_CODES,
] as const;
export type FailureCode = (typeof FAILURE_CODES)[number];

/** The six guarded entry points (FR-028), by their result fixture names. */
export const ENTRY_POINTS = [
  'readPreferences',
  'applyPreferencesPatch',
  'readToolInventory',
  'rescanTools',
  'testTool',
  'browseExecutable',
] as const;
export type EntryPoint = (typeof ENTRY_POINTS)[number];

/** The six `studio-` intents (FR-027). */
export const INTENT_NAMES = [
  'studio-settings-patch',
  'studio-tool-test',
  'studio-tool-browse',
  'studio-tools-rescan',
  'studio-open-setup-guidance',
  'studio-open-diagnostics',
] as const;
export type IntentName = (typeof INTENT_NAMES)[number];

/**
 * The late-result subject names of FR-026: the two read capabilities and the four intents that make a host request.
 * A subject is the name plus its target, if any (a scope or a tool id); the late-result helper treats it as opaque.
 */
export const SUBJECT_NAMES = [
  'settings.read',
  'tools.observe',
  'studio-settings-patch',
  'studio-tool-test',
  'studio-tool-browse',
  'studio-tools-rescan',
] as const satisfies readonly (Capability | IntentName)[];
export type SubjectName = (typeof SUBJECT_NAMES)[number];
