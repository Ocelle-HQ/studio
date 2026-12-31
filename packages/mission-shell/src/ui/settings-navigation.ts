// The settings sidebar model (029 research R6, data-model "Controller settings state"): what SettingsSidebar.svelte
// shows, built from the snapshot. Pure, like navigation.ts: no Svelte, no DOM. Every link carries `routeHref` of its
// destination (`#/settings/<section>`, `#` followed by the close route), so an activation the view does not intercept
// stays in the shell's `#` route space; the destination the view navigates to is the canonical one.
import type { ShellSnapshot } from '../controller/shell-controller';
import type { Destination, SettingsSection } from '../core/routes';

/** One section link of the settings sidebar. */
export interface SettingsNavItem {
  /** `settings-<section>`, unique in the sidebar. */
  readonly id: string;
  readonly section: SettingsSection;
  /** The section's name: the link's visible and accessible name. */
  readonly label: string;
  /** `routeHref` of `destination`: `#/settings/<section>`. */
  readonly href: string;
  /** The canonical destination the view navigates to when the link is activated. */
  readonly destination: Destination;
  /** The section shown: the link is marked current (`aria-current="page"`). */
  readonly current: boolean;
}

/** One labelled group of the sidebar: a list under a level-2 heading. */
export interface SettingsNavGroup {
  /** `application` (General, Appearance, External tools, Diagnostics) or `project` (the open project's sections). */
  readonly id: 'application' | 'project';
  /** The heading text: "Application", or the open project's full name ("Project" until the project read answers). */
  readonly heading: string;
  /** The offered sections of the group, in sidebar order; never empty (an empty group is not shown). */
  readonly items: readonly SettingsNavItem[];
}

/** The sidebar's final item, which closes Settings (FR-031b). */
export interface SettingsBackItem {
  /** "Back to missions", or "Back to projects" when closing goes to the project picker. */
  readonly label: string;
  /** `routeHref` of the close target: `#` followed by `route`. */
  readonly href: string;
  /** The canonical route of the close target (the snapshot's `closeRoute`). */
  readonly route: string;
}

export interface SettingsSidebarModel {
  /** The accessible name of the sidebar's navigation landmark: "Settings". */
  readonly label: string;
  /** The groups that have at least one offered section, Application first; none while the offer is pending. */
  readonly groups: readonly SettingsNavGroup[];
  /** The section shown, or `null` outside Settings. */
  readonly current: SettingsSection | null;
  readonly back: SettingsBackItem;
}

/** What the model reads from the snapshot. */
export type SettingsSidebarInput = Pick<ShellSnapshot, 'destination'> & {
  readonly settings: Pick<ShellSnapshot['settings'], 'offer' | 'closeLabel' | 'closeRoute' | 'projectName'>;
};

/** The settings sidebar of a snapshot. */
export function settingsSidebarOf(input: SettingsSidebarInput): SettingsSidebarModel {
  void input;
  throw new Error('settingsSidebarOf: not implemented');
}
