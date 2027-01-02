// The question about public projects (US4-3 to US4-5, RUL-06): what they would get, who gets it, and what is left out.
import '@ocelle/elements/ocelle-button.js';
import '@ocelle/elements/ocelle-notice.js';
import { html, nothing } from 'lit';
import * as words from '../../defaults/words.ts';
import { versionIn } from '../../logic/differences.ts';
import { offers } from '../../logic/offers.ts';
import type { Row } from '../../logic/offers.ts';
import { flagNow, publicYesInForce } from '../../logic/publicreach.ts';
import type { ScreenSession } from '../../logic/state.ts';
import { canCome, canGetPublicYes, hasPublicProject } from '../../logic/tocome.ts';
import type { PublicVariant, RulesView, RuleVersion, Snapshot } from '../../types.ts';
import { answeredBy, answerState, buttons } from './answer-parts.ts';
import type { ModalParts } from './answer-parts.ts';
import { factList, fields, hiddenFields, hiddenInText, leftOut, previewPart, section, warning, whose, wordForWord } from './content-parts.ts';
import type { Part } from './content-parts.ts';
import { exactText } from './exact-text.ts';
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

/** The first line without a question: what row 10a says in short, else only which rule it is. */
function shortLine(row: Row, version: RuleVersion | null): Part {
  const isOne = version?.project != null;
  if (row === '10a' && publicYesInForce(version) !== null) return html`${isOne ? words.ONE_HAS_IT_SHORT : words.PUBLIC_HAVE_IT_SHORT}`;
  if (row === '10a') return html`${isOne && version.state === 'in-force' ? words.NOW_PRIVATE_SHORT : words.NOBODY_NEEDS_IT_SHORT}`;
  return version?.project == null ? html`${words.RULE_FOR_ALL}` : html`${words.RULE_FOR} ${exactText(version.project.name)}`;
}

/** What stays as it is for the public projects that lost a rule with the approval; null: nothing is said (US4-4). */
function lostBefore(row: Row, isOpen: boolean, version: RuleVersion | null): string | null {
  const isOne = version?.project != null;
  if (isOpen) return isOne ? words.STAY_WITHOUT_ONE : words.STAY_WITHOUT;
  if (row !== 11 && row !== '10a' && row !== '11a') return null;
  // The project of this rule can be private now and have the new one.
  if (isOne) return words.OTHERS_STAY_WITHOUT;
  return publicYesInForce(version) === null ? words.STAY_WITHOUT_NOW : null;
}

/** The parts of the dialog. */
export function publicModal(session: ScreenSession, view: RulesView, act: Act): ModalParts | null {
  const { modal, shown } = session;
  const offer = offers(session);
  if (modal?.is !== 'public' || offer === null) return null;
  const version = versionIn(shown) ?? session.given;
  const isOne = version?.project != null;
  const { row } = offer;
  // What public projects would get is shown only while a yes for them can still come or is out.
  // Without content (rows 9 and 10) it is what was read before that says so.
  const read = session.last !== null && 'version' in session.last ? session.last.version : version;
  const isOver = (row === 9 || row === 10) && (!canGetPublicYes(session, modal.version) || read?.appliesToPublicProject === false || (version !== null && !hasPublicProject(version, view)));
  const isPossible = !isOver && canCome('rule', version, row, version === null ? undefined : flagNow(version, session));
  // Only here is there something to say yes to, now or in a moment; elsewhere "Not now" would say something that is not so.
  const isOpen = row === 9 || row === 10 || row === 11 || row === 14 || row === 15;
  const isAsked = isOpen && isPossible;
  const isThere = typeof shown?.preview?.content === 'object' && isPossible;
  const isVisible = (): boolean => JSON.stringify(content(shown)) !== JSON.stringify(content(session.agreed));
  const line = isAsked ? html`${isOne ? words.NO_PROJECT_YET : words.PRIVATE_HAVE_IT}` : shortLine(row, version);
  const by: Part = modal.answer !== null ? html`${answeredBy(modal.answer, view)} ` : modal.after !== null ? html`${words.YOU_APPROVED} ` : nothing;
  const without = modal.takenAway ? lostBefore(row, isOpen && isPossible, version) : null;
  return {
    label: isAsked ? (isOne ? words.PUBLIC_QUESTION_ONE : words.PUBLIC_QUESTION) : words.PUBLIC_PROJECTS,
    footer: html`${buttons(session, act)}${isOpen
      ? html`<ocelle-button slot="footer" data-action="close" variant="secondary" @ocelle-button-activate=${() => act({ is: 'close' })}>${isOne ? words.NOT_NOW : words.ONLY_PRIVATE}</ocelle-button>`
      : nothing}`,
    body: html`<div data-modal>
      <div data-start tabindex="-1" autofocus>${by}${line}</div>
      ${answerState(session, view, words.OF_PUBLIC, isVisible, !isAsked && row !== '10a')}
      ${isThere || version === null ? nothing : html`${warning(hiddenInText(version))}${section(words.THE_RULE, wordForWord(version.text))}`}
      ${isThere
        ? html`${content(shown)}<ocelle-notice tone="warning" size="compact">${words.ANYONE_CAN_READ}</ocelle-notice>`
        : nothing}
      ${without === null ? nothing : html`<ocelle-notice tone="info" size="compact">${without}</ocelle-notice>`}
    </div>`,
  };
}
