// The mosaic: the three tabs, the tiles, the messages above the tabs and what a tab says without tiles.
import '@ocelle/elements/ocelle-action-row.js';
import '@ocelle/elements/ocelle-button.js';
import '@ocelle/elements/ocelle-empty-state.js';
import '@ocelle/elements/ocelle-icon.js';
import '@ocelle/elements/ocelle-pill-tag.js';
import '@ocelle/elements/ocelle-tab-panel.js';
import '@ocelle/elements/ocelle-tab.js';
import '@ocelle/elements/ocelle-tabs.js';
import { html, nothing } from 'lit';
import type { TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { repeat } from 'lit/directives/repeat.js';
import * as words from '../../defaults/words.ts';
import { numberOf } from '../../logic/count.ts';
import { dateText } from '../../logic/dates.ts';
import { plainText, shortened } from '../../logic/hidden.ts';
import { needsPublicYes } from '../../logic/publicreach.ts';
import { inOrder, isNotAnswered } from '../../logic/state.ts';
import type { ScreenSession } from '../../logic/state.ts';
import type { ItemKind, List, Message, Proposal, Result, RulesView, RuleVersion } from '../../types.ts';
import { exactText } from './exact-text.ts';
import { answeredBy, resultSays } from './answer-parts.ts';
import { hiddenFields } from './content-parts.ts';
import type { Part } from './content-parts.ts';
import { readingState } from './state-parts.ts';
import type { Act, Announce } from './state-parts.ts';

const place = ({ project }: RuleVersion): TemplateResult => (project === null ? html`${words.ALL_PROJECTS}` : exactText(project.name, 'brackets'));

type Tag = readonly ['neutral' | 'info' | 'warning' | 'danger', string];

/** The tags of a waiting or an approved rule. */
function tagsOf(kind: ItemKind, item: RuleVersion | Proposal, session: ScreenSession): Tag[] {
  const { marked, unmarked } = hiddenFields(item);
  const tags: (Tag | false)[] = [
    isNotAnswered(session, { kind, id: item.id }) && ['danger', words.TAG_NOT_ANSWERED],
    item.priority === 'P0' && ['danger', words.HIGH_PRIORITY],
    'hasVersionInForce' in item && item.hasVersionInForce !== null && (item.hasVersionInForce ? ['info', words.TAG_CHANGE] : ['neutral', words.TAG_NEW]),
    item.project?.public === true && ['warning', words.TAG_PUBLIC],
    kind === 'rule' && needsPublicYes(item) && ['info', item.project === null ? words.ONLY_PRIVATE : words.NO_PROJECT_YET_TAG],
    marked.length + unmarked.length > 0 && ['warning', words.TAG_CHECK],
  ];
  return tags.filter((tag) => tag !== false);
}

function tile(kind: 'proposal' | 'rule', item: RuleVersion | Proposal, session: ScreenSession, view: RulesView, act: Act): TemplateResult {
  const { pieces, cut } = shortened(item.text);
  const when = kind === 'proposal' ? dateText(item.proposedAt, view.now, view.timeZone) : item.answer === null ? '' : `${words.APPROVED_ON} ${dateText(item.answer.at, view.now, view.timeZone)}`;
  return html`<ocelle-action-row
    layout="card"
    row-id=${item.id}
    data-kind=${kind}
    label=${plainText(pieces)}
    ?data-high=${item.priority === 'P0'}
    @ocelle-action-row-activate=${() => act({ is: 'open-item', kind, id: item.id })}
    >${exactText(pieces, 'brackets')}<span slot="description" data-ends><span>${place(item)}</span> <span data-date>${when}</span></span>
    ${cut ? html`<span slot="description">${words.SHORTENED}</span>` : nothing}
    ${tagsOf(kind, item, session).map(([status, name]) => html`<ocelle-pill-tag slot="tags" status=${status}>${name}</ocelle-pill-tag>`)}</ocelle-action-row
  >`;
}

const tilesOf = <T extends RuleVersion>(kind: 'proposal' | 'rule', items: readonly T[], session: ScreenSession, view: RulesView, act: Act): TemplateResult =>
  html`<div data-mosaic-frame>
    <div data-mosaic>${repeat(inOrder(items), ({ rule }) => rule, (item) => tile(kind, item, session, view, act))}</div>
  </div>`;

const again = (act: Act): TemplateResult =>
  html`<ocelle-button @ocelle-button-activate=${() => act({ is: 'press', action: 'retry' })}>${words.TRY_AGAIN}</ocelle-button>`;

function proposals(session: ScreenSession, list: List<Proposal>, view: RulesView, act: Act, announce: Announce): TemplateResult {
  if (!('items' in list)) return withoutItems('proposals', list, act, announce);
  if (list.items.length === 0) {
    return html`<ocelle-empty-state variant="panel">
      <ocelle-icon slot="visual" name="inbox"></ocelle-icon>
      <h2 slot="heading">${words.NOTHING_WAITS}</h2>
      <p>${words.NOTHING_WAITS_MORE}</p>
      <ocelle-button slot="actions" @ocelle-button-activate=${() => act({ is: 'press', action: 'see-rules' })}>${words.SEE_APPROVED}</ocelle-button>
    </ocelle-empty-state>`;
  }
  return tilesOf('proposal', list.items, session, view, act);
}

function withoutItems(tab: ScreenSession['tab'], list: List<unknown>, act: Act, announce: Announce): TemplateResult {
  if (list.state === 'reading') return readingState(announce(`reading ${tab}`));
  return html`<ocelle-notice tone="warning"><strong slot="heading">${words.LIST_UNREAD}</strong>
    <div data-actions>${again(act)}</div></ocelle-notice>`;
}

function rules(session: ScreenSession, view: RulesView, act: Act, announce: Announce): TemplateResult {
  if (!('items' in view.rules)) return withoutItems('rules', view.rules, act, announce);
  if (view.rules.items.length > 0) return tilesOf('rule', view.rules.items, session, view, act);
  return html`<ocelle-empty-state variant="panel">
    <h2 slot="heading">${words.NO_APPROVED_RULES}</h2>
    <p>${words.NO_APPROVED_RULES_MORE}</p>
  </ocelle-empty-state>`;
}

/** What a stored answer did. `isGiven`: another message says that public projects have the rule now. */
function doneText({ action, outcome }: Message['result'], isGiven: boolean): string {
  if (action === 'reject') return words.REJECTED_MESSAGE;
  if (action === 'stop') return words.STOPPED_MESSAGE;
  if (action === 'give-to-public') return words.GIVEN_MESSAGE;
  const version = outcome.is === 'stored' ? outcome.version : null;
  if (isGiven || !needsPublicYes(version)) return words.APPROVED_MESSAGE;
  return version.project === null ? words.APPROVED_NOT_PUBLIC : words.APPROVED_NOT_YET;
}

/** Whether another message says that this approved version was given to public projects. Two rules can have the same text, so the version counts. */
const isGivenBy = ({ subject }: Result, all: readonly Message[]): boolean =>
  subject.kind === 'proposal' &&
  all.some(({ result: { action, outcome, subject: other } }) => action === 'give-to-public' && outcome.is === 'stored' && other.kind === 'rule' && other.id === subject.id);

/** What the message about a stored answer says. After a loss it names who approved it: that can have been somebody else. */
function doneSays({ result, answer }: Message, isGiven: boolean, view: RulesView): Part {
  if (answer === undefined || result.outcome.is !== 'stored') return html`${doneText(result, isGiven)}`;
  return html`${answeredBy(answer, view)}${isGiven ? nothing : html` ${result.outcome.version?.project == null ? words.NOT_PUBLIC_YET : words.NOT_YET_ONE}`}`;
}

function message(each: Message, all: readonly Message[], view: RulesView, act: Act): TemplateResult {
  const { result, about } = each;
  const { order, outcome } = result;
  const { pieces } = shortened(about);
  const button = (action: 'close-message' | 'open-message', name: string): TemplateResult =>
    html`<div data-actions><ocelle-button @ocelle-button-activate=${() => act({ is: 'press', action, message: order })}>${name}</ocelle-button></div>`;
  const isDone = outcome.is === 'stored';
  const [heading, more] = isDone ? [doneSays(each, isGivenBy(result, all), view), nothing] : resultSays(result, view);
  return html`<ocelle-notice announce tone=${isDone ? 'success' : outcome.is === 'proof' ? 'neutral' : 'warning'}><strong slot="heading">${heading}</strong>
    <div data-stack>
      <div>${exactText(pieces, 'brackets')}</div>
      ${more === nothing ? nothing : html`<div>${more}</div>`}
      ${isDone ? button('close-message', words.CLOSE_MESSAGE) : outcome.is === 'proof' ? nothing : button('open-message', words.OPEN_RULE)}
    </div></ocelle-notice
  >`;
}

const label = (name: string, list: List<unknown>): TemplateResult => {
  const number = numberOf(list);
  return html`${name}${number === null ? nothing : html` <ocelle-pill-tag density="compact">${number}</ocelle-pill-tag>`}`;
};

// Keyed, here and in `readingState`: the library announces a notice that is new, not one that begins to announce.
const outOfDate = (act: Act, announce: boolean): TemplateResult =>
  html`${keyed(
    announce,
    html`<ocelle-notice ?announce=${announce} tone="warning"><strong slot="heading">${words.OUT_OF_DATE}</strong>
      <div data-stack>
        <span>${words.OUT_OF_DATE_MORE}</span>
        <div data-actions>${again(act)}</div>
      </div></ocelle-notice
    >`,
  )}`;

export function mosaic(session: ScreenSession, view: RulesView, act: Act, announce: Announce): TemplateResult {
  const isOld = [view.proposals, view.rules, view.questions].some(({ state }) => state === 'out-of-date');
  return html`<div data-stack>
    ${repeat(session.messages, ({ result }) => result.order, (each) => message(each, session.messages, view, act))}
    ${isOld ? outOfDate(act, announce('out of date')) : nothing}
    <ocelle-tabs
      label=${words.TABS_LABEL}
      .value=${session.tab}
      @ocelle-tabs-change=${(event: CustomEvent<{ value: string }>) => act({ is: 'choose-tab', tab: event.detail.value as ScreenSession['tab'] })}
    >
      <ocelle-tab value="proposals">${label(words.TAB_WAITING, view.proposals)}</ocelle-tab>
      <ocelle-tab value="rules">${label(words.TAB_APPROVED, view.rules)}</ocelle-tab>
      <ocelle-tab value="questions">${label(words.TAB_QUESTIONS, view.questions)}</ocelle-tab>
      <ocelle-tab-panel>${proposals(session, view.proposals, view, act, announce)}</ocelle-tab-panel>
      <ocelle-tab-panel>${rules(session, view, act, announce)}</ocelle-tab-panel>
      <ocelle-tab-panel>${'items' in view.questions ? nothing : withoutItems('questions', view.questions, act, announce)}</ocelle-tab-panel>
    </ocelle-tabs>
  </div>`;
}
