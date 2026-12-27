import { LitElement } from "lit";
/**
 * An empty or loading panel: the consumer's own heading, body and actions in one centred column, with an optional
 * visual and eyebrow above the heading.
 *
 * @tagname ocelle-empty-state
 * @slot visual - An icon or an `ocelle-progress` above the heading. A progress bar spans the column up to the reading measure; an icon stays centred.
 * @slot eyebrow - A short line above the heading (for example "Refused"), shown small, medium weight, muted and in upper case. Not a heading: the element adds no role.
 * @slot heading - The consumer's own heading element. Its level is the consumer's; the element never adds a heading.
 * @slot - The body. Each element is a block with no block margins, separated from the next by a small gap; put inline content in one `<p>`.
 * @slot actions - Buttons or links. They wrap when narrow.
 * @csspart body - The centred column, with its block padding and every slot in it. The body's content sits in an internal wrapper inside it, which is not a part.
 */
export declare class OcelleEmptyState extends LitElement {
    #private;
    static properties: {
        variant: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * `panel` fills a list or inspector panel with a larger block padding and larger gaps and a lighter heading. Unset,
     * or any other value, gives the default variant. Reflected.
     *
     * @default undefined
     */
    variant: "panel" | undefined;
    connectedCallback(): void;
    disconnectedCallback(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-empty-state": OcelleEmptyState;
    }
}
