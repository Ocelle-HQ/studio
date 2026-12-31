// What the newest data allow (specs/030 data-model.md): whether a yes, or something else that is still to come, can come.
// Every modal and every message asks here before it says a word about it. No browser is needed.
import type { Detail, Known, Message, RulesView, RuleVersion } from '../types.ts';
import { equal, versionIn } from './differences.ts';
import type { Row } from './offers.ts';
import { needsPublicYes } from './publicreach.ts';
import { isThere, keyOf } from './state.ts';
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

const isStoredYes = ({ result }: Message): boolean => result.outcome.is === 'stored' && result.action === 'approve';

/** The newest that is known of what a message is about. What was read once stays known when the host takes it away. */
function newestOf(message: Message, session: ScreenSession, view: RulesView, given: ReadonlySet<string>, wasThere: boolean): Message {
  const { opens, result } = message;
  if (opens.kind === 'form' || opens.kind === 'question') return message;
  const { outcome } = result;
  // An approval is stored: from then on it is an approved rule.
  const kind = isStoredYes(message) ? 'rule' : opens.kind;
  const { id } = opens;
  const stored = outcome.is === 'stored' ? outcome.version : null;
  const after = outcome.is === 'stored' ? result.order : -Infinity;
  const isOf = (each: Detail): boolean => each.id === id && isThere(each) && (each.kind === kind || (kind === 'rule' && each.content !== 'gone'));
  const detail = [message.known?.detail ?? null, ...view.details.filter((each) => isOf(each) && each.order > after)].reduce((a, b) => (a === null || (b !== null && b.order > a.order) ? b : a), null);
  const listed = kind === 'rule' && 'items' in view.rules ? view.rules.items.find((each) => each.id === id) : undefined;
  const version = versionIn({ detail, preview: null, project: null, publicNow: {} }) ?? listed ?? stored ?? message.known?.version ?? null;
  const left = session.lists[keyOf({ kind, id })];
  const isGone = detail?.content === 'gone' || (typeof left === 'number' && (detail?.order ?? -Infinity) <= left);
  const isGiven = message.known?.isGiven === true || given.has(id) || version?.publicApproval != null;
  const flag = version === null ? undefined : flagIn(version, view);
  const isOpen = !isGone && canCome(kind, version, null);
  const publicYes = !isGone && !isGiven && awaitsPublicYes(version, flag);
  // A project that is not in the list any more: nobody knows whether it gets the rule.
  const isUnknown = version !== null && needsPublicYes(version) && !isGiven && flag === null;
  const known: Known = {
    detail,
    version,
    isGiven,
    can: { answer: result.action === 'give-to-public' ? publicYes : isOpen && (kind === 'rule' || version?.answer == null), publicYes, count: isOpen && !isUnknown },
  };
  if (equal(known, message.known)) return message;
  // One that is on the screen already loses or gets a sentence without a second announcement.
  return { ...message, known, isOld: message.isOld === true || (wasThere && message.known !== undefined && !equal(known.can, message.known.can)) };
}

/** Notes in each message what the newest data allow it to say. `before`: the session with the messages that are on the screen. */
export function noteNewest(session: ScreenSession, view: RulesView | null, before: ScreenSession): ScreenSession {
  if (view === null || session.messages.length + session.later.length === 0) return session;
  const given = new Set<string>();
  for (const { action, result } of [...Object.values(session.standing), ...[...session.messages, ...session.later].map((each) => ({ action: each.result.action, result: each.result }))]) {
    if (action === 'give-to-public' && result.outcome.is === 'stored' && result.subject.kind === 'rule') given.add(result.subject.id);
  }
  const noted = (all: Message[]): Message[] => {
    const next = all.map((each) => newestOf(each, session, view, given, before.messages.some(({ result }) => result.order === each.result.order)));
    return next.some((each, index) => each !== all[index]) ? next : all;
  };
  const [messages, later] = [noted(session.messages), noted(session.later)];
  return messages === session.messages && later === session.later ? session : { ...session, messages, later };
}
