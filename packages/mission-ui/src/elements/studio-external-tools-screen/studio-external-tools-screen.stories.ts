// The External tools screen's stories (029 contracts/external-tools-screen.md "Stories"; FR-027, research R14):
// SET-S-01 to SET-S-15, one story each, tagged with its id and, where the contract names one, its width. Element-local
// synthetic data from `fixtures.ts`; every story renders inside `shellFrame` with the `settings` layout. The preview
// forces the dark theme; the light stories set `data-theme="light"` in a story-level decorator, after the global one.
// The tested state (Apply submittable) follows only the element's own Test of a typed draft: no story (FR-027 as
// amended). Story review and the visual baselines are "not run" until Storybook can start (029 research R9).
import type { Decorator, Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import type { TemplateResult } from 'lit';
import { shellFrame } from '../../story-support/shell-frame.js';
import type { CapabilitySet, ToolId, ToolInventory } from '../../contract/settings/index.js';
import type { RowState, SavedLocations, ScreenNotice } from '../../logic/external-tools-types.js';
import './studio-external-tools-screen.js';
import type { ExternalToolsScreenStatus } from './studio-external-tools-screen.js';
import {
  DASHBOARD_CAPABILITIES,
  DASHBOARD_INVENTORY,
  DEGRADED_INVENTORY,
  DESKTOP_CAPABILITIES,
  EMPTY_ROWS,
  GIT_BROWSED_ROWS,
  GIT_SAVED,
  GIT_TESTING_ROWS,
  HEALTHY_INVENTORY,
  LONG_SAVED,
  LONG_VALUES_INVENTORY,
  NEVER_SCANNED_INVENTORY,
  NONE_SAVED,
  NO_ANNOUNCEMENTS,
  PARTIAL_INVENTORY,
} from './fixtures.js';

interface ScreenArgs {
  status: ExternalToolsScreenStatus;
  inventory: ToolInventory | null;
  saved: SavedLocations;
  capabilities: CapabilitySet;
  rows: Readonly<Record<ToolId, RowState>>;
  notice: ScreenNotice | null;
  expandTool: ToolId | null;
  diagnosticsLink: boolean;
}

const READ_FAILED: ScreenNotice = { kind: 'read-inventory', code: 'host-failed' };

const screen = (args: ScreenArgs): TemplateResult =>
  shellFrame(
    html`<studio-external-tools-screen
      status=${args.status}
      .inventory=${args.inventory}
      .saved=${args.saved}
      .capabilities=${args.capabilities}
      .rows=${args.rows}
      .notice=${args.notice}
      .expandTool=${args.expandTool}
      expand-seq=${args.expandTool === null ? 0 : 1}
      ?diagnostics-link=${args.diagnosticsLink}
      .announcements=${NO_ANNOUNCEMENTS}
    ></studio-external-tools-screen>`,
    { layout: 'settings' },
  );

/** The light theme, set after the preview's global dark decorator. */
const light: Decorator<ScreenArgs> = (story) => {
  document.documentElement.setAttribute('data-theme', 'light');
  return story();
};

const meta: Meta<ScreenArgs> = {
  title: 'External tools screen',
  component: 'studio-external-tools-screen',
  parameters: { layout: 'fullscreen' },
  beforeEach: () => () => {
    document.documentElement.removeAttribute('data-theme');
  },
  args: {
    status: 'ready',
    inventory: HEALTHY_INVENTORY,
    saved: NONE_SAVED,
    capabilities: DESKTOP_CAPABILITIES,
    rows: EMPTY_ROWS,
    notice: null,
    expandTool: 'git',
    diagnosticsLink: false,
  },
  render: screen,
};

export default meta;
type Story = StoryObj<ScreenArgs>;

/** SET-S-01: Available (SET-03), `ready`, four rows. */
export const SetS01: Story = { tags: ['set-s-01', 'vw-1280'] };

/** SET-S-02: Needs attention (SET-04) with the Diagnostics link. */
export const SetS02: Story = { tags: ['set-s-02', 'vw-1280'], args: { inventory: DEGRADED_INVENTORY, expandTool: 'mission-status', diagnosticsLink: true } };

/** SET-S-03: Needs attention, the live default (no Diagnostics link). */
export const SetS03: Story = { tags: ['set-s-03', 'vw-1280'], args: { inventory: DEGRADED_INVENTORY, expandTool: 'mission-status' } };

/** SET-S-04: Loading. */
export const SetS04: Story = { tags: ['set-s-04'], args: { status: 'loading', inventory: null, saved: 'unknown', expandTool: null } };

/** SET-S-05: Read failed. */
export const SetS05: Story = { tags: ['set-s-05'], args: { status: 'error', inventory: null, saved: 'unknown', notice: READ_FAILED, expandTool: null } };

/** SET-S-06: Never scanned. */
export const SetS06: Story = { tags: ['set-s-06'], args: { status: 'empty', inventory: NEVER_SCANNED_INVENTORY, expandTool: null } };

/** SET-S-07: Three rows (partial scan). */
export const SetS07: Story = { tags: ['set-s-07'], args: { inventory: PARTIAL_INVENTORY } };

/** SET-S-08: All rows collapsed. */
export const SetS08: Story = { tags: ['set-s-08'], args: { expandTool: null } };

/** SET-S-09: An untested draft from Browse: Apply not submittable. */
export const SetS09: Story = { tags: ['set-s-09'], args: { saved: GIT_SAVED, rows: GIT_BROWSED_ROWS } };

/** SET-S-10: Testing. */
export const SetS10: Story = { tags: ['set-s-10'], args: { rows: GIT_TESTING_ROWS } };

/** SET-S-11: A saved custom location. */
export const SetS11: Story = { tags: ['set-s-11'], args: { saved: GIT_SAVED } };

/** SET-S-12: Read-only (dashboard, no paths). */
export const SetS12: Story = { tags: ['set-s-12'], args: { inventory: DASHBOARD_INVENTORY, capabilities: DASHBOARD_CAPABILITIES, saved: 'unknown' } };

/** SET-S-13: Mobile with long values. */
export const SetS13: Story = { tags: ['set-s-13', 'vw-390'], args: { inventory: LONG_VALUES_INVENTORY, saved: LONG_SAVED } };

/** SET-S-14: Available, the light theme. */
export const SetS14: Story = { tags: ['set-s-14', 'vw-1280'], decorators: [light] };

/** SET-S-15: Needs attention, the light theme. */
export const SetS15: Story = {
  tags: ['set-s-15', 'vw-1280'],
  decorators: [light],
  args: { inventory: DEGRADED_INVENTORY, expandTool: 'mission-status', diagnosticsLink: true },
};
