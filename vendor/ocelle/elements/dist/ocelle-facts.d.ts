import { LitElement } from "lit";
import "./ocelle-fact.ts";
/**
 * A label and value sheet: one description list of its `ocelle-fact` children, in two columns, stacked or as a grid of
 * cells.
 *
 * @tagname ocelle-facts
 * @slot - The pairs, `ocelle-fact` elements, in source order. Other children, and facts with `hidden` or `aria-hidden="true"`, are not shown.
 * @csspart list - The description list grid. Do not set its columns: a `grid-template-columns` rule here overrides every layout.
 * @csspart label - Each term (label). Carries the fact's `lang` and `dir`.
 * @csspart value - Each definition (value) box.
 * @cssprop --ocelle-facts-stack-below - With `layout` unset, below this inline size (the sheet's own, as laid out in two columns) each value stacks under its label; with `layout="grid"`, below it the cells take one column and from twice it four (the sheet's own size as laid out in four columns). An absolute length; a percentage, 0 or an invalid value falls back to the default, 24rem from tokens (`calc(var(--ocelle-space-10) * 6)`).
 * @cssprop --ocelle-facts-value-size - The values' font size, `--ocelle-font-size-fact` by default. Set by `@ocelle/styles`' density hook (`--ocelle-font-size-sm` in a compact region).
 * @cssprop --ocelle-facts-value-line-height - The values' line height, `--ocelle-line-height-normal` by default. Set by `@ocelle/styles`' density hook (`--ocelle-line-height-compact` in a compact region).
 */
export declare class OcelleFacts extends LitElement {
    #private;
    /** Manual slot assignment: the sheet assigns each fact to its definition's slot (internal). @ignore */
    static shadowRootOptions: ShadowRootInit;
    static properties: {
        density: {
            type: StringConstructor;
            reflect: boolean;
        };
        layout: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    static styles: import("lit").CSSResult;
    /**
     * Row spacing: `compact` tightens the gaps for dense screens. Unset gives the default spacing. It does not change
     * the type: in a `data-ocelle-density="compact"` region the values take the region's scale. Reflected.
     *
     * @default undefined
     */
    density: "compact" | undefined;
    /**
     * `columns` keeps two columns and `stacked` one column at any size. `grid` shows each pair as a cell, label above
     * value, in four, two or one columns from the sheet's own inline size (four from twice `--ocelle-facts-stack-below`,
     * two from it, one below it). Unset, or any other value, switches automatically on the sheet's own two-column inline
     * size; set it for a sheet in a dialog, popover or other shrink-to-fit host, where a short sheet would otherwise
     * stack. Reflected.
     *
     * @default undefined
     */
    layout: "columns" | "stacked" | "grid" | undefined;
    connectedCallback(): void;
    disconnectedCallback(): void;
    protected render(): unknown;
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-facts": OcelleFacts;
    }
}
