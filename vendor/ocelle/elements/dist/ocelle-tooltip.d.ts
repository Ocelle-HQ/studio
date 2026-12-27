import { LitElement } from "lit";
import type { CSSResultGroup, PropertyDeclarations } from "lit";
/**
 * A tooltip: a short text in a bubble beside its trigger, shown while the pointer rests on the trigger or the bubble
 * or the trigger has keyboard focus, hidden by Escape. The trigger carries its own accessible name; the bubble only
 * repeats or supplements it.
 *
 * @tagname ocelle-tooltip
 * @slot - The trigger: the first element assigned, a button or a link that carries its own accessible name.
 * @slot description - The tooltip's own: with `describes`, the hidden description span it adds to its children; never rendered.
 * @csspart bubble - The bubble in the top layer, hidden from assistive technology; its only child paints the text.
 */
export declare class OcelleTooltip extends LitElement {
    #private;
    static properties: PropertyDeclarations;
    static styles: CSSResultGroup;
    /**
     * The bubble's plain text, never parsed as markup. An empty text shows no bubble.
     *
     * @default ""
     */
    text: string;
    /**
     * The side of the trigger the bubble is shown on: `top`, `bottom`, `start` or `end`, the last two in the tooltip's
     * direction; it is shown on the opposite side when it does not fit. Reflected.
     *
     * @default "top"
     */
    placement: "top" | "bottom" | "start" | "end";
    /**
     * Whether the tooltip shows no bubble. Reflected.
     *
     * @default false
     */
    disabled: boolean;
    /**
     * Whether to append the text to the trigger's accessible description. Use this when the text adds to the
     * trigger's name. Supports native controls, custom elements that take focus on the host, and a direct icon-only
     * `ocelle-button` in button mode. The button applies the description to its inner native button. Link mode and
     * other custom elements that take focus on an inner control do not support this option. Reflected.
     *
     * @default false
     */
    describes: boolean;
    constructor();
    connectedCallback(): void;
    /** Removed: the bubble hides and a pending delay ends (a disconnected popover cannot be shown); no description. */
    disconnectedCallback(): void;
    protected createRenderRoot(): HTMLElement | DocumentFragment;
    protected render(): unknown;
    /** A change of `text` or `disabled` that shows no bubble hides it (FR-030); `describes` and `text` set the description. */
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-tooltip": OcelleTooltip;
    }
}
