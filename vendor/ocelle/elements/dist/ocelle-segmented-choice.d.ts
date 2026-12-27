import { LitElement } from "lit";
/**
 * A toolbar of `ocelle-segment` toggle buttons, exactly one pressed; one tab stop, keyboard and pointer pressing, and a
 * joined variant that rounds each row's ends itself.
 *
 * @tagname ocelle-segmented-choice
 * @slot - The `ocelle-segment` children.
 * @fires {CustomEvent<{ value: string }>} ocelle-segmented-choice-change - The user pressed another segment (Enter, Space or a click); `value` already reads it.
 */
export declare class OcelleSegmentedChoice extends LitElement {
    #private;
    static properties: {
        label: {
            type: StringConstructor;
        };
        joined: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        value: {
            type: StringConstructor;
            noAccessor: boolean;
        };
    };
    /** `aria-label` is observed, not a property: a host `aria-label` names the toolbar (FR-006), so its change updates the element. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult;
    /**
     * The toolbar's accessible name, trimmed; empty or whitespace-only counts as none, and a host `aria-label` decides
     * over it. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * The joined variant: the segments touch with one shared line between neighbours and between rows, and only each
     * row's first and last segments have rounded outer corners, recomputed by the element when it wraps. Reflected.
     *
     * @default false
     */
    joined: boolean;
    constructor();
    /**
     * The pressed segment's value; `""` only while no segment is enabled. Setting it presses the first enabled segment
     * with the value; `""` or a value no enabled segment has keeps the press, and a non-empty such value is remembered
     * until a segment with it appears or is enabled. A set never emits an event; setting the current value changes
     * nothing. Not reflected.
     *
     * @default the first enabled segment's value
     */
    get value(): string;
    set value(value: string);
    /** A change of a host `aria-label`, which no property follows, updates the element too, so the name follows it (FR-006). */
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    connectedCallback(): void;
    protected updated(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-segmented-choice": OcelleSegmentedChoice;
    }
}
