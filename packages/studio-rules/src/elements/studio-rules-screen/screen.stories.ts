// The states of the whole screen (US7). The ids are those of specs/030 contracts/story-catalogue.md.
import type { Story, StoryFile } from '../../../gallery/steps.ts';
import { firstReading } from './fixtures.ts';

export default { title: 'Rules/Screen', component: 'studio-rules-screen' } satisfies StoryFile;

export const ScreenReading: Story = { args: firstReading };
