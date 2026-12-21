import { LitElement } from "lit";
import type { PropertyValues } from "lit";
/**
 * A list beside its detail, with an optional inspector, that shows one pane at a time below its threshold.
 *
 * @tagname ocelle-list-detail
 * @slot list - The list pane.
 * @slot - The detail pane.
 * @slot inspector - The optional inspector pane.
 */
export declare class OcelleListDetail extends LitElement {
    #private;
    static properties: {
        collapseBelow: {
            type: StringConstructor;
            attribute: string;
        };
        inspectorBelow: {
            type: StringConstructor;
            attribute: string;
        };
        narrow: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        detailOpen: {
            type: BooleanConstructor;
            reflect: boolean;
            attribute: string;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * One column below this length: digits with an optional fraction and `px`, `rem` or `em`, or a unitless `0`, after
     * trimming ASCII whitespace; any other value counts as absent, and the default is `--ocelle-list-detail-collapse` as
     * computed on the element. Not reflected.
     *
     * @default undefined
     */
    collapseBelow: string | undefined;
    /**
     * The inspector stacks under the detail below this length, with the grammar of `collapse-below`; the default is
     * `--ocelle-list-detail-inspector-collapse` as computed on the element. Not reflected.
     *
     * @default undefined
     */
    inspectorBelow: string | undefined;
    /**
     * Forces the one-column layout whatever the element's measured size. Reflected.
     *
     * @default false
     */
    narrow: boolean;
    /**
     * In one column, shows the detail pane, with the inspector stacked under it, instead of the list; in two or three
     * columns it has no effect. Reflected.
     *
     * @default false
     */
    detailOpen: boolean;
    constructor();
    /**
     * Requests a measurement of the intrinsic sizes for the next animation frame, coalesced with any other trigger, for
     * a change the element cannot see: content a slotted element renders in its own shadow root, an attribute-only
     * change, or an image or a font loading. In that frame it also re-chooses the tier from a fresh measurement of the
     * element's border box, as after a percentage inline padding that changes with the host's container. On an element
     * that is not in a document, never connected or removed, it does nothing. On an element that is not rendered (in a
     * closed `<dialog>`, under a `display: none` ancestor or `hidden`) the pass writes nothing and the tier stays; the
     * element measures itself afresh once it is rendered.
     */
    remeasure(): void;
    connectedCallback(): void;
    disconnectedCallback(): void;
    protected createRenderRoot(): HTMLElement | DocumentFragment;
    protected willUpdate(changed: PropertyValues<this>): void;
    protected render(): unknown;
    protected firstUpdated(): void;
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-list-detail": OcelleListDetail;
    }
}
