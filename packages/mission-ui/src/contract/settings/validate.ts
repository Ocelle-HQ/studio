/** The result validator (plan D7, contract § SettingsResult). Scaffold: no behaviour yet. */
import type { EntryPoint, FailureCode } from './constants.js';
import type { BrowseRequest, CapabilitySet, Outcome, RequestEnvelope, ResultValue, TestToolRequest } from './types.js';

function notImplemented(...args: unknown[]): never {
  throw new Error(`not implemented (${String(args.length)} arguments)`);
}

export function hostMayAnswer(entryPoint: EntryPoint, code: FailureCode): boolean {
  return notImplemented(entryPoint, code);
}
export function validateResult(
  entryPoint: EntryPoint,
  capabilities: CapabilitySet,
  issued: RequestEnvelope,
  request: TestToolRequest | BrowseRequest | undefined,
  answer: unknown,
): Outcome<ResultValue> {
  return notImplemented(entryPoint, capabilities, issued, request, answer);
}
