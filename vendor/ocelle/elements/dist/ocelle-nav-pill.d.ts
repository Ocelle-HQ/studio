import { LitElement } from "lit";
export interface NavPillItem {
    readonly label: string;
    readonly href: string;
    readonly current?: boolean;
}
/**
 * A named, wrapping group of native destination links.
 *
 * @tagname ocelle-nav-pill
 * @csspart list - The ordered list of destination links.
 * @csspart link - A destination's native link.
 */
export declare class OcelleNavPill extends LitElement {
    static properties: {
        label: {};
        items: {
            attribute: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /** Localized name for the navigation landmark. */
    label: string;
    /** Destinations in host-supplied order. The first valid current destination owns the current-page state. */
    items: readonly NavPillItem[];
    constructor();
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-nav-pill": OcelleNavPill;
    }
}
