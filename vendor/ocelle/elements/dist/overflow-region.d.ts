import type { ReactiveController, ReactiveControllerHost } from "lit";
/** The edge state of a scroll box (spec § Overflow): more than 1 px of content off-screen counts. */
export interface EdgeState {
    readonly overflowing: boolean;
    readonly offStart: boolean;
    readonly offEnd: boolean;
}
/** An inline span of the viewport, in CSS px from its left edge. */
export interface Span {
    readonly left: number;
    readonly right: number;
}
/** The scroll box for the clearance: its client area's edges in the viewport, and its scroll metrics. */
export interface ClearanceBox extends Span {
    readonly scrollLeft: number;
    readonly scrollWidth: number;
    readonly clientWidth: number;
}
/** What `clearanceScroll` reads: the focused control's ring box, the box, the fade depth and the box's direction. */
export interface ClearanceInput {
    readonly ring: Span;
    readonly box: ClearanceBox;
    readonly fade: number;
    readonly direction: "ltr" | "rtl";
}
/** The `scrollLeft` that clears the ring box, and the fades it could not clear (the focus fallback, R-06). */
export interface Clearance {
    readonly scrollLeft: number;
    readonly suppressStart: boolean;
    readonly suppressEnd: boolean;
}
/**
 * The edge state at a scroll position: overflowing when the content is more than 1 px wider than the box, and content
 * off-screen at the start or the end when more than 1 px of it is. `scrollLeft` is negative under `rtl`, so its
 * distance from the start is its absolute value.
 */
export declare function edgeState(scrollLeft: number, scrollWidth: number, clientWidth: number): EdgeState;
/**
 * The smallest scroll that leaves the ring box at least the fade depth from each inline edge that still fades at the
 * new position (an edge within 1 px of its end does not fade, so a ring box near an end goes to that end). When no
 * position does, the ring box's inline start is aligned with the box's, and each side whose fade would cover it is
 * reported as suppressed (R-06).
 */
export declare function clearanceScroll({ ring, box, fade, direction }: ClearanceInput): Clearance;
/** A block span of the viewport, in CSS px from its top edge. */
export interface BlockSpan {
    readonly top: number;
    readonly bottom: number;
}
/** The scroll box for the block clearance: its client area's block edges in the viewport, and its block scroll metrics. */
export interface BlockClearanceBox extends BlockSpan {
    readonly scrollTop: number;
    readonly scrollHeight: number;
    readonly clientHeight: number;
}
/**
 * What `blockClearanceScroll` reads (019 contracts/overflow-region-block-axis.md § Pure functions): the focused
 * element's ring box, the box, `pinnedEnd` (in the box's client coordinates), the block-end fade depth, and whether the
 * focused element precedes the pinned box in tree order.
 */
export interface BlockClearanceInput {
    readonly ring: BlockSpan;
    readonly box: BlockClearanceBox;
    readonly pinnedEnd: number;
    readonly fade: number;
    readonly before: boolean;
}
/** The `scrollTop` that clears the ring box, and whether the block-end fade it could not clear is suppressed. */
export interface BlockClearance {
    readonly scrollTop: number;
    readonly suppressEnd: boolean;
}
/** The block-axis edge state of a scroll box. */
export interface BlockEdgeState {
    readonly overflowingBlock: boolean;
    readonly offBlockEnd: boolean;
    readonly room: boolean;
}
/**
 * The block-axis edge state (019 contracts/overflow-region-block-axis.md § Pure functions): overflowing in the block
 * axis when the content is more than 1 px taller than the box, content below when more than 1 px of it is, and the
 * room rule met when at least twice the fade depth lies between `pinnedEnd` and the box's client block end.
 */
export declare function blockEdgeState(scrollTop: number, scrollHeight: number, clientHeight: number, pinnedEnd: number, fade: number): BlockEdgeState;
/**
 * The smallest block scroll that puts the ring box between its upper bound (`pinnedEnd`, or the client block start for
 * an element before the pinned box) and the block-end fade's edge where that fade still shows at the new position (an
 * end within 1 px of the range does not fade, and the room rule applies), else the client block end; clamped to the
 * scroll range. When no position does, the ring box's block start is aligned with its upper bound and the block-end fade
 * is reported as suppressed when it would cover it.
 */
export declare function blockClearanceScroll({ ring, box, pinnedEnd, fade, before }: BlockClearanceInput): BlockClearance;
/** The name in force: the host's non-blank `aria-label`, trimmed, else the trimmed non-blank label, else none (R-01). */
export declare function resolveName(hostAriaLabel: string | null, label: string | undefined): string | undefined;
/** The options of an `OverflowRegion`. */
export interface OverflowRegionOptions {
    /** The scroll box, an element in the host's shadow root, read after each update. */
    readonly box: () => HTMLElement | null;
    /** The role the box takes while it overflows and has a name: `group` by default, `region` for the board. */
    readonly role?: "group" | "region";
    /** The px the box scrolls per arrow key: 40 by default. */
    readonly step?: number;
    /** The block-axis option (019 FR-018), read after each update: absent or false, 009's contract exactly. */
    readonly blockAxis?: () => boolean;
    /** The box the host pins at the scroll box's block start, or null (019 FR-018). */
    readonly blockStartBox?: () => Element | null;
}
/**
 * The module's shared stylesheet, for the contract's structure: `.region-frame` holds `.region-box` (its
 * `.region-track` holds the content), then `.region-ring` and the two `.region-edge` elements. The box keeps the
 * platform's scrollbar and the ring room in its block padding; the track's inline padding is the ring room before the
 * first and after the last item. The fades are a two-layer mask selected on the three `data-fade` values only, and
 * mirrored under `rtl`; the module's per-instance sheet sizes the layers. The ring overlay draws the box's ring and the
 * frame's handover ring over the masked box; the edge elements measure the fade depth and draw the forced-colours
 * lines.
 */
export declare const overflowRegionStyles: import("lit").CSSResult;
/** The overflow-region controller (contracts/overflow-region.md). */
export declare class OverflowRegion implements ReactiveController {
    #private;
    /** Whether the box's content is more than 1 px wider than the box. */
    overflowing: boolean;
    /** Whether content is off-screen at the box's inline start. */
    offStart: boolean;
    /** Whether content is off-screen at the box's inline end. */
    offEnd: boolean;
    /** Whether the inline start fades: content off-screen there, and not suppressed by the focus fallback. */
    fadeStart: boolean;
    /** Whether the inline end fades: content off-screen there, and not suppressed by the focus fallback. */
    fadeEnd: boolean;
    /** The name in force: the host's non-blank `aria-label`, else the label, trimmed; undefined without one. */
    name: string | undefined;
    /** Whether content is below the box's client block end by more than 1 px, while the block-axis option is on. */
    offBlockEnd: boolean;
    /** Whether the block end fades: `offBlockEnd`, the room rule met, and not suppressed by the block focus fallback. */
    fadeBlockEnd: boolean;
    constructor(host: ReactiveControllerHost & HTMLElement, options: OverflowRegionOptions);
    /** The `data-fade` value of the fade state: `start`, `end`, `both`, or undefined when neither side fades. */
    get fadeAttribute(): "start" | "end" | "both" | undefined;
    /**
     * Sets the host's label, raw; the module trims it, and blank counts as none. The host calls it after each update, so
     * the box's role and name also follow a change of the host's `aria-label`, which the host observes.
     */
    setLabel(label: string | undefined): void;
    /**
     * Adds the three listeners on the host (`keydown`, `focusin`, `focusout`), adopts the per-instance sheet once, and on
     * a reconnection follows again the box it followed (its observer and its listeners).
     */
    hostConnected(): void;
    /**
     * Re-reads `box()`. On a new box, or none, it first lets go of the old one (`#release`), then follows the new one,
     * whose first observer delivery writes the state and the box's attributes there (contracts/overflow-region.md
     * § Lifecycle).
     */
    hostUpdated(): void;
    /**
     * Disconnects the observer and takes the three listeners off the host. The box's `scroll` and `slotchange` listeners
     * and its frame's `focusout` listener stay on those nodes: a disconnected host's box gets no user scroll, and
     * `hostConnected` adds the same functions again, which leaves them single. The box keeps its attributes as last set.
     */
    hostDisconnected(): void;
}
