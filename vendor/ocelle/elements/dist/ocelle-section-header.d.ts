import { LitElement } from "lit";
/**
 * A section header around a heading the page slots: an optional eyebrow above, a description under the heading and
 * actions at its inline end.
 *
 * @tagname ocelle-section-header
 * @slot heading - The page's own heading element (`h1` to `h6`), drawn with the header's heading style; its level is the page's.
 * @slot eyebrow - A short label above the heading, drawn with the eyebrow style; not rendered in the eyebrow variant.
 * @slot description - Supporting text under the heading; not rendered in the eyebrow variant.
 * @slot actions - Controls at the inline end of the heading's first line, wrapping under the heading when they do not fit beside it.
 */
export declare class OcelleSectionHeader extends LitElement {
    #private;
    static properties: {
        size: {
            type: StringConstructor;
            reflect: boolean;
        };
        variant: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * The heading's size: `regular` or `compact`. Not set, or any other value, draws regular, or compact when the
     * header is in a compact card's `header` slot; a valid value wins over the card. No effect in the eyebrow variant.
     * Reflected.
     *
     * @default undefined
     */
    size: "regular" | "compact" | undefined;
    /**
     * `eyebrow` draws the heading with the eyebrow style and renders neither the eyebrow nor the description slot;
     * `default`, not set or any other value draws the default heading style. Reflected.
     *
     * @default undefined
     */
    variant: "default" | "eyebrow" | undefined;
    connectedCallback(): void;
    protected willUpdate(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-section-header": OcelleSectionHeader;
    }
}
