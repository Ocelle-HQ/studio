// The settings session (research R2, plan D2): implements the controller's SettingsPort over a ShellHost. Phase 1: the
// offer part.
import type { SettingsPort } from '../controller/settings-port';
import type { ShellHost } from '../core/host';

export function createSettingsSession(host: ShellHost): SettingsPort {
  void host;
  return {
    isKnownTool: () => false,
    offer: () => [],
    onOfferChange: () => () => undefined,
    subscribe: () => () => undefined,
    destroy: () => undefined,
  };
}
