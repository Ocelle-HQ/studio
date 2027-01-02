// What the modals show of a rule (US1, US2, US4): its text, its fields, other rules, the warning about hidden characters and
// the parts of a public preview. The modals and the mosaic import it; it imports none of them.
import '@ocelle/elements/ocelle-card.js';
import '@ocelle/elements/ocelle-fact.js';
import '@ocelle/elements/ocelle-facts.js';
import '@ocelle/elements/ocelle-notice.js';
import '@ocelle/elements/ocelle-section-header.js';
import { css, html, nothing } from 'lit';
import type { TemplateResult } from 'lit';
import * as words from '../../defaults/words.ts';
import { equal } from '../../logic/differences.ts';
import { pieces } from '../../logic/hidden.ts';
import type { PublicVariant, RuleLink, RuleVersion, Snapshot } from '../../types.ts';
import { exactText } from './exact-text.ts';

export const modalStyles = css`
  [data-modal] {
    display: grid;
    gap: var(--ocelle-space-4);
    container-type: inline-size;
  }
  /* Room between the frame of the focus and the line. The negative margin
     takes most of that room back: the line still moves by one pixel. */
  [data-modal] > [data-start] {
    margin: var(--ocelle-focus-offset-inset);
    padding: var(--ocelle-space-1);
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
  /* In the size of the text: with large text two fields beside each other have no room. */
  @container (min-width: 30rem) {
    [data-pair] {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
  }
  ul,
  h4 {
    margin: 0;
  }
`;

export type Part = TemplateResult | typeof nothing;

export const list = (texts: readonly string[], none: string): Part =>
  html`${texts.length === 0 ? none : texts.map((each, index) => html`${index > 0 ? ', ' : nothing}${exactText(each)}`)}`;

/** `isListed`: a project that is not in the list any more is only named, as nobody knows if it is public. */
export const place = ({ project, appliesToPublicProject }: Pick<RuleVersion, 'project' | 'appliesToPublicProject'>, isListed = true): Part =>
  project === null
    ? html`${words.ALL_PROJECTS}${appliesToPublicProject ? html`, ${words.ALSO_PUBLIC}` : nothing}`
    : html`${exactText(project.name)}${isListed ? html`, ${project.public ? words.PUBLIC_PROJECT : words.PRIVATE_PROJECT}` : nothing}`;

export const priority = (value: string): Part =>
  value === 'P0' ? html`${words.PRIORITY_HIGH}` : value === 'P2' ? html`${words.PRIORITY_NORMAL}` : exactText(value);

export const link = ({ kind, rule, version, part }: RuleLink): Part =>
  html`${exactText(kind)}${part === null ? nothing : html`, ${words.THE_PART} ${exactText(part)}`}${(version ?? rule) === null
    ? nothing
    : html`, ${exactText(version ?? rule ?? '')}`}`;

export const links = (all: readonly RuleLink[]): Part => html`<ul>${all.map((each) => html`<li>${link(each)}</li>`)}</ul>`;

export const source = (value: string | null): Part => (value === null ? html`${words.NO_SOURCE}` : exactText(value));

export const section = (heading: string, body: Part): Part => html`<div data-stack="close"><ocelle-section-header variant="eyebrow"><h3 slot="heading">${heading}</h3></ocelle-section-header><div>${body}</div></div>`;

const fieldNames = (fields: readonly string[], names: ReadonlyMap<string, string>): Part =>
  html`${fields.map((field, index) => html`${index > 0 ? ', ' : nothing}${names.get(field) ?? exactText(field)}`)}`;

export const isHidden = (text: string): boolean => pieces(text).some((piece) => piece.is === 'hidden');

/** A version, or what a preview says of one, which has no source, no proposer and no state. */
type Checked = PublicVariant['rule'] & Partial<Pick<RuleVersion, 'source' | 'proposedBy' | 'state' | 'answer' | 'publicApproval'>>;

const partsOf = ({ kind, rule, version, part }: RuleLink): (string | null)[] => [kind, rule, version, part];

export interface Hidden {
  marked: string[];
  unmarked: string[];
  /** The ones in a part that is not shown here. */
  elsewhere?: string[];
}

/** The texts that are shown for each field. `more`: texts that are shown with the version and belong to one of its fields. */
function textsIn(version: Checked, more: Record<string, readonly (string | null)[]> = {}): Record<string, readonly string[]> {
  const { text, reason, source: from, paths, kinds, links: own, project, proposedBy, priority: urgency, state, answer, publicApproval } = version;
  const texts = { text: [text], reason: [reason], source: [from], paths, kinds, links: own.flatMap(partsOf), project: [project?.name], proposedBy: [proposedBy?.name], priority: [urgency], state: [state], answer: [answer?.by], publicApproval: [publicApproval?.by] };
  return Object.fromEntries(Object.entries(texts).map(([field, all]) => [field, [...all, ...(more[field] ?? [])].filter((each) => each != null)]));
}

const markedIn = (texts: Record<string, readonly string[]>): string[] => Object.keys(texts).filter((field) => texts[field]?.some(isHidden));

/** The fields with a hidden character (FR-009, FR-010): the ones where the screen marks it, and those only Kiblet names. */
export function hiddenFields(version: Checked, more?: Record<string, readonly (string | null)[]>): Hidden {
  const marked = markedIn(textsIn(version, more));
  return { marked, unmarked: version.hiddenCharacters.filter((field) => !marked.includes(field)) };
}

/** The same for a place that shows only the text of the rule. */
export function hiddenInText(version: Checked): Hidden {
  const { marked, unmarked } = hiddenFields(version);
  const isText = (field: string): boolean => field === words.TEXT_FIELD;
  return { marked: marked.filter(isText), unmarked: unmarked.filter(isText) };
}

/** The same for another rule, of which only the text is shown. */
function hiddenBeyondText(version: Checked): Hidden {
  const { marked, unmarked } = hiddenFields(version);
  const isText = (field: string): boolean => field === words.TEXT_FIELD;
  return { marked: marked.filter(isText), elsewhere: marked.filter((field) => !isText(field)), unmarked };
}

/** The same for one part of the public preview, without what the warning of the rule itself says for the same text. */
export function hiddenInPreview({ rule: there, projects, leftOut: gone }: PublicVariant, version: RuleVersion): Hidden {
  const own = textsIn(version);
  const shown = textsIn(there, { project: projects.map(({ name }) => name), links: gone.flatMap(({ link: each }) => partsOf(each)) });
  const isSaid = (field: string): boolean =>
    Object.values(hiddenFields(version)).flat().includes(field) && equal(version[field as keyof RuleVersion], there[field as keyof typeof there]);
  return {
    marked: markedIn(Object.fromEntries(Object.entries(shown).map(([field, texts]) => [field, texts.filter((each) => !own[field]?.includes(each))]))),
    unmarked: there.hiddenCharacters.filter((field) => !markedIn(shown).includes(field) && !isSaid(field)),
  };
}

/** The warning about hidden characters, before the text it is about. `heading` and `names`: of a rule, if it is not about something else. */
export function warning({ marked, unmarked, elsewhere: hidden = [] }: Hidden, heading: string = words.HIDDEN_HEADING, names: ReadonlyMap<string, string> = words.FIELD_NAMES): Part {
  if (marked.length + unmarked.length + hidden.length === 0) return nothing;
  return html`<ocelle-notice tone="warning" size="compact" data-warning
    ><strong slot="heading">${heading}</strong>
    ${marked.length > 0 ? html`<div>${words.LOOK_AT} ${fieldNames(marked, names)}. ${words.HIDDEN_MARKED}</div>` : nothing}
    ${hidden.length > 0 ? html`<div>${words.LOOK_AT} ${fieldNames(hidden, names)}. ${words.HIDDEN_ELSEWHERE}</div>` : nothing}
    ${unmarked.length > 0 ? html`<div>${words.LOOK_AT} ${fieldNames(unmarked, names)}. ${words.HIDDEN_UNMARKED}</div>` : nothing}</ocelle-notice
  >`;
}

/** The text of the rule in question, in a box of its own. */
export const wordForWord = (text: string): Part => html`<ocelle-card inset density="compact"><div data-text>${exactText(text)}</div></ocelle-card>`;

/** Another rule with its full text, or the sentence that there is none. */
export const otherRule = (version: RuleVersion | null): Part =>
  version === null ? html`<div>${words.NO_TEXT}</div>` : html`${warning(hiddenBeyondText(version))}<div data-text>${exactText(version.text)}</div>`;

type Fields = Omit<PublicVariant['rule'], 'text' | 'hiddenCharacters'> & { source?: string | null; appliesToPublicProject?: boolean };

/** The fields of a rule beside its text: a value to compare, and how it is shown. */
export function fields(rule: Fields, isListed?: boolean): [string, string, Part][] {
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

/** Whose part of the preview this is. As the heading of that part, if there is more than one. */
export function whose({ projects }: PublicVariant, publicNow: Snapshot['publicNow'], isHeading: boolean): Part {
  const heading = (text: Part): Part => (isHeading ? html`<h4>${text}</h4>` : html`<div>${text}</div>`);
  if (projects.length === 0) return heading(html`${words.LATER_ONES_GET}`);
  const names = (those: PublicVariant['projects']): Part => list(those.map(({ name }) => name), '');
  // A private project is listed apart: it would get this if it became public.
  const [now, later] = [projects.filter(({ id }) => publicNow[id] !== false), projects.filter(({ id }) => publicNow[id] === false)];
  if (now.length === 0) return heading(html`${words.THESE_WOULD_GET} ${names(later)}`);
  return html`${heading(html`${words.THESE_GET} ${names(now)}`)}${later.length === 0 ? nothing : html`<div>${words.THESE_WOULD_GET} ${names(later)}</div>`}`;
}

/** What the preview says where it is not what the rule says. Links are named in what is left out. */
export function elsewhere({ rule: there, leftOut: gone }: PublicVariant, version: RuleVersion): Part {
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

export const leftOut = ({ sourceLeftOut, leftOut: all }: PublicVariant): Part => html`
  ${sourceLeftOut ? html`<div>${words.SOURCE_LEFT_OUT}</div>` : nothing}
  ${all.length === 0
    ? nothing
    : html`<div>${words.LINKS_LEFT_OUT}</div>
        <ul>
          ${all.map(({ link: each, canAppear }) => html`<li>${link(each)}${canAppear ? html`. ${words.CAN_APPEAR}` : nothing}</li>`)}
        </ul>`}
`;

/** One part of a public preview. A box shows where each one ends, if there is more than one. */
export const previewPart = (body: Part, isOnly: boolean): Part =>
  isOnly ? html`<div data-stack="close">${body}</div>` : html`<ocelle-card inset density="compact" data-part><div data-stack="close">${body}</div></ocelle-card>`;

/** The facts of a rule, as a list. */
export const factList = (rows: readonly (readonly [string, Part])[]): Part =>
  html`<ocelle-facts layout="grid">${rows.map(([name, value]) => html`<ocelle-fact label=${name} wrap="anywhere">${value}</ocelle-fact>`)}</ocelle-facts>`;
