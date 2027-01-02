// Which answers the open modal offers (specs/030 data-model.md "Which answers a modal offers", "What a refusal adds"): the
// first row that is true decides. The rules that protect a yes are here. No browser is needed.
import type { Detail, ProposalDetail, Refusal, RuleDetail } from '../types.ts';
import { hasContent, proposalContent, ruleContent, sameItem, versionIn } from './differences.ts';
import type { Item } from './differences.ts';
import { asNow, flagNow, needsPublicYes, publicYesInForce, wantsStatement } from './publicreach.ts';
import { endedByGoingOn, isLost, isThere, keyOf, NEW_STATE, openItem, openSubject, refusalOf, standingOf, without } from './state.ts';
import type { Action, ScreenSession, Standing } from './state.ts';

/** A row of the table in data-model.md. */
export type Row = number | '10a' | '11a';

/** What the open modal shows and offers. Closing is always offered. */
export interface Offer {
  row: Row;
  actions: Action[];
  /** The rule can be changed: "Change the text" or "Change" opens the form. */
  canChange?: boolean;
}

/** A text of another rule that a yes touches and that the host does not have. */
function textMissing({ ends, clashes, partly }: ProposalDetail): boolean {
  return (
    ends.some((ending) => ending.version === null || (ending.waiting !== null && ending.waiting.version === null)) ||
    [...clashes, ...partly].some(({ other }) => other === null)
  );
}

/** Whether the details on the screen are the new state that a refusal speaks of (row 5). */
function answersRefusal({ result }: Standing, { shown, agreed }: Pick<ScreenSession, 'shown' | 'agreed'>): boolean {
  const detail = shown?.detail ?? null;
  if (!isThere(detail)) return false;
  if (detail.order > result.order) return true;
  return hasContent(detail) && !(agreed !== null && hasContent(agreed.detail) && sameItem({ ...agreed, preview: null }, { ...agreed, detail, preview: null }));
}

/** Whether the item left its list, and nothing was read since. */
export function hasLeft({ lists }: ScreenSession, key: string, detail: Detail | null): boolean {
  const left = lists[key];
  return typeof left === 'number' && (detail?.order ?? -Infinity) <= left;
}

/** Row 11: what is shown is not what the person goes on with. After a refusal for a new state nothing is taken over. */
function isChanged({ shown, agreed }: ScreenSession, why: Refusal['why'] | undefined): boolean {
  if (shown === null) return false;
  if (NEW_STATE.has(why) && hasContent(shown.detail) && !hasContent(agreed?.detail ?? null)) return true;
  return agreed !== null && !sameItem(shown, agreed);
}

/** Rows 1 to 6: the last answer or save, and the state of the screen. `ofLoss`: what can be done when nobody knows what came of it. */
function firstRow({ waitingFor, status, shown, agreed }: ScreenSession, key: string, standing: Standing | null, ofLoss: Action[]): Offer | null {
  if (key in waitingFor) return { row: 1, actions: [] };
  const isSignedOut = standing?.result.outcome.is === 'signed-out' && !standing.signedInAgain;
  if (status === 'signed-out' || isSignedOut) return { row: 2, actions: ['sign-in'] };
  if (status !== 'ready') return { row: 3, actions: [] };
  if (standing === null || standing.isOver) return null;
  const why = refusalOf(standing.result)?.why;
  if (isLost(standing.result)) return { row: 4, actions: ofLoss };
  if (NEW_STATE.has(why) && !answersRefusal(standing, { shown, agreed })) return { row: 5, actions: readAgain(shown?.detail ?? null) };
  return why === 'rule-ended' ? { row: 6, actions: ['write-new'] } : null;
}

/** "Read it again", if it is not being read. */
const readAgain = (detail: Detail | null): Action[] => (detail?.content === 'reading' ? [] : ['read-again']);

/** The rows of the table that say nothing about a certain kind of item: up to 11, of the public-projects modal up to 10. Null: none of them is true. */
function commonRow(session: ScreenSession, item: Item, standing: Standing | null): Offer | null {
  const key = keyOf(item);
  const { shown } = session;
  const detail = shown?.detail ?? null;
  const first = firstRow(session, key, standing, readAgain(detail));
  if (first !== null) return first;
  const why = standing === null || standing.isOver ? undefined : refusalOf(standing.result)?.why;
  if (why === 'answered' || why === 'question-answered' || proposalContent(shown)?.version.answer != null) return { row: 7, actions: [] };
  const isStored = standing?.result.outcome.is === 'stored';
  // An approved rule stays in its list when it was given to public projects.
  if (isStored && standing.action !== 'give-to-public') return { row: 8, actions: [] };
  if (detail?.content === 'gone' || hasLeft(session, key, detail)) return { row: 8, actions: [] };
  const isOld = (isStored || standing?.isOver === true) && (detail?.order ?? -Infinity) <= standing.result.order;
  if (isOld || detail?.content === 'reading') return { row: 9, actions: [] };
  if (detail === null) return session.modal?.is === 'public' ? null : { row: 9, actions: [] };
  if (!hasContent(detail)) return { row: 10, actions: ['read-again'] };
  if (session.modal?.is === 'public') return null;
  return isChanged(session, why) ? { row: 11, actions: ['go-on'] } : null;
}

/** Rows 12 to 15 of a waiting rule. */
function proposalRow(session: ScreenSession, { version, inForce, ends, clashes, partly }: ProposalDetail, isConfirming: boolean): Offer {
  if (version.state !== 'waiting') return { row: 12, actions: [] };
  if (isConfirming) return { row: 15, actions: ['confirm-reject', 'back'] };
  if (textMissing({ version, inForce, ends, clashes, partly })) return { row: 13, actions: ['reject'] };
  const preview = session.shown?.preview ?? null;
  if (wantsStatement(asNow(version, session), inForce) && !hasContent(preview)) {
    return { row: 14, actions: preview?.content === 'reading' ? ['reject'] : ['read-again', 'reject'] };
  }
  return { row: 15, actions: ['approve', 'reject'] };
}

/** Rows 12 to 15 of an approved rule. */
function ruleRow({ version, waiting }: RuleDetail, isConfirming: boolean): Offer {
  if (version.state !== 'in-force') return { row: 12, actions: [] };
  const give: Action[] = needsPublicYes(version) ? ['ask-public'] : [];
  if (waiting !== null && waiting.version === null) return { row: 13, actions: give };
  return { row: 15, actions: isConfirming ? ['confirm-stop', 'back'] : ['stop', ...give] };
}

/** Rows 10a to 15 of the public-projects modal. That the question is over comes before a change: it also counts for the first details. */
function publicRow(session: ScreenSession): Offer {
  const { shown } = session;
  const version = versionIn(shown) ?? session.given;
  const flag = version === null ? undefined : flagNow(version, session);
  if (publicYesInForce(version) !== null || version?.appliesToPublicProject === false || flag === false) return { row: '10a', actions: [] };
  const standing = standingOf(session);
  if (isChanged(session, standing === null ? undefined : refusalOf(standing.result)?.why)) return { row: 11, actions: ['go-on'] };
  if (flag === null) return { row: '11a', actions: [] };
  if (version !== null && version.state !== 'in-force') return { row: 12, actions: [] };
  if (shown === null || !hasContent(shown.preview)) return { row: 14, actions: shown?.preview?.content === 'reading' ? [] : ['read-again'] };
  return { row: 15, actions: ['give-to-public'] };
}

/**
 * What the modal describes: the yes or the save that can come next. "Go on" ends a refusal, so in row 11 it is the one without
 * it (data-model.md, 'Row 11 shows what follows "Go on"'). What the row and the result say, and the actions, take the session itself.
 */
export function described(session: ScreenSession): ScreenSession {
  const subject = openSubject(session);
  const isEnding = subject !== null && offers(session)?.row === 11 && endedByGoingOn(session) !== null;
  return isEnding ? { ...session, standing: without(session.standing, keyOf(subject)) } : session;
}

/** The rows of the form (data-model.md, the column F and "Cases of the form"). */
function formRow(session: ScreenSession, rule: string | null, isChecking: boolean): Offer {
  const { shown } = session;
  const key = keyOf({ kind: 'form', rule });
  const form = session.forms[key];
  const standing = session.standing[key] ?? null;
  const first = firstRow(session, key, standing, form?.isChecking === true ? [] : ['check-save']);
  if (first !== null) return first;
  const base = form?.base ?? null;
  // A save from before the screen: it is not known which version this one would belong to, so it can only be closed.
  if (base === null && rule !== null) return { row: 15, actions: [] };
  const detail = shown?.detail ?? null;
  if (base !== null) {
    const over = endOf(session, base);
    if (over !== null) return { row: over, actions: ['write-new'] };
    if (detail === null || detail.content === 'reading') return { row: 9, actions: [] };
    if (!hasContent(detail)) return { row: 10, actions: ['read-again'] };
  }
  const why = standing === null ? undefined : refusalOf(standing.result)?.why;
  if (isChanged(session, why)) return { row: 11, actions: ['go-on'] };
  const isEnded = why === 'replaced-not-in-force';
  const [waiting, approved] = [proposalContent(shown), ruleContent(shown)];
  if ((waiting !== null && textMissing(waiting)) || approved?.waiting?.version === null) return { row: 13, actions: isEnded ? ['write-new'] : [] };
  if (isChecking) return { row: 15, actions: ['save-anyway', 'back'] };
  return { row: 15, actions: [isEnded ? 'write-new' : why === 'separate-yes' ? 'save-without' : 'save'] };
}

/** Rows 7, 8 and 12 of the form: the version that it started from cannot be changed any more. */
function endOf(session: ScreenSession, base: Item): 7 | 8 | 12 | null {
  const detail = session.shown?.detail ?? null;
  const version = versionIn(session.shown);
  const isRule = base.kind === 'rule';
  if (!isRule && version !== null && version.answer !== null) return 7;
  if (detail?.content === 'gone' || hasLeft(session, keyOf(base), detail)) return 8;
  return version !== null && version.state !== (isRule ? 'in-force' : 'waiting') ? 12 : null;
}

/** What a refusal takes away from rows 12 to 15, and what it adds in rows 13 to 15. */
function afterRefusal({ row, actions }: Offer, why: Refusal['why'] | undefined, isProposal: boolean): Offer {
  if (why !== 'replaced-not-in-force' && why !== 'reach' && why !== 'separate-yes') return { row, actions };
  // Rows 10a and 11a offer nothing, and nothing is added to them.
  const at = typeof row === 'number' ? row : 0;
  const added: Action[] = why === 'replaced-not-in-force' && at >= 13 ? ['write-new'] : why === 'separate-yes' && at >= 14 && isProposal ? ['approve-without'] : [];
  return { row, actions: [...added, ...actions.filter((action) => action !== 'approve')] };
}

/** The first row that is true for the open modal; null if no modal is open. */
export function offers(session: ScreenSession): Offer | null {
  const { modal, shown } = session;
  if (modal?.is === 'form') return formRow(session, modal.rule, modal.step === 'check-characters');
  const item = openItem(session);
  if (modal === null || item === null) return null;
  const standing = standingOf(session);
  const common = commonRow(session, item, standing);
  if (common !== null) return common;
  if (item.kind === 'question') return { row: 15, actions: ['answer-yes', 'answer-no'] };
  const isReading = modal.is === 'public' || modal.step === 'read';
  const [waiting, approved] = [proposalContent(shown), ruleContent(shown)];
  const offer =
    modal.is === 'public' ? publicRow(session) : waiting !== null ? proposalRow(session, waiting, !isReading) : approved !== null ? ruleRow(approved, !isReading) : null;
  if (offer === null) return { row: 10, actions: ['read-again'] };
  if (!isReading) return offer;
  const why = standing === null ? undefined : refusalOf(standing.result)?.why;
  const next = afterRefusal(offer, why, waiting !== null);
  return modal.is === 'item' && next.row === 15 && why !== 'replaced-not-in-force' ? { ...next, canChange: true } : next;
}
