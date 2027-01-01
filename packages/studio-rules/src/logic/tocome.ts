// What the newest data allow (specs/030 data-model.md): whether a yes, or something else that is still to come, can come.
// Every modal and every message asks here before it says a word about it. No browser is needed.
import type { ItemKind, Message, RulesView, RuleVersion } from '../types.ts';
import { versionIn } from './differences.ts';
import { canGetPublicYes, isReplaced, isStillOpen, listed, readOf, versionOf, versionsIn } from './known.ts';
import { hasLeft } from './offers.ts';
import type { Row } from './offers.ts';
import { needsPublicYes } from './publicreach.ts';
import { isThere, keyOf, targetOf } from './state.ts';
import type { ScreenSession } from './state.ts';

/** What the record says of a version; the modals and tiles ask for it here, beside the words that depend on it. */
export { canGetPublicYes, isStillOpen } from './known.ts';

/**
 * In these rows no yes can come any more, whatever the version is; the last two are of the question about public projects.
 * Row 12 is a state that `canCome` refuses anyway.
 */
const OVER: ReadonlySet<Row> = new Set<Row>([6, 7, 8, '10a', '11a']);
/** In these rows the details on the screen do not decide. */
const UNREAD: ReadonlySet<Row> = new Set<Row>([1, 2, 3, 4, 5, 9, 10]);

/**
 * Whether a yes can still come to a waiting version or a question, or a change to an approved one. Null: the row or the version is not known.
 * `flag`: the own flag in the question about public projects; in row 11 with an unknown project row 11a follows.
 */
export const canCome = (kind: ItemKind, version: Pick<RuleVersion, 'state'> | null, row: Row | null, flag?: boolean | null): boolean =>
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

/** The same as `canCome` in a modal of a waiting or an approved rule, of a question, and in a form that started from one: where its details do not decide, what was read before does. */
export const canComeTo = (session: ScreenSession, kind: ItemKind, id: string, version: RuleVersion | null, row: Row | null): boolean =>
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
  const { order, outcome, action } = result;
  const isApproval = outcome.is === 'stored';
  if (opens.kind === 'question' || (isApproval && action !== 'approve' && action !== 'save')) return false;
  // An approval is stored: from then on it is an approved rule. A save is an approval too, and only its result names the version.
  const kind = isApproval ? 'rule' : opens.kind;
  const id = opens.kind !== 'form' ? opens.id : isApproval ? outcome.version?.id : undefined;
  if (kind === 'form' || id === undefined) return false;
  const key = keyOf({ kind, id });
  // Any answer about the approved rule came after its approval.
  if (isApproval && (key in session.waitingFor || key in session.handled || (opens.kind !== 'form' && (session.handled[keyOf(opens)] ?? order) > order))) return true;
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
