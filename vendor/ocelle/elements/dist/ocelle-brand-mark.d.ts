import { LitElement } from "lit";
/**
 * The Ocelle rosette, inline SVG painted from tokens at the `--ocelle-icon-size` token, decorative unless labelled.
 *
 * @tagname ocelle-brand-mark
 */
export declare class OcelleBrandMark extends LitElement {
    #private;
    static properties: {
        ground: {
            type: StringConstructor;
            reflect: boolean;
        };
        tone: {
            type: StringConstructor;
            reflect: boolean;
        };
        label: {
            type: StringConstructor;
        };
    };
    /** `aria-label` is observed, not a property: a host `aria-label` names the mark (FR-034), so its change updates the element. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult;
    /**
     * The ground the mark sits on: `chrome` for the dark chrome grounds (`color-chrome`, `color-chrome-hover`); absent or
     * any other value for the main grounds. Reflected.
     *
     * @default undefined
     */
    ground: "chrome" | undefined;
    /**
     * `mono` paints ring and spot in `currentColor`, the colour of the surrounding text, and wins over `ground`; absent
     * or any other value paints the variant of `ground`. Reflected.
     *
     * @default undefined
     */
    tone: "mono" | undefined;
    /**
     * The accessible name of the mark, trimmed; empty or whitespace-only counts as none, and without one the mark is
     * hidden from the accessibility tree. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    protected updated(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-brand-mark": OcelleBrandMark;
    }
}
