/** A candidate of the Tab cycle: a stop, or an opaque container tried by explicit moves. */
export interface Candidate {
    readonly element: HTMLElement;
    readonly kind: "stop" | "opaque";
}
/** The candidates of a subtree in flat-tree order and in sequential navigation order. */
export interface Walk {
    readonly flat: readonly Candidate[];
    readonly order: readonly Candidate[];
}
/** Whether `element` is a custom element whose shadow root the walk cannot read. */
export declare function isOpaque(element: Element): boolean;
/** Whether `element` is opaque content: an opaque custom element, an `<iframe>`, or a media element with `controls`. */
export declare function isOpaqueContent(element: Element): boolean;
/** The children of `node` in the flat tree: a slot's assigned elements (or its fallback), a host's shadow root's. */
export declare function flatChildren(node: Element): Element[];
/**
 * Walks `root` (an element, itself not a candidate): its candidates in flat-tree order and in the engine's sequential
 * navigation order.
 */
export declare function walk(root: Element): Walk;
/** The deepest active element of the document, through open shadow roots; null when it is the body or nothing. */
export declare function deepActive(): Element | null;
