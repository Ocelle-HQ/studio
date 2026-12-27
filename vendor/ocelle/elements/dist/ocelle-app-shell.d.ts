import { LitElement } from "lit";
import "./ocelle-top-bar.ts";
export type AppShellTier = "expanded" | "collapsed" | "narrow";
/**
 * App frame with top bar, mission rail, context or personal sidebar, and one stable content destination.
 *
 * @tagname ocelle-app-shell
 * @slot skip-link - Optional keyboard shortcut to the main content.
 * @slot brand-accessory - Optional content shown beside the top bar's product name.
 * @slot actions - The top bar's host-owned actions.
 * @slot rail - Mission destinations.
 * @slot sidebar - Context, project or personal destinations.
 * @slot - Main content.
 * @csspart main - The main content destination and its padding.
 * @csspart navigation - A visible rail or sidebar wrapper.
 * @fires {CustomEvent<{ tier: AppShellTier; previousTier: AppShellTier }>} ocelle-app-shell-tier-change -
 * Dispatched after the navigation changes tier. Bubbles and is composed.
 */
export declare class OcelleAppShell extends LitElement {
    #private;
    static styles: import("lit").CSSResult;
    /** Mission, project or personal. Mission is the default for missing or unsupported values. */
    layout: string | undefined;
    /** Product name passed to the top bar. */
    productName: string;
    /** Accessible name of the top bar menu. */
    menuLabel: string;
    /** Localized name of the navigation drawer. */
    drawerLabel: string;
    /** Localized name of the drawer close control. */
    closeLabel: string;
    /** Localized landmark name for bare rail destinations. */
    railLabel: string;
    /** Localized landmark name for bare sidebar destinations. */
    sidebarLabel: string;
    static properties: {
        layout: {};
        productName: {
            attribute: string;
        };
        menuLabel: {
            attribute: string;
        };
        drawerLabel: {
            attribute: string;
        };
        closeLabel: {
            attribute: string;
        };
        railLabel: {
            attribute: string;
        };
        sidebarLabel: {
            attribute: string;
        };
        narrowBelow: {
            attribute: string;
        };
        collapseBelow: {
            attribute: string;
        };
        flushBlockEnd: {
            type: BooleanConstructor;
            attribute: string;
        };
        flushInlineEnd: {
            type: BooleanConstructor;
            attribute: string;
        };
    };
    /** Explicit lower bound in px, rem or em, or zero. Falls back to the `--ocelle-app-shell-narrow-below` token. */
    narrowBelow: string | undefined;
    /** Explicit upper bound in px, rem or em, or zero. Falls back to the `--ocelle-app-shell-collapse-below` token. */
    collapseBelow: string | undefined;
    /** Omits block-end content padding. */
    flushBlockEnd: boolean;
    /** Omits inline-end content padding. */
    flushInlineEnd: boolean;
    constructor();
    /** Current measured layout tier. */
    get tier(): AppShellTier;
    /** The stable programmatically focusable main content, available after rendering. */
    get contentTarget(): HTMLElement | null;
    connectedCallback(): void;
    disconnectedCallback(): void;
    /** Rereads CSS thresholds and the current logical inline size. */
    remeasure(): void;
    protected willUpdate(): void;
    protected render(): unknown;
    protected firstUpdated(): void;
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-app-shell": OcelleAppShell;
    }
}
