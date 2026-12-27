/** The measurement of one list-detail: its stylesheet of figures, its observer and its frame request. */
export declare class ListDetailMeasure {
    #private;
    /** The instance's constructed stylesheet of measured figures, adopted after the element's shared sheets. */
    readonly sheet: CSSStyleSheet;
    /**
     * `grid` returns the element's shadow grid (`.grid`, with the `.sizer` in it), or null before the first render;
     * `after` runs after each scheduled pass, in the same animation-frame callback (the element measures its border box
     * afresh there).
     */
    constructor(grid: () => HTMLElement | null, after: () => void);
    /** Observes the light DOM of `elements` (the assigned elements of every pane), in place of what it observed before. */
    observe(elements: readonly Element[]): void;
    /** Requests one pass for the next animation frame, unless one is already requested. */
    schedule(): void;
    /**
     * Marks the pass pending for an element that has no box (in a closed `<dialog>`, under a `display: none` ancestor or
     * `hidden`), so that becoming rendered again runs one pass: a change made while it had no box may be one it cannot
     * see, such as a class swap (R6-01). The element calls it from its `ResizeObserver`.
     */
    suspend(): void;
    /**
     * Requests the pass a not-rendered element left pending, for the next animation frame, once the element is rendered
     * again; the element calls it from its `ResizeObserver`, so the pass never runs inside that delivery.
     */
    resume(): void;
    /**
     * Runs the pass now: lays the panes out in the measurement tiers, reads the figures, restores the tier and writes the
     * figures that changed. On a grid with no box (the element in a closed `<dialog>`, under a `display: none` ancestor
     * or `hidden`) it writes nothing and stays pending, since it would read 0 px for both figures (O5-01).
     */
    measure(): void;
    /** Stops observing and cancels a requested pass. */
    disconnect(): void;
}
