import { LitElement } from "lit";
/**
 * A link in running text that tells the host it was activated, and navigates to an allowed `href` unless the host
 * cancels.
 *
 * @tagname ocelle-link
 * @slot - The link's text.
 * @csspart anchor - The link's anchor: the native `<a>` that is focused and activated.
 * @fires {CustomEvent<{ href: string | null }>} ocelle-link-activate - The user activated the link with Enter or a primary-button click (no modifier, or Alt alone): `href` is the `href` attribute as written, not validated, or `null` without one. Cancelable: a cancelled event stops the link's own navigation. A modified activation (Ctrl, Meta or Shift held, or a middle click) emits nothing.
 */
export declare class OcelleLink extends LitElement {
    #private;
    static properties: {
        href: {
            type: StringConstructor;
            reflect: boolean;
        };
        label: {
            type: StringConstructor;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * The link's target, as written: the anchor carries it while it resolves to an allowed protocol, and the event's
     * `detail.href` reports it. Without it the link only emits its event. Reflected.
     *
     * @default undefined
     */
    href: string | undefined;
    /**
     * The link's accessible name instead of its text, trimmed; blank counts as none. It must contain the visible text.
     * A host `aria-label` does not name the link. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    constructor();
    protected createRenderRoot(): HTMLElement | DocumentFragment;
    /** The `href` attribute's changes reach the anchor at once, also before the first update. */
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-link": OcelleLink;
    }
}
