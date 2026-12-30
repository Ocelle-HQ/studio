/** The settings decoders (contract § Decode order and errors). Scaffold: no behaviour yet. */
import type { EntryPoint, IntentName } from './constants.js';
import type {
  BrowseRequest,
  CapabilityDocument,
  DecodeResult,
  IntentPayload,
  PatchDetail,
  PreferencesPatch,
  PreferencesSnapshot,
  RequestEnvelope,
  ResultValue,
  SettingsResult,
  TestToolRequest,
  ToolInventory,
  ToolObservation,
} from './types.js';

function notImplemented(...args: unknown[]): never {
  throw new Error(`not implemented (${String(args.length)} arguments)`);
}

export function pointerChild(parent: string, token: string): string {
  return notImplemented(parent, token);
}
export function schemaVersionIsOne(value: unknown): boolean {
  return notImplemented(value);
}
export function isUtcTime(text: string): boolean {
  return notImplemented(text);
}
export function decodeCapabilities(value: unknown): DecodeResult<CapabilityDocument> {
  return notImplemented(value);
}
export function decodeObservation(value: unknown): DecodeResult<ToolObservation> {
  return notImplemented(value);
}
export function decodeInventory(value: unknown): DecodeResult<ToolInventory> {
  return notImplemented(value);
}
export function decodeSnapshot(value: unknown): DecodeResult<PreferencesSnapshot> {
  return notImplemented(value);
}
export function validatePatch(value: unknown): DecodeResult<PreferencesPatch> {
  return notImplemented(value);
}
export function decodePatchDetail(value: unknown): DecodeResult<PatchDetail> {
  return notImplemented(value);
}
export function decodeEnvelope(value: unknown): DecodeResult<RequestEnvelope> {
  return notImplemented(value);
}
export function decodeTestToolRequest(value: unknown): DecodeResult<TestToolRequest> {
  return notImplemented(value);
}
export function decodeBrowseRequest(value: unknown): DecodeResult<BrowseRequest> {
  return notImplemented(value);
}
export function decodeIntentPayload(name: IntentName, value: unknown): DecodeResult<IntentPayload> {
  return notImplemented(name, value);
}
export function decodeSettingsResult(entryPoint: EntryPoint, value: unknown): DecodeResult<SettingsResult<ResultValue>> {
  return notImplemented(entryPoint, value);
}
