/**
 * Whether the event has a slotted time: at least one of its direct children with `slot="time"` that is neither
 * `hidden` nor `aria-hidden="true"` has text that is not blank. An empty, white-space-only or hidden slotted time
 * counts as none.
 */
export declare function hasSlottedTime(event: Element): boolean;
/**
 * Whether the event has a time: a slotted time, or a `time` attribute that is not blank (absent, empty or white space
 * counts as no attribute time).
 */
export declare function hasTime(event: Element): boolean;
