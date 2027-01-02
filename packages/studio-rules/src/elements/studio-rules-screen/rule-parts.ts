// The modal of an approved rule (US4, RUL-08): the same facts as a waiting one, and whether public projects get it.
import '@ocelle/elements/ocelle-card.js';
import '@ocelle/elements/ocelle-notice.js';
import '@ocelle/elements/ocelle-pill-tag.js';
import { html, nothing } from 'lit';
import * as words from '../../defaults/words.ts';
import { dateText } from '../../logic/dates.ts';
import { ruleContent } from '../../logic/differences.ts';
import { offers } from '../../logic/offers.ts';
import type { Row } from '../../logic/offers.ts';
import type { ScreenSession } from '../../logic/state.ts';
import { canComeTo, hasPublicProject, isStillOpen, saysYet } from '../../logic/tocome.ts';
import type { RuleDetail, RulesView, RuleVersion } from '../../types.ts';
import { answerState, buttons, confirmation, ownContent, withoutText } from './answer-parts.ts';
import type { ModalParts } from './answer-parts.ts';
import { factList, hiddenFields, links, list, otherRule, place, priority, section, source, warning, wordForWord } from './content-parts.ts';
import type { Part } from './content-parts.ts';
import { exactText } from './exact-text.ts';
import type { Act } from './state-parts.ts';

function content(version: RuleVersion, waiting: RuleDetail['waiting'], view: RulesView, row: Row | null, session: ScreenSession): [Part, Part] {
  const { answer, publicApproval } = version;
  const when = (at: string): string => dateText(at, view.now, view.timeZone);
  const isOpen = canComeTo(session, 'rule', version.id, version, row);
  const isYet = saysYet(version, session, view, row);
  // What public projects have, or do not have yet, is said only of a version that counts.
  const counts = isOpen || (row === 7 && version.state === 'in-force');
  const publicProjects: (readonly [string, Part])[] = !version.appliesToPublicProject
    ? // A project can have become public since this was read.
      hasPublicProject(version, view)
      ? []
      : [[words.PUBLIC_PROJECTS, html`${words.NO_PUBLIC}`]]
    : publicApproval !== null
      ? counts
        ? [[words.PUBLIC_PROJECTS, html`${words.PUBLIC_TOO} ${exactText(publicApproval.by)}, ${when(publicApproval.at)}`]]
        : []
      : isYet
        ? [[words.PUBLIC_PROJECTS, html`${words.PUBLIC_NOT_YET}`]]
        : [];
  return [
    html`<div data-start data-line tabindex="-1" autofocus>
      <span>${version.project === null ? words.ALL_PROJECTS : exactText(version.project.name)}</span>
      <ocelle-pill-tag status="success">${words.TAG_APPROVED}</ocelle-pill-tag>
      ${version.priority === 'P0' ? html`<ocelle-pill-tag status="danger">${words.HIGH_PRIORITY}</ocelle-pill-tag>` : nothing}
      ${version.project?.public === true ? html`<ocelle-pill-tag status="warning">${words.TAG_PUBLIC}</ocelle-pill-tag>` : nothing}
    </div>`,
    html`${warning(hiddenFields(version))}
    ${isYet && version.project !== null ? html`<ocelle-notice tone="info" size="compact">${words.ONE_PUBLIC_NOT_YET}</ocelle-notice>` : nothing}
    ${section(words.THE_RULE, wordForWord(version.text))} ${section(words.WHY, exactText(version.reason))}
    ${factList([
      [words.COUNTS_FOR, place(version)],
      [words.PRIORITY, priority(version.priority)],
      ...publicProjects,
      [words.KINDS, list(version.kinds, words.EVERY_KIND)],
      [words.FILES, list(version.paths, words.EVERYWHERE)],
      [words.VERSION, html`${version.number}`],
      [words.PROPOSED_BY, html`${exactText(version.proposedBy.name)}${version.proposedBy.agent ? nothing : html`, ${words.A_PERSON}`}, ${when(version.proposedAt)}`],
      [words.APPROVED_BY, answer === null ? html`${words.NOT_KNOWN}` : html`${exactText(answer.by)}, ${when(answer.at)}`],
      [words.COMES_FROM, source(version.source)],
    ])}
    ${version.links.length > 0 ? section(words.LINKS, links(version.links)) : nothing}
    ${waiting === null || !isOpen || !isStillOpen(session, 'proposal', waiting.id) ? nothing : section(words.WAITS_FOR_IT, otherRule(waiting.version))}`,
  ];
}

/** Whether the modal shows something else now than what the person agreed to. */
function isVisible(session: ScreenSession, view: RulesView): boolean {
  const shownOf = (each: RuleDetail | null, of: ScreenSession): string | null => each && JSON.stringify(content(each.version, each.waiting, view, null, of));
  // While a result stands, nothing says "yet": that is no change of the rule.
  const now: ScreenSession = { ...session, standing: {} };
  // What the lists have said since does not count for what was there.
  return shownOf(ruleContent(session.shown), now) !== shownOf(ruleContent(session.agreed), { ...now, known: {} });
}

/** The parts of the dialog. */
export function ruleModal(session: ScreenSession, view: RulesView, act: Act): ModalParts | null {
  if (session.modal?.is !== 'item') return null;
  const { id, step } = session.modal;
  const { last } = session;
  const read = ruleContent(session.shown) ?? (last !== null && 'waiting' in last ? last : null) ?? ownContent(ruleContent(session.agreed), id);
  const version = read?.version ?? ('items' in view.rules ? view.rules.items.find((each) => each.id === id) : undefined);
  const footer = buttons(session, act);
  if (step !== 'read' && version !== undefined) {
    const waiting = read?.waiting ?? null;
    const more = waiting === null || !isStillOpen(session, 'proposal', waiting.id) ? nothing : html`<ocelle-card inset density="compact" data-waiting><div data-stack="close"><div>${words.WAITS_AND_GOES}</div>${otherRule(waiting.version)}</div></ocelle-card>`;
    return { label: words.STOP_QUESTION, footer, body: confirmation(words.STOP_MORE, version, more) };
  }
  const state = answerState(session, view, words.OF_APPROVED, () => isVisible(session, view));
  if (version === undefined) return { label: words.TITLE_APPROVED, body: withoutText(state), footer };
  const [first, rest] = content(version, read?.waiting ?? null, view, offers(session)?.row ?? null, session);
  return { label: words.TITLE_APPROVED, footer, body: html`<div data-modal>${first} ${state} ${rest}</div>` };
}
