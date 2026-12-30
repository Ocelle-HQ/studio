// The mosaic with its tabs and the messages above them (US1, US7).
import type { Story, StoryFile } from '../../../gallery/steps.ts';
import { detailOf, read, tests, viewOf, waitingFive } from './fixtures.ts';

export default { title: 'Rules/Mosaic', component: 'studio-rules-screen' } satisfies StoryFile;

export const MosaicWaiting: Story = { args: { status: 'ready', view: viewOf() } };
export const MosaicNothingWaits: Story = { args: { status: 'ready', view: viewOf({ proposals: read([]) }) } };
export const MosaicOutOfDate: Story = { args: { status: 'ready', view: viewOf({ proposals: { state: 'out-of-date', items: waitingFive } }) } };
export const MosaicOneListUnread: Story = { args: { status: 'ready', view: viewOf({ proposals: { state: 'unread' } }) } };

const open = viewOf({ details: [detailOf(tests, 5)] });
export const MessageApproved: Story = {
  args: { status: 'ready', view: open },
  steps: [
    { press: tests.text },
    { press: 'Approve' },
    {
      supply: {
        view: {
          ...open,
          proposals: read(waitingFive.filter(({ id }) => id !== tests.id)),
          results: [{ subject: { kind: 'proposal', id: tests.id }, action: 'approve', order: 9, outcome: { is: 'stored', version: { ...tests, state: 'in-force' } } }],
        },
      },
    },
  ],
};
