import { LitElement } from "lit";
/**
 * A label and its value, shown as an eyebrow label above (or, in a row, before) a value in tabular figures, and exposed
 * as one term and its definition.
 *
 * @tagname ocelle-metric
 * @attr {"stack" | "row"} layout - How the label and the value sit: `stack`, the default, the label above the value; `row`, both on one line, label first, wrapping onto two lines when there is not room. Any other value is `stack` and stays in the attribute as written.
 * @csspart label - The term: the label, shown uppercase in the eyebrow style and read as written.
 * @csspart value - The definition: the value, in tabular figures, shown as given.
 */
export declare class OcelleMetric extends LitElement {
    static properties: {
        label: {
            type: StringConstructor;
            reflect: boolean;
        };
        displayValue: {
            type: StringConstructor;
            reflect: boolean;
            attribute: string;
        };
    };
    /** `layout` is observed, not a Lit property: its accessor parses the attribute, so its change updates the element. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult;
    /**
     * The label, shown in the eyebrow style and uppercase, and read by assistive technology as written, as the term's
     * name. Text only, never parsed as markup. Reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * The value, a string the host has formatted: shown as given in tabular figures, as the term's definition, with no
     * number formatting and no unit added. Text only, never parsed as markup; empty or unset shows no placeholder.
     * Reflected as `display-value`.
     *
     * @default undefined
     */
    displayValue: string | undefined;
    /**
     * How the label and the value sit: the `layout` attribute when it is `row`, else `stack`. Setting it writes the
     * attribute as given.
     *
     * @default "stack"
     */
    get layout(): "stack" | "row";
    set layout(value: string);
    /** Every observed attribute requests an update, as `ocelle-status-indicator` does; `layout`, not a Lit property, needs it. */
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-metric": OcelleMetric;
    }
}
