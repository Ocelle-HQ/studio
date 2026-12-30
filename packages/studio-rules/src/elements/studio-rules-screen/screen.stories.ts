// The states of the whole screen (US7). The ids are those of specs/030 contracts/story-catalogue.md.
import type { Story, StoryFile } from '../../../gallery/steps.ts';
import { firstReading, viewOf } from './fixtures.ts';

export default { title: 'Rules/Screen', component: 'studio-rules-screen' } satisfies StoryFile;

export const ScreenReading: Story = { args: firstReading };
export const ScreenOffline: Story = { args: { status: 'offline', view: viewOf() } };
export const ScreenFailed: Story = { args: { status: 'error', view: null } };
export const ScreenSignedOut: Story = { args: { status: 'signed-out', view: viewOf() } };
