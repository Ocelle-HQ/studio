// The open modal: what it shows of the data, and where the focus goes when it closes (specs/030 data-model.md "What is
// compared", "Where the focus goes when a modal closes"). No browser is needed.
import type { FocusTarget, RulesView } from '../types.ts';
import { proposalContent, ruleContent, snapshotOf, takeOver } from './differences.ts';
import type { Item } from './differences.ts';
import { present } from './messages.ts';
import { keyOf, NEW_STATE, NOTHING_AWAITED, openItem, refusalOf, SELECTED_TAB, standingOf, START_LINE } from './state.ts';
import type { OfRule, ScreenSession, Step, Tile } from './state.ts';

export function show(session: ScreenSession, view: RulesView): ScreenSession {
  const item = openItem(session);
  if (item === null) return session;
  // While an answer is on its way new data changes nothing; it is shown when the result is there (US3-2).
  if (keyOf(item) in session.waitingFor && session.shown !== null) return session;
  const shown = snapshotOf(item, view, session.shown, session.given, session.awaited);
  // What was asked for again is awaited until something with a greater number is there.
  const still = (number: number | null, part: { order: number } | null): number | null => (number !== null && part !== null && part.order > number ? null : number);
  const awaited = { detail: still(session.awaited.detail, shown.detail), preview: still(session.awaited.preview, shown.preview) };
  const standing = standingOf(session);
  const keeps = standing !== null && !standing.isOver && NEW_STATE.has(refusalOf(standing.result)?.why);
  return { ...session, shown, awaited, agreed: keeps ? session.agreed : takeOver(session.agreed, shown), last: proposalContent(shown) ?? ruleContent(shown) ?? session.last };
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

/** The modal is closed: what belongs to it is dropped, and what waited for it is shown. */
export function closed(session: ScreenSession, focus: FocusTarget): Step {
  return {
    session: present({ ...session, modal: null, shown: null, agreed: null, last: null, from: null, given: null, opener: null, awaited: NOTHING_AWAITED }),
    intent: null,
    focus: session.status === 'ready' ? focus : START_LINE,
  };
}
