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
import { isLost, openItem, refusalOf, standingOf } from '../../logic/state.ts';
import type { Action, ScreenSession } from '../../logic/state.ts';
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
type Said = readonly [heading: string, more: Part];

/** The reason of the refusal that stands for the open item. */
export function whyOf(session: Pick<ScreenSession, 'modal' | 'standing'>): Refusal['why'] | undefined {
  const standing = standingOf(session);
  return standing === null || standing.isOver ? undefined : refusalOf(standing.result)?.why;
}

const seconds = (count: number): string => (count < 90 ? words.inSeconds(count) : words.inMinutes(Math.ceil(count / 60)));

const answeredBy = ({ yes, by, at }: Answer, view: RulesView): Part =>
  html`${yes ? words.APPROVED_BY : words.REJECTED_BY} ${exactText(by)}, ${dateText(at, view.now, view.timeZone)}.`;

/** What a result says, in the modal and in a message. */
export function resultSays(result: Result, view: RulesView): Said {
  const { outcome } = result;
  if (outcome.is === 'proof') return [words.PROOF, html`${words.PROOF_MORE}`];
  if (outcome.is === 'no-proof') return [words.NO_PROOF, html`${words.NO_PROOF_MORE}`];
  if (outcome.is === 'signed-out' || outcome.is === 'not-stored') return [words.NOTHING_STORED, html`${words.ANSWER_AGAIN}`];
  if (isLost(result)) return [words.LOST, html`${outcome.is === 'not-checked' ? html`${words.NOT_CHECKED} ` : nothing}${words.LOST_MORE}`];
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
      return [words.REPLACED_ENDED, html`${words.REPLACED_ENDED_MORE}`];
    case 'reach':
      return [words.TOO_FEW_PLACES, html`${words.TOO_FEW_PLACES_MORE}`];
    case 'separate-yes':
      return [words.NEEDS_OWN_YES, html`${words.NEEDS_OWN_YES_MORE}`];
    case 'wait':
      return [words.WAIT, html`${words.NOTHING_STORED} ${words.TRY_AFTER} ${seconds(refusal.seconds)}.`];
    default:
      return [words.NOT_TAKEN, html`${words.NOTHING_STORED} ${words.ANSWER_AGAIN}`];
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

/** What the row says; null: nothing beside the result. */
function rowSays(row: number, session: ScreenSession, view: RulesView, of: Of, isVisible: () => boolean): Said | null {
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
      const answer = versionIn(shown)?.answer;
      return standing === null && answer != null ? [words.ALREADY_ANSWERED, answeredBy(answer, view)] : null;
    }
    case 8:
      return [of.GONE, session.unsure.includes(key) ? html`${words.CANNOT_TELL}` : nothing];
    case 9:
      return [words.DETAILS_READING, nothing];
    case 10:
      return [words.DETAILS_UNREAD, nothing];
    case 11: {
      const changed = changedProjects(session);
      return [
        words.IT_CHANGED,
        html`${of.IT_CHANGED_MORE}
        ${changed.length === 0 && !isVisible() ? html`<div>${words.CHANGE_NOT_SHOWN}</div>` : nothing}
        ${changed.map(({ name, flag }) => html`<div>${exactText(name)} ${flag === null ? words.IS_NOT_KNOWN_NOW : flag ? words.IS_PUBLIC_NOW : words.IS_PRIVATE_NOW}</div>`)}`,
      ];
    }
    case 12:
      return [of.STATE_NOT_KNOWN, exactText(versionIn(shown)?.state ?? '')];
    case 13:
      return [of.TEXT_MISSING, nothing];
    case 14:
      return [shown?.preview?.content === 'reading' ? of.PREVIEW_READING : of.PREVIEW_UNREAD, nothing];
    default:
      return null;
  }
}

/** The number of what the row is about, so that a second one of the same kind is announced too (plan D15). */
function rowKey(row: number, { shown }: ScreenSession, result: Result | undefined): string {
  return [row, row < 9 ? result?.order : undefined, ...([10, 11, 14].includes(row) ? [shown?.detail?.order, shown?.preview?.order] : [])].join();
}

/** Texts from Kiblet in the notices, by the field they belong to: they get their warning before the notice (FR-009). */
function hiddenHere(row: number, session: ScreenSession, result: Result | undefined): Part {
  const refusal = result === undefined ? null : refusalOf(result);
  const by = refusal?.why === 'answered' ? refusal.answer.by : refusal?.why === 'question-answered' ? refusal.by : '';
  const names = row === 11 ? changedProjects(session).map(({ name }) => name) : [];
  const marked = [...(isHidden(by) ? ['answer'] : []), ...(names.some(isHidden) ? ['project'] : [])];
  return warning({ marked, unmarked: [] });
}

/** The notices about the last answer and about the state of the item. */
export function answerState(session: ScreenSession, view: RulesView, of: Of, isVisible: () => boolean): Part {
  const offer = offers(session);
  if (offer === null) return nothing;
  const { row } = offer;
  const standing = standingOf(session);
  const result = standing === null || standing.isOver || standing.result.outcome.is === 'stored' ? undefined : standing.result;
  const notice = ([heading, more]: Said, key: string, tone: 'neutral' | 'warning'): Part =>
    html`${keyed(key, html`<ocelle-notice announce tone=${tone} data-row=${row}><strong slot="heading">${heading}</strong>${more === nothing ? nothing : html`<div>${more}</div>`}</ocelle-notice>`)}`;
  const said = rowSays(row, session, view, of, isVisible);
  // Rows 1 to 3 are about the screen or an answer that is out; the last result is said again after them.
  const about = result !== undefined && row > 3 ? notice(resultSays(result, view), `result ${result.order}`, 'warning') : nothing;
  return html`${hiddenHere(row, session, result)}${about}${said === null ? nothing : notice(said, rowKey(row, session, result), row === 1 || row === 9 ? 'neutral' : 'warning')}`;
}

/** The body of a modal that has nothing to show of its rule. */
export const withoutText = (state: Part): Part => html`<div data-modal><div data-start tabindex="-1" autofocus>${state}</div></div>`;

/** What a confirmation asks, with the text that it is about; `more` follows it. */
export function confirmation(question: string, version: RuleVersion, more: Part = nothing): Part {
  return html`<div data-modal data-confirm><div data-start tabindex="-1" autofocus>${question}</div>${warning(hiddenInText(version))}${wordForWord(version.text)}${more}</div>`;
}

type Variant = 'primary' | 'secondary' | 'quiet';
const BUTTONS: readonly (readonly [Action, string, Variant])[] = [
  ['approve', words.APPROVE, 'primary'],
  ['approve-without', words.APPROVE_WITHOUT, 'primary'],
  ['go-on', words.GO_ON, 'primary'],
  ['read-again', words.READ_AGAIN, 'primary'],
  ['sign-in', words.SIGN_IN_AGAIN, 'primary'],
  ['give-to-public', words.GIVE_TO_PUBLIC, 'primary'],
  // Phase 5 connects this one to the form.
  ['write-new', words.WRITE_NEW, 'primary'],
  ['ask-public', words.GIVE_TO_PUBLIC, 'secondary'],
  ['reject', words.REJECT, 'quiet'],
  ['stop', words.STOP, 'quiet'],
  ['confirm-reject', words.REJECT, 'primary'],
  ['confirm-stop', words.STOP, 'primary'],
  ['back', words.BACK, 'secondary'],
];

/** The actions of the row. Keyed: a button that has the focus must never become another one, such as "Go on" becoming "Approve". */
export function buttons(session: ScreenSession, act: Act): Part {
  const offered = offers(session)?.actions ?? [];
  return html`${repeat(
    BUTTONS.filter(([action]) => offered.includes(action)),
    ([action]) => action,
    ([action, name, variant]) => html`<ocelle-button slot="footer" data-action=${action} variant=${variant} @ocelle-button-activate=${() => act({ is: 'press', action })}>${name}</ocelle-button>`,
  )}`;
}
