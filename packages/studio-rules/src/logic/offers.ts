// Which answers the open modal offers (specs/030 data-model.md "Which answers a modal offers", "What a refusal adds"): the
// first row that is true decides. The rules that protect a yes are here. No browser is needed.
import type { Detail, ProposalDetail, Refusal, RuleDetail } from '../types.ts';
import { hasContent, proposalContent, ruleContent, sameItem, versionIn } from './differences.ts';
import type { Item } from './differences.ts';
import { asNow, flagNow, needsPublicYes, publicYesInForce, wantsStatement } from './publicreach.ts';
import { isLost, isThere, keyOf, NEW_STATE, openItem, refusalOf, standingOf } from './state.ts';
import type { Action, ScreenSession, Standing } from './state.ts';

/** A row of the table in data-model.md. */
export type Row = number | '10a' | '11a';

/** What the open modal shows and offers. Closing is always offered. */
export interface Offer {
  row: Row;
  actions: Action[];
}

/** A text of another rule that a yes touches and that the host does not have. */
function textMissing({ ends, clashes, partly }: ProposalDetail): boolean {
  return (
    ends.some((ending) => ending.version === null || (ending.waiting !== null && ending.waiting.version === null)) ||
    [...clashes, ...partly].some(({ other }) => other === null)
  );
}

/** Whether the details on the screen are the new state that a refusal speaks of (row 5). */
function answersRefusal({ result }: Standing, { shown, agreed }: ScreenSession): boolean {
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

/** The rows of the table that say nothing about a certain kind of item: up to 11, of the public-projects modal up to 10. Null: none of them is true. */
function commonRow(session: ScreenSession, item: Item, standing: Standing | null): Offer | null {
  const key = keyOf(item);
  if (key in session.waitingFor) return { row: 1, actions: [] };
  const { shown } = session;
  const isSignedOut = standing?.result.outcome.is === 'signed-out' && !standing.signedInAgain;
  if (session.status === 'signed-out' || isSignedOut) return { row: 2, actions: ['sign-in'] };
  if (session.status !== 'ready') return { row: 3, actions: [] };
  const detail = shown?.detail ?? null;
  const again: Action[] = detail?.content === 'reading' ? [] : ['read-again'];
  const isActive = standing !== null && !standing.isOver;
  const why = isActive ? refusalOf(standing.result)?.why : undefined;
  if (isActive && isLost(standing.result)) return { row: 4, actions: again };
  if (isActive && NEW_STATE.has(why) && !answersRefusal(standing, session)) return { row: 5, actions: again };
  if (why === 'rule-ended') return { row: 6, actions: ['write-new'] };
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
  const item = openItem(session);
  if (modal === null || modal.is === 'form' || item === null) return null;
  const standing = standingOf(session);
  const common = commonRow(session, item, standing);
  if (common !== null) return common;
  const isReading = modal.is === 'public' || modal.step === 'read';
  const [waiting, approved] = [proposalContent(shown), ruleContent(shown)];
  const offer =
    modal.is === 'public' ? publicRow(session) : waiting !== null ? proposalRow(session, waiting, !isReading) : approved !== null ? ruleRow(approved, !isReading) : null;
  if (offer === null) return { row: 10, actions: ['read-again'] };
  return isReading ? afterRefusal(offer, standing === null ? undefined : refusalOf(standing.result)?.why, waiting !== null) : offer;
}
