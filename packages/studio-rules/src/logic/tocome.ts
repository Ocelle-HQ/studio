// What the newest data allow (specs/030 data-model.md): whether a yes, or something else that is still to come, can come.
// Every modal and every message asks here before it says a word about it. No browser is needed.
import type { Detail, Message, RulesView, RuleVersion } from '../types.ts';
import { versionIn } from './differences.ts';
import { hasLeft } from './offers.ts';
import type { Row } from './offers.ts';
import { needsPublicYes } from './publicreach.ts';
import { isThere, keyOf, targetOf } from './state.ts';
import type { ScreenSession } from './state.ts';

/**
 * In these rows no yes can come any more, whatever the version is; the last two are of the question about public projects.
 * Row 12 is a state that `canCome` refuses anyway.
 */
const OVER: ReadonlySet<Row> = new Set<Row>([6, 7, 8, '10a', '11a']);

/**
 * Whether a yes can still come to a waiting version, or a change to an approved one. Null: the row or the version is not known.
 * `flag`: the own flag in the question about public projects; in row 11 with an unknown project row 11a follows.
 */
export const canCome = (kind: 'proposal' | 'rule', version: Pick<RuleVersion, 'state'> | null, row: Row | null, flag?: boolean | null): boolean =>
  !(row !== null && OVER.has(row)) && !(row === 11 && flag === null) && (version === null || version.state === (kind === 'proposal' ? 'waiting' : 'in-force'));

/** The public flag of the version's own project in the newest data; undefined without a project, null if it is not in the list. */
export const flagIn = ({ project }: RuleVersion, view: RulesView): boolean | null | undefined =>
  project === null ? undefined : (view.projects.find(({ id }) => id === project.id)?.public ?? null);

/** Whether a yes for public projects is still to come for an approved version. `flag`: its own project is public. */
export const awaitsPublicYes = (version: RuleVersion | null, flag: boolean | null | undefined): version is RuleVersion =>
  needsPublicYes(version) && canCome('rule', version, null) && (version.project === null || flag === true);

const versionOf = (detail: Detail | undefined): RuleVersion | null => versionIn({ detail: detail ?? null, preview: null, project: null, publicNow: {} });
const newestOf = (details: Detail[]): Detail | undefined => details.reduce<Detail | undefined>((a, b) => (a === undefined || b.order > a.order ? b : a), undefined);

/** What was read last of an approved version. It can still have details as a waiting rule; that these are gone says nothing of it. */
const readOf = (view: RulesView, id: string): Detail | undefined =>
  newestOf(view.details.filter((each) => each.id === id && isThere(each) && (each.kind === 'rule' || (each.kind === 'proposal' && each.content !== 'gone'))));

/** What the list of approved rules says of this version. */
const listed = (view: RulesView, id: string): RuleVersion | undefined => ('items' in view.rules ? view.rules.items.find((each) => each.id === id) : undefined);

/**
 * Whether anything says of an approved rule who does not get it yet, on its tile and in a modal: not while an answer
 * about it is out or its result decides, and not when its details, the list or a stored yes say that public projects have it.
 */
export function saysYet(version: RuleVersion, session: ScreenSession, view: RulesView, row: Row | null = null): boolean {
  const { id } = version;
  const key = keyOf({ kind: 'rule', id });
  if (!needsPublicYes(version) || !canCome('rule', version, row)) return false;
  if (key in session.waitingFor || key in session.standing || targetOf(session.standing, { kind: 'rule', id }).key !== key) return false;
  const detail = readOf(view, id);
  const read = versionOf(detail);
  if (read?.publicApproval != null || listed(view, id)?.publicApproval != null) return false;
  // After a stored yes only newer details can say that public projects do not have it.
  const yes = session.gave[id];
  return yes === undefined || (read !== null && detail !== undefined && detail.order > yes);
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
  // The project of a version stays the same, so any of these can name it.
  const version = (isApproval ? outcome.version : null) ?? listed(view, id) ?? versionOf(newest) ?? versionIn(session.standing[key]?.state ?? null);
  if (isForPublic && version !== null && version.project !== null && flagIn(version, view) !== true) return true;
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
