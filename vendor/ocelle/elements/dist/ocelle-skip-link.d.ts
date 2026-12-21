import { LitElement } from "lit";
/**
 * A keyboard shortcut to programmatically focus the start of the page content.
 *
 * @tagname ocelle-skip-link
 * @slot - The localized shortcut label.
 * @csspart control - The native keyboard control.
 */
export declare class OcelleSkipLink extends LitElement {
    #private;
    static properties: {
        target: {
            attribute: boolean;
        };
        targetSelector: {
            attribute: string;
        };
    };
    static styles: import("lit").CSSResult;
    /** Explicit target, which takes precedence even when it cannot receive focus. */
    target: HTMLElement | null;
    /** Selector evaluated in the control's containing root at activation. */
    targetSelector: string;
    constructor();
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-skip-link": OcelleSkipLink;
    }
}
