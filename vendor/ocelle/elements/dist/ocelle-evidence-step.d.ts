import { LitElement } from "lit";
/**
 * One step of an evidence chain: its content, drawn by the chain with a numbered marker or, with `variant="chip"`, as
 * a compact chip. Outside a chain it shows its content as plain text.
 *
 * @tagname ocelle-evidence-step
 * @slot - The step's content.
 * @csspart content - The content.
 */
export declare class OcelleEvidenceStep extends LitElement {
    static properties: {
        variant: {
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
     * `chip` draws the step compact inside a chain, with no marker or ordinal; any other value acts as unset. Reflected.
     *
     * @default undefined
     */
    variant: "chip" | undefined;
    /**
     * `anywhere` breaks long identifiers in the content anywhere; unset wraps between words. Reflected.
     *
     * @default undefined
     */
    wrap: "anywhere" | undefined;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-evidence-step": OcelleEvidenceStep;
    }
}
