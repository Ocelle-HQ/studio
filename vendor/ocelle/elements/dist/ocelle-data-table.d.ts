import { LitElement } from "lit";
/**
 * A compact data table: a native `<table>` child in a box that scrolls in the inline direction when the table is wider
 * than its room, a tab stop and a named group only while it overflows.
 *
 * @tagname ocelle-data-table
 * @slot - The first direct `<table>` child; other children are not shown after upgrade.
 */
export declare class OcelleDataTable extends LitElement {
    #private;
    static properties: {
        label: {
            type: StringConstructor;
        };
        wrap: {
            type: StringConstructor;
            reflect: boolean;
        };
        stickyHeader: {
            type: BooleanConstructor;
            reflect: boolean;
            attribute: string;
        };
        striped: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult[];
    /**
     * Names the scroll region while the table overflows; not shown. Trimmed; empty or whitespace-only counts as absent.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * `anywhere` breaks long identifiers in body cells anywhere (`overflow-wrap: anywhere` through `@ocelle/styles`); any
     * other value acts as unset.
     *
     * @default undefined
     */
    wrap: "anywhere" | undefined;
    /**
     * Present (any value): the `<thead>` stays pinned at the region's block start while the body scrolls in a block size
     * the page bounds on the host. Toggles at run time.
     *
     * @default undefined
     */
    stickyHeader: boolean | undefined;
    /**
     * Present (any value): each `<tbody>`'s even rows get the `--ocelle-color-inset` ground through `@ocelle/styles`.
     *
     * @default undefined
     */
    striped: boolean | undefined;
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    /** An open shadow root with manual slot assignment, holding the element's styles. */
    protected createRenderRoot(): HTMLElement | DocumentFragment;
    protected render(): unknown;
    protected firstUpdated(): void;
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-data-table": OcelleDataTable;
    }
}
