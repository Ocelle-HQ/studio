// mountShell (contracts/shell-api.md): mounts MissionShell into a target and returns the host's four handles. Both setters
// reach the one controller through the component's exports; destroy unmounts once, which destroys the controller.
import { mount, unmount } from 'svelte';
import type { MissionStatusClient } from '../client/port';
import type { ShellCopyOverrides } from '../core/connection';
import MissionShell from './MissionShell.svelte';
import type { ShellOptions } from './options';

export interface MountedShell {
  setRoute(route: string): void;
  /**
   * A new project: releases the old subscriptions, drops all state, subscribes the new client, and optionally sets the
   * route in the same step. The client and its project identity are replaced together.
   */
  setClient(client: MissionStatusClient | null, route?: string, projectId?: string): void;
  /** Replaces the banner copy overrides (`ShellOptions.copy`) as a whole; `{}` restores the defaults. */
  setCopy(copy: ShellCopyOverrides): void;
  destroy(): void;
}

/** The functions MissionShell.svelte exports: the handle without destroy. */
type ShellExports = Pick<MountedShell, 'setRoute' | 'setClient' | 'setCopy'>;

export function mountShell(target: Element, options: ShellOptions): MountedShell {
  const app = mount(MissionShell, { target, props: options }) as ShellExports;
  let mounted = true;
  return {
    setRoute(route) {
      if (mounted) app.setRoute(route);
    },
    setClient(client, route, projectId) {
      if (mounted) app.setClient(client, route, projectId);
    },
    setCopy(copy) {
      if (mounted) app.setCopy(copy);
    },
    destroy() {
      if (!mounted) return;
      mounted = false;
      void unmount(app);
    },
  };
}
