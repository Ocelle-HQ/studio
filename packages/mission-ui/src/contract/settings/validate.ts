/**
 * The result validator (plan D7, contract § SettingsResult), the same rules as `studio_core::settings::validate`.
 * `validateResult` decodes a host answer as the entry point's SettingsResult and checks the echo, the codes the host
 * may send, the snapshot project rules, the test-tool identity and the `tools.edit-path` location rule. It returns the
 * host's outcome or `malformed-answer`, which is a validator outcome, not a decode code. Pure: no I/O.
 */
import type { EntryPoint, FailureCode } from './constants.js';
import { decodeSettingsResult } from './decode.js';
import type {
  BrowseRequest,
  CapabilitySet,
  Outcome,
  PreferencesSnapshot,
  RequestEnvelope,
  ResultValue,
  TestToolRequest,
  ToolInventory,
  ToolObservation,
} from './types.js';

const MALFORMED: Outcome<ResultValue> = { ok: false, code: 'malformed-answer' };

/**
 * True when a host may answer `code` from this entry point: `host-failed` and `not-permitted` everywhere,
 * `cancelled` from browse only, the FR-024 codes from apply only. The shell's own codes never.
 */
export function hostMayAnswer(entryPoint: EntryPoint, code: FailureCode): boolean {
  switch (code) {
    case 'host-failed':
    case 'not-permitted':
      return true;
    case 'cancelled':
      return entryPoint === 'browseExecutable';
    case 'malformed-patch':
    case 'invalid-scope':
    case 'unknown-tool':
    case 'unknown-field':
    case 'invalid-value':
      return entryPoint === 'applyPreferencesPatch';
    case 'capability-missing':
    case 'not-available':
    case 'malformed-answer':
    case 'stale':
      return false;
  }
}

/** A TestToolRequest has a `candidate`; a BrowseRequest does not. */
const isTestToolRequest = (request: TestToolRequest | BrowseRequest | undefined): request is TestToolRequest =>
  request !== undefined && 'candidate' in request;

/** The snapshot rules: `project` matches the echoed binding, and no `device` without `tools.edit-path` (FR-030). */
function snapshotAccepted(snapshot: PreferencesSnapshot, issued: RequestEnvelope, editPath: boolean): boolean {
  const { project } = snapshot;
  const bound = issued.projectId;
  // `project` under a binding of none, or no `project` under a project binding, is malformed.
  const projectMatches = project === undefined ? bound === undefined : bound !== undefined && project.projectId === bound;
  return projectMatches && (editPath || snapshot.device === undefined);
}

/**
 * Validates a host answer: the host's outcome, or `malformed-answer`. `request` is the TestToolRequest or
 * BrowseRequest for those entry points and absent otherwise; a testTool success with no TestToolRequest is
 * `malformed-answer`, because the identity rule cannot hold.
 */
export function validateResult(
  entryPoint: EntryPoint,
  capabilities: CapabilitySet,
  issued: RequestEnvelope,
  request: TestToolRequest | BrowseRequest | undefined,
  answer: unknown,
): Outcome<ResultValue> {
  const decoded = decodeSettingsResult(entryPoint, answer);
  if (!decoded.ok) return MALFORMED;
  const result = decoded.value;
  if (result.requestId !== issued.requestId || result.projectId !== issued.projectId) return MALFORMED;
  const editPath = capabilities.has('tools.edit-path');
  const { outcome } = result;
  let accepted: boolean;
  if (!outcome.ok) {
    accepted = hostMayAnswer(entryPoint, outcome.code);
  } else if (outcome.value === undefined) {
    accepted = entryPoint === 'applyPreferencesPatch';
  } else {
    switch (entryPoint) {
      case 'readPreferences':
        accepted = snapshotAccepted(outcome.value as PreferencesSnapshot, issued, editPath);
        break;
      case 'readToolInventory':
      case 'rescanTools':
        accepted = editPath || (outcome.value as ToolInventory).tools.every((row) => row.location === undefined);
        break;
      case 'testTool': {
        const observation = outcome.value as ToolObservation;
        const sameTool = isTestToolRequest(request) && request.tool === observation.tool;
        accepted = sameTool && (editPath || observation.location === undefined);
        break;
      }
      case 'browseExecutable':
        accepted = true;
        break;
      case 'applyPreferencesPatch':
        accepted = false;
        break;
    }
  }
  return accepted ? outcome : MALFORMED;
}
