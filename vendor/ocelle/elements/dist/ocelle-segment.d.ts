import { LitElement } from "lit";
/**
 * A segment of an `ocelle-segmented-choice`: its content is its label, with an optional leading icon.
 *
 * @tagname ocelle-segment
 * @slot - The segment's label.
 * @slot icon - A leading icon, by the slot convention; it adds nothing to the segment's name.
 */
export declare class OcelleSegment extends LitElement {
    #private;
    static properties: {
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        value: {
            type: StringConstructor;
            reflect: boolean;
            noAccessor: boolean;
            useDefault: boolean;
        };
    };
    static styles: import("lit").CSSResult[];
    /**
     * Whether the segment is disabled: it cannot be pressed, the keys and the tab stop skip it, and it stays focusable,
     * so a focused segment that becomes disabled keeps focus until the press moves. Reflected.
     *
     * @default false
     */
    disabled: boolean;
    constructor();
    /**
     * The segment's value, reported by the segmented choice's `value` and events: the `value` attribute as written (not
     * trimmed), or, when it is missing or blank, the segment's index among its parent's segments, as a string, which is
     * not written to the attribute. Reflected.
     *
     * @default the segment's index, as a string
     */
    get value(): string;
    set value(value: string);
    /** The `value` attribute is the segment's input, read by `value` and by the parent's observer; it renders nothing. */
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    connectedCallback(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-segment": OcelleSegment;
    }
}
