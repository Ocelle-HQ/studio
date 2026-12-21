import type { PropertyDeclarations, TemplateResult } from "lit";
import { FormControl } from "./form-control.ts";
/** The input's types. */
export type FormInputType = "text" | "email" | "url" | "tel" | "search" | "password" | "number";
/**
 * A labelled text field with an optional description and a host-set error, that takes part in its form like a native
 * input: its value is submitted under `name`, validated by the browser's own constraints, restored on reset and on
 * history restore, and disabled by a disabled fieldset.
 *
 * @tagname ocelle-form-input
 * @attribute {string} [value=""] - The default value, restored on reset; it sets the current value while the user has not edited it and no script has set `value` since the last reset. The `value` property is the current value.
 * @fires {CustomEvent<{ value: string }>} ocelle-form-input-change - A committed change of the value by the user (the field left after a change, or Enter), with the value; never for a change by script, reset or restore.
 * @csspart label - The visible label, above the field.
 * @csspart control - The native field.
 * @csspart description - The description, under the label.
 * @csspart error - The error, under the field.
 */
export declare class OcelleFormInput extends FormControl {
    static properties: PropertyDeclarations;
    /** The `value` attribute is observed by hand: it is the default value, with no property of its own (FR-021). */
    static get observedAttributes(): string[];
    /**
     * The placeholder, shown while the value is empty. Reflected.
     *
     * @default undefined
     */
    placeholder: string | undefined;
    /**
     * The autofill hint, passed to the field. Reflected.
     *
     * @default undefined
     */
    autocomplete: string | undefined;
    /**
     * The virtual keyboard hint (attribute `inputmode`), passed to the field. Reflected. Its TypeScript type is the
     * `string` of `HTMLElement.inputMode`, which it overrides; absent, it reads `undefined`.
     *
     * @type {string | undefined}
     * @default undefined
     */
    inputMode: string;
    /**
     * The pattern the value must match, as the native constraint. Reflected.
     *
     * @default undefined
     */
    pattern: string | undefined;
    /**
     * The minimum of a `number` field, as the native constraint. Reflected.
     *
     * @default undefined
     */
    min: string | undefined;
    /**
     * The maximum of a `number` field, as the native constraint. Reflected.
     *
     * @default undefined
     */
    max: string | undefined;
    /**
     * The step of a `number` field, as the native constraint and for ArrowUp and ArrowDown. Reflected.
     *
     * @default undefined
     */
    step: string | undefined;
    /**
     * The minimum length of the value (attribute `minlength`), as the native constraint; absent, no limit. Reflected.
     *
     * @default undefined
     */
    minLength: number | undefined;
    /**
     * The maximum length of the value (attribute `maxlength`), as the native constraint; absent, no limit. Reflected.
     *
     * @default undefined
     */
    maxLength: number | undefined;
    /**
     * Whether the value can be focused and submitted but not edited (attribute `readonly`). Reflected.
     *
     * @default false
     */
    readOnly: boolean;
    constructor();
    /**
     * The field's type: `text`, `email`, `url`, `tel`, `search`, `password` or `number`; any other value behaves as `text`
     * and the property reads `"text"`, while the attribute keeps the value as written. Reflected.
     *
     * @default "text"
     */
    get type(): "text" | "email" | "url" | "tel" | "search" | "password" | "number";
    set type(value: "text" | "email" | "url" | "tel" | "search" | "password" | "number");
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    protected control(): HTMLInputElement;
    protected initialValue(): string;
    protected dispatchChange(): void;
    /** The user typed: the value follows the field before the composed `input` event reaches the host. */
    protected onInput(): void;
    /** The field's own `change` (not composed): a committed change. */
    protected onChange(): void;
    /** Enter (not composing): no native `change`, a committed change, then implicit submission (FR-030). */
    protected onKeydown(event: KeyboardEvent): void;
    /**
     * HTML's implicit submission for the form: a click of its default button (its first submit button), or without one,
     * `requestSubmit()` when the form holds exactly one field that blocks implicit submission.
     */
    protected implicitSubmit(): void;
    /** The fields of `form` that block implicit submission. */
    protected blockingFields(form: HTMLFormElement): number;
    protected renderControl(): TemplateResult;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-form-input": OcelleFormInput;
    }
}
