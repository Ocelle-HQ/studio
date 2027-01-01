// The open modal: what it shows of the data, and where the focus goes when it closes (specs/030 data-model.md "What is
// compared", "Where the focus goes when a modal closes"). No browser is needed.
import type { FocusTarget, RulesView, Snapshot } from '../types.ts';
import { hasContent, proposalContent, questionContent, ruleContent, snapshotOf, takeOver } from './differences.ts';
import type { Item } from './differences.ts';
import { draftName } from './form.ts';
import { offers } from './offers.ts';
import { keyOf, NEW_STATE, NOTHING_AWAITED, openItem, refusalOf, SELECTED_TAB, standingOf, START_LINE } from './state.ts';
import type { OfRule, ScreenSession, Step, Tile } from './state.ts';

/** What was asked for again is awaited until something with a greater number is there. */
const stillAwaited = (number: number | null, part: { order: number } | null): number | null => (number !== null && part !== null && part.order > number ? null : number);

/** The refusal that stands wants a new state, so what is shown is not taken over without a question. */
function wantsNewState(session: ScreenSession): boolean {
  const standing = standingOf(session);
  return standing !== null && !standing.isOver && NEW_STATE.has(refusalOf(standing.result)?.why);
}

const NOTHING: Snapshot = { detail: null, preview: null, project: null, publicNow: {} };

/** The same for the form: the details that the change started from, and the chosen project. */
function showForm(session: ScreenSession, rule: string | null, view: RulesView): ScreenSession {
  const key = keyOf({ kind: 'form', rule });
  if (key in session.waitingFor && session.shown !== null) return session;
  const base = session.forms[key]?.base ?? null;
  const chosen = session.drafts[draftName(rule)]?.project ?? null;
  const read = base === null ? NOTHING : snapshotOf(base, view, session.shown, null, session.awaited);
  const shown: Snapshot = { ...NOTHING, detail: read.detail, project: view.projects.find(({ id }) => id === chosen) ?? null };
  const agreed = session.agreed ?? { ...NOTHING, project: shown.project };
  const isFirst = !hasContent(agreed.detail) && hasContent(shown.detail) && !wantsNewState(session);
  return { ...session, shown, agreed: isFirst ? { ...agreed, detail: shown.detail } : agreed, awaited: { detail: stillAwaited(session.awaited.detail, shown.detail), preview: null } };
}

export function show(session: ScreenSession, view: RulesView): ScreenSession {
  if (session.modal?.is === 'form') return showForm(session, session.modal.rule, view);
  const item = openItem(session);
  if (item === null) return session;
  // While an answer is on its way new data changes nothing; it is shown when the result is there (US3-2).
  if (keyOf(item) in session.waitingFor && session.shown !== null) return session;
  const shown = snapshotOf(item, view, session.shown, session.given, session.awaited);
  const awaited = { detail: stillAwaited(session.awaited.detail, shown.detail), preview: stillAwaited(session.awaited.preview, shown.preview) };
  const last = proposalContent(shown) ?? ruleContent(shown) ?? questionContent(shown) ?? session.last;
  return { ...session, shown, awaited, agreed: wantsNewState(session) ? session.agreed : takeOver(session.agreed, shown), last };
}

/** A confirmation, or the check for hidden characters, stays only while the row still offers what it asks. */
export function withoutOldStep(session: ScreenSession): ScreenSession {
  const { modal } = session;
  if (modal?.is === 'item' && modal.step !== 'read' && offers(session)?.actions.includes(modal.step) !== true) return { ...session, modal: { ...modal, step: 'read' } };
  if (modal?.is === 'form' && modal.step !== 'write' && offers(session)?.actions.includes('save-anyway') !== true) return { ...session, modal: { ...modal, step: 'write' } };
  return session;
}

/** The tile of the same rule or question, else the one that took its place, else the last, else the tab. */
export function tileFor(item: OfRule, before: readonly Tile[], tiles: readonly Tile[]): FocusTarget {
  const is = (tile: Item) => (other: Item) => other.kind === tile.kind && other.id === tile.id;
  const own = tiles.find(is(item)) ?? tiles.find(({ kind, rule }) => rule !== null && kind === item.kind && rule === item.rule);
  const place = before.findIndex(is(item));
  // It never was in this tab: it was opened from a message.
  if (own === undefined && place < 0) return SELECTED_TAB;
  const kept = before.slice(0, Math.max(place, 0)).findLast((tile) => tiles.some(is(tile)));
  const next = kept === undefined ? 0 : tiles.findIndex(is(kept)) + 1;
  const tile = own ?? tiles[next] ?? tiles.at(-1);
  return tile === undefined ? SELECTED_TAB : { is: 'tile', subject: { kind: tile.kind, id: tile.id } };
}

/** Where the focus goes when the open modal closes and what opened it is not there: "Add a rule", or the tile as above. */
export const focusAfter = ({ from, opener, around, tiles }: ScreenSession): FocusTarget => (opener?.is === 'add-rule' || from === null ? { is: 'add-rule' } : tileFor(from, around, tiles));

/** The modal is closed: what belongs to it is dropped. */
export function closed(session: ScreenSession, focus: FocusTarget): Step {
  return {
    session: { ...session, modal: null, shown: null, agreed: null, last: null, from: null, given: null, opener: null, awaited: NOTHING_AWAITED },
    intent: null,
    focus: session.status === 'ready' ? focus : START_LINE,
  };
}
