import { LitElement } from "lit";
/**
 * A tablist of `ocelle-tab` children and their `ocelle-tab-panel` panels, paired by order; one tab stop, keyboard and
 * pointer selection, selection following focus.
 *
 * @tagname ocelle-tabs
 * @slot - The `ocelle-tab` and `ocelle-tab-panel` children, in any interleaving; they pair by order among their kind.
 * @csspart tablist - The row of the tabs, which wraps onto further rows.
 * @csspart panels - The container of the shown panel, beside the tablist.
 * @fires {CustomEvent<{ value: string }>} ocelle-tabs-change - The user selected another tab (an arrow key, Home, End, Enter, Space or a click); `value` already reads it.
 */
export declare class OcelleTabs extends LitElement {
    #private;
    static properties: {
        label: {
            type: StringConstructor;
        };
        value: {
            type: StringConstructor;
            noAccessor: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * The tablist's accessible name, trimmed; empty or whitespace-only counts as none. The tabs' only name source: a host
     * `aria-label` does not name the tablist. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    constructor();
    /**
     * The selected tab's value; `""` only while no tab is enabled. Setting it selects the first enabled tab with the
     * value; `""` or a value no enabled tab has keeps the selection, and a non-empty such value is remembered until a tab
     * with it appears or is enabled. A set never emits an event; setting the current value changes nothing. Not
     * reflected.
     *
     * @default the first enabled tab's value
     */
    get value(): string;
    set value(value: string);
    connectedCallback(): void;
    protected firstUpdated(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-tabs": OcelleTabs;
    }
}
