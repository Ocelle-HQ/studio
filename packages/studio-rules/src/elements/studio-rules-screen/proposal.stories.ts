// The modal of a waiting rule: what a yes covers (US1, US2), and one story for each row of the answer table.
import type { StoryFile } from '../../../gallery/steps.ts';
import type { RuleVersion } from '../../types.ts';
import { dates, datesNow, detailOf, formats, opened, ordinary, previewOf, single, tests } from './fixtures.ts';

export default { title: 'Rules/Waiting rule', component: 'studio-rules-screen' } satisfies StoryFile;

const plainDates: RuleVersion = { ...dates, text: 'Dates in the interface are written as 30 December 2026.', hiddenCharacters: [] };
const link = { kind: 'goes-against', rule: formats.rule, version: formats.id, part: null };

export const WaitingNew = opened(tests, single(tests));
export const WaitingChange = opened(plainDates, single(plainDates, { inForce: { ...datesNow, reason: 'Dates have to sort.' } }, {}));
export const WaitingClash = opened(dates, single(dates, { inForce: datesNow, clashes: [{ link, other: formats }] }, {}));
export const WaitingClashNotCounting = opened(ordinary, single(ordinary, { clashes: [{ link, other: { ...formats, state: 'ended' } }] }));
export const WaitingEndsOthers = opened(
  ordinary,
  single(ordinary, {
    ends: [
      { id: formats.id, version: formats, waiting: null },
      {
        id: 'v-cents-1',
        version: { ...formats, id: 'v-cents-1', rule: 'r-cents', text: 'Prices are stored in cents, never as a decimal number.' },
        waiting: { id: 'v-cents-2', version: { ...ordinary, id: 'v-cents-2', rule: 'r-cents', text: 'Prices are stored in cents, with their currency.' } },
      },
    ],
  }),
);
export const WaitingReplacesPart = opened(ordinary, single(ordinary, { partly: [{ part: 'Dates in log files', other: formats }] }));
export const WaitingPublicStatement = opened(
  plainDates,
  single(plainDates, {}, {
    leftOut: [
      { link, canAppear: false },
      { link: { kind: 'needs', rule: 'r-language', version: null, part: 'Plain English' }, canAppear: true },
    ],
  }),
);
export const WaitingPublicLater = opened(plainDates, single(plainDates, { inForce: { ...datesNow, project: null, publicApproval: null } }));
export const WaitingConfirmReject = opened(tests, single(tests), { press: 'Reject' });
export const WaitingOnItsWay = opened(tests, single(tests), { press: 'Approve' });
export const WaitingSignedOut = opened(tests, single(tests), { supply: { status: 'signed-out' } });
export const WaitingOffline = opened(tests, single(tests), { supply: { status: 'offline' } });
export const WaitingGone = opened(tests, single(tests), { supply: { view: single(tests, 'gone') } });
export const WaitingDetailsReading = opened(tests, single(tests, 'reading'));
export const WaitingDetailsUnread = opened(tests, single(tests, 'unread'));
const changed: RuleVersion = { ...tests, text: 'Write the test first. Show that it fails, then write the code that makes it pass.' };
export const WaitingChanged = opened(tests, single(tests), { supply: { view: { ...single(tests), details: [detailOf(changed, 9)] } } });
export const WaitingUnknownState = opened(tests, single({ ...tests, state: 'paused' }));
export const WaitingTextMissing = opened(ordinary, single(ordinary, { ends: [{ id: 'v-lost-1', version: null, waiting: null }] }));
export const WaitingPreviewMissing = opened(plainDates, { ...single(plainDates), previews: [previewOf(plainDates, 6, 'unread')] });
