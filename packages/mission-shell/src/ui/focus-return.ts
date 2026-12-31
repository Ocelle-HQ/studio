// Focus return of Settings (029 research R5, data-model "Focus return"; FR-005, FR-032). The controller keeps the
// return destination and its token; the view keeps the focus target. This module holds the pure decision.

/** Where focus goes after a navigation: the recorded element, the frame's main content region, or nowhere. */
export type FocusMove = 'recorded' | 'content' | 'none';

export interface FocusPlanInput {
  /** The navigation stayed inside Settings (a section or tool change): the view moves no focus. */
  readonly withinSettings?: boolean;
  /** The shell arrived outside Settings at the destination of the return point it just cleared. */
  readonly arrivedIsReturn: boolean;
  /** The element focused when Settings was entered, as it is now; `null` when none was recorded. */
  readonly recorded: { readonly connected: boolean; readonly focusable: boolean } | null;
}

/** The pure focus decision of a navigation. */
export function focusPlan(input: FocusPlanInput): FocusMove {
  void input;
  throw new Error('focusPlan: not implemented');
}
