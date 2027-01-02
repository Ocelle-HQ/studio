// New data (specs/030 plan D2): the results first, then the lists, then what the open modal shows. No browser is needed.
import type { FocusTarget, Result, RulesView } from '../types.ts';
import type { Item } from './differences.ts';
import { firstProblem } from './form.ts';
import { closed, focusAfter, show, tileFor, withoutOldStep } from './modal.ts';
import { offers } from './offers.ts';
import { LISTS, noteStatus, settle, takeResult } from './results.ts';
import { takeSaved } from './saves.ts';
import { keyOf, SELECTED_TAB, standingOf, START_LINE, tilesOf } from './state.ts';
import type { ScreenData, ScreenSession, Step } from './state.ts';

/** Notes which items are in their list, and what was read of the others when they left it. */
function noteLists(session: ScreenSession, view: RulesView): ScreenSession {
  const lists = { ...session.lists };
  for (const [kind, name] of LISTS) {
    const list = view[name];
    if (list.state !== 'read') continue;
    const there = new Set((list.items as { id: string }[]).map(({ id }) => keyOf({ kind, id })));
    for (const key of Object.keys(lists)) {
      if (!key.startsWith(`${kind}:`) || there.has(key) || lists[key] !== null) continue;
      const shown = session.shown?.detail;
      const read = [...view.details, ...(shown == null ? [] : [shown])].filter((each) => keyOf(each) === key);
      lists[key] = Math.max(-Infinity, ...read.map(({ order }) => order));
    }
    for (const key of there) lists[key] = null;
  }
  return { ...session, lists };
}

const take = (session: ScreenSession, result: Result, view: RulesView, isFirst: boolean): ScreenSession =>
  result.subject.kind === 'form' ? takeSaved(session, result, result.subject.rule, view, isFirst) : takeResult(session, result, result.subject, view, isFirst);

/** What the modal shows, as one value: when it is another one, the focus moves if its control is gone. */
const rowOf = (session: ScreenSession): string => JSON.stringify([offers(session), session.modal]);

/** Where the focus goes in a modal that shows something else now: with new problems to the first field that has one. */
function focusIn(session: ScreenSession, before: ScreenSession): FocusTarget | null {
  const result = standingOf(session)?.result;
  if (result?.outcome.is === 'fields' && result.order !== before.handled[keyOf(result.subject)]) return firstProblem(session);
  return rowOf(session) === rowOf(before) ? null : START_LINE;
}

export function takeData(before: ScreenSession, { status, view }: ScreenData, focused: Item | null): Step {
  let session: ScreenSession = { ...before, status };
  if (view !== null) {
    session = noteLists(session, view);
    for (const result of [...view.results].sort((a, b) => a.order - b.order)) session = take(session, result, view, !before.isStarted);
    session = { ...settle(session, view), isStarted: true };
  }
  session = noteStatus(session, status);
  session.tiles = tilesOf(session.tab, view);
  if (view !== null) session = show(session, view);
  session = withoutOldStep(session);

  const { from } = before;
  if (session.modal !== null) {
    if (from !== null && session.tiles.some(({ kind, id }) => kind === from.kind && id === from.id)) session.around = session.tiles;
    return { session, intent: null, focus: focusIn(session, before) };
  }
  if (before.modal !== null) return closed(session, focusAfter(session));
  if (status !== 'ready') return { session, intent: null, focus: status === before.status ? null : START_LINE };
  if (before.status !== 'ready') return { session, intent: null, focus: SELECTED_TAB };
  const tile = focused === null ? undefined : before.tiles.find(({ kind, id }) => kind === focused.kind && id === focused.id);
  const isGone = tile !== undefined && !session.tiles.some(({ kind, id }) => kind === tile.kind && id === tile.id);
  return { session, intent: null, focus: isGone ? tileFor(tile, before.tiles, session.tiles) : null };
}
