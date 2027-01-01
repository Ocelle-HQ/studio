// The record of what was read of each version (specs/030 data-model.md, "What was read of a version stays known"): whether a
// waiting one or a question can still be answered, an approved one still counts, and a yes for public projects can still come. The words
// ask here (`tocome.ts`); this file knows nothing of them. No browser is needed.
import type { Detail, ItemKind, RulesView, RuleVersion, Snapshot } from '../types.ts';
import { hasContent, proposalContent, ruleContent, versionIn } from './differences.ts';
import { highest, isThere } from './state.ts';
import type { ScreenSession } from './state.ts';

/** Whether it has that yes or does not count any more. Only this is final. */
const isYesOrEnd = (version: RuleVersion): boolean => version.publicApproval !== null || version.state !== 'in-force';

const NOTHING: Snapshot = { detail: null, preview: null, project: null, publicNow: {} };
export const versionOf = (detail: Detail | undefined): RuleVersion | null => versionIn({ ...NOTHING, detail: detail ?? null });
const newestOf = (details: Detail[]): Detail | undefined => details.reduce<Detail | undefined>((a, b) => (a === undefined || b.order > a.order ? b : a), undefined);

/** What was read last of an approved version. It can still have details as a waiting rule; that these are gone says nothing of it. */
export const readOf = (view: RulesView, id: string): Detail | undefined =>
  newestOf(view.details.filter((each) => each.id === id && isThere(each) && (each.kind === 'rule' || (each.kind === 'proposal' && each.content !== 'gone'))));

/** What the list of approved rules says of this version. */
export const listed = (view: RulesView, id: string): RuleVersion | undefined => ('items' in view.rules ? view.rules.items.find((each) => each.id === id) : undefined);

/** Whether the list of approved rules has a newer version of the same rule. */
export const isReplaced = ({ rule, number }: RuleVersion, { rules }: RulesView): boolean => 'items' in rules && rules.items.some((each) => each.rule === rule && each.number > number);

/** The refusal that says that an item is over. */
const ENDS = { proposal: 'answered', rule: 'rule-ended', question: 'question-answered' } as const;

/** All versions in these details: the own one first, then those that an answer to it would touch. */
export function versionsIn(detail: Detail): RuleVersion[] {
  const [waiting, approved] = [proposalContent({ ...NOTHING, detail }), ruleContent({ ...NOTHING, detail })];
  const others = waiting === null ? [approved?.waiting?.version] : [waiting.inForce, ...waiting.ends.map(({ version }) => version), ...[...waiting.clashes, ...waiting.partly].map(({ other }) => other)];
  return [waiting?.version, approved?.version, ...others].filter((each) => each != null);
}

/**
 * Notes, after each step, what was read of each version (data-model.md, "What was read of a version stays known"). Only
 * details with content and a greater number take back that it is over; a list never does.
 */
export function noteKnown(session: ScreenSession, view: RulesView | null, before: ScreenSession): ScreenSession {
  if (view === null) return session;
  const [known, readRules, next] = [{ ...session.known }, { ...session.readRules }, { ...session.next }];
  const orderOf = (key: string): number => known[key]?.order ?? -Infinity;
  const note = (key: string, order: number, isOpen: boolean): void => {
    if (isOpen ? order > orderOf(key) : order >= orderOf(key)) known[key] = { isOpen, order };
  };
  for (const { subject, action, order, outcome } of view.results) {
    if (subject.kind === 'form') continue;
    const { kind, id } = subject;
    const refusal = outcome.is === 'refused' ? outcome.refusal : null;
    if (outcome.is === 'stored') note(`${action === 'give-to-public' ? 'public' : kind}:${id}`, order, false);
    if (refusal?.why === ENDS[kind]) note(`${kind}:${id}`, order, false);
    if (kind === 'rule' && refusal?.why === 'newer-version' && order > Math.max(orderOf(`rule:${id}`), next[id]?.order ?? -Infinity)) next[id] = { id: refusal.next.id, order };
  }
  for (const detail of view.details) {
    const { kind, id, order } = detail;
    if (detail.content === 'gone') note(`${kind}:${id}`, order, false);
    // A question has no state of its own: one that can be read still waits.
    if (kind === 'question' && hasContent(detail)) note(`question:${id}`, order, true);
    for (const version of versionsIn(detail)) {
      const isApproved = version.answer !== null || (kind === 'rule' && version.id === id);
      note(`proposal:${version.id}`, order, !isApproved && version.state === 'waiting');
      if (!isApproved) continue;
      readRules[version.id] = version;
      note(`rule:${version.id}`, order, version.state === 'in-force');
      const isFinal = isYesOrEnd(version);
      if (isFinal || version.appliesToPublicProject) note(`public:${version.id}`, order, !isFinal);
    }
  }
  if (session.noted !== view.rules && 'items' in view.rules) {
    const top = Math.max(highest(view), ...Object.values(known).map(({ order }) => order));
    for (const each of view.rules.items) {
      note(`proposal:${each.id}`, top, false);
      if (each.state !== 'in-force') note(`rule:${each.id}`, top, false);
      if (isYesOrEnd(each)) note(`public:${each.id}`, top, false);
    }
    for (const each of [...view.rules.items, ...Object.values(readRules)]) if (isReplaced(each, view)) note(`rule:${each.id}`, top, false);
  }
  // It left its list with this step: that is newer than all that was read of it, also in the details of another rule.
  for (const [key, left] of Object.entries(session.lists)) if (left !== null && before.lists[key] !== left) note(key, Math.max(left, orderOf(key)), false);
  for (const [id, { id: newer, order }] of Object.entries(next)) {
    if (newer === null || known[`rule:${newer}`]?.isOpen !== true) continue;
    note(`rule:${id}`, Math.max(order, orderOf(`rule:${id}`), orderOf(`rule:${newer}`)), false);
    next[id] = { id: null, order };
  }
  return { ...session, known, readRules, next, noted: view.rules };
}

/** Whether a waiting version or a question can still be answered, or an approved one still counts, by all that was read of it. */
export const isStillOpen = ({ known }: ScreenSession, kind: ItemKind, id: string): boolean => known[`${kind}:${id}`]?.isOpen !== false;

/** Whether a yes for public projects can still come to this approved version, by the same. */
export const canGetPublicYes = (session: ScreenSession, id: string): boolean => isStillOpen(session, 'rule', id) && session.known[`public:${id}`]?.isOpen !== false;
