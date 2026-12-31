/**
 * The canonical form (contract § Canonical form): compact JSON, object keys sorted by Unicode code point, optional
 * members omitted when absent, empty all-optional objects omitted, `schemaVersion` written as `1`. Two runtimes agree
 * on a value when their canonical strings are byte-equal. Pure: no I/O.
 */
import { TOOL_TABLE } from './constants.js';
import type { EntryPoint } from './constants.js';
import type {
  BrowseRequest,
  BrowseValue,
  Candidate,
  CapabilityDocument,
  IntentPayload,
  JsonValue,
  PatchDetail,
  PreferencesPatch,
  PreferencesSnapshot,
  RequestEnvelope,
  ResultValue,
  Source,
  TestToolRequest,
  ToolInventory,
  ToolObservation,
  Widget,
} from './types.js';

type JsonObject = { [key: string]: JsonValue };

/**
 * Compares two strings by Unicode code point (contract § Decode order and errors, step 3). The default `sort()` and
 * `<` compare UTF-16 code units, which put a key above U+FFFF before one in U+E000 to U+FFFF; this does not.
 */
export function compareCodePoints(a: string, b: string): number {
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const x = a.codePointAt(i) ?? 0;
    const y = b.codePointAt(j) ?? 0;
    if (x !== y) return x - y;
    i += x > 0xffff ? 2 : 1;
    j += y > 0xffff ? 2 : 1;
  }
  return a.length - i - (b.length - j);
}

/**
 * Writes `value` as compact JSON with object keys sorted by code point. Strings are escaped as `serde_json` escapes
 * them, which for a string without a lone surrogate is exactly `JSON.stringify`: `\"`, `\\`, the short escapes
 * `\b \t \n \f \r`, `\u00XX` (lower-case hex) for every other code point below U+0020, and every other character as
 * itself. Numbers use the JavaScript layout (`1.0` is `1`), as the Rust writer does.
 */
export function canonicalString(value: JsonValue): string {
  if (value === null) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') return Number.isFinite(value) ? JSON.stringify(value) : 'null';
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item: JsonValue) => canonicalString(item)).join(',')}]`;
  const object = value as JsonObject;
  const members = Object.keys(object)
    .sort(compareCodePoints)
    .map((key) => `${JSON.stringify(key)}:${canonicalString(object[key] ?? null)}`);
  return `{${members.join(',')}}`;
}

/** Builds a canonical object from `[key, value]` pairs, dropping absent (`undefined`) members. */
function build(entries: readonly (readonly [string, JsonValue | undefined])[]): JsonObject {
  const object: JsonObject = {};
  for (const [key, value] of entries) {
    if (value !== undefined) object[key] = value;
  }
  return object;
}

/** The object, or `undefined` when it has no member (an all-optional object that is empty is omitted). */
function nonEmpty(object: JsonObject): JsonObject | undefined {
  return Object.keys(object).length === 0 ? undefined : object;
}

export function canonicalCapabilityDocument(document: CapabilityDocument): JsonValue {
  const names = [...document.capabilities].sort(compareCodePoints);
  return build([
    ['schemaVersion', 1],
    ['capabilities', names],
    ['hostLabel', document.hostLabel],
  ]);
}

function canonicalSource(source: Source): JsonValue {
  return source.kind === 'automatic' ? build([['kind', 'automatic'], ['via', source.via]]) : build([['kind', 'custom']]);
}

export function canonicalObservation(observation: ToolObservation): JsonValue {
  const row = TOOL_TABLE[observation.tool];
  return build([
    ['tool', observation.tool],
    ['purpose', row.purpose],
    ['kind', row.kind],
    ['requirement', row.requirement],
    ['source', canonicalSource(observation.source)],
    ['version', observation.version],
    ['requiredVersion', observation.requiredVersion],
    ['availability', observation.availability],
    ['reason', observation.reason],
    ['lastCheckedAt', observation.lastCheckedAt],
    ['location', observation.location],
    ['actions', [...observation.actions]],
  ]);
}

export function canonicalInventory(inventory: ToolInventory): JsonValue {
  return build([
    ['schemaVersion', 1],
    ['scan', inventory.scan],
    ['lastCompletedScanAt', inventory.lastCompletedScanAt],
    ['tools', inventory.tools.map(canonicalObservation)],
  ]);
}

function canonicalWidgets(widgets: readonly Widget[]): JsonValue {
  return widgets.map((w) => build([['id', w.id], ['visible', w.visible]]));
}

export function canonicalSnapshot(snapshot: PreferencesSnapshot): JsonValue {
  const { application, device, project } = snapshot;
  const appearance = application?.appearance;
  const startup = application?.startup;
  const applicationValue =
    application === undefined
      ? undefined
      : nonEmpty(
          build([
            [
              'appearance',
              appearance === undefined
                ? undefined
                : nonEmpty(build([['theme', appearance.theme], ['density', appearance.density], ['reducedMotion', appearance.reducedMotion]])),
            ],
            ['startup', startup === undefined ? undefined : nonEmpty(build([['open', startup.open]]))],
          ]),
        );
  const tools = device?.tools;
  const toolsValue =
    tools === undefined
      ? undefined
      : nonEmpty(
          build(
            Object.entries(tools).map(([tool, prefs]) => [
              tool,
              prefs === undefined ? undefined : nonEmpty(build([['customLocation', prefs.customLocation]])),
            ]),
          ),
        );
  const deviceValue = device === undefined ? undefined : nonEmpty(build([['tools', toolsValue]]));
  const widgets = project?.dashboard?.widgets;
  const projectValue =
    project === undefined
      ? undefined
      : build([
          ['projectId', project.projectId],
          ['provider', project.provider],
          [
            'dashboard',
            project.dashboard === undefined ? undefined : nonEmpty(build([['widgets', widgets === undefined ? undefined : canonicalWidgets(widgets)]])),
          ],
        ]);
  return build([
    ['schemaVersion', 1],
    ['application', applicationValue],
    ['device', deviceValue],
    ['project', projectValue],
  ]);
}

/** A patch or patch detail: always both `set` (keys in code-point order) and `reset` (input order). */
export function canonicalPatch(patch: PreferencesPatch | PatchDetail): JsonValue {
  const set: JsonObject = {};
  for (const key of Object.keys(patch.set).sort(compareCodePoints)) {
    const value = patch.set[key];
    if (value === undefined) continue;
    set[key] = typeof value === 'string' ? value : canonicalWidgets(value);
  }
  return build([
    ['schemaVersion', 1],
    ['scope', patch.scope],
    ['projectId', 'projectId' in patch ? patch.projectId : undefined],
    ['set', set],
    ['reset', [...patch.reset]],
  ]);
}

export function canonicalEnvelope(envelope: RequestEnvelope): JsonValue {
  return build([
    ['requestId', envelope.requestId],
    ['projectId', envelope.projectId],
  ]);
}

function canonicalCandidate(candidate: Candidate): JsonValue {
  return candidate.kind === 'custom' ? build([['kind', 'custom'], ['location', candidate.location]]) : build([['kind', 'automatic']]);
}

export function canonicalTestToolRequest(request: TestToolRequest): JsonValue {
  return build([
    ['tool', request.tool],
    ['candidate', canonicalCandidate(request.candidate)],
  ]);
}

export function canonicalBrowseRequest(request: BrowseRequest): JsonValue {
  return build([['tool', request.tool]]);
}

export function canonicalBrowseValue(value: BrowseValue): JsonValue {
  return build([['location', value.location]]);
}

/** An intent detail: the patch detail as a patch; every other detail with `schemaVersion` first. */
export function canonicalIntentPayload(payload: IntentPayload): JsonValue {
  switch (payload.intent) {
    case 'studio-settings-patch':
      return canonicalPatch(payload.detail);
    case 'studio-tool-test':
      return build([
        ['schemaVersion', 1],
        ['tool', payload.detail.tool],
        ['candidate', canonicalCandidate(payload.detail.candidate)],
      ]);
    case 'studio-tool-browse':
      return build([['schemaVersion', 1], ['tool', payload.detail.tool]]);
    case 'studio-tools-rescan':
      return build([['schemaVersion', 1]]);
    case 'studio-open-setup-guidance':
    case 'studio-open-diagnostics':
      return build([['schemaVersion', 1], ['tool', payload.tool]]);
  }
}

/** The canonical value of a result's success value, by entry point. */
export function canonicalResultValue(entryPoint: EntryPoint, value: ResultValue): JsonValue {
  switch (entryPoint) {
    case 'readPreferences':
      return canonicalSnapshot(value as PreferencesSnapshot);
    case 'readToolInventory':
    case 'rescanTools':
      return canonicalInventory(value as ToolInventory);
    case 'testTool':
      return canonicalObservation(value as ToolObservation);
    case 'browseExecutable':
      return canonicalBrowseValue(value as BrowseValue);
    case 'applyPreferencesPatch':
      return null;
  }
}
