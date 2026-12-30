// The guarded settings entry points (contracts/studio/settings/README.md § Entry points and failures; mission 030 plan
// D8, D12). Scaffold: signatures only.
import type {
  BrowseRequest,
  BrowseValue,
  CapabilitySet,
  PatchDetail,
  PreferencesSnapshot,
  RequestEnvelope,
  SettingsResult,
  TestToolRequest,
  ToolInventory,
  ToolObservation,
} from '@moes-media/mission-ui/src/contract/settings/index';
import type { ShellHost } from '../core/host';

const notImplemented = (...args: unknown[]): Promise<never> => Promise.reject(new Error(`not implemented (${args.length} arguments)`));

export function safeCapabilities(host: ShellHost): Promise<CapabilitySet> {
  return notImplemented(host);
}

export function safeReadPreferences(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
): Promise<SettingsResult<PreferencesSnapshot>> {
  return notImplemented(host, capabilities, envelope);
}

export function safeApplyPreferencesPatch(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
  detail: PatchDetail,
): Promise<SettingsResult<never>> {
  return notImplemented(host, capabilities, envelope, detail);
}

export function safeReadToolInventory(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
): Promise<SettingsResult<ToolInventory>> {
  return notImplemented(host, capabilities, envelope);
}

export function safeTestTool(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
  request: TestToolRequest,
): Promise<SettingsResult<ToolObservation>> {
  return notImplemented(host, capabilities, envelope, request);
}

export function safeBrowseExecutable(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
  request: BrowseRequest,
): Promise<SettingsResult<BrowseValue>> {
  return notImplemented(host, capabilities, envelope, request);
}

export function safeRescanTools(
  host: ShellHost,
  capabilities: CapabilitySet,
  envelope: RequestEnvelope,
): Promise<SettingsResult<ToolInventory>> {
  return notImplemented(host, capabilities, envelope);
}
