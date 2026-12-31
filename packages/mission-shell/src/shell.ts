/**
 * @moes-media/mission-shell/shell: the mountable shell (contracts/shell-api.md). Re-exports only; the entry declares nothing.
 * The port stays in `.` and the fixture adapter in `./testing`.
 */
export { default as MissionShell } from './ui/MissionShell.svelte';
export { mountShell } from './ui/mount';
export type { MountedShell } from './ui/mount';
export { formatRoute, parseRoute } from './core/routes';
export type { Destination, ShellMode } from './core/routes';
export type { ShellHost } from './core/host';
export type { ShellScheduler } from './core/scheduler';
export type { ShellCopyOverrides } from './core/connection';
export type { ShellOptions } from './ui/options';
// The settings surface (mission 030 plan D12, contracts/studio/settings/README.md § Entry points and failures): the seven
// guarded entry points, the late-result helper and the settings types; settings-surface.test.ts pins these names.
export {
  safeApplyPreferencesPatch,
  safeBrowseExecutable,
  safeCapabilities,
  safeReadPreferences,
  safeReadToolInventory,
  safeRescanTools,
  safeTestTool,
} from './settings/host-settings';
export { createLateResults } from './core/late-results';
export type { LateResults } from './core/late-results';
export type {
  BrowseRequest,
  CapabilitySet,
  PatchDetail,
  RequestEnvelope,
  SettingsResult,
  TestToolRequest,
} from '@moes-media/mission-ui/src/contract/settings/index';
