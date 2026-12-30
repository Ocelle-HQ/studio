// The number of items that wait, for an entry outside of this screen (FR-002).
import type { List, RulesStatus, RulesView } from '../types.ts';

/** How many items a list has; null while it is not known. */
export const numberOf = (list: List<unknown>): number | null => ('items' in list ? list.items.length : null);

/** Waiting rules plus questions; null while one of the two lists is not known. */
export function waitingCount(status: RulesStatus, view: RulesView | null): number | null {
  if (status !== 'ready' || view === null) return null;
  const [proposals, questions] = [numberOf(view.proposals), numberOf(view.questions)];
  return proposals === null || questions === null ? null : proposals + questions;
}
