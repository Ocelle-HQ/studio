// The states of the whole screen (US7), in place of the tabs.
import '@ocelle/elements/ocelle-notice.js';
import '@ocelle/elements/ocelle-progress.js';
import { css, html } from 'lit';
import type { TemplateResult } from 'lit';
import { READING_RULES } from '../../defaults/words.ts';

export const stateStyles = css`
  [data-state] {
    display: grid;
    gap: var(--ocelle-space-4);
  }
`;

/** The rules are read for the first time: no number and no empty state is claimed. */
export function readingState(): TemplateResult {
  return html`<div data-state="reading">
    <ocelle-notice announce tone="neutral">${READING_RULES}</ocelle-notice>
    <ocelle-progress label=${READING_RULES}></ocelle-progress>
  </div>`;
}
