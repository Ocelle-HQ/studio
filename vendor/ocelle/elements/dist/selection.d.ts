/** The parent kinds: the listbox may have no selection; tabs and segments keep one while any child is enabled. */
export type Kind = "listbox" | "tabs" | "segments";
/** One child of the parent: its node, its value (the default already applied) and whether it is disabled. */
export interface Entry<T> {
    readonly node: T;
    readonly value: string;
    readonly disabled: boolean;
}
/** The value of the child at `index` whose `value` attribute is `attribute`: as written, or the index when missing or blank (FR-009). */
export declare function childValue(attribute: string | null, index: number): string;
/** The selected child and the remembered host value (FR-010a). */
export interface Selection<T> {
    readonly selected: T | null;
    readonly remembered: string | null;
}
/** The parent's value: the selected child's value, `""` when none. */
export declare function valueOf<T>(state: Selection<T>, entries: readonly Entry<T>[]): string;
/**
 * A host set of `value` (FR-010, FR-010a): every set forgets a remembered value, and may be remembered in turn. No
 * child's value is ever empty (FR-009), so `""` matches none.
 */
export declare function hostSet<T>(kind: Kind, state: Selection<T>, entries: readonly Entry<T>[], value: string): Selection<T>;
/** A user selection of `node`; `changed` when the parent emits its change event. */
export declare function userSelect<T>(state: Selection<T>, entries: readonly Entry<T>[], node: T): {
    readonly state: Selection<T>;
    readonly changed: boolean;
};
/**
 * The child FR-011 moves focus to (and FR-011a selection to) when `node` is removed or disabled: the next enabled child
 * after it in document order, else the nearest enabled child before it; null when there is none or `node` was never a
 * child. A node still present is placed by the children after the batch, a removed one by the children before it.
 */
export declare function fallback<T>(before: readonly Entry<T>[], after: readonly Entry<T>[], node: T | null): T | null;
/** The outcome of a batch: the selection, and the child to focus (null leaves focus alone). */
export interface BatchResult<T> {
    readonly state: Selection<T>;
    readonly focus: T | null;
}
/**
 * One batch of child changes; `hadFocus` is the child that had focus at the batch. A child that had focus and is
 * still a child keeps it, except a selected tab or segment whose selection moved, which takes focus with it; a removed
 * one gives focus to the new selection when it was the selected tab or segment, else to FR-011's fallback.
 */
export declare function batch<T>(kind: Kind, state: Selection<T>, before: readonly Entry<T>[], after: readonly Entry<T>[], hadFocus: T | null): BatchResult<T>;
/** The tab stop (FR-016): the selected child if enabled, else the last focused enabled child, else the first enabled. */
export declare function tabStop<T>(state: Selection<T>, entries: readonly Entry<T>[], lastFocused: T | null): T | null;
/** The focus record (research.md R-03). */
export interface FocusRecord<T> {
    readonly focused: T | null;
    readonly blurred: T | null;
    readonly lastFocused: T | null;
}
/** The record before any focus. */
export declare const noFocus: FocusRecord<never>;
/** A `focusin` on the child `node`. */
export declare function focusIn<T>(_record: FocusRecord<T>, node: T): FocusRecord<T>;
/** A `focusout` from the child `node`, with the event's `relatedTarget`: only a null one sets `blurred`. */
export declare function focusOut<T>(record: FocusRecord<T>, node: T, relatedTarget: unknown): FocusRecord<T>;
/**
 * The `focusout` microtask: `removed` are the nodes the taken records removed, `focusLeft` whether
 * `document.activeElement` is the body or null. `hadFocus` is the blurred child when the removal caused its blur; the
 * record's `blurred` is cleared either way.
 */
export declare function takeBlurred<T>(record: FocusRecord<T>, removed: readonly T[], focusLeft: boolean): {
    readonly record: FocusRecord<T>;
    readonly hadFocus: T | null;
};
/** Where a model reads its children: the live children, and the pending child records (one list of removed nodes each). */
export interface Source<T> {
    readonly read: () => readonly Entry<T>[];
    readonly take: () => readonly (readonly T[])[];
}
/** A parent's selection state, focus record and batching over a source of children. */
export declare class SelectionModel<T> {
    #private;
    constructor(kind: Kind, source: Source<T>);
    get entries(): readonly Entry<T>[];
    get selected(): T | null;
    get remembered(): string | null;
    get value(): string;
    get record(): FocusRecord<T>;
    /** The tab stop now (FR-016). */
    tabStop(): T | null;
    /**
     * A host set of `value`, after the pending records are taken and processed as a batch. The taken records feed the
     * focus record as the `focusout` microtask's would (`focusLeft` as there), since that microtask then finds none: a
     * focused child removed or moved in the task of the set gives the child to focus, which is returned (review round 1,
     * R1-01).
     */
    set(value: string, focusLeft: boolean): T | null;
    /** A user selection; true when the parent emits its change event. */
    select(node: T): boolean;
    /** A batch of the children as they are (the first one, at connection); returns the child to focus, or null. */
    batch(): T | null;
    /**
     * The observer's batch, of the records it delivered (one list of removed nodes each). They feed the focus record as
     * the `focusout` microtask's would: when an earlier mutation in the task queued the observer's callback, it runs
     * before that microtask, which then finds no record (phase 3, reviews/phase-3/notes.md). Returns the child to focus.
     */
    delivered(removed: readonly (readonly T[])[], focusLeft: boolean): T | null;
    focusIn(node: T): void;
    /** A `focusout` from a child; true when the record set `blurred` and the caller queues `afterBlur`. */
    focusOut(node: T, relatedTarget: unknown): boolean;
    /** The `focusout` microtask; returns the child to focus, or null. */
    afterBlur(focusLeft: boolean): T | null;
}
