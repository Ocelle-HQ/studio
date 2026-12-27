import { LitElement } from "lit";
export interface BreadcrumbItem {
    readonly label: string;
    readonly href?: string;
}
/**
 * A named breadcrumb trail with a text current page.
 *
 * @tagname ocelle-breadcrumbs
 * @csspart list - The ordered breadcrumb list.
 * @csspart item - A breadcrumb list item.
 * @csspart link - An ancestor's native link.
 * @csspart current - The current page's text.
 */
export declare class OcelleBreadcrumbs extends LitElement {
    #private;
    static properties: {
        label: {};
        items: {
            attribute: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /** Localized name for the breadcrumb landmark. */
    label: string;
    /** Ancestors in order followed by the current page. */
    items: readonly BreadcrumbItem[];
    constructor();
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-breadcrumbs": OcelleBreadcrumbs;
    }
}
