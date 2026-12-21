/**
 * Whether `element` is assigned to the slot named `header` of the shadow root of an `ocelle-card` whose `density`
 * attribute is `compact`, the value the card's own compact rule keys on (an empty or invalid `density` is regular
 * here too). Only an element assigned to that slot itself has it as its `assignedSlot`: a header in the card's body,
 * nested inside an element in the `header` slot, or in a card nested in it is not in a compact card's header.
 */
export declare function inCompactCardHeader(element: Element): boolean;
/**
 * Calls `requestUpdate()` on every upgraded `ocelle-section-header` among the elements assigned to `slot` and among
 * `previous` (the headers notified last time, so one that has left the slot is told too), once each, and returns the
 * `ocelle-section-header` elements assigned to `slot` now, in slot order: the `previous` of the next call.
 */
export declare function notifyHeaders(slot: HTMLSlotElement, previous: readonly Element[]): Element[];
