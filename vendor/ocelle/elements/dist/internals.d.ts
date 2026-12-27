/** The module-private symbol the internals are kept under, as an own, non-enumerable data property of the element. */
export declare const internalsKey: unique symbol;
/** Attaches the element's internals, keeps them under `internalsKey` and returns them. */
export declare function attachInternalsTo(element: HTMLElement): ElementInternals;
/**
 * The module-private symbol of `ocelle-segment`'s internal method that sets its joined row states (014 research.md R-06,
 * operator decision PLAN-CORRECTNESS-1-015 (a)): the parent cannot reach a segment's internals, so it calls this method,
 * and only when the segment has it, so an un-upgraded segment or one from another copy of the package is left
 * unrounded and nothing throws. Not surface: neither the manifest nor the README lists it.
 */
export declare const rowStates: unique symbol;
