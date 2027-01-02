/**
 * The types of the Studio settings vocabulary (contracts/studio/settings/README.md). Decoded values have the wire
 * shape (camelCase, optional members absent when not set, never `null`), so the canonical writer only has to fix the
 * layout. Every literal comes from ./constants.
 */
import type {
  Action,
  Availability,
  Capability,
  DecodeCode,
  Density,
  FailureCode,
  Provider,
  Reason,
  ReducedMotion,
  Requirement,
  ScanState,
  Scope,
  StartupOpen,
  Theme,
  ToolId,
  ToolKind,
  Via,
} from './constants.js';

/** Any parsed JSON value. */
export type JsonValue = null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue };

/** The first error of a decode: its code and the JSON Pointer (RFC 6901) to the offending value, or to the object. */
export interface DecodeError {
  readonly code: DecodeCode;
  readonly path: string;
}

/** A decode result: the decoded value, or the first error. */
export type DecodeResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: DecodeError };

/**
 * The known capability names a host grants. It holds the names only and has no label member (FR-009), so no
 * decision function can take the host label.
 */
export type CapabilitySet = ReadonlySet<Capability>;

/** A decoded capability document: the set and, apart from it, the display-only label (FR-009). */
export interface CapabilityDocument {
  readonly capabilities: CapabilitySet;
  readonly hostLabel?: string;
}

/** Where an observed tool came from (a tagged union on `kind`). */
export type Source = { readonly kind: 'automatic'; readonly via: Via } | { readonly kind: 'custom' };

/** One tool's row (FR-013 to FR-017, FR-019). `purpose`, `kind` and `requirement` follow from `tool`. */
export interface ToolObservation {
  readonly tool: ToolId;
  readonly purpose: string;
  readonly kind: ToolKind;
  readonly requirement: Requirement;
  readonly source: Source;
  readonly version?: string;
  readonly requiredVersion?: string;
  readonly availability: Availability;
  readonly reason?: Reason;
  readonly lastCheckedAt?: string;
  readonly location?: string;
  readonly actions: readonly Action[];
}

/** The tool inventory (FR-018): at most one row per tool. */
export interface ToolInventory {
  readonly schemaVersion: 1;
  readonly scan: ScanState;
  readonly lastCompletedScanAt?: string;
  readonly tools: readonly ToolObservation[];
}

/** The inventory totals of FR-018; they add up to the number of rows. */
export interface InventoryTotals {
  readonly available: number;
  readonly attention: number;
  readonly untested: number;
}

/** One dashboard widget entry. */
export interface Widget {
  readonly id: string;
  readonly visible: boolean;
}

export interface Appearance {
  readonly theme?: Theme;
  readonly density?: Density;
  readonly reducedMotion?: ReducedMotion;
}

export interface Startup {
  readonly open?: StartupOpen;
}

export interface ApplicationPrefs {
  readonly appearance?: Appearance;
  readonly startup?: Startup;
}

export interface ToolPrefs {
  readonly customLocation?: string;
}

export interface DevicePrefs {
  readonly tools?: Readonly<Partial<Record<ToolId, ToolPrefs>>>;
}

export interface DashboardPrefs {
  readonly widgets?: readonly Widget[];
}

export interface ProjectPrefs {
  readonly projectId: string;
  readonly provider?: Provider;
  readonly dashboard?: DashboardPrefs;
}

/** The preferences snapshot (FR-021). */
export interface PreferencesSnapshot {
  readonly schemaVersion: 1;
  readonly application?: ApplicationPrefs;
  readonly device?: DevicePrefs;
  readonly project?: ProjectPrefs;
}

/** A value a patch sets: a closed preference value or a location (a string), or the widget list. */
export type FieldValue = string | readonly Widget[];

/** A validated preferences patch (FR-024). `set` keys are field paths; `reset` keeps its input order. */
export interface PreferencesPatch {
  readonly schemaVersion: 1;
  readonly scope: Scope;
  readonly projectId?: string;
  readonly set: Readonly<Record<string, FieldValue>>;
  readonly reset: readonly string[];
}

/** A patch without `projectId`: the `studio-settings-patch` detail and the apply entry point's argument. */
export interface PatchDetail {
  readonly schemaVersion: 1;
  readonly scope: Scope;
  readonly set: Readonly<Record<string, FieldValue>>;
  readonly reset: readonly string[];
}

/** The request envelope the shell builds and the host echoes (FR-025). */
export interface RequestEnvelope {
  readonly requestId: string;
  readonly projectId?: string;
}

/** The candidate a tool test probes (a tagged union on `kind`). */
export type Candidate = { readonly kind: 'automatic' } | { readonly kind: 'custom'; readonly location: string };

/** The `testTool` host request. */
export interface TestToolRequest {
  readonly tool: ToolId;
  readonly candidate: Candidate;
}

/** The `browseExecutable` host request. */
export interface BrowseRequest {
  readonly tool: ToolId;
}

/** The `browseExecutable` success value. */
export interface BrowseValue {
  readonly location: string;
}

/** The outcome of a settings request: a success with an optional value, or a failure code. */
export type Outcome<T> = { readonly ok: true; readonly value?: T } | { readonly ok: false; readonly code: FailureCode };

/** A settings result (FR-028): the echoed envelope and the outcome. */
export interface SettingsResult<T> {
  readonly schemaVersion: 1;
  readonly requestId: string;
  readonly projectId?: string;
  readonly outcome: Outcome<T>;
}

/** The success value of a result, by entry point. */
export type ResultValue = PreferencesSnapshot | ToolInventory | ToolObservation | BrowseValue;

/** A decoded intent detail (plan D9). The host request details drop their `schemaVersion`. */
export type IntentPayload =
  | { readonly intent: 'studio-settings-patch'; readonly detail: PatchDetail }
  | { readonly intent: 'studio-tool-test'; readonly detail: TestToolRequest }
  | { readonly intent: 'studio-tool-browse'; readonly detail: BrowseRequest }
  | { readonly intent: 'studio-tools-rescan' }
  | { readonly intent: 'studio-open-setup-guidance' | 'studio-open-diagnostics'; readonly tool?: ToolId };
