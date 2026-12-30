// The modal of a waiting rule: everything that a yes covers, and what each row of the answer table says and offers.
import '@ocelle/elements/ocelle-button.js';
import '@ocelle/elements/ocelle-card.js';
import '@ocelle/elements/ocelle-fact.js';
import '@ocelle/elements/ocelle-facts.js';
import '@ocelle/elements/ocelle-notice.js';
import '@ocelle/elements/ocelle-pill-tag.js';
import '@ocelle/elements/ocelle-section-header.js';
import { css, html, nothing } from 'lit';
import type { TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { repeat } from 'lit/directives/repeat.js';
import * as words from '../../defaults/words.ts';
import { dateText } from '../../logic/dates.ts';
import { equal, proposalContent } from '../../logic/differences.ts';
import { pieces } from '../../logic/hidden.ts';
import { asNow, carriesStatement, flagNow, publicLoss, wantsStatement } from '../../logic/publicreach.ts';
import { offers } from '../../logic/session.ts';
import type { Action, Offer, ScreenSession } from '../../logic/session.ts';
import type { Ending, ProposalDetail, PublicVariant, Result, RuleLink, RulesView, RuleVersion, Snapshot } from '../../types.ts';
import { exactText } from './exact-text.ts';
import type { Act } from './state-parts.ts';

export const proposalStyles = css`
  [data-modal] {
    display: grid;
    gap: var(--ocelle-space-4);
    container-type: inline-size;
  }
  [data-line] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--ocelle-space-1) var(--ocelle-space-3);
  }
  [data-pair] {
    display: grid;
    align-items: start;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--ocelle-space-4);
  }
  @container (min-width: 480px) {
    [data-pair] {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
  }
  ul {
    margin: 0;
  }
`;

type Part = TemplateResult | typeof nothing;

const list = (texts: readonly string[], none: string): Part =>
  html`${texts.length === 0 ? none : texts.map((each, index) => html`${index > 0 ? ', ' : nothing}${exactText(each)}`)}`;

/** `isListed`: a project that is not in the list any more is only named, as nobody knows if it is public. */
const place = ({ project, appliesToPublicProject }: Pick<RuleVersion, 'project' | 'appliesToPublicProject'>, isListed = true): Part =>
  project === null
    ? html`${words.ALL_PROJECTS}${appliesToPublicProject ? html`, ${words.ALSO_PUBLIC}` : nothing}`
    : html`${exactText(project.name)}${isListed ? html`, ${project.public ? words.PUBLIC_PROJECT : words.PRIVATE_PROJECT}` : nothing}`;

const priority = (value: string): Part =>
  value === 'P0' ? html`${words.PRIORITY_HIGH}` : value === 'P2' ? html`${words.PRIORITY_NORMAL}` : exactText(value);

const link = ({ kind, rule, version, part }: RuleLink): Part =>
  html`${exactText(kind)}${part === null ? nothing : html`, ${words.THE_PART} ${exactText(part)}`}${(version ?? rule) === null
    ? nothing
    : html`, ${exactText(version ?? rule ?? '')}`}`;

const links = (all: readonly RuleLink[]): Part => html`<ul>${all.map((each) => html`<li>${link(each)}</li>`)}</ul>`;

const source = (value: string | null): Part => (value === null ? html`${words.NO_SOURCE}` : exactText(value));

const section = (heading: string, body: Part): Part => html`<div data-stack="close"><ocelle-section-header variant="eyebrow"><h3 slot="heading">${heading}</h3></ocelle-section-header><div>${body}</div></div>`;

const fieldNames = (fields: readonly string[]): Part =>
  html`${fields.map((field, index) => html`${index > 0 ? ', ' : nothing}${words.FIELD_NAMES.get(field) ?? exactText(field)}`)}`;

const isHidden = (text: string): boolean => pieces(text).some((piece) => piece.is === 'hidden');

/** A version, or what a preview says of one, which has no source, no proposer and no state. */
type Checked = PublicVariant['rule'] & Partial<Pick<RuleVersion, 'source' | 'proposedBy' | 'state'>>;

const partsOf = ({ kind, rule, version, part }: RuleLink): (string | null)[] => [kind, rule, version, part];

interface Hidden {
  marked: string[];
  unmarked: string[];
}

/** The texts that are shown for each field. `more`: texts that are shown with the version and belong to one of its fields. */
function textsIn(version: Checked, more: Record<string, readonly (string | null)[]> = {}): Record<string, readonly string[]> {
  const { text, reason, source: from, paths, kinds, links: own, project, proposedBy, priority: urgency, state } = version;
  const texts = { text: [text], reason: [reason], source: [from], paths, kinds, links: own.flatMap(partsOf), project: [project?.name], proposedBy: [proposedBy?.name], priority: [urgency], state: [state] };
  return Object.fromEntries(Object.entries(texts).map(([field, all]) => [field, [...all, ...(more[field] ?? [])].filter((each) => each != null)]));
}

const markedIn = (texts: Record<string, readonly string[]>): string[] => Object.keys(texts).filter((field) => texts[field]?.some(isHidden));

/** The fields with a hidden character (FR-009, FR-010): the ones where the screen marks it, and those only Kiblet names. */
export function hiddenFields(version: Checked, more?: Record<string, readonly (string | null)[]>): Hidden {
  const marked = markedIn(textsIn(version, more));
  return { marked, unmarked: version.hiddenCharacters.filter((field) => !marked.includes(field)) };
}

/** The same for one part of the public preview, without what the warning of the rule itself says for the same text. */
function hiddenInPreview({ rule: there, projects, leftOut: gone }: PublicVariant, version: RuleVersion): Hidden {
  const own = textsIn(version);
  const shown = textsIn(there, { project: projects.map(({ name }) => name), links: gone.flatMap(({ link: each }) => partsOf(each)) });
  const isSaid = (field: string): boolean =>
    Object.values(hiddenFields(version)).flat().includes(field) && equal(version[field as keyof RuleVersion], there[field as keyof typeof there]);
  return {
    marked: markedIn(Object.fromEntries(Object.entries(shown).map(([field, texts]) => [field, texts.filter((each) => !own[field]?.includes(each))]))),
    unmarked: there.hiddenCharacters.filter((field) => !markedIn(shown).includes(field) && !isSaid(field)),
  };
}

/** The warning about hidden characters, before the text it is about. */
function warning({ marked, unmarked }: Hidden): Part {
  if (marked.length + unmarked.length === 0) return nothing;
  return html`<ocelle-notice tone="warning" size="compact" data-warning
    ><strong slot="heading">${words.HIDDEN_HEADING}</strong>
    ${marked.length > 0 ? html`<div>${words.LOOK_AT} ${fieldNames(marked)}. ${words.HIDDEN_MARKED}</div>` : nothing}
    ${unmarked.length > 0 ? html`<div>${words.LOOK_AT} ${fieldNames(unmarked)}. ${words.HIDDEN_UNMARKED}</div>` : nothing}</ocelle-notice
  >`;
}

/** The text of the rule in question, in a box of its own. */
const wordForWord = (text: string): Part => html`<ocelle-card inset density="compact"><div data-text>${exactText(text)}</div></ocelle-card>`;

/** Another rule with its full text, or the sentence that there is none. */
const otherRule = (version: RuleVersion | null): Part =>
  version === null ? html`<div>${words.NO_TEXT}</div>` : html`${warning(hiddenFields(version))}<div data-text>${exactText(version.text)}</div>`;

type Fields = Omit<PublicVariant['rule'], 'text' | 'hiddenCharacters'> & { source?: string | null; appliesToPublicProject?: boolean };

/** The fields of a rule beside its text: a value to compare, and how it is shown. */
function fields(rule: Fields, isListed?: boolean): [string, string, Part][] {
  const sorted = (all: readonly string[]): string => JSON.stringify([...all].sort());
  const { project, appliesToPublicProject = false, source: from } = rule;
  return [
    [words.WHY, rule.reason, exactText(rule.reason)],
    [words.COUNTS_FOR, JSON.stringify([project?.id, project?.name, project?.public, appliesToPublicProject]), place({ project, appliesToPublicProject }, isListed)],
    [words.PRIORITY, rule.priority, priority(rule.priority)],
    [words.KINDS, sorted(rule.kinds), list(rule.kinds, words.EVERY_KIND)],
    [words.FILES, sorted(rule.paths), list(rule.paths, words.EVERYWHERE)],
    ...(from === undefined ? [] : ([[words.COMES_FROM, JSON.stringify(from), source(from)]] as [string, string, Part][])),
    [words.LINKS, JSON.stringify(rule.links.map(partsOf)), rule.links.length === 0 ? html`${words.NO_LINKS}` : links(rule.links)],
  ];
}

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

/** Whose part of the preview this is; nothing if it is the only one and only for the project of the rule. */
function whose({ projects }: PublicVariant, isOnly: boolean, { project }: RuleVersion, publicNow: Snapshot['publicNow']): Part {
  const [first, ...more] = projects;
  if (first === undefined) return html`<div>${words.LATER_ONES_GET}</div>`;
  if (isOnly && more.length === 0 && first.id === project?.id && first.name === project.name) return nothing;
  const row = (heading: string, those: PublicVariant['projects']): Part =>
    those.length === 0 ? nothing : html`<div>${heading} ${list(those.map(({ name }) => name), '')}</div>`;
  return html`${row(words.THESE_GET, projects.filter(({ id }) => publicNow[id] !== false))}${row(words.THESE_WOULD_GET, projects.filter(({ id }) => publicNow[id] === false))}`;
}

/** What the preview says where it is not what the rule says. Links are named in what is left out. */
function elsewhere({ rule: there, leftOut: gone }: PublicVariant, version: RuleVersion): Part {
  const isLeftOut = (each: RuleLink): boolean => gone.some(({ link: other }) => equal(other, each));
  const { text, reason, priority: urgency, project, kinds, paths } = version;
  const own = fields({ reason, priority: urgency, project, kinds, paths, links: version.links.filter((each) => !isLeftOut(each)) });
  const other = fields(there).filter(([, value], index) => own[index]?.[1] !== value);
  if (there.text === text && other.length === 0) return nothing;
  return html`
    <div>${words.THERE}</div>
    ${there.text === text ? nothing : html`<div>${exactText(there.text)}</div>`}
    ${other.length === 0 ? nothing : html`<ocelle-facts>${other.map(([name, , value]) => html`<ocelle-fact label=${name} wrap="anywhere">${value}</ocelle-fact>`)}</ocelle-facts>`}`;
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
  return html`<ocelle-facts layout="grid">${rows.map(([name, value]) => html`<ocelle-fact label=${name} wrap="anywhere">${value}</ocelle-fact>`)}</ocelle-facts>
    ${version.links.length > 0 ? section(words.LINKS, links(version.links)) : nothing}`;
}

function others({ ends, clashes, partly }: ProposalDetail): Part {
  return html`
    ${clashes.map(
      ({ other }) => html`<ocelle-notice tone="info" size="compact"
        ><strong slot="heading">${words.GOES_AGAINST}</strong>
        <div data-stack="close">
          ${otherRule(other)}${other === null ? nothing : html`<div>${other.state === 'in-force' ? words.BOTH_COUNT : words.NOT_COUNTING}</div>`}
        </div></ocelle-notice
      >`,
    )}
    ${partly.map(
      ({ part, other }) => html`<ocelle-notice tone="info" size="compact"
        ><strong slot="heading">${words.REPLACES_PART}</strong>
        <div data-stack="close">
          <div>${words.REPLACED_PART} ${exactText(part)}</div>
          ${otherRule(other)}
          <div>${words.OTHER_STAYS}</div>
        </div></ocelle-notice
      >`,
    )}
    ${ends.length === 0
      ? nothing
      : html`<ocelle-notice tone="warning" size="compact"
          ><strong slot="heading">${words.ENDS_HEADING}</strong>
          <div data-stack="close">
            ${ends.map(
              ({ version, waiting }) => html`${otherRule(version)}${waiting === null ? nothing : html`<div>${words.WAITS_THERE}</div>${otherRule(waiting.version)}`}`,
            )}
          </div></ocelle-notice
        >`}
  `;
}

const leftOut = ({ sourceLeftOut, leftOut: all }: PublicVariant): Part => html`
  ${sourceLeftOut ? html`<div>${words.SOURCE_LEFT_OUT}</div>` : nothing}
  ${all.length === 0
    ? nothing
    : html`<div>${words.LINKS_LEFT_OUT}</div>
        <ul>
          ${all.map(({ link: each, canAppear }) => html`<li>${link(each)}${canAppear ? html`. ${words.CAN_APPEAR}` : nothing}</li>`)}
        </ul>`}
`;

/** Who can read the rule, and what public projects lose (FR-014, FR-040, US2-10, US2-12). */
function reach(version: RuleVersion, inForce: RuleVersion | null, ends: readonly Ending[], shown: Snapshot | null): Part {
  const { preview, publicNow } = shown ?? { preview: null, publicNow: {} };
  const carries = carriesStatement(version, inForce, preview);
  const lost = publicLoss(version, inForce, ends, carries);
  const variants = preview !== null && typeof preview.content !== 'string' ? preview.content : [];
  const isMore = Object.values(publicNow).filter((isPublic) => isPublic === true).length > 1;
  return html`
    ${carries
      ? html`<ocelle-notice tone="neutral" size="compact"
          ><div data-stack="close">
            <div>${isMore ? words.PUBLIC_STATEMENT_MORE : words.PUBLIC_STATEMENT}</div>
            ${variants.map((each) => html`${warning(hiddenInPreview(each, version))}${whose(each, variants.length === 1, version, publicNow)}${elsewhere(each, version)}${leftOut(each)}`)}
          </div></ocelle-notice
        >`
      : version.appliesToPublicProject && !wantsStatement(version, inForce)
        ? html`<ocelle-notice tone="neutral" size="compact">${version.project === null ? words.PUBLIC_LATER : words.PUBLIC_LATER_ONE}</ocelle-notice>`
        : nothing}
    ${lost.length === 0
      ? nothing
      : html`<ocelle-notice tone="warning" size="compact"
          ><strong slot="heading">${words.LOSES_HEADING}</strong>
          <div data-stack="close">
            <div>${words.LOSES}</div>
            ${lost.map((each) => html`<div>${exactText(each.text)}</div>`)}
            ${version.appliesToPublicProject ? html`<div>${words.NEW_ONE_LATER}</div>` : nothing}
          </div></ocelle-notice
        >`}
  `;
}

/** Everything that the modal shows of the rule: its first line, and what follows after the state. */
function contentParts(given: RuleVersion, content: ProposalDetail | null, seen: Pick<ScreenSession, 'shown' | 'agreed'>, view: RulesView): [Part, Part] {
  // The details can still call a project public that is not any more.
  const now = (each: RuleVersion): RuleVersion => asNow(each, seen);
  const ends = content?.ends.map((each) => ({ ...each, version: each.version && now(each.version) })) ?? [];
  const version = now(given);
  const inForce = content?.inForce ? now(content.inForce) : null;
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
    ${content === null ? nothing : html`${others(content)}${reach(version, inForce, ends, seen.shown)}`}`,
  ];
}

/** Whether the modal shows something else now than what the person agreed to: the same templates with the same values are the same. */
function isVisible({ shown, agreed }: ScreenSession, view: RulesView): boolean {
  const [now, before] = [shown, agreed].map((each) => {
    const content = proposalContent(each);
    return content === null ? null : JSON.stringify(contentParts(content.version, content, { shown: each, agreed }, view));
  });
  return now !== before;
}

/** The result that stands for the open item. */
const resultOf = ({ modal, standing }: ScreenSession): Result | undefined => (modal?.is === 'item' ? standing[`${modal.kind}:${modal.id}`]?.result : undefined);

/** What the row says: its heading and what follows. */
function says({ row }: Offer, session: ScreenSession, view: RulesView): [string, Part] | null {
  const { shown, agreed } = session;
  if (row === 1) return [words.ON_ITS_WAY, nothing];
  if (row === 2) {
    const isAnswered = resultOf(session)?.outcome.is === 'signed-out';
    return [words.SIGN_IN_ENDED, html`${isAnswered ? html`${words.NOTHING_STORED} ` : nothing}${words.SIGN_IN_FIRST}`];
  }
  if (row === 3) return [words.NO_ANSWER, html`${words.NO_ANSWER_FROM} ${exactText(view.address)}. ${words.NO_ANSWER_MODAL}`];
  if (row === 8) return [words.NO_LONGER_WAITS, nothing];
  if (row === 9) return [words.DETAILS_READING, nothing];
  if (row === 10) return [words.DETAILS_UNREAD, nothing];
  if (row === 11) {
    const now = shown?.publicNow ?? {};
    const before = agreed?.publicNow ?? {};
    const changed = Object.keys(now).filter((id) => id in before && now[id] !== before[id]);
    const names = new Map(typeof shown?.preview?.content === 'object' ? shown.preview.content.flatMap(({ projects }) => projects.map(({ id, name }) => [id, name])) : []);
    return [
      words.IT_CHANGED,
      html`${words.IT_CHANGED_MORE}
      ${changed.length === 0 && !isVisible(session, view) ? html`<div>${words.CHANGE_NOT_SHOWN}</div>` : nothing}
      ${changed.map(
        (id) => html`<div>${exactText(names.get(id) ?? id)} ${now[id] === null ? words.IS_NOT_KNOWN_NOW : now[id] ? words.IS_PUBLIC_NOW : words.IS_PRIVATE_NOW}</div>`,
      )}`,
    ];
  }
  if (row === 12) return [words.STATE_NOT_KNOWN, exactText(proposalContent(shown)?.version.state ?? '')];
  if (row === 13) return [words.TEXT_MISSING, nothing];
  if (row === 14) return [shown?.preview?.content === 'reading' ? words.PREVIEW_READING : words.PREVIEW_UNREAD, nothing];
  return row === 15 ? null : [words.RESULT_NOT_SHOWN, nothing];
}

/** The number of what the state is about, so that a second one of the same kind is announced too (plan D15). */
function stateKey({ row }: Offer, session: ScreenSession): string {
  const { shown } = session;
  return [row, resultOf(session)?.order, ...([10, 11, 14].includes(row) ? [shown?.detail?.order, shown?.preview?.order] : [])].join();
}

function title(content: ProposalDetail | null, has: boolean | null): string {
  if (content !== null) return content.inForce === null ? words.TITLE_NEW : words.TITLE_CHANGE;
  return has === null ? words.TITLE_WAITING : has ? words.TITLE_CHANGE : words.TITLE_NEW;
}

const BUTTONS: readonly [Action, string, 'primary' | 'secondary' | 'quiet'][] = [
  ['approve', words.APPROVE, 'primary'],
  ['go-on', words.GO_ON, 'primary'],
  ['read-again', words.READ_AGAIN, 'primary'],
  ['sign-in', words.SIGN_IN_AGAIN, 'primary'],
  ['reject', words.REJECT, 'quiet'],
  ['confirm-reject', words.REJECT, 'primary'],
  ['back', words.BACK, 'secondary'],
];

export interface ModalParts {
  label: string;
  body: Part;
  footer: Part;
}

/** The parts of the dialog; null while it is not known what the item is. */
export function proposalModal(session: ScreenSession, view: RulesView, act: Act): ModalParts | null {
  const offer = offers(session);
  if (session.modal?.is !== 'item' || offer === null) return null;
  const { id, step } = session.modal;
  const content = proposalContent(session.shown) ?? session.last ?? proposalContent(session.agreed);
  const tile = 'items' in view.proposals ? view.proposals.items.find((each) => each.id === id) : undefined;
  const version = content?.version ?? tile;
  // Keyed: a button that has the focus must never become another one, such as "Go on" becoming "Approve".
  const buttons = html`${repeat(
    BUTTONS.filter(([action]) => offer.actions.includes(action)),
    ([action]) => action,
    ([action, words_, variant]) =>
      html`<ocelle-button slot="footer" data-action=${action} variant=${variant} @ocelle-button-activate=${() => act({ is: 'press', action })}>${words_}</ocelle-button>`,
  )}`;
  if (step === 'confirm-reject' && version !== undefined) {
    const { marked, unmarked } = hiddenFields(version);
    const isText = (field: string): boolean => field === words.TEXT_FIELD;
    return {
      label: words.REJECT_QUESTION,
      body: html`<div data-modal data-confirm><div data-start tabindex="-1" autofocus>${words.REJECT_MORE}</div>${warning({ marked: marked.filter(isText), unmarked: unmarked.filter(isText) })}${wordForWord(version.text)}</div>`,
      footer: buttons,
    };
  }
  const said = says(offer, session, view);
  const state =
    said === null
      ? nothing
      : keyed(
          stateKey(offer, session),
          html`<ocelle-notice announce tone=${offer.row === 1 || offer.row === 9 ? 'neutral' : 'warning'} data-row=${offer.row}
            ><strong slot="heading">${said[0]}</strong><div>${said[1]}</div></ocelle-notice
          >`,
        );
  if (version === undefined) return { label: words.TITLE_WAITING, body: html`<div data-modal><div data-start tabindex="-1" autofocus>${state}</div></div>`, footer: buttons };
  const [first, rest] = contentParts(version, content, session, view);
  return {
    label: title(content, tile?.hasVersionInForce ?? null),
    footer: buttons,
    body: html`<div data-modal>${first} ${state} ${rest}</div>`,
  };
}
