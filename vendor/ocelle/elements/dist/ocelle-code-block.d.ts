import { LitElement } from "lit";
/**
 * A preformatted block for code, commands, logs and digests, in the library's sans with tabular figures. The text is
 * the element's light-DOM text content, read as a copy: child elements add no markup or style.
 *
 * @tagname ocelle-code-block
 * @csspart block - The inset box.
 * @csspart code - The `pre` that holds the text.
 */
export declare class OcelleCodeBlock extends LitElement {
    #private;
    static properties: {
        overflow: {
            type: StringConstructor;
            reflect: boolean;
        };
        label: {
            type: StringConstructor;
        };
        digest: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    /** `aria-label` is observed, not a property: a non-blank host `aria-label` names the scroll box, so its change updates the element. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult[];
    /**
     * The overflow policy: `scroll` (trimmed, any ASCII case) keeps long lines on one line and scrolls the block sideways,
     * a tab stop and a named group only while it overflows; anything else, or none, wraps lines inside the block.
     * Reflected. A switch to wrap while focus is in the scroll block moves focus to the block.
     *
     * @default undefined
     */
    overflow: string | undefined;
    /**
     * The scroll box's name while it overflows, trimmed; empty or whitespace-only counts as none, and a non-blank host
     * `aria-label` wins. No effect in wrap mode. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * Shows the text as a digest: a prefix up to the last colon, then groups of four code points with a gap; copied and
     * read text stay unbroken (a whole-block selection ends with the platform's one block newline only when content
     * follows the block). Reflected.
     *
     * @default undefined
     */
    digest: boolean | undefined;
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    protected willUpdate(): void;
    protected render(): unknown;
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-code-block": OcelleCodeBlock;
    }
}
