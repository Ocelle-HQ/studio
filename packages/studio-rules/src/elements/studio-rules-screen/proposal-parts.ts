// The modal of a waiting rule: everything that a yes covers (US1, US2). What each row of the answer table says and offers is
// in answer-parts.ts.
import '@ocelle/elements/ocelle-pill-tag.js';
import { html, nothing } from 'lit';
import * as words from '../../defaults/words.ts';
import { dateText } from '../../logic/dates.ts';
import { proposalContent } from '../../logic/differences.ts';
import { described, offers } from '../../logic/offers.ts';
import { asNow, flagNow, publicLoss, reachOf, wantsStatement } from '../../logic/publicreach.ts';
import type { ScreenSession } from '../../logic/state.ts';
import { canCome, canComeTo } from '../../logic/tocome.ts';
import type { ProposalDetail, RulesView, RuleVersion, Snapshot } from '../../types.ts';
import { answerState, buttons, confirmation, ownContent, whyOf, withoutText } from './answer-parts.ts';
import type { ModalParts } from './answer-parts.ts';
import { elsewhere, factList, fields, hiddenFields, hiddenInPreview, leftOut, links, list, otherRule, place, previewPart, priority, section, source, warning, whose, wordForWord } from './content-parts.ts';
import type { Part } from './content-parts.ts';
import { exactText } from './exact-text.ts';
import type { Act } from './state-parts.ts';

/** What was on the screen, what the person went on with, and the results. */
type Seen = Pick<ScreenSession, 'shown' | 'agreed' | 'modal' | 'standing'>;

/** Every other field that is not the same now and after the yes. */
function differences(now: RuleVersion, after: RuleVersion, isListed: boolean): Part {
  const then = fields(after, isListed);
  const changed = fields(now, now.project?.id !== after.project?.id || isListed).flatMap(([name, value, before], index) => (then[index]?.[1] === value ? [] : [{ name, before, after: then[index]?.[2] ?? nothing }]));
  if (changed.length === 0) return nothing;
  return section(
    words.DIFFERENCES,
    html`<div data-stack>
      ${changed.map(
        (each) => html`<ocelle-facts
          ><ocelle-fact label=${`${each.name}, ${words.NOW_HEADING.toLowerCase()}`} wrap="anywhere">${each.before}</ocelle-fact
          ><ocelle-fact label=${`${each.name}, ${words.AFTER_HEADING.toLowerCase()}`} wrap="anywhere">${each.after}</ocelle-fact></ocelle-facts
        >`,
      )}
    </div>`,
  );
}

function facts(version: RuleVersion, view: RulesView, isListed: boolean): Part {
  const rows: [string, Part][] = [
    [words.COUNTS_FOR, place(version, isListed)],
    [words.PRIORITY, priority(version.priority)],
    [words.KINDS, list(version.kinds, words.EVERY_KIND)],
    [words.FILES, list(version.paths, words.EVERYWHERE)],
    [words.PROPOSED, html`${dateText(version.proposedAt, view.now, view.timeZone)}`],
    [words.COMES_FROM, source(version.source)],
  ];
  return html`${factList(rows)} ${version.links.length > 0 ? section(words.LINKS, links(version.links)) : nothing}`;
}

/** What is said of other rules: of a yes, or of a save. */
interface OfOthers {
  ENDS: string;
  BOTH: string;
}
const OF_YES: OfOthers = { ENDS: words.ENDS_HEADING, BOTH: words.BOTH_COUNT };

/** The other rules that it touches. `isOpen`: a yes or a save can still come; else nothing is said of the rules that it would end or leave. */
export function others({ ends, clashes, partly }: Pick<ProposalDetail, 'ends' | 'clashes' | 'partly'>, isOpen: boolean, of = OF_YES): Part {
  return html`
    ${clashes.map(
      ({ other }) => html`<ocelle-notice tone="info" size="compact"
        ><strong slot="heading">${words.GOES_AGAINST}</strong>
        <div data-stack="close">
          ${otherRule(other)}${other === null ? nothing : other.state !== 'in-force' ? html`<div>${words.NOT_COUNTING}</div>` : isOpen ? html`<div>${of.BOTH}</div>` : nothing}
        </div></ocelle-notice
      >`,
    )}
    ${partly.map(
      ({ part, other }) => html`<ocelle-notice tone="info" size="compact"
        ><strong slot="heading">${words.REPLACES_PART}</strong>
        <div data-stack="close">
          <div>${words.REPLACED_PART} ${exactText(part)}</div>
          ${otherRule(other)}
          ${isOpen ? html`<div>${words.OTHER_STAYS}</div>` : nothing}
        </div></ocelle-notice
      >`,
    )}
    ${ends.length === 0 || !isOpen
      ? nothing
      : html`<ocelle-notice tone="warning" size="compact"
          ><strong slot="heading">${of.ENDS}</strong>
          <div data-stack="close">
            ${ends.map(
              ({ version, waiting }) => html`${otherRule(version)}${waiting === null ? nothing : html`<div>${words.WAITS_THERE}</div>${otherRule(waiting.version)}`}`,
            )}
          </div></ocelle-notice
        >`}
  `;
}

/** What a yes does to public projects: who can read the rule, and what they lose (FR-014, FR-040, US2-10, US2-12). */
function reach(version: RuleVersion, content: ProposalDetail, seen: Seen): Part {
  const { inForce } = content;
  const preview = seen.shown?.preview ?? null;
  const publicNow: Snapshot['publicNow'] = seen.shown?.publicNow ?? {};
  // After this refusal only the yes without the public project is offered, so that one is described.
  const isWithout = whyOf(seen) === 'separate-yes';
  const { carries } = reachOf(content, seen, isWithout);
  // While the preview is not there, what is said is what the yes does when it is.
  const wouldCarry = !isWithout && wantsStatement(version, inForce);
  const lost = publicLoss(version, inForce, content.ends, wouldCarry, flagNow(version, seen));
  const variants = preview !== null && typeof preview.content !== 'string' ? preview.content : [];
  const [only] = variants;
  const isOnly = variants.length === 1;
  // The only part is only for the project of the rule: then it is clear whose it is.
  const isClear = isOnly && only?.projects.length === 1 && only.projects[0]?.id === version.project?.id && only.projects[0]?.name === version.project?.name;
  // The project of the rule counts only if the preview names it.
  const named = new Set(variants.flatMap(({ projects }) => projects.map(({ id }) => id)));
  const isMore = [...named].filter((id) => publicNow[id] === true).length > 1;
  return html`
    ${carries
      ? html`<ocelle-notice tone="neutral" size="compact"
          ><div data-stack="close">
            <div>${isMore ? words.PUBLIC_STATEMENT_MORE : words.PUBLIC_STATEMENT}</div>
            ${variants.map((each) => html`${warning(hiddenInPreview(each, version))}${previewPart(html`${isClear ? nothing : whose(each, publicNow, !isOnly)}${elsewhere(each, version)}${leftOut(each)}`, isOnly)}`)}
          </div></ocelle-notice
        >`
      : version.appliesToPublicProject && (whyOf(seen) === 'separate-yes' || !wantsStatement(version, inForce))
        ? html`<ocelle-notice tone="neutral" size="compact">${version.project === null ? words.PUBLIC_LATER : words.PUBLIC_LATER_ONE}</ocelle-notice>`
        : nothing}
    ${loses(lost, version, wouldCarry)}
  `;
}

/** What they get instead: a version for one project never reaches the others. `onlyOwn`: the sentence if it is given with this yes or save. */
export function instead(lost: readonly RuleVersion[], version: { project: { id: string } | null; appliesToPublicProject: boolean }, carries: boolean, onlyOwn: string = words.ONLY_OWN_GETS): Part {
  if (carries) return html`<div>${onlyOwn}</div>`;
  if (!version.appliesToPublicProject) return nothing;
  if (version.project === null) return html`<div>${words.NEW_ONE_LATER}</div>`;
  const isAnyOther = lost.some((each) => each.project?.id !== version.project?.id);
  return html`<div>${words.NEW_ONE_LATER_ONE}${isAnyOther ? html` ${words.OTHERS_LOSE}` : nothing}</div>`;
}

/** What public projects lose, with their full texts, and what they get instead. */
function loses(lost: readonly RuleVersion[], version: RuleVersion, carries: boolean): Part {
  if (lost.length === 0) return nothing;
  return html`<ocelle-notice tone="warning" size="compact"
    ><strong slot="heading">${words.LOSES_HEADING}</strong>
    <div data-stack="close">
      <div>${words.LOSES}</div>
      ${lost.map((each) => html`<div>${exactText(each.text)}</div>`)}
      ${instead(lost, version, carries)}
    </div></ocelle-notice
  >`;
}

/** Everything that the modal shows of the rule: its first line, and what follows after the state. `isOpen`: a yes can still come. */
function contentParts(given: RuleVersion, content: ProposalDetail | null, seen: Seen, view: RulesView, isOpen: boolean): [Part, Part] {
  // The details can still call a project public that is not any more.
  const now = (each: RuleVersion): RuleVersion => asNow(each, seen);
  const version = now(given);
  // Without a yes to come there is no "now" and "after": then only this version is shown.
  const inForce = isOpen && content?.inForce ? now(content.inForce) : null;
  const isListed = flagNow(given, seen) !== null;
  return [
    html`<div data-start data-line tabindex="-1" autofocus>
      <span>${version.project === null ? words.ALL_PROJECTS : exactText(version.project.name)}</span>
      <span>${words.PROPOSED_BY} ${exactText(version.proposedBy.name)}${version.proposedBy.agent ? nothing : html`, ${words.A_PERSON}`}</span>
      ${version.priority === 'P0' ? html`<ocelle-pill-tag status="danger">${words.HIGH_PRIORITY}</ocelle-pill-tag>` : nothing}
      ${version.project?.public === true ? html`<ocelle-pill-tag status="warning">${words.TAG_PUBLIC}</ocelle-pill-tag>` : nothing}
    </div>`,
    html`${warning(hiddenFields(version, { links: content?.partly.map(({ part }) => part) ?? [] }))}
    ${inForce === null
      ? section(words.THE_RULE, wordForWord(version.text))
      : html`<div data-pair>
          ${section(words.NOW_HEADING, html`${warning(hiddenFields(inForce))}${wordForWord(inForce.text)}`)}${section(words.AFTER_HEADING, wordForWord(version.text))}
        </div>`}
    ${section(words.WHY, exactText(version.reason))} ${facts(version, view, isListed)}
    ${inForce === null ? nothing : differences(inForce, version, isListed)}
    ${content === null ? nothing : html`${others(content, isOpen)}${isOpen ? reach(version, content, seen) : nothing}`}`,
  ];
}

/** Whether the modal shows something else now than what the person agreed to: the same templates with the same values are the same. */
function isVisible(session: ScreenSession, view: RulesView): boolean {
  const [now, before] = [session.shown, session.agreed].map((each) => {
    const content = proposalContent(each);
    return content === null ? null : JSON.stringify(contentParts(content.version, content, { ...session, shown: each }, view, canCome('proposal', content.version, null)));
  });
  return now !== before;
}

function title(content: ProposalDetail | null, has: boolean | null, isOpen: boolean): string {
  if (content !== null) return content.inForce === null ? words.TITLE_NEW : words.TITLE_CHANGE;
  return has === null ? (isOpen ? words.TITLE_WAITING : words.TITLE_RULE) : has ? words.TITLE_CHANGE : words.TITLE_NEW;
}

/** The parts of the dialog; null while it is not known what the item is. */
export function proposalModal(session: ScreenSession, view: RulesView, act: Act): ModalParts | null {
  if (session.modal?.is !== 'item') return null;
  const { id, step } = session.modal;
  const { last } = session;
  const content = proposalContent(session.shown) ?? (last !== null && 'ends' in last ? last : null) ?? ownContent(proposalContent(session.agreed), id);
  const tile = 'items' in view.proposals ? view.proposals.items.find((each) => each.id === id) : undefined;
  const version = content?.version ?? tile;
  const footer = buttons(session, act);
  if (step !== 'read' && version !== undefined) return { label: words.REJECT_QUESTION, body: confirmation(words.REJECT_MORE, version), footer };
  const next = described(session);
  const state = answerState(session, view, words.OF_WAITING, () => isVisible(next, view));
  const isOpen = canComeTo(session, 'proposal', id, content?.version ?? null, offers(session)?.row ?? null);
  if (version === undefined) return { label: title(null, null, isOpen), body: withoutText(state), footer };
  const [first, rest] = contentParts(version, content, next, view, isOpen);
  return { label: title(content, tile?.hasVersionInForce ?? null, isOpen), footer, body: html`<div data-modal>${first} ${state} ${rest}</div>` };
}
