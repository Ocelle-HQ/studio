import { LitElement } from "lit";
import type { IconName } from "./icons.ts";
export type { IconName } from "./icons.ts";
/**
 * An icon of the set, inline SVG in `currentColor` at the `--ocelle-icon-size` token, decorative unless labelled.
 *
 * @tagname ocelle-icon
 */
export declare class OcelleIcon extends LitElement {
    #private;
    static properties: {
        name: {
            type: StringConstructor;
            reflect: boolean;
        };
        label: {
            type: StringConstructor;
        };
    };
    /** `aria-label` is observed, not a property: a host `aria-label` names the icon (FR-034), so its change updates the element. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult;
    /**
     * The icon's name, one of the set; any other value draws nothing and keeps the box. Reflected.
     *
     * @default undefined
     */
    name: IconName | undefined;
    /**
     * The accessible name of a standalone meaningful icon, trimmed; empty or whitespace-only counts as none, and
     * without one the icon is hidden from the accessibility tree. Not reflected.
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
        "ocelle-icon": OcelleIcon;
    }
}
