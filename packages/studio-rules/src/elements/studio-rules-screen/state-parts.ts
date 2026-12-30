// The states of the whole screen (US7), in place of the tabs.
import '@ocelle/elements/ocelle-button.js';
import '@ocelle/elements/ocelle-notice.js';
import '@ocelle/elements/ocelle-progress.js';
import { css, html, nothing } from 'lit';
import type { TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import * as words from '../../defaults/words.ts';
import type { Action, SessionEvent } from '../../logic/session.ts';
import type { RulesStatus, RulesView } from '../../types.ts';
import { exactText } from './exact-text.ts';

/** Hands an event of the person to the step function. */
export type Act = (event: SessionEvent) => void;

/** Whether the state of this name is announced: not while a modal is open, and only once. */
export type Announce = (state: string) => boolean;

export const stateStyles = css`
  [data-state],
  [data-stack] {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--ocelle-space-4);
  }
  [data-stack='close'] {
    gap: var(--ocelle-space-2);
  }
  [data-actions] {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ocelle-space-3);
  }
`;

/** The rules are read for the first time: no number and no empty state is claimed. */
export function readingState(announce: boolean): TemplateResult {
  return html`<div data-state="reading">
    <div data-start tabindex="-1">${keyed(announce, html`<ocelle-notice ?announce=${announce} tone="neutral">${words.READING_RULES}</ocelle-notice>`)}</div>
    <ocelle-progress label=${words.READING_RULES}></ocelle-progress>
  </div>`;
}

/** What the screen shows in place of the tabs. */
export function screenState(status: RulesStatus, view: RulesView | null, act: Act, announcer: Announce): TemplateResult {
  const announce = announcer(status);
  if (status === 'loading' || status === 'ready') return readingState(announce);
  const button = (action: Action, label: string, variant: 'primary' | 'secondary' = 'primary'): TemplateResult =>
    html`<ocelle-button variant=${variant} @ocelle-button-activate=${() => act({ is: 'press', action })}>${label}</ocelle-button>`;
  const [heading, body, actions] =
    status === 'offline'
      ? [
          words.NO_ANSWER,
          html`${words.NO_ANSWER_FROM} ${view === null ? nothing : exactText(view.address)}. ${words.NO_ANSWER_MORE}`,
          html`${button('retry', words.TRY_AGAIN)}${button('check-address', words.CHECK_ADDRESS, 'secondary')}`,
        ]
      : status === 'signed-out'
        ? [words.SIGN_IN_ENDED, html`${words.SIGN_IN_MORE}`, button('sign-in', words.SIGN_IN_AGAIN)]
        : [words.COULD_NOT_READ, html`${words.COULD_NOT_READ_MORE}`, button('retry', words.TRY_AGAIN)];
  return html`<div data-state=${status}>
    ${keyed(
      announce,
      html`<ocelle-notice ?announce=${announce} tone="warning"
        ><strong slot="heading" data-start tabindex="-1">${heading}</strong>
        <div data-stack>
          <span>${body}</span>
          <div data-actions>${actions}</div>
        </div></ocelle-notice
      >`,
    )}
  </div>`;
}
