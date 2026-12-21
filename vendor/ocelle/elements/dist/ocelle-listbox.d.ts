import { LitElement } from "lit";
/**
 * A single-select listbox of `ocelle-option` children, one tab stop, keyboard and pointer selection.
 *
 * @tagname ocelle-listbox
 * @slot - The `ocelle-option` children.
 * @csspart list - The scroll container of the options; a host limits the listbox's height with `max-block-size` on the listbox.
 * @fires {CustomEvent<{ value: string }>} ocelle-listbox-change - The user selected another option (Enter, Space or a click); `value` already reads it.
 * @fires {CustomEvent<{ value: string }>} ocelle-listbox-activate - The user confirmed an option: Enter on the selected enabled option, or a double-click on an enabled option. Not cancelable.
 */
export declare class OcelleListbox extends LitElement {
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
    /** `aria-label` is observed, not a property: a host `aria-label` names the listbox (FR-006), so its change updates the element. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult;
    /**
     * The listbox's accessible name, trimmed; empty or whitespace-only counts as none, and a host `aria-label` decides
     * over it. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    constructor();
    /**
     * The selected option's value, `""` when none. Setting it selects the first enabled option with the value; `""` or a
     * value no enabled option has clears the selection, and a non-empty such value is remembered until an option with it
     * appears or is enabled. A set never emits an event; setting the current value changes nothing. Not reflected.
     *
     * @default ""
     */
    get value(): string;
    set value(value: string);
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    connectedCallback(): void;
    protected updated(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-listbox": OcelleListbox;
    }
}
