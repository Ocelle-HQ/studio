// The tab "Approved" and the modal of an approved rule (US4, RUL-07, RUL-08).
import type { Story, StoryFile } from '../../../gallery/steps.ts';
import type { RuleVersion } from '../../types.ts';
import { approvedForAll, approvedForOne, approvedPrivate, approvedRules, dates, formats, oneApproved, openedRule, read, viewOf } from './fixtures.ts';

export default { title: 'Rules/Approved rules', component: 'studio-rules-screen' } satisfies StoryFile;

export const MosaicApproved: Story = { args: { status: 'ready', view: viewOf({ rules: read(approvedRules) }) }, steps: [{ press: 'Approved 4' }] };
export const MosaicNoApproved: Story = { args: { status: 'ready', view: viewOf({ rules: read([]) }) }, steps: [{ press: 'Approved 0' }] };

const characters: RuleVersion = { ...formats, text: 'Never use two date\u200B formats in one project.', answer: { yes: true, by: 'A\u202Eda', at: '2026-12-03T09:00:00Z' } };
export const ApprovedRule = openedRule(approvedPrivate, oneApproved(approvedPrivate));
export const ApprovedCharacters = openedRule(characters, oneApproved(characters));
export const ApprovedDetailsReading = openedRule(approvedPrivate, oneApproved(approvedPrivate, 'reading'));
export const ApprovedDetailsUnread = openedRule(approvedPrivate, oneApproved(approvedPrivate, 'unread'));
export const ApprovedPrivateOnly = openedRule(approvedForAll, oneApproved(approvedForAll));
export const ApprovedOnePublicProject = openedRule(approvedForOne, oneApproved(approvedForOne));
export const ApprovedConfirmStop = openedRule(approvedPrivate, oneApproved(approvedPrivate), { press: 'Stop this rule' });
const waiting: RuleVersion = { ...dates, text: 'Dates are written as 30 December 2026, also in files and logs.', hiddenCharacters: [] };
export const ApprovedConfirmStopWaiting = openedRule(approvedForOne, oneApproved(approvedForOne, { waiting: { id: waiting.id, version: waiting } }), { press: 'Stop this rule' });
