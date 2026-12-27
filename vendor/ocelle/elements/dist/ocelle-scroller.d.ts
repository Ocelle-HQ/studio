import { LitElement } from "lit";
/**
 * A horizontal strip that scrolls in the inline direction and is a tab stop and a named group only while it overflows.
 *
 * @tagname ocelle-scroller
 * @slot - The strip's content.
 */
export declare class OcelleScroller extends LitElement {
    #private;
    static properties: {
        label: {
            type: StringConstructor;
        };
    };
    /** `aria-label` is observed, not a property: a non-blank host `aria-label` names the group, so its change updates the element. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult[];
    /**
     * The name of the strip's group while it overflows, trimmed; empty or whitespace-only counts as none, and without one
     * an overflowing strip is a tab stop with no role. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    protected render(): unknown;
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-scroller": OcelleScroller;
    }
}
