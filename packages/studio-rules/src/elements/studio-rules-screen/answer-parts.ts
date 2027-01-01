// What the modals say about the state of the item and of the last answer, and what they offer (data-model.md, "Which answers
// a modal offers" and "What a refusal adds"). The messages above the tabs use the same sentences.
import '@ocelle/elements/ocelle-button.js';
import '@ocelle/elements/ocelle-notice.js';
import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { repeat } from 'lit/directives/repeat.js';
import * as words from '../../defaults/words.ts';
import { dateText } from '../../logic/dates.ts';
import { versionIn } from '../../logic/differences.ts';
import { offers } from '../../logic/offers.ts';
import type { Row } from '../../logic/offers.ts';
import { publicYesInForce } from '../../logic/publicreach.ts';
import { isLost, openItem, refusalOf, standingOf } from '../../logic/state.ts';
import type { Action, ScreenSession } from '../../logic/state.ts';
import { canCome, hasPublicProject, saysYet } from '../../logic/tocome.ts';
import type { Answer, Refusal, Result, RulesView, RuleVersion } from '../../types.ts';
import { hiddenInText, isHidden, warning, wordForWord } from './content-parts.ts';
import type { Part } from './content-parts.ts';
import { exactText } from './exact-text.ts';
import type { Act } from './state-parts.ts';

export interface ModalParts {
  label: string;
  body: Part;
  footer: Part;
}

/** A state in words: its heading, and what follows. */
export type Said = readonly [heading: string, more: Part];

/** The reason of the refusal that stands for the open item. */
export function whyOf(session: Pick<ScreenSession, 'modal' | 'standing'>): Refusal['why'] | undefined {
  const standing = standingOf(session);
  return standing === null || standing.isOver ? undefined : refusalOf(standing.result)?.why;
}

export const seconds = (count: number): string => (count < 90 ? words.inSeconds(count) : words.inMinutes(Math.ceil(count / 60)));

export const answeredBy = ({ yes, by, at }: Answer, view: RulesView): Part =>
  html`${yes ? words.APPROVED_BY : words.REJECTED_BY} ${exactText(by)}, ${dateText(at, view.now, view.timeZone)}.`;

const ANSWERS: readonly Action[] = ['approve', 'approve-without', 'stop', 'give-to-public', 'reject', 'answer-yes', 'answer-no'];

/** What a result says, in the modal and in a message. `offered`: the actions of the modal; null in a message, which has none. `canChange`: the modal offers to change the rule. */
export function resultSays(result: Result, view: RulesView, offered: readonly Action[] | null = null, canChange = false): Said {
  const { outcome } = result;
  // What the person can do is said only where it is offered.
  const isOffered = (...needed: Action[]): boolean => offered === null || needed.every((each) => offered.includes(each));
  const canAnswer = offered === null || ANSWERS.some((each) => offered.includes(each));
  if (outcome.is === 'proof') return [words.PROOF, html`${words.PROOF_MORE}`];
  if (outcome.is === 'no-proof') return [words.NO_PROOF, html`${words.NO_PROOF_MORE}${canAnswer ? html` ${words.ANSWER_AGAIN}` : nothing}`];
  if (outcome.is === 'signed-out' || outcome.is === 'not-stored') return [words.NOTHING_STORED, canAnswer ? html`${words.ANSWER_AGAIN}` : nothing];
  if (isLost(result)) return [words.LOST, html`${outcome.is === 'not-checked' ? html`${words.NOT_CHECKED} ` : nothing}${result.subject.kind === 'question' ? words.LOST_MORE_QUESTION : words.LOST_MORE}`];
  const refusal = refusalOf(result);
  switch (refusal?.why) {
    case 'answered':
      return [words.ALREADY_ANSWERED, answeredBy(refusal.answer, view)];
    case 'question-answered':
      return [words.QUESTION_ANSWERED, html`${refusal.yes ? words.YES_BY : words.NO_BY} ${exactText(refusal.by)}, ${dateText(refusal.at, view.now, view.timeZone)}.`];
    case 'newer-version':
      return [words.NEWER_VERSION, html`${words.NEWER_VERSION_MORE}`];
    case 'record-changed':
      return [words.RECORD_CHANGED, html`${words.RECORD_CHANGED_MORE}`];
    case 'rule-ended':
      return [words.RULE_ENDED, html`${words.RULE_ENDED_MORE}`];
    case 'replaced-not-in-force':
      return [words.REPLACED_ENDED, html`${words.REPLACED_ENDED_MORE}${isOffered('reject', 'write-new') ? html` ${words.REJECT_AND_WRITE}` : nothing}`];
    case 'reach':
      return [words.TOO_FEW_PLACES, html`${words.TOO_FEW_PLACES_MORE}${isOffered('reject') ? html` ${canChange ? words.CAN_REJECT_OR_CHANGE : words.CAN_REJECT}` : nothing}`];
    case 'separate-yes':
      return [words.NEEDS_OWN_YES, isOffered('approve-without') ? html`${words.CAN_APPROVE_WITHOUT}` : nothing];
    case 'wait':
      return [words.WAIT, html`${words.NOTHING_STORED}${canAnswer ? html` ${words.TRY_AFTER} ${seconds(refusal.seconds)}.` : nothing}`];
    default:
      return [words.NOT_TAKEN, html`${words.NOTHING_STORED}${canAnswer ? html` ${words.ANSWER_AGAIN}` : nothing}`];
  }
}

/** The sentences that differ between a waiting rule, an approved one and the question about public projects. */
type Of = typeof words.OF_WAITING;

/** The names of the projects in this modal, by id. */
function projectNames({ shown, given }: ScreenSession): Map<string, string> {
  const { content } = shown?.preview ?? {};
  const own = (versionIn(shown) ?? given)?.project;
  return new Map([...(own ? [[own.id, own.name] as const] : []), ...(typeof content === 'object' ? content.flatMap(({ projects }) => projects.map(({ id, name }) => [id, name] as const)) : [])]);
}

/** The projects whose public flag is another one than the one the person went on with. */
function changedProjects(session: ScreenSession): { name: string; flag: boolean | null }[] {
  const now = session.shown?.publicNow ?? {};
  const before = session.agreed?.publicNow ?? {};
  const names = projectNames(session);
  return Object.keys(now)
    .filter((id) => id in before && now[id] !== before[id])
    .map((id) => ({ name: names.get(id) ?? id, flag: now[id] ?? null }));
}

/** Row 8 of an approved rule, by what the list of approved rules says: a newer version counts, none does, or nobody can tell. */
export function ruleGoneSays({ rules }: RulesView, rule: string | null | undefined, id: string, of: Of): { said: Said; isNewer: boolean } {
  const isNewer = 'items' in rules && rules.items.some((each) => each.rule === rule && each.id !== id);
  if (isNewer) return { said: [words.NEWER_COUNTS, html`${words.NEWER_COUNTS_MORE}`], isNewer };
  // Only a list that was read now can say that no version of the rule counts.
  return { said: [rules.state === 'read' ? of.GONE : words.VERSION_GONE, nothing], isNewer };
}

/** Row 8, by its case. */
function goneSays(session: ScreenSession, view: RulesView, of: Of): Said {
  const item = openItem(session);
  const lost = item === null ? undefined : session.unsure[`${item.kind}:${item.id}`];
  if (item?.kind !== 'rule') return [of.GONE, lost === undefined ? nothing : html`${words.CANNOT_TELL}`];
  const { said, isNewer } = ruleGoneSays(view, session.from?.rule ?? session.given?.rule, item.id, of);
  const [heading, more] = said;
  const isPublic = session.modal?.is === 'public';
  const after: Part = lost === undefined ? nothing : isPublic ? html` ${words.CANNOT_TELL_ARRIVED}` : lost === 'stop' && !isNewer ? html` ${words.CANNOT_TELL_STOP}` : nothing;
  return more === nothing ? [heading, after] : [heading, html`${more}${after}`];
}

/** The own version of the question about public projects. */
const versionOf = ({ shown, given }: ScreenSession): RuleVersion | null => versionIn(shown) ?? given;

/** What is said of a state that is not one that waits or counts. */
const stateSays = (version: RuleVersion | null, of: Of): Said => [of.STATE_NOT_KNOWN, exactText(version?.state ?? '')];

/** The version that the open modal is about. */
const ownVersion = (session: ScreenSession): RuleVersion | null => (session.modal?.is === 'public' ? versionOf(session) : versionIn(session.shown));

/** Whether that version waits (P) or is in force (R, U), or is not known. */
const isOpenState = (session: ScreenSession): boolean => canCome(openItem(session)?.kind === 'proposal' ? 'proposal' : 'rule', ownVersion(session), null);

/** What the row says; null: nothing beside the result. */
function rowSays(row: Row, session: ScreenSession, view: RulesView, of: Of, isVisible: () => boolean): Said | null {
  const { shown } = session;
  const item = openItem(session);
  const standing = standingOf(session);
  const key = item === null ? '' : `${item.kind}:${item.id}`;
  switch (row) {
    case 1:
      return session.waitingFor[key]?.result?.outcome.is === 'proof' ? [words.PROOF, html`${words.PROOF_MORE}`] : [words.ON_ITS_WAY, nothing];
    case 2: {
      const isAnswered = standing?.result.outcome.is === 'signed-out';
      return [words.SIGN_IN_ENDED, html`${isAnswered ? html`${words.NOTHING_STORED} ` : nothing}${of.SIGN_IN_FIRST}`];
    }
    case 3:
      return [words.NO_ANSWER, html`${words.NO_ANSWER_FROM} ${exactText(view.address)}. ${of.NO_ANSWER_MODAL}`];
    case 7: {
      const version = versionIn(shown);
      if (item?.kind !== 'proposal' || version?.answer == null) return null;
      const isOpen = version.answer.yes && hasPublicProject(version, view) && saysYet(version, session, view);
      return [words.ALREADY_ANSWERED, html`${answeredBy(version.answer, view)}${isOpen ? html` ${version.project === null ? words.NOT_PUBLIC_YET : words.NOT_YET_ONE}` : nothing}`];
    }
    case 8:
      return goneSays(session, view, of);
    case 4:
    case 5:
      if (shown?.detail?.content === 'unread') return [words.DETAILS_UNREAD, nothing];
      return shown?.detail?.content === 'reading' ? [of.READING_AGAIN, nothing] : null;
    case '10a': {
      const version = versionOf(session);
      const yes = publicYesInForce(version);
      if (yes !== null) return [words.PUBLIC_HAVE_IT, html`${words.FOR_PUBLIC_BY} ${exactText(yes.by)}, ${dateText(yes.at, view.now, view.timeZone)}.`];
      // A version that is not in force is with no project, so nothing is said of who has it.
      return version?.project == null || version.state !== 'in-force' ? [words.NOBODY_NEEDS_IT, nothing] : [words.NOW_PRIVATE, html`${words.NOW_PRIVATE_MORE}`];
    }
    case '11a':
      return [words.PROJECT_NOT_KNOWN, html`${words.PROJECT_NOT_KNOWN_MORE}`];
    case 9:
      return [words.DETAILS_READING, nothing];
    case 10:
      return [words.DETAILS_UNREAD, nothing];
    case 11: {
      const changed = changedProjects(session);
      const isOpen = isOpenState(session);
      // Without the parts about a yes nothing else shows what is new.
      const [state, name] = stateSays(ownVersion(session), of);
      return [
        of.IT_CHANGED,
        html`${isOpen ? of.IT_CHANGED_MORE : words.OF_APPROVED.IT_CHANGED_MORE}
        ${isOpen ? nothing : html`<div>${state} ${name}</div>`}
        ${isOpen && changed.length === 0 && !isVisible() ? html`<div>${words.CHANGE_NOT_SHOWN}</div>` : nothing}
        ${changed.map(({ name, flag }) => html`<div>${exactText(name)} ${flag === null ? words.IS_NOT_KNOWN_NOW : flag ? words.IS_PUBLIC_NOW : words.IS_PRIVATE_NOW}</div>`)}`,
      ];
    }
    case 12:
      return stateSays(ownVersion(session), of);
    case 13:
      return [of.TEXT_MISSING, nothing];
    case 14:
      if (shown?.preview == null || shown.preview.content === 'missing') return [of.PREVIEW_MISSING, nothing];
      if (shown.preview.content === 'reading') return [of.PREVIEW_READING, nothing];
      return [whyOf(session) === 'separate-yes' ? of.PREVIEW_UNREAD_ONLY : of.PREVIEW_UNREAD, nothing];
    default:
      return null;
  }
}

/** One notice. Another `key` makes a new one, which is announced. */
export const notice = ([heading, more]: Said, key: string, tone: 'neutral' | 'warning', row: Row): Part =>
  html`${keyed(key, html`<ocelle-notice announce tone=${tone} data-row=${row}><strong slot="heading">${heading}</strong>${more === nothing ? nothing : html`<div>${more}</div>`}</ocelle-notice>`)}`;

/** The number of what the row is about, so that a second one of the same kind is announced too (plan D15). */
export function rowKey(row: Row, { shown }: ScreenSession, result: Result | undefined): string {
  if (row === 10 || row === 11 || row === 14) return [row, shown?.detail?.order, shown?.preview?.order].join();
  // That a second reading begins, and that it failed.
  if (row === 4 || row === 5) return [row, result?.order, shown?.detail?.content].map(String).join();
  return [row, typeof row === 'number' && row < 9 ? result?.order : undefined].join();
}

/** Texts from Kiblet in the notices, by the field they belong to: they get their warning before the notice (FR-009). */
function hiddenHere(row: Row, session: ScreenSession, result: Result | undefined, isNamed: boolean): Part {
  const refusal = result === undefined ? null : refusalOf(result);
  const version = ownVersion(session);
  const by = [
    refusal?.why === 'answered' ? refusal.answer.by : refusal?.why === 'question-answered' ? refusal.by : '',
    row === 7 && openItem(session)?.kind === 'proposal' ? (version?.answer?.by ?? '') : '',
    session.modal?.is === 'public' ? (session.modal.answer?.by ?? '') : '',
  ];
  // The other modals name the state in the warning about the whole rule.
  const isStateShown = session.modal?.is === 'public' && (row === 12 || (row === 11 && !isOpenState(session)));
  const names = [...(row === 11 ? changedProjects(session).map(({ name }) => name) : []), ...(isNamed ? [version?.project?.name ?? ''] : [])];
  const marked = [...(by.some(isHidden) ? ['answer'] : []), ...(row === '10a' && isHidden(publicYesInForce(version)?.by ?? '') ? ['publicApproval'] : []), ...(names.some(isHidden) ? ['project'] : []), ...(isStateShown && isHidden(version?.state ?? '') ? ['state'] : [])];
  return warning({ marked, unmarked: [] }, openItem(session)?.kind === 'question' ? words.RECORD_HIDDEN_HEADING : words.HIDDEN_HEADING);
}

/** The notices about the last answer and about the state of the item. `isNamed`: the first line names the rule's project. */
export function answerState(session: ScreenSession, view: RulesView, of: Of, isVisible: () => boolean, isNamed = false): Part {
  const offer = offers(session);
  if (offer === null) return nothing;
  const { row, actions } = offer;
  const standing = standingOf(session);
  const result = standing === null || standing.isOver || standing.result.outcome.is === 'stored' ? undefined : standing.result;
  const said = rowSays(row, session, view, of, isVisible);
  // Rows 1 to 3 are about the screen or an answer that is out; the last result is said again after them.
  // What the details say of an answer, or that the item is gone, takes the place of the last result.
  const isHeld = row === 1 || row === 2 || row === 3 || row === 8 || (row === 7 && said !== null);
  const told = isHeld ? undefined : result;
  const about = told === undefined ? nothing : notice(resultSays(told, view, actions, offer.canChange), `result ${told.order}`, 'warning', row);
  return html`${hiddenHere(row, session, told, isNamed)}${about}${said === null ? nothing : notice(said, rowKey(row, session, result), row === 1 || row === 9 ? 'neutral' : 'warning', row)}`;
}

/** What the person went on with, if it is of this version: after a refusal for a newer one it is of the one before. */
export const ownContent = <T extends { version: RuleVersion }>(content: T | null, id: string): T | null => (content?.version.id === id ? content : null);

/** The body of a modal that has nothing to show of its rule. */
export const withoutText = (state: Part): Part => html`<div data-modal><div data-start data-stack tabindex="-1" autofocus>${state}</div></div>`;

/** What a confirmation asks, with the text that it is about; `more` follows it. */
export function confirmation(question: string, version: RuleVersion, more: Part = nothing): Part {
  return html`<div data-modal data-confirm><div data-start tabindex="-1" autofocus>${question}</div>${warning(hiddenInText(version))}${wordForWord(version.text)}${more}</div>`;
}

type Variant = 'primary' | 'secondary' | 'quiet';
/** The ways into the form are no presses: `change` is offered beside the actions. */
type Button = Action | 'change';
const BUTTONS: readonly (readonly [Button, string, Variant])[] = [
  ['approve', words.APPROVE, 'primary'],
  ['approve-without', words.APPROVE_WITHOUT, 'primary'],
  ['save', words.SAVE, 'primary'],
  ['save-anyway', words.SAVE_ANYWAY, 'primary'],
  ['save-without', words.SAVE_WITHOUT, 'primary'],
  ['check-save', words.CHECK_SAVE, 'primary'],
  ['answer-yes', words.IS_DECIDED, 'primary'],
  ['answer-no', words.LEAVE_OUT, 'secondary'],
  ['go-on', words.GO_ON, 'primary'],
  ['read-again', words.READ_AGAIN, 'primary'],
  ['sign-in', words.SIGN_IN_AGAIN, 'primary'],
  ['give-to-public', words.GIVE_TO_PUBLIC, 'primary'],
  ['write-new', words.WRITE_NEW, 'primary'],
  ['change', words.CHANGE_TEXT, 'secondary'],
  ['ask-public', words.GIVE_TO_PUBLIC, 'secondary'],
  ['reject', words.REJECT, 'quiet'],
  ['stop', words.STOP, 'quiet'],
  ['confirm-reject', words.REJECT, 'primary'],
  ['confirm-stop', words.STOP, 'primary'],
  ['back', words.BACK, 'secondary'],
];

/** The actions of the row; `names`: other words for some of them. Keyed: a button that has the focus must never become another one, such as "Go on" becoming "Approve". */
export function buttons(session: ScreenSession, act: Act, names: Partial<Record<Button, string>> = {}): Part {
  const { actions = [], canChange = false } = offers(session) ?? {};
  const offered: readonly Button[] = canChange ? [...actions, 'change'] : actions;
  const isRule = openItem(session)?.kind === 'rule';
  const activate = (button: Button): void => act(button === 'change' || button === 'write-new' ? { is: 'open-form', how: button } : { is: 'press', action: button });
  return html`${repeat(
    BUTTONS.filter(([button]) => offered.includes(button)),
    ([button]) => button,
    ([button, name, variant]) =>
      html`<ocelle-button slot="footer" data-action=${button} variant=${variant} @ocelle-button-activate=${() => activate(button)}>${names[button] ?? (button === 'change' && isRule ? words.CHANGE : name)}</ocelle-button>`,
  )}`;
}
