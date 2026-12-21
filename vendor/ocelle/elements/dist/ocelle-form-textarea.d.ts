import type { CSSResultGroup, PropertyDeclarations, TemplateResult } from "lit";
import { FormControl } from "./form-control.ts";
/**
 * A labelled multiline field with native editing, form participation, validation, reset and restoration.
 *
 * @tagname ocelle-form-textarea
 * @attribute {string} [value=""] - The default value. The value property is the current answer. Both use LF line endings.
 * @fires {CustomEvent<{ value: string }>} ocelle-form-textarea-change - A committed user edit, with the current value.
 * @csspart label - The visible label.
 * @csspart control - The native textarea.
 * @csspart description - The description beneath the label.
 * @csspart error - The host error beneath the control.
 */
export declare class OcelleFormTextarea extends FormControl {
    static properties: PropertyDeclarations;
    static get observedAttributes(): string[];
    static styles: CSSResultGroup;
    /**
     * Whether the answer can be focused, selected and submitted but cannot be edited (attribute `readonly`).
     *
     * @default false
     */
    readOnly: boolean;
    constructor();
    get value(): string;
    set value(value: string);
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    protected initialValue(): string;
    protected restoreValue(state: unknown): void;
    protected control(): HTMLTextAreaElement;
    protected syncFormValue(): void;
    protected syncValidity(): void;
    protected dispatchChange(): void;
    protected renderControl(): TemplateResult;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-form-textarea": OcelleFormTextarea;
    }
}
