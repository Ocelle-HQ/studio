import { LitElement } from "lit";
import "./ocelle-brand-mark.ts";
import "./ocelle-icon.ts";
/**
 * The application's brand, product name, host actions and optional navigation menu trigger.
 *
 * @tagname ocelle-top-bar
 * @slot brand-accessory - Optional content shown beside the product name.
 * @slot actions - Host-owned controls, shown after the product name.
 * @csspart bar - The chrome container.
 * @csspart brand - The decorative rosette and product name.
 * @csspart actions - The host actions region, hidden while empty.
 * @csspart menu-button - The native menu trigger.
 * @fires {CustomEvent<{ expanded: boolean }>} ocelle-top-bar-menu-request - Requests the next menu state. Bubbles
 * and is composed. The host applies the resulting state with `menuExpanded`.
 */
export declare class OcelleTopBar extends LitElement {
    #private;
    static properties: {
        productName: {
            type: StringConstructor;
            attribute: string;
        };
        showMenu: {
            type: BooleanConstructor;
            attribute: string;
        };
        menuLabel: {
            type: StringConstructor;
            attribute: string;
        };
        menuExpanded: {
            type: BooleanConstructor;
            attribute: string;
        };
    };
    static styles: import("lit").CSSResult;
    /** The product name displayed beside the mark. */
    productName: string;
    /** Whether to expose the menu trigger. */
    showMenu: boolean;
    /** Localized accessible name for the menu trigger. */
    menuLabel: string;
    /** Whether the host has expanded navigation. */
    menuExpanded: boolean;
    constructor();
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-top-bar": OcelleTopBar;
    }
}
