import { LitElement } from "lit";
import "./ocelle-icon.ts";
/**
 * A command or identifier with a flush Copy control that asks the host to copy it; the host reports the outcome in
 * `status`, which the field shows in a polite live region.
 *
 * @tagname ocelle-copy-field
 * @csspart value - The text, on the inset well. Public surface: it stays when the Copy control becomes `ocelle-button`.
 * @csspart copy-control - The Copy control. It guarantees its box (its position, its size and the rules a host sets on it), its accessible name and the events its activation leads to, not which element carries it (a native button today, `ocelle-button` later).
 * @fires {CustomEvent<{ text: string }>} ocelle-copy-field-request - The user activated the Copy control (a click, Enter or Space): `text` is `value` at the activation. Dispatched after the next rendering update, outside the activation's task, once the cleared `status` has reached the accessibility tree; not cancelable. The field never writes the clipboard: the host does, and reports the outcome in `status`.
 */
export declare class OcelleCopyField extends LitElement {
    #private;
    static properties: {
        value: {
            type: StringConstructor;
            noAccessor: boolean;
        };
        status: {
            type: StringConstructor;
            noAccessor: boolean;
        };
        copyLabel: {
            type: StringConstructor;
            attribute: string;
        };
        grouped: {
            type: BooleanConstructor;
        };
        compact: {
            type: BooleanConstructor;
        };
    };
    static styles: import("lit").CSSResult[];
    /**
     * The Copy control's accessible name, trimmed; empty or whitespace-only gives the default. Not reflected.
     *
     * @default "Copy"
     */
    copyLabel: string;
    /**
     * Shows identifiers with a separate prefix and groups of four Unicode code points. Values containing internal
     * whitespace use plain rendering. The Copy action still requests the original value.
     *
     * @default false
     */
    grouped: boolean;
    /**
     * Shows the ends of a grouped identifier with at least three body groups, with a control that toggles the full
     * display. Changing the value restores the preview.
     *
     * @default false
     */
    compact: boolean;
    constructor();
    /**
     * The text shown and requested, as written. A change after first render clears `status`. With an empty value the
     * Copy control is disabled and emits nothing. Not reflected.
     *
     * @default ""
     */
    get value(): string;
    set value(value: string);
    /**
     * The host's outcome text, shown as the content of the field's polite live region; blank shows nothing. The field
     * clears it (the property then reads `""`) when a request starts and when `value` changes after first render.
     * Setting the text the region already holds changes nothing. Not reflected: a `status` attribute stays as written.
     *
     * @default ""
     */
    get status(): string;
    set status(status: string);
    /** A removed `value` or `status` attribute reads as `""`; the other attributes go through Lit. */
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    protected firstUpdated(): void;
    protected willUpdate(): void;
    protected updated(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-copy-field": OcelleCopyField;
    }
}
