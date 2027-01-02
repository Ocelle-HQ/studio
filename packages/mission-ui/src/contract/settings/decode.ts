/**
 * The settings decoders (contract § Decode order and errors). Each reads a parsed JSON value and reports the first
 * error as `{ code, path }`, where `path` is a JSON Pointer (RFC 6901) to the offending value, or to the object for a
 * missing key. The check order is the contract's, and the same as `studio_core::settings`:
 *
 * 1. the JSON type (a patch's own causes are `malformed-patch`);
 * 2. a tagged union's discriminator (`kind`, `ok`);
 * 3. unknown keys, the smallest by code point first (never by UTF-16 code unit);
 * 4. the known keys, in the order of the contract's table; a missing required key is reported at the object;
 * 5. arrays by index, each element fully before the next, a uniqueness check when the key field is decoded;
 * 6. patches: the FR-024 step order across the whole patch.
 *
 * Only own members count: a key named like an `Object.prototype` member is an ordinary key. Pure: no I/O.
 */
import {
  ACTIONS,
  AVAILABILITIES,
  CAPABILITIES,
  DENSITIES,
  FAILURE_CODES,
  PROVIDERS,
  REASONS,
  REDUCED_MOTIONS,
  SCAN_STATES,
  SCOPES,
  STARTUP_OPENS,
  THEMES,
  TOOL_IDS,
  TOOL_TABLE,
  VIAS,
} from './constants.js';
import type { Action, Availability, Capability, DecodeCode, EntryPoint, IntentName, Reason, Scope, ToolId } from './constants.js';
import { compareCodePoints } from './canonical.js';
import { fieldOwner, isAbsoluteLocation, locationFieldTool } from './rules.js';
import type {
  ApplicationPrefs,
  BrowseRequest,
  BrowseValue,
  Candidate,
  CapabilityDocument,
  DashboardPrefs,
  DecodeError,
  DecodeResult,
  DevicePrefs,
  FieldValue,
  IntentPayload,
  Outcome,
  PatchDetail,
  PreferencesPatch,
  PreferencesSnapshot,
  ProjectPrefs,
  RequestEnvelope,
  ResultValue,
  SettingsResult,
  Source,
  TestToolRequest,
  ToolInventory,
  ToolObservation,
  ToolPrefs,
  Widget,
} from './types.js';

type JsonObject = Readonly<Record<string, unknown>>;

/** The first decode error, thrown inside a decoder and returned as a DecodeResult at its public entry. */
class Failure extends Error {
  constructor(readonly error: DecodeError) {
    super(`${error.code} at ${JSON.stringify(error.path)}`);
  }
}

function fail(code: DecodeCode, path: string): never {
  throw new Failure({ code, path });
}

function invalid(path: string): never {
  return fail('invalid-value', path);
}

/** Runs a decoder: its value, or the first error. Any other exception is a defect and propagates. */
function run<T>(decode: () => T): DecodeResult<T> {
  try {
    return { ok: true, value: decode() };
  } catch (error) {
    if (error instanceof Failure) return { ok: false, error: error.error };
    throw error;
  }
}

// ---- Pointers, numbers and times ----------------------------------------------------------------------------------

/** The pointer to member `token` of the value at `parent` (`~` and `/` escaped as RFC 6901 says). */
export function pointerChild(parent: string, token: string): string {
  return `${parent}/${token.replaceAll('~', '~0').replaceAll('/', '~1')}`;
}

const pointerIndex = (parent: string, index: number): string => `${parent}/${String(index)}`;

/** True when `value` is a JSON number whose value is 1 (`1`, `1.0` and `1e0` alike after parsing). */
export function schemaVersionIsOne(value: unknown): boolean {
  return typeof value === 'number' && value === 1;
}

const UTC_TIME = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?Z$/;

/**
 * True when `text` has the shape of an RFC 3339 UTC time: `YYYY-MM-DDTHH:MM:SS`, optionally `.` and one or more
 * digits, then `Z` (ASCII digits, upper-case `T` and `Z`). Only the shape is checked: no range check, no clock.
 */
export function isUtcTime(text: string): boolean {
  return UTC_TIME.test(text);
}

// ---- Shared helpers -----------------------------------------------------------------------------------------------

const isObject = (value: unknown): value is JsonObject => typeof value === 'object' && value !== null && !Array.isArray(value);

/** An own member, or `undefined` when absent (JSON never holds `undefined`). */
function get(object: JsonObject, key: string): unknown {
  return Object.hasOwn(object, key) ? object[key] : undefined;
}

function object(value: unknown, path: string, code: DecodeCode = 'invalid-value'): JsonObject {
  return isObject(value) ? value : fail(code, path);
}

function array(value: unknown, path: string, code: DecodeCode = 'invalid-value'): readonly unknown[] {
  return Array.isArray(value) ? (value as readonly unknown[]) : fail(code, path);
}

/** The smallest key of `value` (by code point) outside `allowed`, or `undefined`. */
function smallestUnknown(value: JsonObject, allowed: readonly string[]): string | undefined {
  let smallest: string | undefined;
  for (const key of Object.keys(value)) {
    if (allowed.includes(key)) continue;
    if (smallest === undefined || compareCodePoints(key, smallest) < 0) smallest = key;
  }
  return smallest;
}

/** Rejects the smallest key outside `allowed` with `code` at `<path>/<key>`. */
function rejectUnknown(value: JsonObject, allowed: readonly string[], path: string, code: DecodeCode = 'unknown-field'): void {
  const key = smallestUnknown(value, allowed);
  if (key !== undefined) fail(code, pointerChild(path, key));
}

/** A required member: missing is `invalid-value` at the object's pointer. */
function required(value: JsonObject, key: string, path: string): unknown {
  return Object.hasOwn(value, key) ? value[key] : invalid(path);
}

function string(value: unknown, path: string): string {
  return typeof value === 'string' ? value : invalid(path);
}

function nonEmptyString(value: unknown, path: string): string {
  return typeof value === 'string' && value !== '' ? value : invalid(path);
}

/** An optional string member: absent is `undefined`; anything but a string (`null` included) is `invalid-value`. */
function optionalString(value: JsonObject, key: string, path: string): string | undefined {
  const member = get(value, key);
  return member === undefined ? undefined : string(member, pointerChild(path, key));
}

/** A string from a closed set, else `invalid-value` at `path`. */
function oneOf<T extends string>(value: unknown, path: string, set: readonly T[]): T {
  return typeof value === 'string' && (set as readonly string[]).includes(value) ? (value as T) : invalid(path);
}

function optionalOneOf<T extends string>(value: JsonObject, key: string, path: string, set: readonly T[]): T | undefined {
  const member = get(value, key);
  return member === undefined ? undefined : oneOf(member, pointerChild(path, key), set);
}

/** The required `schemaVersion` of a top-level document: missing at the object, another value at `/schemaVersion`. */
function schemaVersion(value: JsonObject, path: string): 1 {
  return schemaVersionIsOne(required(value, 'schemaVersion', path)) ? 1 : invalid(pointerChild(path, 'schemaVersion'));
}

function optionalTime(value: JsonObject, key: string, path: string): string | undefined {
  const member = get(value, key);
  if (member === undefined) return undefined;
  return typeof member === 'string' && isUtcTime(member) ? member : invalid(pointerChild(path, key));
}

/** A tool id: not a string is `invalid-value`, an unknown string `unknown-tool`. */
function tool(value: unknown, path: string): ToolId {
  const name = string(value, path);
  return (TOOL_IDS as readonly string[]).includes(name) ? (name as ToolId) : fail('unknown-tool', path);
}

function optionalTool(value: JsonObject, key: string, path: string): ToolId | undefined {
  const member = get(value, key);
  return member === undefined ? undefined : tool(member, pointerChild(path, key));
}

/** An absolute location (FR-022), else `invalid-value`. */
function location(value: unknown, path: string): string {
  return typeof value === 'string' && isAbsoluteLocation(value) ? value : invalid(path);
}

// ---- Capabilities -------------------------------------------------------------------------------------------------

function capabilitiesAt(value: unknown): CapabilityDocument {
  const root = '';
  const document = object(value, root);
  rejectUnknown(document, ['schemaVersion', 'capabilities', 'hostLabel'], root);
  schemaVersion(document, root);
  const at = pointerChild(root, 'capabilities');
  const names = array(required(document, 'capabilities', root), at);
  const capabilities = new Set<Capability>();
  names.forEach((name, i) => {
    const text = string(name, pointerIndex(at, i));
    // An unknown name is the one tolerated unknown (FR-008): dropped, not an error.
    if ((CAPABILITIES as readonly string[]).includes(text)) capabilities.add(text as Capability);
  });
  const hostLabel = optionalString(document, 'hostLabel', root);
  return hostLabel === undefined ? { capabilities } : { capabilities, hostLabel };
}

// ---- Observations and the inventory -------------------------------------------------------------------------------

const OBSERVATION_KEYS = [
  'tool',
  'purpose',
  'kind',
  'requirement',
  'source',
  'version',
  'requiredVersion',
  'availability',
  'reason',
  'lastCheckedAt',
  'location',
  'actions',
];

/** A required member that must equal the tool table's value. */
function fixed(row: JsonObject, key: string, path: string, expected: string): void {
  if (required(row, key, path) !== expected) invalid(pointerChild(path, key));
}

/** The `source` tagged union: the discriminator `kind` first, then that variant's keys. */
function source(value: unknown, path: string): Source {
  const union = object(value, path);
  const kind = required(union, 'kind', path);
  if (kind === 'automatic') {
    rejectUnknown(union, ['kind', 'via'], path);
    return { kind: 'automatic', via: oneOf(required(union, 'via', path), pointerChild(path, 'via'), VIAS) };
  }
  if (kind === 'custom') {
    rejectUnknown(union, ['kind'], path);
    return { kind: 'custom' };
  }
  return invalid(pointerChild(path, 'kind'));
}

function actions(value: unknown, path: string): Action[] {
  const items = array(value, path);
  const out: Action[] = [];
  items.forEach((item, i) => {
    const at = pointerIndex(path, i);
    const action = oneOf(item, at, ACTIONS);
    if (out.includes(action)) invalid(at);
    out.push(action);
  });
  return out;
}

/** The reason rule: present iff unavailable or incompatible; `contract-mismatch` iff incompatible. */
function checkReason(availability: Availability, reason: Reason | undefined, path: string): void {
  const atReason = pointerChild(path, 'reason');
  if (availability === 'unavailable' || availability === 'incompatible') {
    // A reason is required for these two: a rule about the object as a whole, at its pointer.
    if (reason === undefined) invalid(path);
    if ((reason === 'contract-mismatch') !== (availability === 'incompatible')) invalid(atReason);
  } else if (reason !== undefined) {
    invalid(atReason);
  }
}

/**
 * An observation at `path`. `seen` holds the tools of the earlier inventory rows: a repeated tool is `invalid-value`
 * at this row's `tool`, checked when `tool` is decoded, before the later fields.
 */
function observationAt(value: unknown, path: string, seen?: ToolId[]): ToolObservation {
  const row = object(value, path);
  rejectUnknown(row, OBSERVATION_KEYS, path);
  const atTool = pointerChild(path, 'tool');
  const id = tool(required(row, 'tool', path), atTool);
  if (seen !== undefined) {
    if (seen.includes(id)) invalid(atTool);
    seen.push(id);
  }
  const table = TOOL_TABLE[id];
  fixed(row, 'purpose', path, table.purpose);
  fixed(row, 'kind', path, table.kind);
  fixed(row, 'requirement', path, table.requirement);
  const from = source(required(row, 'source', path), pointerChild(path, 'source'));
  const version = optionalString(row, 'version', path);
  const requiredVersion = optionalString(row, 'requiredVersion', path);
  const availability = oneOf(required(row, 'availability', path), pointerChild(path, 'availability'), AVAILABILITIES);
  const reason = optionalOneOf(row, 'reason', path, REASONS);
  checkReason(availability, reason, path);
  const lastCheckedAt = optionalTime(row, 'lastCheckedAt', path);
  if (availability === 'untested' && lastCheckedAt !== undefined) invalid(pointerChild(path, 'lastCheckedAt'));
  const rawLocation = get(row, 'location');
  const where = rawLocation === undefined ? undefined : location(rawLocation, pointerChild(path, 'location'));
  const permitted = actions(required(row, 'actions', path), pointerChild(path, 'actions'));
  return {
    tool: id,
    purpose: table.purpose,
    kind: table.kind,
    requirement: table.requirement,
    source: from,
    ...(version === undefined ? {} : { version }),
    ...(requiredVersion === undefined ? {} : { requiredVersion }),
    availability,
    ...(reason === undefined ? {} : { reason }),
    ...(lastCheckedAt === undefined ? {} : { lastCheckedAt }),
    ...(where === undefined ? {} : { location: where }),
    actions: permitted,
  };
}

function inventoryAt(value: unknown, path: string): ToolInventory {
  const inventory = object(value, path);
  rejectUnknown(inventory, ['schemaVersion', 'scan', 'lastCompletedScanAt', 'tools'], path);
  schemaVersion(inventory, path);
  const scan = oneOf(required(inventory, 'scan', path), pointerChild(path, 'scan'), SCAN_STATES);
  const lastCompletedScanAt = optionalTime(inventory, 'lastCompletedScanAt', path);
  const atTools = pointerChild(path, 'tools');
  const rows = array(required(inventory, 'tools', path), atTools);
  const seen: ToolId[] = [];
  const tools = rows.map((row, i) => observationAt(row, pointerIndex(atTools, i), seen));
  return {
    schemaVersion: 1,
    scan,
    ...(lastCompletedScanAt === undefined ? {} : { lastCompletedScanAt }),
    tools,
  };
}

// ---- The preferences snapshot -------------------------------------------------------------------------------------

function applicationAt(value: unknown, path: string): ApplicationPrefs {
  const application = object(value, path);
  rejectUnknown(application, ['appearance', 'startup'], path);
  const rawAppearance = get(application, 'appearance');
  let appearance: ApplicationPrefs['appearance'];
  if (rawAppearance !== undefined) {
    const at = pointerChild(path, 'appearance');
    const members = object(rawAppearance, at);
    rejectUnknown(members, ['theme', 'density', 'reducedMotion'], at);
    const theme = optionalOneOf(members, 'theme', at, THEMES);
    const density = optionalOneOf(members, 'density', at, DENSITIES);
    const reducedMotion = optionalOneOf(members, 'reducedMotion', at, REDUCED_MOTIONS);
    appearance = {
      ...(theme === undefined ? {} : { theme }),
      ...(density === undefined ? {} : { density }),
      ...(reducedMotion === undefined ? {} : { reducedMotion }),
    };
  }
  const rawStartup = get(application, 'startup');
  let startup: ApplicationPrefs['startup'];
  if (rawStartup !== undefined) {
    const at = pointerChild(path, 'startup');
    const members = object(rawStartup, at);
    rejectUnknown(members, ['open'], at);
    const open = optionalOneOf(members, 'open', at, STARTUP_OPENS);
    startup = open === undefined ? {} : { open };
  }
  return {
    ...(appearance === undefined ? {} : { appearance }),
    ...(startup === undefined ? {} : { startup }),
  };
}

/**
 * The device scope. Under `tools`, unknown tool ids are the unknown keys of that object, the smallest by code point
 * first, as `unknown-tool`; the known entries are then decoded in tool table order.
 */
function deviceAt(value: unknown, path: string): DevicePrefs {
  const device = object(value, path);
  rejectUnknown(device, ['tools'], path);
  const rawTools = get(device, 'tools');
  if (rawTools === undefined) return {};
  const at = pointerChild(path, 'tools');
  const entries = object(rawTools, at);
  rejectUnknown(entries, TOOL_IDS, at, 'unknown-tool');
  const tools: Partial<Record<ToolId, ToolPrefs>> = {};
  for (const id of TOOL_IDS) {
    const entry = get(entries, id);
    if (entry === undefined) continue;
    const atTool = pointerChild(at, id);
    const members = object(entry, atTool);
    rejectUnknown(members, ['customLocation'], atTool);
    const raw = get(members, 'customLocation');
    tools[id] = raw === undefined ? {} : { customLocation: location(raw, pointerChild(atTool, 'customLocation')) };
  }
  return { tools };
}

/** `{ id: non-empty string, visible: boolean }[]`, ids unique: a repeated id is `invalid-value` at the later `id`. */
function widgetsAt(value: unknown, path: string): Widget[] {
  const items = array(value, path);
  const widgets: Widget[] = [];
  items.forEach((item, i) => {
    const at = pointerIndex(path, i);
    const widget = object(item, at);
    rejectUnknown(widget, ['id', 'visible'], at);
    const atId = pointerChild(at, 'id');
    const id = nonEmptyString(required(widget, 'id', at), atId);
    if (widgets.some((w) => w.id === id)) invalid(atId);
    const visible = required(widget, 'visible', at);
    if (typeof visible !== 'boolean') invalid(pointerChild(at, 'visible'));
    widgets.push({ id, visible: visible });
  });
  return widgets;
}

function projectAt(value: unknown, path: string): ProjectPrefs {
  const project = object(value, path);
  rejectUnknown(project, ['projectId', 'provider', 'dashboard'], path);
  // Operator-stated rule U2: a required, non-empty string.
  const projectId = nonEmptyString(required(project, 'projectId', path), pointerChild(path, 'projectId'));
  const provider = optionalOneOf(project, 'provider', path, PROVIDERS);
  const rawDashboard = get(project, 'dashboard');
  let dashboard: DashboardPrefs | undefined;
  if (rawDashboard !== undefined) {
    const at = pointerChild(path, 'dashboard');
    const members = object(rawDashboard, at);
    rejectUnknown(members, ['widgets'], at);
    const raw = get(members, 'widgets');
    dashboard = raw === undefined ? {} : { widgets: widgetsAt(raw, pointerChild(at, 'widgets')) };
  }
  return {
    projectId,
    ...(provider === undefined ? {} : { provider }),
    ...(dashboard === undefined ? {} : { dashboard }),
  };
}

function snapshotAt(value: unknown, path: string): PreferencesSnapshot {
  const snapshot = object(value, path);
  rejectUnknown(snapshot, ['schemaVersion', 'application', 'device', 'project'], path);
  schemaVersion(snapshot, path);
  const rawApplication = get(snapshot, 'application');
  const application = rawApplication === undefined ? undefined : applicationAt(rawApplication, pointerChild(path, 'application'));
  const rawDevice = get(snapshot, 'device');
  const device = rawDevice === undefined ? undefined : deviceAt(rawDevice, pointerChild(path, 'device'));
  const rawProject = get(snapshot, 'project');
  const project = rawProject === undefined ? undefined : projectAt(rawProject, pointerChild(path, 'project'));
  return {
    schemaVersion: 1,
    ...(application === undefined ? {} : { application }),
    ...(device === undefined ? {} : { device }),
    ...(project === undefined ? {} : { project }),
  };
}

// ---- The preferences patch ----------------------------------------------------------------------------------------

interface CheckedPatch {
  readonly scope: Scope;
  readonly projectId: string | undefined;
  readonly set: Record<string, FieldValue>;
  readonly reset: string[];
}

/** The decoded value of a known field (the `invalid-value` step). */
function fieldValue(path: string, value: unknown, at: string): FieldValue {
  if (locationFieldTool(path) !== undefined) return location(value, at);
  switch (path) {
    case 'appearance.theme':
      return oneOf(value, at, THEMES);
    case 'appearance.density':
      return oneOf(value, at, DENSITIES);
    case 'appearance.reducedMotion':
      return oneOf(value, at, REDUCED_MOTIONS);
    case 'startup.open':
      return oneOf(value, at, STARTUP_OPENS);
    case 'provider':
      return oneOf(value, at, PROVIDERS);
    case 'dashboard.widgets':
      return widgetsAt(value, at);
    default:
      return invalid(at);
  }
}

/** True when `path` names a field: a fixed path, or the location field of a tool in the tool table. */
function isField(path: string): boolean {
  const locationTool = locationFieldTool(path);
  if (locationTool !== undefined) return (TOOL_IDS as readonly string[]).includes(locationTool);
  return fieldOwner(path) !== undefined;
}

/**
 * The FR-024 step order across the whole patch: every `malformed-patch` check, then `invalid-scope`,
 * `unknown-tool`, `unknown-field` and `invalid-value`. Within a step, `set` entries in code-point order of their
 * keys, then `reset` entries in input order. `detail` forbids `projectId` (the apply entry point fills it).
 */
function checkPatch(value: unknown, path: string, detail: boolean): CheckedPatch {
  // Step 1: malformed-patch.
  const patch = object(value, path, 'malformed-patch');
  const allowed = detail ? ['schemaVersion', 'scope', 'set', 'reset'] : ['schemaVersion', 'scope', 'projectId', 'set', 'reset'];
  rejectUnknown(patch, allowed, path, 'malformed-patch');
  const version = get(patch, 'schemaVersion');
  if (version === undefined) fail('malformed-patch', path);
  if (!schemaVersionIsOne(version)) fail('malformed-patch', pointerChild(path, 'schemaVersion'));
  const scopeName = get(patch, 'scope');
  if (scopeName === undefined) fail('malformed-patch', path);
  if (typeof scopeName !== 'string') fail('malformed-patch', pointerChild(path, 'scope'));
  const atSet = pointerChild(path, 'set');
  const rawSet = get(patch, 'set');
  const set = rawSet === undefined ? {} : object(rawSet, atSet, 'malformed-patch');
  const atReset = pointerChild(path, 'reset');
  const rawReset = get(patch, 'reset');
  const reset: string[] = [];
  if (rawReset !== undefined) {
    array(rawReset, atReset, 'malformed-patch').forEach((entry, i) => {
      if (typeof entry !== 'string') fail('malformed-patch', pointerIndex(atReset, i));
      reset.push(entry);
    });
  }
  const both = reset.findIndex((entry) => Object.hasOwn(set, entry));
  if (both >= 0) fail('malformed-patch', pointerIndex(atReset, both));
  const setKeys = Object.keys(set).sort(compareCodePoints);
  if (setKeys.length === 0 && reset.length === 0) fail('malformed-patch', path);

  /** The pointer of the first entry (`set` keys in code-point order, then `reset` in order) that `matches`. */
  const firstEntry = (matches: (entry: string) => boolean): string | undefined => {
    const key = setKeys.find(matches);
    if (key !== undefined) return pointerChild(atSet, key);
    const i = reset.findIndex(matches);
    return i >= 0 ? pointerIndex(atReset, i) : undefined;
  };

  // Step 2: invalid-scope.
  if (!(SCOPES as readonly string[]).includes(scopeName)) fail('invalid-scope', pointerChild(path, 'scope'));
  const scope = scopeName as Scope;
  let projectId: string | undefined;
  if (!detail) {
    const rawId = get(patch, 'projectId');
    const atId = pointerChild(path, 'projectId');
    if (scope === 'project') {
      if (rawId === undefined) fail('invalid-scope', path);
      if (typeof rawId !== 'string' || rawId === '') fail('invalid-scope', atId);
      projectId = rawId;
    } else if (rawId !== undefined) {
      fail('invalid-scope', atId);
    }
  }
  const foreign = firstEntry((entry) => {
    const owner = fieldOwner(entry);
    return owner !== undefined && owner !== scope;
  });
  if (foreign !== undefined) fail('invalid-scope', foreign);

  // Step 3: unknown-tool (a location field of a tool outside the tool table).
  const unknownTool = firstEntry((entry) => {
    const locationTool = locationFieldTool(entry);
    return locationTool !== undefined && !(TOOL_IDS as readonly string[]).includes(locationTool);
  });
  if (unknownTool !== undefined) fail('unknown-tool', unknownTool);

  // Step 4: unknown-field.
  const unknownField = firstEntry((entry) => fieldOwner(entry) === undefined);
  if (unknownField !== undefined) fail('unknown-field', unknownField);

  // Step 5: invalid-value. Every entry now names a known field of the patch's scope.
  const values: Record<string, FieldValue> = {};
  for (const key of setKeys) {
    const at = pointerChild(atSet, key);
    if (!isField(key)) invalid(at);
    values[key] = fieldValue(key, set[key], at);
  }
  const resetFields: string[] = [];
  reset.forEach((entry, i) => {
    const at = pointerIndex(atReset, i);
    if (!isField(entry) || resetFields.includes(entry)) invalid(at);
    resetFields.push(entry);
  });
  return { scope, projectId, set: values, reset: resetFields };
}

function patchDetailAt(value: unknown, path: string): PatchDetail {
  const checked = checkPatch(value, path, true);
  return { schemaVersion: 1, scope: checked.scope, set: checked.set, reset: checked.reset };
}

// ---- The envelope, host requests and intents ----------------------------------------------------------------------

function envelopeAt(value: unknown): RequestEnvelope {
  const root = '';
  const envelope = object(value, root);
  rejectUnknown(envelope, ['requestId', 'projectId'], root);
  const requestId = nonEmptyString(required(envelope, 'requestId', root), pointerChild(root, 'requestId'));
  const rawProject = get(envelope, 'projectId');
  return rawProject === undefined ? { requestId } : { requestId, projectId: nonEmptyString(rawProject, pointerChild(root, 'projectId')) };
}

/** The `candidate` tagged union: the discriminator `kind` first, then that variant's keys. */
function candidate(value: unknown, path: string): Candidate {
  const union = object(value, path);
  const kind = required(union, 'kind', path);
  if (kind === 'automatic') {
    rejectUnknown(union, ['kind'], path);
    return { kind: 'automatic' };
  }
  if (kind === 'custom') {
    rejectUnknown(union, ['kind', 'location'], path);
    return { kind: 'custom', location: location(required(union, 'location', path), pointerChild(path, 'location')) };
  }
  return invalid(pointerChild(path, 'kind'));
}

/** `tool` then `candidate`, after the caller has checked the object's keys. */
function testToolFields(value: JsonObject, path: string): TestToolRequest {
  const id = tool(required(value, 'tool', path), pointerChild(path, 'tool'));
  return { tool: id, candidate: candidate(required(value, 'candidate', path), pointerChild(path, 'candidate')) };
}

/** An intent detail object: its keys checked against `allowed`, then its `schemaVersion`. */
function intentDetail(value: unknown, allowed: readonly string[]): JsonObject {
  const root = '';
  const detail = object(value, root);
  rejectUnknown(detail, allowed, root);
  schemaVersion(detail, root);
  return detail;
}

function intentPayloadAt(name: IntentName, value: unknown): IntentPayload {
  const root = '';
  switch (name) {
    case 'studio-settings-patch':
      return { intent: name, detail: patchDetailAt(value, root) };
    case 'studio-tool-test':
      return { intent: name, detail: testToolFields(intentDetail(value, ['schemaVersion', 'tool', 'candidate']), root) };
    case 'studio-tool-browse': {
      const detail = intentDetail(value, ['schemaVersion', 'tool']);
      return { intent: name, detail: { tool: tool(required(detail, 'tool', root), pointerChild(root, 'tool')) } };
    }
    case 'studio-tools-rescan':
      intentDetail(value, ['schemaVersion']);
      return { intent: name };
    case 'studio-open-setup-guidance':
    case 'studio-open-diagnostics': {
      const id = optionalTool(intentDetail(value, ['schemaVersion', 'tool']), 'tool', root);
      return id === undefined ? { intent: name } : { intent: name, tool: id };
    }
  }
}

// ---- Settings results ---------------------------------------------------------------------------------------------

function resultValue(entryPoint: EntryPoint, value: unknown, path: string): ResultValue {
  switch (entryPoint) {
    case 'readPreferences':
      return snapshotAt(value, path);
    case 'readToolInventory':
    case 'rescanTools':
      return inventoryAt(value, path);
    case 'testTool':
      return observationAt(value, path);
    case 'browseExecutable': {
      const browse = object(value, path);
      rejectUnknown(browse, ['location'], path);
      const found: BrowseValue = { location: location(required(browse, 'location', path), pointerChild(path, 'location')) };
      return found;
    }
    case 'applyPreferencesPatch':
      // Apply has no value; a value there is rejected before this point.
      return invalid(path);
  }
}

/** The `outcome` tagged union: the discriminator `ok` first, then that variant's keys. */
function outcomeAt(entryPoint: EntryPoint, value: unknown, path: string): Outcome<ResultValue> {
  const union = object(value, path);
  const ok = required(union, 'ok', path);
  if (ok === true) {
    rejectUnknown(union, ['ok', 'value'], path);
    const atValue = pointerChild(path, 'value');
    const raw = get(union, 'value');
    if (entryPoint === 'applyPreferencesPatch') return raw === undefined ? { ok: true } : invalid(atValue);
    if (raw === undefined) return invalid(path);
    return { ok: true, value: resultValue(entryPoint, raw, atValue) };
  }
  if (ok === false) {
    rejectUnknown(union, ['ok', 'code'], path);
    const code = oneOf(required(union, 'code', path), pointerChild(path, 'code'), FAILURE_CODES);
    return { ok: false, code };
  }
  return invalid(pointerChild(path, 'ok'));
}

function settingsResultAt(entryPoint: EntryPoint, value: unknown): SettingsResult<ResultValue> {
  const root = '';
  const result = object(value, root);
  rejectUnknown(result, ['schemaVersion', 'requestId', 'projectId', 'outcome'], root);
  schemaVersion(result, root);
  const requestId = string(required(result, 'requestId', root), pointerChild(root, 'requestId'));
  const projectId = optionalString(result, 'projectId', root);
  const outcome = outcomeAt(entryPoint, required(result, 'outcome', root), pointerChild(root, 'outcome'));
  return projectId === undefined
    ? { schemaVersion: 1, requestId, outcome }
    : { schemaVersion: 1, requestId, projectId, outcome };
}

// ---- Public decoders ----------------------------------------------------------------------------------------------

/** Decodes a capability document: unknown names are dropped, an unknown key is `unknown-field`. */
export function decodeCapabilities(value: unknown): DecodeResult<CapabilityDocument> {
  return run(() => capabilitiesAt(value));
}

/** Decodes a tool observation. */
export function decodeObservation(value: unknown): DecodeResult<ToolObservation> {
  return run(() => observationAt(value, ''));
}

/** Decodes a tool inventory. */
export function decodeInventory(value: unknown): DecodeResult<ToolInventory> {
  return run(() => inventoryAt(value, ''));
}

/** Decodes a preferences snapshot. */
export function decodeSnapshot(value: unknown): DecodeResult<PreferencesSnapshot> {
  return run(() => snapshotAt(value, ''));
}

/** Validates a preferences patch with the FR-024 step order. */
export function validatePatch(value: unknown): DecodeResult<PreferencesPatch> {
  return run(() => {
    const checked = checkPatch(value, '', false);
    const patch: PreferencesPatch =
      checked.projectId === undefined
        ? { schemaVersion: 1, scope: checked.scope, set: checked.set, reset: checked.reset }
        : { schemaVersion: 1, scope: checked.scope, projectId: checked.projectId, set: checked.set, reset: checked.reset };
    return patch;
  });
}

/** Decodes a patch detail: a patch without `projectId` (`projectId` present is `malformed-patch`). */
export function decodePatchDetail(value: unknown): DecodeResult<PatchDetail> {
  return run(() => patchDetailAt(value, ''));
}

/** Decodes a request envelope. */
export function decodeEnvelope(value: unknown): DecodeResult<RequestEnvelope> {
  return run(() => envelopeAt(value));
}

/** Decodes a `testTool` host request. */
export function decodeTestToolRequest(value: unknown): DecodeResult<TestToolRequest> {
  return run(() => {
    const request = object(value, '');
    rejectUnknown(request, ['tool', 'candidate'], '');
    return testToolFields(request, '');
  });
}

/** Decodes a `browseExecutable` host request. */
export function decodeBrowseRequest(value: unknown): DecodeResult<BrowseRequest> {
  return run(() => {
    const request = object(value, '');
    rejectUnknown(request, ['tool'], '');
    return { tool: tool(required(request, 'tool', ''), '/tool') };
  });
}

/** Decodes the detail of intent `name`. Each detail starts with `schemaVersion: 1`; the patch detail uses the patch codes. */
export function decodeIntentPayload(name: IntentName, value: unknown): DecodeResult<IntentPayload> {
  return run(() => intentPayloadAt(name, value));
}

/**
 * Decodes `value` as a SettingsResult of the entry point's value type, the `value` presence rule (absent exactly for
 * apply) and the browse location rule included.
 */
export function decodeSettingsResult(entryPoint: EntryPoint, value: unknown): DecodeResult<SettingsResult<ResultValue>> {
  return run(() => settingsResultAt(entryPoint, value));
}
