import { LitElement } from "lit";
import "./ocelle-tooltip.ts";
/**
 * A vertical destination link. Compact mode keeps the accessible label and provides a visual label bubble.
 *
 * @tagname ocelle-nav-item
 * @slot icon - A decorative destination icon.
 * @csspart link - The native link, when a destination is supplied.
 * @csspart label - The visible label, hidden while the link is compact.
 * @csspart bubble - The compact label bubble.
 */
export declare class OcelleNavItem extends LitElement {
    static properties: {
        href: {};
        label: {};
        current: {};
        compact: {
            type: BooleanConstructor;
        };
    };
    static styles: import("lit").CSSResult;
    /** The native destination. An absent or unusable destination renders text. */
    href: string | undefined;
    /** The visible and accessible destination name. */
    label: string;
    /** `page` or `true` marks the link current. Other values omit the state. */
    current: string | undefined;
    /** Standalone preference for icon-only presentation. */
    compact: boolean;
    constructor();
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-nav-item": OcelleNavItem;
    }
}
