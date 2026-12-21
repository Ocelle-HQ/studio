import { LitElement } from "lit";
/**
 * A screen's page header: a band around a heading the page slots, with an optional eyebrow above, a description under
 * the heading and actions at its inline end, ruled off below.
 *
 * @tagname ocelle-page-header
 * @slot heading - The page's own heading element (`h1` to `h6`, usually the screen's `h1`), drawn with the display style; its level is the page's.
 * @slot eyebrow - A short label above the heading naming the area, drawn with the eyebrow style.
 * @slot description - A subtitle under the heading.
 * @slot actions - The screen's controls at the inline end of the heading's first line, wrapping under the description when they do not fit beside the heading.
 */
export declare class OcellePageHeader extends LitElement {
    #private;
    static properties: {
        size: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * The heading's size: `regular` or `compact`. Not set, or any other value, draws regular, the heading at
     * `--ocelle-font-size-2xl`; `compact` draws it at `--ocelle-font-size-xl`. Reflected.
     *
     * @default undefined
     */
    size: "regular" | "compact" | undefined;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-page-header": OcellePageHeader;
    }
}
