/** The canonical form (contract § Canonical form). Scaffold: no behaviour yet. */
import type { EntryPoint } from './constants.js';
import type {
  BrowseRequest,
  BrowseValue,
  CapabilityDocument,
  IntentPayload,
  JsonValue,
  PatchDetail,
  PreferencesPatch,
  PreferencesSnapshot,
  RequestEnvelope,
  ResultValue,
  TestToolRequest,
  ToolInventory,
  ToolObservation,
} from './types.js';

function notImplemented(...args: unknown[]): never {
  throw new Error(`not implemented (${String(args.length)} arguments)`);
}

export function compareCodePoints(a: string, b: string): number {
  return notImplemented(a, b);
}
export function canonicalString(value: JsonValue): string {
  return notImplemented(value);
}
export function canonicalCapabilityDocument(document: CapabilityDocument): JsonValue {
  return notImplemented(document);
}
export function canonicalObservation(observation: ToolObservation): JsonValue {
  return notImplemented(observation);
}
export function canonicalInventory(inventory: ToolInventory): JsonValue {
  return notImplemented(inventory);
}
export function canonicalSnapshot(snapshot: PreferencesSnapshot): JsonValue {
  return notImplemented(snapshot);
}
export function canonicalPatch(patch: PreferencesPatch | PatchDetail): JsonValue {
  return notImplemented(patch);
}
export function canonicalEnvelope(envelope: RequestEnvelope): JsonValue {
  return notImplemented(envelope);
}
export function canonicalTestToolRequest(request: TestToolRequest): JsonValue {
  return notImplemented(request);
}
export function canonicalBrowseRequest(request: BrowseRequest): JsonValue {
  return notImplemented(request);
}
export function canonicalBrowseValue(value: BrowseValue): JsonValue {
  return notImplemented(value);
}
export function canonicalIntentPayload(payload: IntentPayload): JsonValue {
  return notImplemented(payload);
}
export function canonicalResultValue(entryPoint: EntryPoint, value: ResultValue): JsonValue {
  return notImplemented(entryPoint, value);
}
