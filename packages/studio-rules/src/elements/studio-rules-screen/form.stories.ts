// The form for a rule (US5, RUL-09): a new one, a change of a waiting or an approved one, and how the save went.
import type { Step, Story, StoryFile } from '../../../gallery/steps.ts';
import type { Outcome, RulesView, RuleVersion } from '../../types.ts';
import { approvedForAll, approvedForOne, approvedPrivate, dates, datesNow, formats, oneApproved, opened, openedRule, refused, single, tests, viewOf } from './fixtures.ts';

export default { title: 'Rules/The form', component: 'studio-rules-screen' } satisfies StoryFile;

const TEXT = 'Run the full test suite before you open a pull request.';
const REASON = 'A pull request that fails its own tests costs a reviewer time.';
const WRITE: Step[] = [
  { fill: 'The rule', with: TEXT },
  { fill: 'Why', with: REASON },
];
const SAVE: Step = { press: 'Save and approve' };
const MORE: Step = { press: 'Only for some work or files' };

const adding = (view: RulesView, ...steps: Step[]): Story => ({ args: { status: 'ready', view }, steps: [{ press: 'Add a rule' }, ...steps] });
const plain: RuleVersion = { ...dates, text: 'Dates in the interface are written as 30 December 2026.', project: approvedPrivate.project, appliesToPublicProject: false, hiddenCharacters: [] };
const changing = (version: RuleVersion, content: Parameters<typeof single>[1], ...steps: Step[]): Story => opened(version, single(version, content), { press: 'Change the text' }, ...steps);
const changingApproved = (version: RuleVersion, content: Parameters<typeof oneApproved>[1] = {}, ...steps: Step[]): Story =>
  openedRule(version, oneApproved(version, content), { press: 'Change' }, ...steps);

export const FormNew = adding(viewOf());
export const FormChangeWaiting = changing(plain, {});
export const FormChangeApproved = changingApproved(approvedPrivate);
const waitingDates: RuleVersion = { ...plain, rule: approvedForOne.rule, text: 'Dates are written as 30 December 2026, also in files and logs.' };
export const FormChangeApprovedWaiting = changingApproved(approvedForOne, { waiting: { id: waitingDates.id, version: waitingDates } });
const waitingFormats: RuleVersion = { ...plain, id: 'v-formats-3', rule: formats.rule, number: 3, text: 'Use one date format in each project, also in its logs.' };
export const FormEndsOthers = changing(plain, { ends: [{ id: formats.id, version: formats, waiting: { id: waitingFormats.id, version: waitingFormats } }] });
export const FormSourceAndLinks = changing({ ...tests, links: [{ kind: 'needs', rule: 'r-language', version: 'v-language-1', part: 'Plain English' }] }, {});

export const FormEmptyFields = adding(viewOf(), SAVE);
export const FormKindsNotFitting = adding(
  viewOf({ projects: viewOf().projects.map((each) => (each.name === 'webshop' ? { ...each, kinds: ['code', 'text', 'pictures'] } : each)) }),
  ...WRITE,
  MORE,
  { press: 'pictures' },
  { fill: 'Project', with: 'docs-site (public)' },
);
export const FormFreeKinds = adding(viewOf(), ...WRITE, { press: 'All projects' }, MORE, { fill: 'Kinds of work', with: 'code\npictures' }, { fill: 'Files or folders', with: 'src/\ndocs/style-guide.md' });
export const FormCarriageReturn = changingApproved({ ...approvedPrivate, reason: 'A change that did three things\rcould not be taken back in part.' });
export const FormCheckCharacters = adding(viewOf(), { fill: 'The rule', with: 'Run the full\u200B test suite before you open a pull request.' }, { fill: 'Why', with: REASON }, SAVE);
export const FormPublicStatement = adding(viewOf(), ...WRITE, { fill: 'Project', with: 'docs-site (public)' });
export const FormPublicLater = adding(viewOf(), ...WRITE, { press: 'All projects' });
export const FormTakesAway = changingApproved({ ...approvedForAll, publicApproval: datesNow.publicApproval }, {}, { press: 'One project' });

const changed: RuleVersion = { ...approvedPrivate, id: 'v-commits-2', number: 2, text: 'A commit does one thing.' };
const nowOther = oneApproved(approvedPrivate);
export const FormChanged = changing(plain, { inForce: approvedPrivate }, ...WRITE, { supply: { view: single(plain, { inForce: changed }) } });
export const FormProjectBecamePublic = adding(nowOther, ...WRITE, {
  supply: { view: { ...nowOther, projects: nowOther.projects.map((each) => (each.name === 'webshop' ? { ...each, public: true } : each)) } },
});

const resultOfForm = (outcome: Outcome, order: number): RulesView['results'][number] => ({ subject: { kind: 'form', rule: null }, action: 'save', order, outcome });
/** A new rule was saved from the open form, and this came back. */
const saved = (outcome: Outcome | null, ...steps: Step[]): Story =>
  adding(viewOf(), ...WRITE, SAVE, ...(outcome === null ? [] : [{ supply: { view: viewOf({ results: [resultOfForm(outcome, 9)] }) } }]), ...steps);
/** The save was lost, and "Check if it was saved" brought this. */
const checked = (outcome: Outcome): Story => saved({ is: 'lost' }, { press: 'Check if it was saved' }, { supply: { view: viewOf({ results: [resultOfForm(outcome, 11)] }) } });

export const FormFieldProblem = saved({ is: 'fields', problems: [{ field: 'text', problem: 'too-long' }] });
export const FormOnItsWay = saved(null);
export const FormProof = saved({ is: 'proof' });
export const FormNoProof = saved({ is: 'no-proof' });
export const FormOffline = adding(viewOf(), ...WRITE, { supply: { status: 'offline' } });
export const FormSignedOut = saved({ is: 'signed-out' }, { supply: { status: 'signed-out' } });
export const FormRefused = saved(refused({ why: 'something-else' }));
export const FormSeparateYes = adding(viewOf(), ...WRITE, { fill: 'Project', with: 'docs-site (public)' }, SAVE, {
  supply: { view: viewOf({ results: [resultOfForm(refused({ why: 'separate-yes' }), 9)] }) },
});
export const FormLost = saved({ is: 'lost' });
export const FormNotStored = checked({ is: 'not-stored' });
export const FormNotChecked = checked({ is: 'not-checked' });
