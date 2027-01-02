// Questions about decision records (US6, RUL-10): their tiles, and the modal with the record and why Kiblet asks. What each row
// of the answer table says is in answer-parts.ts.
import '@ocelle/elements/ocelle-action-row.js';
import '@ocelle/elements/ocelle-pill-tag.js';
import { html, nothing } from 'lit';
import type { TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import * as words from '../../defaults/words.ts';
import { dateText } from '../../logic/dates.ts';
import { questionContent } from '../../logic/differences.ts';
import { plainText, shortened } from '../../logic/hidden.ts';
import { offers } from '../../logic/offers.ts';
import { isNotAnswered } from '../../logic/state.ts';
import type { ScreenSession } from '../../logic/state.ts';
import { canComeTo } from '../../logic/tocome.ts';
import type { QuestionDetail, QuestionSummary, RulesView } from '../../types.ts';
import { answerState, buttons, withoutText } from './answer-parts.ts';
import type { ModalParts } from './answer-parts.ts';
import { factList, isHidden, section, warning, wordForWord } from './content-parts.ts';
import type { Hidden, Part } from './content-parts.ts';
import { exactText } from './exact-text.ts';
import type { Act } from './state-parts.ts';

/** What the tile has of a question, and the rest once it was read. */
type Shown = QuestionSummary & Partial<QuestionDetail>;

/** The fields with a hidden character: the ones where the screen marks it, and those only Kiblet names (FR-009, FR-010). */
function hiddenIn({ title, file, revision = '', text = '', earlierText = null, reasons = [], hiddenCharacters }: Shown): Hidden {
  const texts = { title: [title], text: [text], earlierText: [earlierText ?? ''], reasons: reasons.flatMap((each) => [each.words, each.sentence ?? '']), file: [file], revision: [revision] };
  const marked = Object.entries(texts).flatMap(([field, all]) => (all.some(isHidden) ? [field] : []));
  return { marked, unmarked: hiddenCharacters.filter((field) => !marked.includes(field)) };
}

function tile(item: QuestionSummary, session: ScreenSession, act: Act): TemplateResult {
  const { id, number, title, file } = item;
  const { pieces, cut } = shortened(title);
  const { marked, unmarked } = hiddenIn(item);
  return html`<ocelle-action-row
    layout="card"
    row-id=${id}
    data-kind="question"
    label=${plainText(pieces)}
    @ocelle-action-row-activate=${() => act({ is: 'open-item', kind: 'question', id })}
    >${exactText(pieces, 'brackets')}<span slot="description">${words.DECISION_RECORD} ${number}: ${exactText(file, 'brackets')}</span>
    ${cut ? html`<span slot="description">${words.SHORTENED}</span>` : nothing}
    ${isNotAnswered(session, { kind: 'question', id }) ? html`<ocelle-pill-tag slot="tags" status="danger">${words.TAG_NOT_ANSWERED}</ocelle-pill-tag>` : nothing}
    <ocelle-pill-tag slot="tags" status="info">${words.TAG_NOT_CLEAR}</ocelle-pill-tag>
    ${marked.length + unmarked.length > 0 ? html`<ocelle-pill-tag slot="tags" status="warning">${words.TAG_CHECK}</ocelle-pill-tag>` : nothing}</ocelle-action-row
  >`;
}

export const questionTiles = (items: readonly QuestionSummary[], session: ScreenSession, act: Act): TemplateResult =>
  html`<div data-mosaic-frame>
    <div data-mosaic>${repeat(items, ({ id }) => id, (item) => tile(item, session, act))}</div>
  </div>`;

const reason = ({ decision, words: found, sentence }: QuestionDetail['reasons'][number]): Part => html`<li>
  <div>${decision === null ? nothing : html`${words.DECISION} ${decision}: `}${words.RECORD_SAYS} “${exactText(found)}”.</div>
  ${sentence === null ? nothing : html`<div data-quote>${exactText(sentence)}</div>`}
</li>`;

/** Everything that was read of the record. `isOpen`: it can still be answered; else nothing is said of a yes. */
function record({ reasons, text, earlierText, decisions, revision, since }: QuestionDetail, view: RulesView, isOpen: boolean): Part {
  return html`${section(words.WHY_KIBLET_ASKS, html`<div>${words.DOES_NOT_GUESS}</div><ul>${reasons.map(reason)}</ul>`)}
  ${section(words.THE_RECORD, wordForWord(text))}
  ${isOpen ? html`<div>${words.YES_MEANS} ${words.ONLY_ONCE}</div>` : nothing}
  ${isOpen && earlierText !== null ? section(words.EARLIER_TEXT, wordForWord(earlierText)) : nothing}
  ${factList([
    ...(decisions.length === 0 ? [] : [[words.DECISIONS, html`${decisions.join(', ')}`] as const]),
    [words.REVISION, exactText(revision)],
    [words.ASKS_SINCE, html`${dateText(since, view.now, view.timeZone)}`],
  ])}`;
}

/** The first line, and the parts after the state. The name of the record follows the warning if a character in it is hidden. */
function contentParts(item: Shown, full: QuestionDetail | null, view: RulesView, isOpen: boolean): [Part, Part, Part] {
  const { number, title, file } = item;
  const hidden = hiddenIn(isOpen ? item : { ...item, earlierText: null, hiddenCharacters: item.hiddenCharacters.filter((field) => field !== 'earlierText') });
  const isNamed = ![...hidden.marked, ...hidden.unmarked].some((field) => field === 'title' || field === 'file');
  const name = html`<span>${exactText(title)}</span><span>${exactText(file)}</span>`;
  return [
    html`<div data-start data-line tabindex="-1" autofocus><span>${words.DECISION_RECORD} ${number}${isNamed ? ':' : nothing}</span>${isNamed ? name : nothing}</div>`,
    html`${warning(hidden, words.RECORD_HIDDEN_HEADING, words.QUESTION_FIELD_NAMES)}${isNamed ? nothing : html`<div data-line>${name}</div>`}`,
    full === null ? nothing : record(full, view, isOpen),
  ];
}

/** Whether the modal shows something else now than what the person went on with. */
function isVisible(session: ScreenSession, view: RulesView): boolean {
  const [now, before] = [questionContent(session.shown), questionContent(session.agreed)].map((each) => each && JSON.stringify(contentParts(each, each, view, true)));
  return now !== before;
}

/** The parts of the dialog. */
export function questionModal(session: ScreenSession, view: RulesView, act: Act): ModalParts | null {
  if (session.modal?.is !== 'item') return null;
  const { id } = session.modal;
  const { last } = session;
  const full = questionContent(session.shown) ?? (last !== null && 'seen' in last ? last : null) ?? questionContent(session.agreed);
  const item: Shown | undefined = full ?? ('items' in view.questions ? view.questions.items.find((each) => each.id === id) : undefined);
  const isOpen = canComeTo(session, 'question', id, null, offers(session)?.row ?? null);
  const state = answerState(session, view, words.OF_QUESTION, () => isVisible(session, view));
  const label = isOpen ? words.QUESTION_TITLE : words.QUESTION_TITLE_OVER;
  const footer = buttons(session, act);
  if (item === undefined) return { label, body: withoutText(state), footer };
  const [first, named, rest] = contentParts(item, full, view, isOpen);
  return { label, footer, body: html`<div data-modal>${first} ${named} ${state} ${rest}</div>` };
}
