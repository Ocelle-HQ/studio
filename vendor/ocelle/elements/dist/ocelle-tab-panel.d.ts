import { LitElement } from "lit";
/**
 * A panel of an `ocelle-tabs`: its content is shown while the tab at the same place among the tabs is selected.
 *
 * @tagname ocelle-tab-panel
 * @slot - The panel's content.
 */
export declare class OcelleTabPanel extends LitElement {
    #private;
    static styles: import("lit").CSSResult;
    connectedCallback(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-tab-panel": OcelleTabPanel;
    }
}
