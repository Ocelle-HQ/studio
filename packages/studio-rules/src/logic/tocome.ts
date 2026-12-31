// What the newest data allow (specs/030 data-model.md): whether a yes, or something else that is still to come, can come.
// Every modal and every message asks here before it says a word about it. No browser is needed.
import type { Detail, Message, RulesView, RuleVersion, Snapshot } from '../types.ts';
import { proposalContent, ruleContent, versionIn } from './differences.ts';
import { hasLeft } from './offers.ts';
import type { Row } from './offers.ts';
import { needsPublicYes } from './publicreach.ts';
import { highest, isThere, keyOf, targetOf } from './state.ts';
import type { ScreenSession } from './state.ts';

/**
 * In these rows no yes can come any more, whatever the version is; the last two are of the question about public projects.
 * Row 12 is a state that `canCome` refuses anyway.
 */
const OVER: ReadonlySet<Row> = new Set<Row>([6, 7, 8, '10a', '11a']);
/** In these rows the details on the screen do not decide. */
const UNREAD: ReadonlySet<Row> = new Set<Row>([1, 2, 3, 4, 5, 9, 10]);

/**
 * Whether a yes can still come to a waiting version, or a change to an approved one. Null: the row or the version is not known.
 * `flag`: the own flag in the question about public projects; in row 11 with an unknown project row 11a follows.
 */
export const canCome = (kind: 'proposal' | 'rule', version: Pick<RuleVersion, 'state'> | null, row: Row | null, flag?: boolean | null): boolean =>
  !(row !== null && OVER.has(row)) && !(row === 11 && flag === null) && (version === null || version.state === (kind === 'proposal' ? 'waiting' : 'in-force'));

/**
 * Whether a public project is there now that this version is for (data-model.md); null: its own project is not in the list.
 * That a version needs no yes for public projects follows from this, so it is asked each time and never kept.
 */
const isPublicNow = ({ project }: RuleVersion, { projects }: RulesView): boolean | null =>
  project === null ? projects.some((each) => each.public) : (projects.find(({ id }) => id === project.id)?.public ?? null);

/** The same, and it is known. */
export const hasPublicProject = (version: RuleVersion, view: RulesView): boolean => isPublicNow(version, view) === true;

/** Whether this approved version counts and still needs a yes for public projects. */
const isYetToCome = (version: RuleVersion | null): boolean => needsPublicYes(version) && canCome('rule', version, null);

/** Whether it has that yes or does not count any more. Only this is final. */
const isYesOrEnd = (version: RuleVersion): boolean => version.publicApproval !== null || !canCome('rule', version, null);

const NOTHING: Snapshot = { detail: null, preview: null, project: null, publicNow: {} };
const versionOf = (detail: Detail | undefined): RuleVersion | null => versionIn({ ...NOTHING, detail: detail ?? null });
const newestOf = (details: Detail[]): Detail | undefined => details.reduce<Detail | undefined>((a, b) => (a === undefined || b.order > a.order ? b : a), undefined);

/** What was read last of an approved version. It can still have details as a waiting rule; that these are gone says nothing of it. */
const readOf = (view: RulesView, id: string): Detail | undefined =>
  newestOf(view.details.filter((each) => each.id === id && isThere(each) && (each.kind === 'rule' || (each.kind === 'proposal' && each.content !== 'gone'))));

/** What the list of approved rules says of this version. */
const listed = (view: RulesView, id: string): RuleVersion | undefined => ('items' in view.rules ? view.rules.items.find((each) => each.id === id) : undefined);

/** Whether the list of approved rules has a newer version of the same rule. */
const isReplaced = ({ rule, number }: RuleVersion, { rules }: RulesView): boolean => 'items' in rules && rules.items.some((each) => each.rule === rule && each.number > number);

/** All versions in these details: the own one first, then those that an answer to it would touch. */
function versionsIn(detail: Detail): RuleVersion[] {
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
    if (subject.kind === 'form' || subject.kind === 'question') continue;
    const { kind, id } = subject;
    const refusal = outcome.is === 'refused' ? outcome.refusal : null;
    if (outcome.is === 'stored') note(`${action === 'give-to-public' ? 'public' : kind}:${id}`, order, false);
    if (refusal?.why === (kind === 'rule' ? 'rule-ended' : 'answered')) note(`${kind}:${id}`, order, false);
    if (kind === 'rule' && refusal?.why === 'newer-version' && order > Math.max(orderOf(`rule:${id}`), next[id]?.order ?? -Infinity)) next[id] = { id: refusal.next.id, order };
  }
  for (const detail of view.details) {
    const { kind, id, order } = detail;
    if (detail.content === 'gone') note(`${kind}:${id}`, order, false);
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

/** Whether a waiting version can still be answered, or an approved one still counts, by all that was read of it. */
export const isStillOpen = ({ known }: ScreenSession, kind: 'proposal' | 'rule', id: string): boolean => known[`${kind}:${id}`]?.isOpen !== false;

/** Whether a yes for public projects can still come to this approved version, by the same. */
export const canGetPublicYes = (session: ScreenSession, id: string): boolean => isStillOpen(session, 'rule', id) && session.known[`public:${id}`]?.isOpen !== false;

/** The same as `canCome` in a modal of a waiting or an approved rule: where its details do not decide, what was read before does. */
export const canComeTo = (session: ScreenSession, kind: 'proposal' | 'rule', id: string, version: RuleVersion | null, row: Row | null): boolean =>
  canCome(kind, version, row) && (!(row !== null && UNREAD.has(row)) || isStillOpen(session, kind, id));

/**
 * Whether anything says of an approved rule who does not get it yet, on its tile and in a modal: not while an answer
 * about it is out or its result decides, and not when no yes for public projects can come any more.
 */
export function saysYet(version: RuleVersion, session: ScreenSession, view: RulesView, row: Row | null = null): boolean {
  const { id } = version;
  const key = keyOf({ kind: 'rule', id });
  if (!needsPublicYes(version) || !canCome('rule', version, row) || !canGetPublicYes(session, id) || isPublicNow(version, view) === false) return false;
  return !(key in session.waitingFor || key in session.standing) && targetOf(session.standing, { kind: 'rule', id }).key === key;
}

/** Whether something is known now that a message must not contradict (data-model.md, "Messages"). */
function isOver({ result, opens }: Message, session: ScreenSession, view: RulesView): boolean {
  if (opens.kind === 'form' || opens.kind === 'question') return false;
  const { id } = opens;
  const { order, outcome, action } = result;
  const isApproval = outcome.is === 'stored';
  if (isApproval && action !== 'approve') return false;
  // An approval is stored: from then on it is an approved rule.
  const kind = isApproval ? 'rule' : opens.kind;
  const key = keyOf({ kind, id });
  // Any answer about the approved rule came after its approval.
  if (isApproval && (key in session.waitingFor || key in session.handled || (session.handled[keyOf(opens)] ?? order) > order)) return true;
  const own = view.details.find((each) => keyOf(each) === key && isThere(each));
  if (hasLeft(session, key, own ?? null)) return true;
  const newest = kind === 'rule' ? readOf(view, id) : own;
  const detail = newest !== undefined && newest.order > order ? newest : undefined;
  if (detail?.content === 'gone') return true;
  const isForPublic = action === 'give-to-public' || (isApproval && needsPublicYes(outcome.version));
  // Lists and the details of another rule can show it too.
  if ([key, ...(isForPublic ? [`public:${id}`] : [])].map((each) => session.known[each]).some((each) => each?.isOpen === false && each.order >= order)) return true;
  const read = (isApproval ? outcome.version : null) ?? listed(view, id) ?? (kind === 'rule' ? session.readRules[id] : null) ?? versionOf(newest) ?? null;
  // Another version has taken its place in the list, also if this one was never in it.
  if (kind === 'rule' && read !== null && isReplaced(read, view)) return true;
  // After a refusal for a newer version this is the one before; its project is the same.
  const version = read ?? versionIn(session.standing[key]?.state ?? null);
  if (isForPublic && version !== null && !hasPublicProject(version, view)) return true;
  // It needed no yes for public projects. If it needs one now, not every agent that it is for gets it.
  const isWithout = isApproval && outcome.version !== null && !isForPublic && outcome.version.publicApproval === null;
  const newer = view.details.filter((each) => each.order > order).flatMap(versionsIn);
  if (isWithout && [listed(view, id), ...newer].some((each) => each?.id === id && isYetToCome(each))) return true;
  return [versionOf(detail), kind === 'rule' ? listed(view, id) : null].some(
    (each) => each != null && (!canCome(kind, each, null) || (kind === 'proposal' && each.answer !== null) || (isForPublic && !needsPublicYes(each))),
  );
}

/** Cuts each message, for good, as soon as something is known that it must not contradict. `before`: the session with the messages that are on the screen. */
export function cutMessages(session: ScreenSession, view: RulesView | null, before: ScreenSession): ScreenSession {
  if (view === null) return session;
  const cut = (all: Message[]): Message[] => {
    const next = all.map((each) => (each.isCut === true || !isOver(each, session, view) ? each : { ...each, isCut: true, isOld: before.messages.includes(each) }));
    return next.some((each, index) => each !== all[index]) ? next : all;
  };
  const [messages, later] = [cut(session.messages), cut(session.later)];
  return messages === session.messages && later === session.later ? session : { ...session, messages, later };
}
