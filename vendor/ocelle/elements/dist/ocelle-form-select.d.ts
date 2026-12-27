import type { CSSResultGroup, PropertyValues, TemplateResult } from "lit";
import { FormControl } from "./form-control.ts";
/**
 * A labelled native select for closed choices, with an optional description and a host-set error, whose options are its
 * light-DOM `<option>` and `<optgroup>` children, and that takes part in its form like a native select: its value is
 * submitted under `name`, validated by the browser's own constraints, restored on reset and on history restore, and
 * disabled by a disabled fieldset.
 *
 * @tagname ocelle-form-select
 * @fires {CustomEvent<{ value: string }>} ocelle-form-select-change - A committed change of the choice by the user, with the value; never for a change by script, reset, restore or a change of the options.
 * @csspart label - The visible label, above the select.
 * @csspart control - The native select.
 * @csspart description - The description, under the label.
 * @csspart error - The error, under the select.
 */
export declare class OcelleFormSelect extends FormControl {
    #private;
    static styles: CSSResultGroup;
    constructor();
    /**
     * The current choice: the value of the option the user chose, or that a script, a reset or a restore selected; a
     * value no option has selects nothing and reads `""`. Not reflected; a host `value` attribute is ignored.
     *
     * @default ""
     */
    get value(): string;
    set value(value: string);
    /** What the option observer watches: the host's light-DOM subtree, its text and the options' mirrored attributes. */
    protected optionObservation(): MutationObserverInit;
    /** The light DOM changed: the options are mirrored again, unless only the host's own attributes changed. */
    protected optionsChanged(records: readonly MutationRecord[]): void;
    /**
     * The native select's options made again from the light DOM, in order; the choice kept while an option has it, else
     * (once dirty) the first enabled option, else the default selection.
     */
    protected mirrorOptions(): void;
    /** The native select shows the choice: the current value once dirty, the default selection otherwise. */
    protected showChoice(): void;
    /** The value is what the native select shows, with no event; the form value follows it. */
    protected chosen(): void;
    /** The index of the first enabled option of `options`, or -1. */
    protected firstEnabled(options: readonly HTMLOptionElement[]): number;
    /** The default selection among `options`: the last option marked `selected`, else the first enabled option, else none (-1). */
    protected defaultIndex(options: readonly HTMLOptionElement[]): number;
    /**
     * The options a native select with the host's light-DOM children lists, in tree order: each `<option>` child and each
     * `<option>` of an `<optgroup>` child, the ones the native select mirrors.
     */
    protected listedOptions(): HTMLOptionElement[];
    protected onConnect(): void;
    /** Submit the light-DOM choice until the native select renders. An empty enabled option still supplies a value. */
    protected syncFormValue(): void;
    protected control(): HTMLSelectElement;
    /**
     * The default value, read from the light-DOM options as a native select reads its own, so that a form reset before
     * the first render (in the task of the insertion) has it without the native select (FR-024; O2-01).
     */
    protected initialValue(): string;
    protected dispatchChange(): void;
    /** The user chose: the value follows the select before the composed `input` event reaches the host. */
    protected onInput(): void;
    protected firstUpdated(): void;
    protected updated(changed: PropertyValues): void;
    protected renderControl(): TemplateResult;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-form-select": OcelleFormSelect;
    }
}
