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
import { inOrder } from '../../logic/session.ts';
import type { ScreenSession } from '../../logic/session.ts';
import type { List, Message, Proposal, RulesView } from '../../types.ts';
import { exactText } from './exact-text.ts';
import { hiddenFields } from './proposal-parts.ts';
import { readingState } from './state-parts.ts';
import type { Act, Announce } from './state-parts.ts';

const place = ({ project }: Proposal): TemplateResult => (project === null ? html`${words.ALL_PROJECTS}` : exactText(project.name, 'brackets'));

function tags(item: Proposal): TemplateResult {
  const { marked, unmarked } = hiddenFields(item);
  return html`${item.priority === 'P0' ? html`<ocelle-pill-tag slot="tags" status="danger">${words.HIGH_PRIORITY}</ocelle-pill-tag>` : nothing}
    ${item.hasVersionInForce === null
      ? nothing
      : item.hasVersionInForce
        ? html`<ocelle-pill-tag slot="tags" status="info">${words.TAG_CHANGE}</ocelle-pill-tag>`
        : html`<ocelle-pill-tag slot="tags" status="neutral">${words.TAG_NEW}</ocelle-pill-tag>`}
    ${item.project?.public === true ? html`<ocelle-pill-tag slot="tags" status="warning">${words.TAG_PUBLIC}</ocelle-pill-tag>` : nothing}
    ${marked.length + unmarked.length > 0 ? html`<ocelle-pill-tag slot="tags" status="warning">${words.TAG_CHECK}</ocelle-pill-tag>` : nothing}`;
}

function tile(item: Proposal, view: RulesView, act: Act): TemplateResult {
  const { pieces, cut } = shortened(item.text);
  return html`<ocelle-action-row
    layout="card"
    row-id=${item.id}
    label=${plainText(pieces)}
    ?data-high=${item.priority === 'P0'}
    @ocelle-action-row-activate=${() => act({ is: 'open-item', kind: 'proposal', id: item.id })}
    >${exactText(pieces, 'brackets')}<span slot="description" data-ends
      ><span>${place(item)}</span> <span data-date>${dateText(item.proposedAt, view.now, view.timeZone)}</span></span
    >
    ${cut ? html`<span slot="description">${words.SHORTENED}</span>` : nothing} ${tags(item)}</ocelle-action-row
  >`;
}

const again = (act: Act): TemplateResult =>
  html`<ocelle-button @ocelle-button-activate=${() => act({ is: 'press', action: 'retry' })}>${words.TRY_AGAIN}</ocelle-button>`;

function proposals(list: List<Proposal>, view: RulesView, act: Act, announce: Announce): TemplateResult {
  if (!('items' in list)) return withoutItems('proposals', list, act, announce);
  if (list.items.length === 0) {
    return html`<ocelle-empty-state variant="panel">
      <ocelle-icon slot="visual" name="inbox"></ocelle-icon>
      <h2 slot="heading">${words.NOTHING_WAITS}</h2>
      <p>${words.NOTHING_WAITS_MORE}</p>
      <ocelle-button slot="actions" @ocelle-button-activate=${() => act({ is: 'press', action: 'see-rules' })}>${words.SEE_APPROVED}</ocelle-button>
    </ocelle-empty-state>`;
  }
  return html`<div data-mosaic-frame>
    <div data-mosaic>${repeat(inOrder(list.items), ({ rule }) => rule, (item) => tile(item, view, act))}</div>
  </div>`;
}

function withoutItems(tab: ScreenSession['tab'], list: List<unknown>, act: Act, announce: Announce): TemplateResult {
  if (list.state === 'reading') return readingState(announce(`reading ${tab}`));
  return html`<ocelle-notice tone="warning"><strong slot="heading">${words.LIST_UNREAD}</strong>
    <div data-actions>${again(act)}</div></ocelle-notice>`;
}

function rules(view: RulesView, act: Act, announce: Announce): TemplateResult | typeof nothing {
  if (!('items' in view.rules)) return withoutItems('rules', view.rules, act, announce);
  // The tiles of approved rules follow in phase 4.
  if (view.rules.items.length > 0) return nothing;
  return html`<ocelle-empty-state variant="panel">
    <h2 slot="heading">${words.NO_APPROVED_RULES}</h2>
    <p>${words.NO_APPROVED_RULES_MORE}</p>
  </ocelle-empty-state>`;
}

function messageText({ result }: Message): string {
  if (result.action === 'reject') return words.REJECTED_MESSAGE;
  const version = result.outcome.is === 'stored' ? result.outcome.version : null;
  return version?.appliesToPublicProject === true && version.publicApproval === null ? words.APPROVED_NOT_PUBLIC : words.APPROVED_MESSAGE;
}

function message(each: Message, act: Act): TemplateResult {
  const { pieces } = shortened(each.about);
  return html`${keyed(
    each.result.order,
    html`<ocelle-notice announce tone="success"><strong slot="heading">${messageText(each)}</strong>
      <div data-stack>
        <div>${exactText(pieces, 'brackets')}</div>
        <div data-actions>
          <ocelle-button @ocelle-button-activate=${() => act({ is: 'press', action: 'close-message', message: each.result.order })}>${words.CLOSE_MESSAGE}</ocelle-button>
        </div>
      </div></ocelle-notice
    >`,
  )}`;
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
    ${session.messages.map((each) => message(each, act))}
    ${isOld ? outOfDate(act, announce('out of date')) : nothing}
    <ocelle-tabs
      label=${words.TABS_LABEL}
      .value=${session.tab}
      @ocelle-tabs-change=${(event: CustomEvent<{ value: string }>) => act({ is: 'choose-tab', tab: event.detail.value as ScreenSession['tab'] })}
    >
      <ocelle-tab value="proposals">${label(words.TAB_WAITING, view.proposals)}</ocelle-tab>
      <ocelle-tab value="rules">${label(words.TAB_APPROVED, view.rules)}</ocelle-tab>
      <ocelle-tab value="questions">${label(words.TAB_QUESTIONS, view.questions)}</ocelle-tab>
      <ocelle-tab-panel>${proposals(view.proposals, view, act, announce)}</ocelle-tab-panel>
      <ocelle-tab-panel>${rules(view, act, announce)}</ocelle-tab-panel>
      <ocelle-tab-panel>${'items' in view.questions ? nothing : withoutItems('questions', view.questions, act, announce)}</ocelle-tab-panel>
    </ocelle-tabs>
  </div>`;
}
