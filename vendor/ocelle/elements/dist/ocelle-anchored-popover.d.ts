import { LitElement } from "lit";
import type { CSSResultGroup, PropertyDeclarations } from "lit";
/**
 * A compact, nonmodal surface opened by a named native button.
 *
 * @tagname ocelle-anchored-popover
 * @slot - The native controls presented in the popover.
 * @slot trigger - Decorative icon or initials for the named trigger.
 * @csspart trigger - The native trigger button.
 * @csspart surface - The nonmodal popover surface.
 */
export declare class OcelleAnchoredPopover extends LitElement {
    #private;
    static properties: PropertyDeclarations;
    static styles: CSSResultGroup;
    /** The accessible name of the native trigger. A blank name disables it. */
    label: string;
    /**
     * The preferred vertical placement relative to the trigger.
     *
     * @default "below"
     */
    placement: "below" | "above";
    constructor();
    /** Close the surface and return focus to the enabled trigger when focus is still inside. */
    close(): void;
    protected render(): import("lit").TemplateResult<1>;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-anchored-popover": OcelleAnchoredPopover;
    }
}
