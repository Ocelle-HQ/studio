// The question about public projects (US4-3 to US4-5, RUL-06): what they would get, who gets it, and what is left out.
import '@ocelle/elements/ocelle-button.js';
import '@ocelle/elements/ocelle-notice.js';
import { html, nothing } from 'lit';
import * as words from '../../defaults/words.ts';
import { versionIn } from '../../logic/differences.ts';
import { offers } from '../../logic/offers.ts';
import type { ScreenSession } from '../../logic/state.ts';
import type { PublicVariant, RulesView, Snapshot } from '../../types.ts';
import { answerState, buttons } from './answer-parts.ts';
import type { ModalParts } from './answer-parts.ts';
import { factList, fields, hiddenFields, hiddenInText, leftOut, previewPart, section, warning, whose, wordForWord } from './content-parts.ts';
import type { Part } from './content-parts.ts';
import type { Act } from './state-parts.ts';

/** One part of the preview: everything that these projects would get. */
function part(variant: PublicVariant, publicNow: Snapshot['publicNow'], isOnly: boolean): Part {
  const { rule, projects, leftOut: gone } = variant;
  const more = { project: projects.map(({ name }) => name), links: gone.flatMap(({ link: { kind, rule: id, version, part: of } }) => [kind, id, version, of]) };
  return html`${warning(hiddenFields(rule, more))}${previewPart(
    html`${whose(variant, publicNow, !isOnly)}${wordForWord(rule.text)}${factList(fields(rule).map(([name, , value]) => [name, value] as const))}${leftOut(variant)}`,
    isOnly,
  )}`;
}

/** What the modal shows of a snapshot. */
function content(shown: Snapshot | null): Part {
  const variants = shown?.preview?.content;
  if (typeof variants !== 'object') return nothing;
  return section(
    words.WHAT_PUBLIC_GETS,
    variants.length === 0 ? html`${words.NO_PUBLIC_NOW}` : html`<div data-stack>${variants.map((each) => part(each, shown?.publicNow ?? {}, variants.length === 1))}</div>`,
  );
}

/** The parts of the dialog. */
export function publicModal(session: ScreenSession, view: RulesView, act: Act): ModalParts | null {
  const { modal, shown } = session;
  const offer = offers(session);
  if (modal?.is !== 'public' || offer === null) return null;
  const version = versionIn(shown) ?? session.given;
  const isOne = version?.project != null;
  const isThere = typeof shown?.preview?.content === 'object';
  // After the yes went out, or when there is nothing to say yes to, "Not now" would say something that is not so.
  const isOpen = offer.row >= 9;
  const isVisible = (): boolean => JSON.stringify(content(shown)) !== JSON.stringify(content(session.agreed));
  return {
    label: isOne ? words.PUBLIC_QUESTION_ONE : words.PUBLIC_QUESTION,
    footer: html`${buttons(session, act)}${isOpen
      ? html`<ocelle-button slot="footer" data-action="close" variant="secondary" @ocelle-button-activate=${() => act({ is: 'close' })}>${isOne ? words.NOT_NOW : words.ONLY_PRIVATE}</ocelle-button>`
      : nothing}`,
    body: html`<div data-modal>
      <div data-start tabindex="-1" autofocus>${modal.after === null ? nothing : html`${words.YOU_APPROVED} `}${isOne ? words.NO_PROJECT_YET : words.PRIVATE_HAVE_IT}</div>
      ${answerState(session, view, words.OF_PUBLIC, isVisible)}
      ${isThere ? nothing : version === null ? nothing : html`${warning(hiddenInText(version))}${section(words.THE_RULE, wordForWord(version.text))}`} ${content(shown)}
      ${isThere ? html`<ocelle-notice tone="warning" size="compact">${words.ANYONE_CAN_READ}</ocelle-notice>` : nothing}
      ${modal.takenAway ? html`<ocelle-notice tone="info" size="compact">${words.STAY_WITHOUT}</ocelle-notice>` : nothing}
    </div>`,
  };
}
