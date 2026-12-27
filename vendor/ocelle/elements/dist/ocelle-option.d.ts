import { LitElement } from "lit";
/**
 * An option of an `ocelle-listbox`: its content is its label, with an optional leading icon.
 *
 * @tagname ocelle-option
 * @slot - The option's label.
 * @slot icon - A leading icon, by the slot convention; it adds nothing to the option's name.
 */
export declare class OcelleOption extends LitElement {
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
     * Whether the option is disabled: it cannot be selected, the keys and the tab stop skip it, and it stays focusable,
     * so a focused option that becomes disabled keeps focus. Reflected.
     *
     * @default false
     */
    disabled: boolean;
    constructor();
    /**
     * The option's value, reported by the listbox's `value` and events: the `value` attribute as written (not trimmed),
     * or, when it is missing or blank, the option's index among its parent's options, as a string, which is not written
     * to the attribute. Reflected.
     *
     * @default the option's index, as a string
     */
    get value(): string;
    set value(value: string);
    /** The `value` attribute is the option's input, read by `value` and by the listbox's observer; it renders nothing. */
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    connectedCallback(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-option": OcelleOption;
    }
}
