import { LitElement } from "lit";
/**
 * A progress bar: determinate with a `value`, indeterminate without one. Name it with `label`.
 *
 * @tagname ocelle-progress
 * @csspart track - The track, the full inline size of the bar.
 * @csspart fill - The filled part: the determinate extent from the inline start, or the indeterminate mark.
 * @csspart label - The visible label, with `show-label`.
 * @csspart value-text - The visible value text, with `show-label` while determinate, at the inline end of the label row.
 */
export declare class OcelleProgress extends LitElement {
    #private;
    static properties: {
        value: {
            attribute: string;
            converter: {
                fromAttribute: (value: string | null) => number | undefined;
            };
        };
        max: {
            attribute: string;
            converter: {
                fromAttribute: (value: string | null) => number | undefined;
            };
        };
        valueText: {
            attribute: string;
        };
        label: {};
        showLabel: {
            type: BooleanConstructor;
            attribute: string;
        };
        size: {
            reflect: boolean;
        };
        ground: {
            reflect: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * The current amount, from 0 to `max`: below 0 counts as 0, above `max` as `max`. Unset, `null`, an empty or
     * whitespace-only attribute, or a value that is not a finite number makes the bar indeterminate. Not reflected.
     *
     * @default undefined
     */
    value: number | undefined;
    /**
     * The maximum. Unset, not a finite number, or 0 or less counts as 100. Not reflected.
     *
     * @default undefined
     */
    max: number | undefined;
    /**
     * Words for the current value, for example "7 of 12", exposed (and shown with `show-label`) while the bar is
     * determinate, as given. Unset lets the platform announce the value. Not reflected.
     *
     * @default undefined
     */
    valueText: string | undefined;
    /**
     * The accessible name, as text (no rich label). A bar needs a name: set `label`, or a host `aria-label`, which
     * overrides it. To name a bar after a nearby heading, pass the heading's text. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * Shows the label as text above the bar (beside it in compact), and the value text while determinate. Unset hides
     * both; the name and value are exposed either way.
     *
     * @default undefined
     */
    showLabel: boolean | undefined;
    /**
     * `compact` is a thin bar with the label beside it. Unset, or any other value, gives the default size. Reflected.
     *
     * @default undefined
     */
    size: "compact" | undefined;
    /**
     * `tinted` draws the track's boundary in the accent-strong colour, for a bar on an inset, accent-low, hover or state
     * ground. Unset is for the canvas, sheet, pane, panel, inspector and rail grounds. Reflected.
     *
     * @default undefined
     */
    ground: "tinted" | undefined;
    connectedCallback(): void;
    disconnectedCallback(): void;
    protected updated(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-progress": OcelleProgress;
    }
}
