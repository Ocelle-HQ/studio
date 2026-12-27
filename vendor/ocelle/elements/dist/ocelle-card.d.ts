import { LitElement } from "lit";
import type { PropertyValues } from "lit";
/**
 * A card: a header slot above its body, in a regular or compact density, on the sheet or the inset ground.
 *
 * @tagname ocelle-card
 * @slot header - The card's header, usually an `ocelle-section-header`, which a compact card draws at its compact size.
 * @slot - The card's body.
 */
export declare class OcelleCard extends LitElement {
    #private;
    static properties: {
        density: {
            type: StringConstructor;
            reflect: boolean;
        };
        inset: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * The card's density: `regular` or `compact`, whose padding and header-to-body gap are smaller and which draws a
     * section header in its `header` slot at the compact size. Not set, or any other value, draws regular. Reflected.
     *
     * @default undefined
     */
    density: "regular" | "compact" | undefined;
    /**
     * Draws the card on the inset ground, for a card nested inside another surface; present with any value is inset.
     * Changes nothing else. Reflected.
     *
     * @default undefined
     */
    inset: boolean | undefined;
    protected updated(changed: PropertyValues<this>): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-card": OcelleCard;
    }
}
