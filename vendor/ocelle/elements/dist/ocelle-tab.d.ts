import { LitElement } from "lit";
/**
 * A tab of an `ocelle-tabs`: its content is its label, with an optional leading icon; it pairs with the panel at the
 * same place among the tabs' panels.
 *
 * @tagname ocelle-tab
 * @slot - The tab's label.
 * @slot icon - A leading icon, by the slot convention; it adds nothing to the tab's name.
 */
export declare class OcelleTab extends LitElement {
    #private;
    static properties: {
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        value: {
            type: StringConstructor;
            reflect: boolean;
            noAccessor: boolean;
            useDefault: boolean;
        };
    };
    static styles: import("lit").CSSResult[];
    /**
     * Whether the tab is disabled: it cannot be selected, the keys skip it, and it stays focusable, so a focused tab that
     * becomes disabled keeps focus until the selection moves. Reflected.
     *
     * @default false
     */
    disabled: boolean;
    constructor();
    /**
     * The tab's value, reported by the tabs' `value` and events: the `value` attribute as written (not trimmed), or, when
     * it is missing or blank, the tab's index among its parent's tabs, as a string, which is not written to the
     * attribute. Reflected.
     *
     * @default the tab's index, as a string
     */
    get value(): string;
    set value(value: string);
    /** The `value` attribute is the tab's input, read by `value` and by the tabs' observer; it renders nothing. */
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    connectedCallback(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-tab": OcelleTab;
    }
}
