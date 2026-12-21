import { LitElement } from "lit";
/**
 * A row of lanes that scrolls inside itself, and is a tab stop and a named region, only while the lanes' minimum
 * widths exceed its size.
 *
 * @tagname ocelle-workflow-board
 * @slot - The lanes; any child is laid out as a lane.
 */
export declare class OcelleWorkflowBoard extends LitElement {
    #private;
    static properties: {
        label: {
            type: StringConstructor;
        };
    };
    /** `aria-label` is observed, not a property: a non-blank host `aria-label` names the region, so its change updates the element. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult[];
    /**
     * The name of the board's region while it overflows, trimmed; empty or whitespace-only counts as none, and without
     * one an overflowing board is a tab stop with no role. Not reflected.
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
        "ocelle-workflow-board": OcelleWorkflowBoard;
    }
}
