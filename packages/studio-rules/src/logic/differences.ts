// Differences (specs/030 plan D4, data-model.md "What is compared"): what was on the screen, and what the person goes
// on with, are snapshots; one function compares two of them. No browser is needed.
import type { Detail, ItemKind, Project, ProposalDetail, QuestionDetail, RuleDetail, RulesView, RuleVersion, ShownPreview, Snapshot } from '../types.ts';
import { wantsStatement } from './publicreach.ts';

export interface Item {
  kind: ItemKind;
  id: string;
}

/** Lists whose order says nothing. */
const UNORDERED = new Set(['kinds', 'paths', 'hiddenCharacters']);

const isContent = (content: unknown): boolean => typeof content === 'object' && content !== null;

export const hasContent = (part: Detail | ShownPreview | null): boolean => part !== null && isContent(part.content);

/** What a waiting rule holds, or null while it is not there. */
export function proposalContent(snapshot: Snapshot | null): ProposalDetail | null {
  const detail = snapshot?.detail;
  return detail?.kind === 'proposal' && typeof detail.content === 'object' ? detail.content : null;
}

/** What an approved rule holds, or null while it is not there. */
export function ruleContent(snapshot: Snapshot | null): RuleDetail | null {
  const detail = snapshot?.detail;
  return detail?.kind === 'rule' && typeof detail.content === 'object' ? detail.content : null;
}

/** What a question holds, or null while it is not there. */
export function questionContent(snapshot: Snapshot | null): QuestionDetail | null {
  const detail = snapshot?.detail;
  return detail?.kind === 'question' && typeof detail.content === 'object' ? detail.content : null;
}

/** The version in a waiting or an approved rule, or null while it is not there. */
export const versionIn = (snapshot: Snapshot | null): RuleVersion | null => (proposalContent(snapshot) ?? ruleContent(snapshot))?.version ?? null;

/** A text that is equal for two values with the same data. A field that is not known here counts too. */
function canonical(value: unknown, field = ''): string {
  if (Array.isArray(value)) {
    const parts = value.map((each) => canonical(each));
    return `[${(UNORDERED.has(field) ? parts.sort() : parts).join()}]`;
  }
  if (typeof value === 'object' && value !== null) {
    const parts = Object.entries(value).filter(([, each]) => each !== undefined);
    return `{${parts.map(([key, each]) => `${JSON.stringify(key)}:${canonical(each, key)}`).sort().join()}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

/** Whether two values hold the same; the order of the fields of an object says nothing. */
export const equal = (a: unknown, b: unknown): boolean => a === b || canonical(a) === canonical(b);

/** The public flag of each project that the preview names and of the rule's own project, by id; empty without content. */
function publicNow(preview: ShownPreview | null, own: RuleVersion | null, projects: readonly Project[]): Snapshot['publicNow'] {
  if (preview === null || typeof preview.content === 'string') return {};
  const ids = preview.content.flatMap((variant) => variant.projects.map(({ id }) => id));
  if (own?.project) ids.push(own.project.id);
  return Object.fromEntries(ids.map((id) => [id, projects.find((project) => project.id === id)?.public ?? null]));
}

/**
 * The newer one of what was shown and what is supplied. What is gone from the view keeps its number, without content.
 * `awaited`: the person asked for it again, so only a greater number than this one takes the place of what is shown.
 */
function newer<T extends { order: number; content: unknown }>(supplied: T | undefined, before: T | null, without: T['content'], awaited: number | null): T | null {
  if (awaited !== null && (supplied === undefined || supplied.order <= awaited)) return before;
  if (supplied === undefined) return before === null ? null : { ...before, content: without };
  return before !== null && supplied.order < before.order ? before : supplied;
}

/**
 * What the view holds for an open item. `before` is what was shown of the same item. `given`: this is the public-projects
 * modal, which always needs the preview, and this is its version, for as long as there are no details. `awaited`: the
 * numbers of what the person asked for again.
 */
export function snapshotOf(
  item: Item,
  view: RulesView,
  before: Snapshot | null,
  given: RuleVersion | null = null,
  awaited: { detail: number | null; preview: number | null } = { detail: null, preview: null },
): Snapshot {
  const detail = newer<Detail>(
    view.details.find((each) => each.kind === item.kind && each.id === item.id),
    before?.detail ?? null,
    'reading',
    awaited.detail,
  );
  const read: Snapshot = { detail, preview: null, project: null, publicNow: {} };
  const content = proposalContent(read);
  // While the details are read again it is not known if the yes needs the preview: what was shown stays.
  const needed = given !== null || (content === null ? before?.preview != null : wantsStatement(content.version, content.inForce));
  const preview = needed ? newer<ShownPreview>(view.previews.find((each) => each.version === item.id), before?.preview ?? null, 'missing', awaited.preview) : null;
  return { ...read, preview, publicNow: publicNow(preview, versionIn(read) ?? given ?? versionIn(before), view.projects) };
}

/** Whether two snapshots hold the same. A part that one of them does not have is no difference. */
export function sameItem(a: Snapshot, b: Snapshot): boolean {
  if (hasContent(a.detail) && hasContent(b.detail) && !equal(a.detail?.content, b.detail?.content)) return false;
  if (!equal(a.project, b.project)) return false;
  if (!hasContent(a.preview) || !hasContent(b.preview)) return true;
  return equal(a.preview?.content, b.preview?.content) && equal(a.publicNow, b.publicNow);
}

/** What the person goes on with, after new data: only a part that was not there yet is taken over. */
export function takeOver(agreed: Snapshot | null, shown: Snapshot): Snapshot {
  const detail = agreed !== null && hasContent(agreed.detail) ? agreed.detail : hasContent(shown.detail) ? shown.detail : null;
  // While the details are not there the preview is not on the screen either: nobody has seen it yet.
  const isSeen = hasContent(shown.preview) && (shown.detail === null || hasContent(shown.detail));
  const kept = agreed !== null && hasContent(agreed.preview) ? agreed : isSeen ? shown : null;
  return { detail, preview: kept?.preview ?? null, project: agreed?.project ?? shown.project, publicNow: kept?.publicNow ?? {} };
}

/** What the person goes on with, after "Go on with the new state". */
export function goOn(agreed: Snapshot | null, shown: Snapshot): Snapshot {
  if (hasContent(shown.preview)) return shown;
  const kept = agreed !== null && hasContent(agreed.preview) && agreed.preview?.version === (shown.preview?.version ?? shown.detail?.id) ? agreed : null;
  return { ...shown, preview: kept?.preview ?? null, publicNow: kept?.publicNow ?? {} };
}
