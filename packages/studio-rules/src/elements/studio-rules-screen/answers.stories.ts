// How an answer went (US3): in the open modal, and as a message above the tabs when the modal was closed before.
import type { Story, StoryFile } from '../../../gallery/steps.ts';
import type { Result, RulesStatus, RuleVersion } from '../../types.ts';
import { approvedForAll, dates, detailOf, opened, ordinary, read, refused, resultOf, single, tests, viewOf, waitingFive } from './fixtures.ts';

export default { title: 'Rules/How an answer went', component: 'studio-rules-screen' } satisfies StoryFile;

/** A yes went out from the open modal, and this came back. */
const answered = (outcome: Result['outcome'], more: Parameters<typeof viewOf>[0] = {}, version: RuleVersion = ordinary, preview?: Parameters<typeof single>[2]): Story => {
  const view = single(version, {}, preview);
  return opened(version, view, { press: 'Approve' }, { supply: { view: { ...view, results: [resultOf(version, 'approve', outcome)], ...more } } });
};
const newer: RuleVersion = { ...ordinary, id: 'v-tests-2', number: 2, text: 'Write the test first. Show that it fails, then write the code that makes it pass.' };
const NEWER = refused({ why: 'newer-version', next: { kind: 'proposal', id: newer.id } });
const plainDates: RuleVersion = { ...dates, text: 'Dates in the interface are written as 30 December 2026.', hiddenCharacters: [] };

export const WaitingProof = answered({ is: 'proof' });
export const WaitingLost = answered({ is: 'lost' });
export const WaitingNoProof = answered({ is: 'no-proof' });
const signedOut = answered({ is: 'signed-out' });
export const WaitingSignedInAgain: Story = { ...signedOut, steps: [...(signedOut.steps ?? []), { supply: { status: 'signed-out' } }, { supply: { status: 'ready' } }] };
export const RefusedNewerVersionWaiting = answered(NEWER);
export const RefusedNewerVersion = answered(NEWER, { details: [detailOf(newer, 8)] });
export const RefusedRuleEnded = answered(refused({ why: 'rule-ended' }));
export const RefusedAnswered = answered(refused({ why: 'answered', answer: { yes: false, by: 'Ada', at: '2026-12-30T09:40:00Z' } }));
export const RefusedReplacedNotInForce = answered(refused({ why: 'replaced-not-in-force' }));
export const RefusedReach = answered(refused({ why: 'reach' }));
export const RefusedSeparateYes = answered(refused({ why: 'separate-yes' }), {}, plainDates, {});
export const RefusedWait = answered(refused({ why: 'wait', seconds: 30 }));
export const RefusedSomethingElse = answered(refused({ why: 'something-else' }));

/** A yes went out, the modal was closed, and then this came back. */
const closed = (outcome: Result['outcome'], statuses: RulesStatus[] = [], more: Parameters<typeof viewOf>[0] = {}): Story => {
  const view = viewOf({ details: [detailOf(tests, 5)] });
  const steps = statuses.map((status) => ({ supply: { status } }));
  return opened(tests, view, { press: 'Approve' }, { press: 'Close' }, { supply: { view: { ...view, results: [resultOf(tests, 'approve', outcome)], ...more } } }, ...steps);
};
export const MessageRefused = closed(refused({ why: 'reach' }));
export const MessageLost = closed({ is: 'lost' });
export const MessageNoProof = closed({ is: 'no-proof' });
export const MessageSignedOut = closed({ is: 'signed-out' }, ['signed-out', 'ready']);
export const MessageProof = closed({ is: 'proof' });
export const MessagePublicOpen = closed({ is: 'stored', version: { ...tests, state: 'in-force', project: null, appliesToPublicProject: true } }, [], {
  proposals: read(waitingFive.filter(({ id }) => id !== tests.id)),
  rules: read([approvedForAll]),
});
