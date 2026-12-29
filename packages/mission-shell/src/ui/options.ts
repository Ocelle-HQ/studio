// The options of the shell (contracts/shell-api.md "ShellOptions"): the controller's options without the flush hook, which
// the view alone supplies (FS-03). Declared, not derived, so the public surface reads as itself (FR-001);
// test/shell/entry.test.ts holds it equal to `Omit<ShellControllerOptions, 'afterRender'>` both ways, so the two cannot drift.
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
}
