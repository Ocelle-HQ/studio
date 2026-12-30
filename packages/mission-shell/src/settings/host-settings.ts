// The guarded settings entry points (contracts/studio/settings/README.md § Entry points and failures; mission 030 plan
// D8, D12; FR-010, FR-028 to FR-030). The only callers of the seven settings members of ShellHost. They follow the
// wrapper pattern of ../core/host.ts: each guards only the host call itself (a synchronous throw, or the rejection of
// the promise the member returned), logs nothing, and has no module state; the host and the resolved capabilities are
// explicit arguments. Every host answer goes through the result validator of mission-ui (plan D7).
//
// This folder is outside the layering-restricted core, controller and intents folders, so it may import the mission-ui
// runtime, always through the side-effect-free deep path. Every settings literal (capability names, failure codes,
// entry point names, the scope) comes from mission-ui's constants (plan § Constraints): each tuple below is taken apart
// in the contract table's order, and the destructured names carry the literal types of constants.ts.
import {
  CAPABILITIES,
  ENTRY_POINTS,
  FAILURE_CODES,
  SCHEMA_VERSION,
  SCOPES,
  decodeCapabilities,
  decodePatchDetail,
  emptyCapabilitySet,
  locationFieldTool,
  validatePatch,
  validateResult,
} from '@moes-media/mission-ui/src/contract/settings/index';
import type {
  BrowseRequest,
  BrowseValue,
  Capability,
  CapabilitySet,
  EntryPoint,
  FailureCode,
  Outcome,
  PatchDetail,
  PreferencesPatch,
  PreferencesSnapshot,
  RequestEnvelope,
  SettingsResult,
  TestToolRequest,
  ToolInventory,
  ToolObservation,
} from '@moes-media/mission-ui/src/contract/settings/index';
import type { ShellHost } from '../core/host';

// The contract tables, in order (constants.ts keeps each table's order; host-settings.test.ts pins every pairing).
const [SETTINGS_READ, SETTINGS_WRITE, TOOLS_OBSERVE, TOOLS_SCAN, TOOLS_TEST, TOOLS_BROWSE, TOOLS_EDIT_PATH] = CAPABILITIES;
const [CAPABILITY_MISSING, NOT_AVAILABLE, HOST_FAILED] = FAILURE_CODES;
const [READ_PREFERENCES, APPLY_PREFERENCES_PATCH, READ_TOOL_INVENTORY, RESCAN_TOOLS, TEST_TOOL, BROWSE_EXECUTABLE] = ENTRY_POINTS;
const [, , PROJECT_SCOPE] = SCOPES;

/** The result the entry point answers: the issued envelope and `outcome`. */
function answer<T>(envelope: RequestEnvelope, outcome: Outcome<T>): SettingsResult<T> {
  return envelope.projectId === undefined
    ? { schemaVersion: SCHEMA_VERSION, requestId: envelope.requestId, outcome }
    : { schemaVersion: SCHEMA_VERSION, requestId: envelope.requestId, projectId: envelope.projectId, outcome };
}

const failure = <T>(envelope: RequestEnvelope, code: FailureCode): SettingsResult<T> => answer<T>(envelope, { ok: false, code });

/** Steps 1 and 2: the capability, then the member. Undefined when both hold. */
function precheck<T>(capabilities: CapabilitySet, capability: Capability, present: boolean, envelope: RequestEnvelope): SettingsResult<T> | undefined {
  if (!capabilities.has(capability)) return failure<T>(envelope, CAPABILITY_MISSING);
  if (!present) return failure<T>(envelope, NOT_AVAILABLE);
  return undefined;
}

/**
 * Steps 5 to 7: call the host (a throw or a rejection is `host-failed`), then validate its answer. Only the call is
 * guarded; the validator runs outside the catch, so a shell bug still surfaces.
 */
async function callAndValidate<T>(
  entryPoint: EntryPoint,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
  request: TestToolRequest | BrowseRequest | undefined,
  call: () => unknown,
): Promise<SettingsResult<T>> {
  let hostAnswer: unknown;
  try {
    hostAnswer = await call();
  } catch {
    return failure<T>(envelope, HOST_FAILED);
  }
  // The validator decodes the answer as the entry point's SettingsResult<T>, so its outcome holds a T.
  return answer(envelope, validateResult(entryPoint, capabilities, envelope, request, hostAnswer) as Outcome<T>);
}

/**
 * `host.capabilities()` decoded to the capability set (names only; the document's label is not part of it, FR-009).
 * Absent, throwing, rejecting or answering something that does not decode is the empty set (FR-010).
 */
export async function safeCapabilities(host: ShellHost): Promise<CapabilitySet> {
  let document: unknown;
  try {
    document = await host.capabilities?.();
  } catch {
    return emptyCapabilitySet();
  }
  const decoded = decodeCapabilities(document);
  return decoded.ok ? decoded.value.capabilities : emptyCapabilitySet();
}

/** `host.readPreferences(envelope)`, behind `settings.read`; the success value is the snapshot. */
export async function safeReadPreferences(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
): Promise<SettingsResult<PreferencesSnapshot>> {
  const refused = precheck<PreferencesSnapshot>(capabilities, SETTINGS_READ, host.readPreferences !== undefined, envelope);
  if (refused !== undefined) return refused;
  return callAndValidate(READ_PREFERENCES, capabilities, envelope, undefined, () => host.readPreferences?.(envelope));
}

/** True when the patch sets or resets a `tools.<tool id>.customLocation` field. */
function touchesLocation(patch: PreferencesPatch): boolean {
  return [...Object.keys(patch.set), ...patch.reset].some((path) => locationFieldTool(path) !== undefined);
}

/**
 * `host.applyPreferencesPatch(envelope, patch)`, behind `settings.write` (plan D8). After the capability and the member:
 * the detail is decoded as a PatchDetail (`projectId` present is `malformed-patch`), a project-scope patch gets the
 * envelope's `projectId`, and the filled patch is validated (FR-024); then a patch that sets or resets a location field
 * needs `tools.edit-path` (operator OQ-1). Any failure there is answered without calling the host, and the host receives
 * the filled patch, so its `projectId` is always the envelope's. Success has no value.
 */
export async function safeApplyPreferencesPatch(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
  detail: PatchDetail,
): Promise<SettingsResult<never>> {
  const refused = precheck<never>(capabilities, SETTINGS_WRITE, host.applyPreferencesPatch !== undefined, envelope);
  if (refused !== undefined) return refused;
  // Step 3: the detail, filled from the envelope, then the filled patch.
  const decoded = decodePatchDetail(detail);
  if (!decoded.ok) return failure<never>(envelope, decoded.error.code);
  const { scope, set, reset } = decoded.value;
  const filled =
    scope === PROJECT_SCOPE && envelope.projectId !== undefined
      ? { schemaVersion: SCHEMA_VERSION, scope, projectId: envelope.projectId, set, reset }
      : { schemaVersion: SCHEMA_VERSION, scope, set, reset };
  const validated = validatePatch(filled);
  if (!validated.ok) return failure<never>(envelope, validated.error.code);
  const patch = validated.value;
  // Step 4: a location field needs tools.edit-path.
  if (touchesLocation(patch) && !capabilities.has(TOOLS_EDIT_PATH)) return failure<never>(envelope, CAPABILITY_MISSING);
  return callAndValidate(APPLY_PREFERENCES_PATCH, capabilities, envelope, undefined, () => host.applyPreferencesPatch?.(envelope, patch));
}

/** `host.readToolInventory(envelope)`, behind `tools.observe`; the success value is the inventory. */
export async function safeReadToolInventory(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
): Promise<SettingsResult<ToolInventory>> {
  const refused = precheck<ToolInventory>(capabilities, TOOLS_OBSERVE, host.readToolInventory !== undefined, envelope);
  if (refused !== undefined) return refused;
  return callAndValidate(READ_TOOL_INVENTORY, capabilities, envelope, undefined, () => host.readToolInventory?.(envelope));
}

/** `host.testTool(envelope, request)`, behind `tools.test`; the success value is the observation of `request.tool`. */
export async function safeTestTool(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
  request: TestToolRequest,
): Promise<SettingsResult<ToolObservation>> {
  const refused = precheck<ToolObservation>(capabilities, TOOLS_TEST, host.testTool !== undefined, envelope);
  if (refused !== undefined) return refused;
  return callAndValidate(TEST_TOOL, capabilities, envelope, request, () => host.testTool?.(envelope, request));
}

/** `host.browseExecutable(envelope, request)`, behind `tools.browse`; the success value is `{ location }`, or `cancelled`. */
export async function safeBrowseExecutable(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
  request: BrowseRequest,
): Promise<SettingsResult<BrowseValue>> {
  const refused = precheck<BrowseValue>(capabilities, TOOLS_BROWSE, host.browseExecutable !== undefined, envelope);
  if (refused !== undefined) return refused;
  return callAndValidate(BROWSE_EXECUTABLE, capabilities, envelope, request, () => host.browseExecutable?.(envelope, request));
}

/** `host.rescanTools(envelope)`, behind `tools.scan`; the success value is the new inventory. */
export async function safeRescanTools(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
): Promise<SettingsResult<ToolInventory>> {
  const refused = precheck<ToolInventory>(capabilities, TOOLS_SCAN, host.rescanTools !== undefined, envelope);
  if (refused !== undefined) return refused;
  return callAndValidate(RESCAN_TOOLS, capabilities, envelope, undefined, () => host.rescanTools?.(envelope));
}
