// The results of the answers about an item (specs/030 data-model.md "Results", "When a settled result stops deciding"): what a new one
// does, and what ends it. No browser is needed.
import type { Answer, Detail, Message, Result, RulesStatus, RulesView, RuleVersion, Sent, Snapshot, Subject } from '../types.ts';
import { hasContent, proposalContent, questionContent, versionIn } from './differences.ts';
import type { Item } from './differences.ts';
import { withoutOld, withoutThis } from './messages.ts';
import { offers } from './offers.ts';
import { needsPublicYes, publicYesInForce, reachOf } from './publicreach.ts';
import { isLost, isThere, keyOf, NEW_STATE, NOTHING_AWAITED, nextOf, openItem, openSubject, refusalOf, standingOf, tilesOf, without } from './state.ts';
import type { Followed, ScreenSession, Standing } from './state.ts';

export const LISTS = [['proposal', 'proposals'], ['rule', 'rules'], ['question', 'questions']] as const;

const snapshotOf = (detail: Detail | null): Snapshot => ({ detail, preview: null, project: null, publicNow: {} });

/** The text and the rule of an item that was not answered here: from the open modal, else its tile, also one that is gone. */
export function namesOf(session: ScreenSession, { kind, id }: Item, view: RulesView): { text: string; rule: string | null } {
  const open = openItem(session);
  const isOpen = open !== null && keyOf(open) === keyOf({ kind, id });
  const tab = LISTS.find(([each]) => each === kind)?.[1] ?? 'proposals';
  const tile = [...session.tiles, ...session.around, ...tilesOf(tab, view)].find((each) => each.kind === kind && each.id === id);
  const detail = view.details.find((each) => each.kind === kind && each.id === id) ?? null;
  const read = versionIn(snapshotOf(detail));
  const shown = isOpen ? (session.last !== null && 'version' in session.last ? session.last.version : session.given) : null;
  return { text: shown?.text ?? tile?.text ?? read?.text ?? questionContent(snapshotOf(detail))?.title ?? '', rule: shown?.rule ?? tile?.rule ?? read?.rule ?? null };
}

/** Whether public projects lose something with "Approve", as the modal shows it. */
export function isLoss(session: ScreenSession, isWithout = false): boolean {
  const content = proposalContent(session.shown);
  return content !== null && reachOf(content, session, isWithout).lost.length > 0;
}

/** The question about public projects takes the place of the open modal. */
export const asking = (version: RuleVersion, takenAway: boolean, answer: Answer | null, after: 'approve' | 'save' = 'approve'): Pick<ScreenSession, 'modal' | 'given' | 'shown' | 'agreed' | 'last' | 'awaited'> => ({
  modal: { is: 'public', version: version.id, after, takenAway, answer },
  given: version,
  shown: null,
  agreed: null,
  last: null,
  awaited: NOTHING_AWAITED,
});

/** A stored answer: the modal closes, or asks about public projects next (US4-3), and a short message follows. */
function takeStored(session: ScreenSession, sent: Followed, result: Result, isOpen: boolean): ScreenSession {
  const message: Message = { subject: result.subject, opens: result.subject, about: sent.about, result, ...(sent.yes === undefined ? {} : { yes: sent.yes }) };
  const version = result.outcome.is === 'stored' ? result.outcome.version : null;
  // The question about public projects says the rest.
  const isAsking = isOpen && session.modal?.is === 'item' && result.action === 'approve' && needsPublicYes(version);
  const next: ScreenSession = { ...session, later: [...session.later, isAsking ? { ...message, isCut: true } : message] };
  if (isAsking) return { ...next, ...asking(version, sent.takenAway, null) };
  return isOpen ? { ...next, modal: null } : next;
}

/** What is kept of an answer when its result is there. One that nobody waited for here is taken as it is. */
export const followed = (known: Followed | undefined, result: Result, other: Pick<Followed, 'about' | 'rule' | 'takenAway'>): Followed =>
  known === undefined
    ? { action: result.action, sentAt: -Infinity, state: null, signedOut: true, ...other, result }
    : { action: known.action, sentAt: known.sentAt, about: known.about, state: known.state, signedOut: known.signedOut, rule: known.rule, takenAway: known.takenAway, ...(known.yes === undefined ? {} : { yes: known.yes }), result };

/** The result takes the place of what was known of this answer before. */
export const withoutBefore = (session: ScreenSession, key: string, order: number): ScreenSession => ({
  ...session,
  handled: { ...session.handled, [key]: order },
  waitingFor: without(session.waitingFor, key),
  standing: without(session.standing, key),
  unsure: without(session.unsure, key),
  messages: withoutOld(session.messages, key),
  later: withoutOld(session.later, key),
});

/** Whether it says something new: it was not handled, and is not older than the answer that is out. */
export const isNew = ({ handled, waitingFor }: ScreenSession, { order }: Result, key: string): boolean => order > Math.max(handled[key] ?? -Infinity, waitingFor[key]?.sentAt ?? -Infinity);

/** A new result of an answer about an item; what came of a save is in `saves.ts`. */
export function takeResult(session: ScreenSession, result: Result, subject: Item, view: RulesView, isFirst: boolean): ScreenSession {
  const { outcome } = result;
  const key = keyOf(subject);
  if (!isNew(session, result, key)) return session;
  const item = openItem(session);
  const isOpen = item !== null && keyOf(item) === key;
  const { text, rule } = namesOf(session, subject, view);
  const sent = followed(session.waitingFor[key] ?? session.standing[key], result, { about: text, rule, takenAway: isOpen && isLoss(session) });
  const next = withoutBefore(session, key, result.order);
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

/** Whether these details show that the item still waits for this answer: then a lost one was not stored. */
function stillWaits(detail: Detail, action: Sent['action']): boolean {
  const version = versionIn(snapshotOf(detail));
  if (detail.kind === 'question') return hasContent(detail);
  if (version === null) return false;
  if (detail.kind === 'proposal') return version.state === 'waiting' && version.answer === null;
  return version.state === 'in-force' && (action !== 'give-to-public' || needsPublicYes(version));
}

/** The loss has ended without an answer: that is said now, in the modal and in the message that is there. */
function notStored(session: ScreenSession, key: string, standing: Standing): ScreenSession {
  const result: Result = { ...standing.result, outcome: { is: 'not-stored' } };
  const told = (messages: Message[]): Message[] => messages.map((each) => (keyOf(each.subject) === keyOf(result.subject) && each.result.order === result.order ? { ...each, result } : each));
  return { ...session, standing: { ...session.standing, [key]: { ...standing, result, isShown: false } }, messages: told(session.messages), later: told(session.later) };
}

/** Drops the results that newer details end, with their messages. After a loss the details can show that it counts as done. */
export function settle(session: ScreenSession, view: RulesView): ScreenSession {
  let next = session;
  for (const [key, standing] of Object.entries(session.standing)) {
    const detail = view.details.find((each) => keyOf(each) === key && endsWith(standing, each));
    if (detail === undefined) continue;
    const { result } = standing;
    if (isLost(result) && stillWaits(detail, standing.action)) {
      next = notStored(next, key, standing);
      continue;
    }
    next = { ...next, standing: without(next.standing, key), messages: withoutThis(next.messages, result), later: withoutThis(next.later, result) };
    if (!isLost(result)) continue;
    if (detail.content === 'gone') next = { ...next, unsure: { ...next.unsure, [key]: standing.action } };
    const version = versionIn(snapshotOf(detail));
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

/** The message of a result that decides, if it does not have one. */
export function withMessage(session: ScreenSession, { result, about }: Standing, opens: Subject): ScreenSession {
  if ([...session.messages, ...session.later].some((each) => each.result.order === result.order)) return session;
  return { ...session, later: [...session.later, { subject: result.subject, opens, about, result }] };
}

/** What closing a modal does to the result that it showed; one that it could not show gets its message (US3-8). */
export function leave(session: ScreenSession, item: Item): ScreenSession {
  const key = keyOf(item);
  const standing = session.standing[key];
  if (standing === undefined || standing.isOver || standing.result.outcome.is === 'stored') return session;
  const { result } = standing;
  if (!standing.isShown) return withMessage(session, standing, item);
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

/** Notes that the open modal shows the result that stands for its item, or for the form. */
export function noteShown(session: ScreenSession): ScreenSession {
  const subject = openSubject(session);
  const standing = standingOf(session);
  const row = offers(session)?.row ?? 0;
  if (subject === null || standing === null || standing.isShown || row === 1 || row === 3 || (row === 2 && standing.result.outcome.is !== 'signed-out')) return session;
  return { ...session, standing: { ...session.standing, [keyOf(subject)]: { ...standing, isShown: true } } };
}
