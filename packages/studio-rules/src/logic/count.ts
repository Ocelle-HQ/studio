// The number of items that wait, for an entry outside of this screen (FR-002).
import type { RulesStatus, RulesView } from '../types.ts';

/** Waiting rules plus questions; null while one of the two lists is not known. */
export const waitingCount: (status: RulesStatus, view: RulesView | null) => number | null = () => null;
