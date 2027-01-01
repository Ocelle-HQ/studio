// The options of the shell (contracts/shell-api.md "ShellOptions"): the controller's options without the flush hook, which
// the view alone supplies (FS-03). Declared, not derived, so the public surface reads as itself (FR-001);
// test/shell/entry.test.ts holds it equal to `Omit<ShellControllerOptions, 'afterRender' | 'settingsPort'>` both ways, so
// the two cannot drift (the settings session, like the flush hook, is the view's to supply).
import type { MissionStatusClient } from '../client/port';
import type { ShellCopyOverrides } from '../core/connection';
import type { ShellHost } from '../core/host';
import type { ShellMode } from '../core/routes';
import type { ShellScheduler } from '../core/scheduler';

export interface ShellOptions {
  /** One client per project; `null` has no subscription and no reads. */
  client: MissionStatusClient | null;
  host?: ShellHost;
  mode: ShellMode;
  route?: string;
  /** Default: the global timers. */
  scheduler?: ShellScheduler;
  /** Default: the system clock. */
  clock?: () => Date;
  copy?: ShellCopyOverrides;
  settings?: {
    /**
     * Offer the in-development sections (General, Appearance, Diagnostics, Project settings, Dashboard layout) with their
     * placeholder content. Default false: a live build offers External tools only (029 FR-011).
     */
    inDevelopment?: boolean;
  };
  /**
   * The open project's identity, bound to project-bound settings requests (the 030 request envelope). Absent: those
   * requests are bound to none. Ignored while `client` is null (029 contracts/shell-options.md).
   */
  projectId?: string;
}
