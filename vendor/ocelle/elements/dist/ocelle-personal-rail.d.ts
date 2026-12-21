import { LitElement } from "lit";
/**
 * A personal rail: a navigation landmark holding the page's primary items and a bottom group, on the chrome.
 *
 * @tagname ocelle-personal-rail
 * @slot - The primary items, icon links for example, from the rail's start.
 * @slot bottom - The bottom group, an account link for example, kept at the rail's end.
 */
export declare class OcellePersonalRail extends LitElement {
    #private;
    static properties: {
        label: {
            type: StringConstructor;
        };
        orientation: {
            type: StringConstructor;
            reflect: boolean;
        };
        dividerAtEnd: {
            type: BooleanConstructor;
            reflect: boolean;
            attribute: string;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * The name of the navigation landmark, trimmed, used while the host has no `aria-label`; empty or whitespace-only
     * counts as none, and the landmark is then unnamed. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * The layout direction, set by the page or a shell: `vertical` (a column) or `horizontal` (a row that wraps). Not
     * set, or any other value, is vertical; the element never changes it itself. Reflected.
     *
     * @default undefined
     */
    orientation: "vertical" | "horizontal" | undefined;
    /**
     * Places the divider one item gap before the bottom group when both groups are present in a vertical rail.
     * Reflected as `divider-at-end`.
     *
     * @default false
     */
    dividerAtEnd: boolean;
    constructor();
    /**
     * The landmark in the internals: the `navigation` role, and as its name the trimmed `label`, or none; a host
     * `aria-label` wins over that name natively. Set on update rather than in the constructor, where the manifest
     * analyzer would list the role as a field.
     */
    protected updated(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-personal-rail": OcellePersonalRail;
    }
}
