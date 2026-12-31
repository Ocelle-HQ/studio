// The Settings frame, action and sidebar of the shell (029 contracts/shell-options.md "Shell stories", research R14):
// SET-S-20 to SET-S-25, one story each, tagged with its id and its width. Synthetic data only: the fixture mission
// client and 030's settings fixture host (desktop capabilities). The preview forces the dark theme; the light story sets
// `data-theme="light"` in a story-level decorator, after the global one. The overlays are opened in `play` through the
// frame's own controls (the flyout toggle, the hamburger), so the controller holds the state the frame shows.
// Story review and the visual baselines are "not run" until Storybook can start (029 research R9).
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { unmount } from 'svelte';
import { formatRoute } from '../shell';
import type { ShellHost, ShellOptions } from '../shell';
import { createSettingsFixtureHost } from '../testing';
import { mountStory, STORY_MISSION_ID, storyOptions } from './story-support';
import { storyClient } from './story-client';

// The one shell mounted by the running story; the meta `beforeEach` unmounts it so no shell outlives its story (R4-07).
let mounted: ReturnType<typeof mountStory>['instance'] | undefined;

function renderShell(options: ShellOptions): HTMLElement {
  const story = mountStory(options);
  mounted = story.instance;
  return story.element;
}

const connected = () => storyClient({ state: 'connected', startConnected: true });
/** The desktop host with 030's settings fixture: every capability of the desktop fixture. */
const settingsHost = (): ShellHost => createSettingsFixtureHost({ capabilities: 'desktop' });
const pipeline = formatRoute({ screen: 'pipeline', missionId: STORY_MISSION_ID });
const appearance = formatRoute({ screen: 'settings', section: 'appearance' });

/** A mission destination's shell with the Settings action, in-development sections offered. */
const withSettings = (route: string, extra: Partial<ShellOptions> = {}): ShellOptions =>
  storyOptions({ client: connected(), mode: 'desktop', host: settingsHost(), route, settings: { inDevelopment: true }, ...extra });

/** The frame of a story, once its custom elements have rendered. */
async function frameOf(canvas: HTMLElement): Promise<HTMLElement & { updateComplete: Promise<unknown> }> {
  const frame = canvas.querySelector<HTMLElement & { updateComplete: Promise<unknown> }>('sk-mission-shell');
  if (frame === null) throw new Error('settings story: no sk-mission-shell rendered');
  await frame.updateComplete;
  return frame;
}

/** Enters Settings from the mission destination by the Settings action, as a person would. */
async function enterSettings(canvas: HTMLElement): Promise<void> {
  const frame = await frameOf(canvas);
  frame.querySelector<HTMLElement>('ocelle-button[slot="top-bar-actions"]')?.click();
  await frame.updateComplete;
}

const meta: Meta = {
  title: 'Shell/Settings',
  beforeEach: () => () => {
    if (mounted !== undefined) void unmount(mounted);
    mounted = undefined;
    document.documentElement.removeAttribute('data-theme');
  },
};

export default meta;
type Story = StoryObj;

/** SET-S-20: from a mission destination, the top bar shows the Settings action, not pressed. */
export const SetS20: Story = {
  tags: ['set-s-20', 'vw-1280'],
  render: () => renderShell(withSettings(pipeline)),
};

/** SET-S-21: Settings open on Appearance (in development), the sidebar expanded, the action pressed. */
export const SetS21: Story = {
  tags: ['set-s-21', 'vw-1280'],
  render: () => renderShell(withSettings(pipeline)),
  play: async ({ canvasElement }) => {
    await enterSettings(canvasElement);
    const frame = await frameOf(canvasElement);
    frame.querySelector<HTMLElement>('ocelle-nav-item[href="#/settings/appearance"]')?.click();
    await frame.updateComplete;
  },
};

/** SET-S-22: the collapsed tier, the settings flyout open from its toggle. */
export const SetS22: Story = {
  tags: ['set-s-22', 'vw-900'],
  render: () => renderShell(withSettings(appearance)),
  play: async ({ canvasElement }) => {
    const frame = await frameOf(canvasElement);
    frame.shadowRoot?.querySelector<HTMLElement>('[data-settings-toggle]')?.click();
    await frame.updateComplete;
  },
};

/** SET-S-23: the mobile tier, the settings drawer open from the hamburger. */
export const SetS23: Story = {
  tags: ['set-s-23', 'vw-390'],
  render: () => renderShell(withSettings(appearance)),
  play: async ({ canvasElement }) => {
    const frame = await frameOf(canvasElement);
    frame.shadowRoot?.querySelector<HTMLElement>('header sk-button')?.click();
    await frame.updateComplete;
  },
};

/** SET-S-24: entered from the project picker (desktop, no project): the sidebar ends with "Back to projects". */
export const SetS24: Story = {
  tags: ['set-s-24', 'vw-1280'],
  render: () =>
    renderShell(storyOptions({ client: null, mode: 'desktop', host: settingsHost(), route: formatRoute({ screen: 'projects' }), settings: { inDevelopment: true } })),
  play: async ({ canvasElement }) => {
    await enterSettings(canvasElement);
  },
};

/** SET-S-25: the light theme, the sidebar expanded on Appearance. */
export const SetS25: Story = {
  tags: ['set-s-25', 'vw-1280'],
  decorators: [
    (story) => {
      document.documentElement.setAttribute('data-theme', 'light');
      return story();
    },
  ],
  render: () => renderShell(withSettings(appearance)),
};
