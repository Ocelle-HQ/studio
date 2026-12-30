// Differences (specs/030 plan D4, data-model.md "What is compared"): what was on the screen, and what the person goes
// on with, are snapshots; one function compares two of them. No browser is needed.
import type { ItemKind, RulesView, Snapshot } from '../types.ts';

export interface Item {
  kind: ItemKind;
  id: string;
}

const NOTHING_SHOWN: Snapshot = { detail: null, preview: null, project: null, publicNow: {} };

/** What is on the screen for an open item, from the view and from what was shown before. */
export const snapshotOf: (item: Item, view: RulesView, before: Snapshot | null) => Snapshot = () => NOTHING_SHOWN;

/** Whether two snapshots say the same. A part that is not there yet is no difference. */
export const sameItem: (a: Snapshot, b: Snapshot) => boolean = () => true;

/** What the person goes on with, after new data: only a part that was not there yet is taken over. */
export const takeOver: (agreed: Snapshot | null, shown: Snapshot) => Snapshot = () => NOTHING_SHOWN;

/** What the person goes on with, after "Go on with the new state". */
export const goOn: (agreed: Snapshot | null, shown: Snapshot) => Snapshot = () => NOTHING_SHOWN;
