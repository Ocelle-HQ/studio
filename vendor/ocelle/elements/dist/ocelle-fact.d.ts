import { LitElement } from "lit";
/**
 * One label and value pair of an `ocelle-facts` sheet: the label is the `label` attribute and the value is the
 * element's content. Outside a sheet it shows its label above its value.
 *
 * @tagname ocelle-fact
 * @slot - The value.
 * @csspart label - The label, rendered only outside `ocelle-facts`.
 * @cssprop --ocelle-facts-value-size - As on `ocelle-facts`, for a fact outside a sheet: the value's font size, `--ocelle-font-size-fact` by default.
 * @cssprop --ocelle-facts-value-line-height - As on `ocelle-facts`, for a fact outside a sheet: the value's line height, `--ocelle-line-height-normal` by default.
 */
export declare class OcelleFact extends LitElement {
    #private;
    static properties: {
        label: {
            type: StringConstructor;
            reflect: boolean;
        };
        wrap: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * The label (term) of this pair. Unset or empty gives an empty term. Reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * `anywhere` breaks a long identifier value anywhere instead of overflowing. The label keeps word wrapping. Unset
     * wraps between words. Reflected.
     *
     * @default undefined
     */
    wrap: "anywhere" | undefined;
    connectedCallback(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-fact": OcelleFact;
    }
}
