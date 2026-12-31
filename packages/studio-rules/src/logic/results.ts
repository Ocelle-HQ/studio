// The results of the answers (specs/030 data-model.md "Results", "When a settled result stops deciding"): what a new one
// does, and what ends it. No browser is needed.
import type { Answer, Detail, Message, Result, RulesStatus, RulesView, RuleVersion, Sent } from '../types.ts';
import { hasContent, proposalContent, versionIn } from './differences.ts';
import type { Item } from './differences.ts';
import { withoutOld, withoutThis } from './messages.ts';
import { offers } from './offers.ts';
import { needsPublicYes, publicYesInForce, reachOf } from './publicreach.ts';
import { isLost, isThere, keyOf, NEW_STATE, NOTHING_AWAITED, nextOf, openItem, refusalOf, standingOf, tilesOf, without } from './state.ts';
import type { Followed, ScreenSession, Standing } from './state.ts';

export const LISTS = [['proposal', 'proposals'], ['rule', 'rules'], ['question', 'questions']] as const;

/** The text and the rule of an item that was not answered here: from the open modal, else its tile, also one that is gone. */
export function namesOf(session: ScreenSession, { kind, id }: Item, view: RulesView): { text: string; rule: string | null } {
  const open = openItem(session);
  const isOpen = open !== null && keyOf(open) === keyOf({ kind, id });
  const tab = LISTS.find(([each]) => each === kind)?.[1] ?? 'proposals';
  const tile = [...session.tiles, ...session.around, ...tilesOf(tab, view)].find((each) => each.kind === kind && each.id === id);
  const detail = view.details.find((each) => each.kind === kind && each.id === id) ?? null;
  const read = versionIn({ detail, preview: null, project: null, publicNow: {} });
  const shown = isOpen ? (session.last?.version ?? session.given) : null;
  return { text: shown?.text ?? tile?.text ?? read?.text ?? '', rule: shown?.rule ?? tile?.rule ?? read?.rule ?? null };
}

/** Whether public projects lose something with "Approve", as the modal shows it. */
export function isLoss(session: ScreenSession, isWithout = false): boolean {
  const content = proposalContent(session.shown);
  return content !== null && reachOf(content, session, isWithout).lost.length > 0;
}

/** The question about public projects takes the place of the open modal. */
const asking = (version: RuleVersion, takenAway: boolean, answer: Answer | null): Pick<ScreenSession, 'modal' | 'given' | 'shown' | 'agreed' | 'last' | 'awaited'> => ({
  modal: { is: 'public', version: version.id, after: 'approve', takenAway, answer },
  given: version,
  shown: null,
  agreed: null,
  last: null,
  awaited: NOTHING_AWAITED,
});

/** A stored answer: the modal closes, or asks about public projects next (US4-3), and a short message follows. */
function takeStored(session: ScreenSession, sent: Followed, result: Result, isOpen: boolean): ScreenSession {
  const message: Message = { subject: result.subject, opens: result.subject, about: sent.about, result };
  const version = result.outcome.is === 'stored' ? result.outcome.version : null;
  // The question about public projects says the rest.
  const isAsking = isOpen && session.modal?.is === 'item' && result.action === 'approve' && needsPublicYes(version);
  const next: ScreenSession = { ...session, later: [...session.later, isAsking ? { ...message, isCut: true } : message] };
  if (isAsking) return { ...next, ...asking(version, sent.takenAway, null) };
  return isOpen ? { ...next, modal: null } : next;
}

export function takeResult(session: ScreenSession, result: Result, view: RulesView, isFirst: boolean): ScreenSession {
  const { subject, outcome } = result;
  const key = keyOf(subject);
  const waiting = session.waitingFor[key];
  if (result.order <= Math.max(session.handled[key] ?? -Infinity, waiting?.sentAt ?? -Infinity)) return session;
  const item = openItem(session);
  const isOpen = item !== null && keyOf(item) === key;
  const { text, rule } = subject.kind === 'form' ? { text: '', rule: subject.rule } : namesOf(session, subject, view);
  // A result that nobody waits for here is taken as it is.
  const known = waiting ?? session.standing[key];
  const sent: Followed = known
    ? { action: known.action, sentAt: known.sentAt, about: known.about, state: known.state, signedOut: known.signedOut, rule: known.rule, takenAway: known.takenAway, result }
    : { action: result.action, sentAt: -Infinity, about: text, state: null, signedOut: true, rule, takenAway: isOpen && isLoss(session), result };
  const next: ScreenSession = {
    ...session,
    handled: { ...session.handled, [key]: result.order },
    waitingFor: without(session.waitingFor, key),
    standing: without(session.standing, key),
    unsure: without(session.unsure, key),
    messages: withoutOld(session.messages, key),
    later: withoutOld(session.later, key),
  };
  const newer = nextOf(result);
  const opens = newer ?? subject;
  const message: Message = { subject, opens, about: sent.about, result };
  if (outcome.is === 'sent' || outcome.is === 'proof') {
    next.waitingFor = { ...next.waitingFor, [key]: sent };
    return outcome.is === 'proof' && !isOpen && !isFirst ? { ...next, later: [...next.later, message] } : next;
  }
  const target = keyOf(opens);
  const own = next.standing[target];
  // What decides already for the newer version stays.
  if (!(target in next.waitingFor) && (own === undefined || own.isOver)) {
    next.standing = { ...next.standing, [target]: { ...sent, result, signedInAgain: false, isShown: false, isOver: false } };
  }
  if (outcome.is === 'stored' && result.action === 'give-to-public' && subject.kind === 'rule') next.gave = { ...next.gave, [subject.id]: result.order };
  // A stored answer still decides: a tile that is not gone yet must not offer a second yes.
  if (outcome.is === 'stored') return isFirst && !isOpen ? next : takeStored(next, sent, result, isOpen);
  if (!isOpen) return { ...next, later: [...next.later, message] };
  if (newer === null || target === key) return next;
  const answered = (next.waitingFor[target] ?? next.standing[target])?.state ?? session.agreed;
  return { ...next, modal: { is: 'item', ...newer, rule: session.from?.rule ?? rule, step: 'read' }, given: null, shown: null, agreed: answered, last: null, awaited: NOTHING_AWAITED };
}

/** Whether these details end a result (data-model.md, "When a settled result stops deciding"). */
function endsWith({ result, isOver }: Standing, detail: Detail): boolean {
  if (!isThere(detail) || detail.order <= result.order) return false;
  const why = refusalOf(result)?.why;
  if (isLost(result) || isOver || why === 'answered' || why === 'question-answered') return true;
  if (NEW_STATE.has(why)) return detail.content === 'gone';
  return result.outcome.is === 'stored' && hasContent(detail);
}

/** Drops the results that newer details end, with their messages. After a loss the details can show that it counts as done. */
export function settle(session: ScreenSession, view: RulesView): ScreenSession {
  let next = session;
  for (const [key, standing] of Object.entries(session.standing)) {
    const detail = view.details.find((each) => keyOf(each) === key && endsWith(standing, each));
    if (detail === undefined) continue;
    const { result } = standing;
    next = { ...next, standing: without(next.standing, key), messages: withoutThis(next.messages, result), later: withoutThis(next.later, result) };
    if (!isLost(result)) continue;
    if (detail.content === 'gone') next = { ...next, unsure: { ...next.unsure, [key]: standing.action } };
    const version = versionIn({ detail, preview: null, project: null, publicNow: {} });
    if (next.modal?.is === 'public' && keyOf({ kind: 'rule', id: next.modal.version }) === key && publicYesInForce(version) !== null) {
      next = takeStored(next, standing, { ...result, outcome: { is: 'stored', version } }, true);
    }
    const answer = version?.answer ?? null;
    if (standing.action !== 'approve' || !needsPublicYes(version) || version.state !== 'in-force' || answer === null || !answer.yes) continue;
    // One that was lost before this screen was there gets no more than row 7.
    if (standing.sentAt === -Infinity) continue;
    // The approval was stored after all, and public projects still need a yes. If the rule is open, that is asked next; a
    // short message says it, now or after the question.
    const item = openItem(next);
    const isAsking = item !== null && keyOf(item) === key;
    const message: Message = { subject: result.subject, opens: result.subject, about: standing.about, result: { ...result, outcome: { is: 'stored', version } }, answer, isCut: isAsking };
    next = { ...next, later: [...next.later, message], there: next.there.filter((order) => order !== result.order) };
    if (isAsking) next = { ...next, ...asking(version, standing.takenAway, answer) };
  }
  return next;
}

const mapped = <T>(record: Record<string, T>, change: (value: T) => T): Record<string, T> =>
  Object.fromEntries(Object.entries(record).map(([key, value]) => [key, change(value)]));

/** The new sign-in has happened when the status is `ready` and was `signed-out` since the answer. */
export function noteStatus(session: ScreenSession, status: RulesStatus): ScreenSession {
  const flag = <T extends Sent>(sent: T): T => (status === 'signed-out' ? { ...sent, signedOut: true } : sent);
  return {
    ...session,
    waitingFor: mapped(session.waitingFor, flag),
    standing: mapped(session.standing, (sent) => (status === 'ready' && sent.signedOut ? { ...sent, signedInAgain: true } : flag(sent))),
  };
}

/** What closing a modal does to the result that it showed; one that it could not show gets its message (US3-8). */
export function leave(session: ScreenSession, item: Item): ScreenSession {
  const key = keyOf(item);
  const standing = session.standing[key];
  if (standing === undefined || standing.isOver || standing.result.outcome.is === 'stored') return session;
  const { result } = standing;
  if (!standing.isShown) {
    if ([...session.messages, ...session.later].some((each) => each.result.order === result.order)) return session;
    const message: Message = { subject: result.subject, opens: item, about: standing.about, result };
    return { ...session, later: [...session.later, message] };
  }
  const { is } = result.outcome;
  const why = refusalOf(result)?.why;
  const isDone = is === 'no-proof' || is === 'not-stored' || why === 'wait' || why === 'something-else' || (is === 'signed-out' && standing.signedInAgain);
  if (!isDone && why !== 'rule-ended') return session;
  return {
    ...session,
    standing: isDone ? without(session.standing, key) : { ...session.standing, [key]: { ...standing, isOver: true } },
    messages: withoutThis(session.messages, result),
  };
}

/** Notes that the open modal shows the result that stands for its item. */
export function noteShown(session: ScreenSession): ScreenSession {
  const item = openItem(session);
  const standing = standingOf(session);
  const row = offers(session)?.row ?? 0;
  if (item === null || standing === null || standing.isShown || row === 1 || row === 3 || (row === 2 && standing.result.outcome.is !== 'signed-out')) return session;
  return { ...session, standing: { ...session.standing, [keyOf(item)]: { ...standing, isShown: true } } };
}
