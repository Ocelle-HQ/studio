import { LitElement } from "lit";
import type { CSSResultGroup, PropertyDeclarations, PropertyValues, TemplateResult } from "lit";
import { Announcer } from "./live.ts";
import type { Reading } from "./live.ts";
/**
 * A form-associated control: its native control, label, description and error in one open shadow root, its value,
 * validity, reset, restore and disabled state through `ElementInternals`.
 */
export declare abstract class FormControl extends LitElement {
    #private;
    static properties: PropertyDeclarations;
    /** The host ARIA attributes and `hidden` are observed, not properties (FR-022, FR-027, FR-034). */
    static get observedAttributes(): string[];
    static styles: CSSResultGroup;
    /**
     * The name the value is submitted under; without one the value is not in the form data. Reflected.
     *
     * @default ""
     */
    name: string;
    /**
     * The visible label, drawn above the control; it names the control after any external `<label>`. Reflected.
     *
     * @default ""
     */
    label: string;
    /** The description, drawn under the label and the control's accessible description. Reflected.
     *
     * @default ""
     */
    description: string;
    /**
     * The error the host sets: shown under the control, it marks the control invalid for assistive technology, is added
     * to its description and is announced politely once each time it changes to a new text; it does not block
     * submission. Whitespace is collapsed and trimmed. Reflected.
     *
     * @default ""
     */
    error: string;
    /**
     * Whether a value is required, as the native constraint. Reflected.
     *
     * @default false
     */
    required: boolean;
    /**
     * Whether the control is disabled: not focusable, not editable and not in the form data. Reflected.
     *
     * @default false
     */
    disabled: boolean;
    /** The element's internals: the form value, the validity, the form, the labels and the disabled state of a fieldset. */
    protected readonly internals: ElementInternals;
    /** The error announcer: the live region after the parts and its steps. */
    protected readonly announcer: Announcer;
    /** The current value. */
    protected current: string;
    /** The value the last change event carried, or that a connection, reset, restore or script set without one. */
    protected lastCommitted: string;
    /** Whether the user edited the value, or a script set it, since the last reset. */
    protected dirty: boolean;
    /** Whether a disabled fieldset disables the control. */
    protected formDisabled: boolean;
    /** Set on disconnect, cleared in a later task: a connection while it is set is a move. */
    protected moving: boolean;
    /** Whether the element was constructed by the registration of its definition (first load). */
    protected readonly upgraded: boolean;
    constructor();
    /**
     * The current value: what the user typed or chose, or what a script, a reset or a restore set. Not reflected.
     *
     * @default ""
     */
    get value(): string;
    set value(value: string);
    /** The form the control belongs to, or null, as a native control's. */
    get form(): HTMLFormElement | null;
    /** The `<label>` elements associated with the control, as a native control's. */
    get labels(): NodeList;
    /** The control's validity, the native control's constraint validation. */
    get validity(): ValidityState;
    /** The browser's validation message for the native control, or empty when it is valid. */
    get validationMessage(): string;
    /** Whether the control takes part in constraint validation. */
    get willValidate(): boolean;
    /** Whether the control satisfies its constraints; when not, it fires `invalid` at the host. */
    checkValidity(): boolean;
    /** As `checkValidity()`, and when invalid the browser focuses the native control and shows its message. */
    reportValidity(): boolean;
    /** Focuses the native control; the host is not a tab stop of its own. */
    focus(options?: FocusOptions): void;
    /** The native control (the subclass renders it as `part="control"`): an `<input>`, `<select>` or `<textarea>`. */
    protected abstract control(): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    /** The control's default value, restored on reset (not `defaultValue`, which the element does not expose). */
    protected abstract initialValue(): string;
    /** The native control, rendered with the shared attributes the subclass passes on. */
    protected abstract renderControl(): TemplateResult;
    /** Dispatches the element's change event with the current value. */
    protected abstract dispatchChange(): void;
    /** The announcer of this control. */
    protected createAnnouncer(read: () => Reading): Announcer;
    /** What the control announces: its error as written (the announcer normalises it), politely. */
    protected reading(): Reading;
    /** The error, whitespace collapsed and trimmed. */
    protected errorText(): string;
    /** The value as the form submits and restores it. */
    protected syncFormValue(): void;
    /** The validity: the native control's flags and message, anchored on it (FR-023). */
    protected syncValidity(): void;
    /**
     * The control's name (FR-022): a host `aria-label` that is not blank, else the text of each external label, then
     * `label`, joined by one space; whitespace collapsed and trimmed, so a missing part adds nothing.
     */
    protected computedName(): string;
    /** The `hidden` span that holds the control's name for its `aria-labelledby`. */
    protected nameHolder(name: string): unknown;
    /**
     * Observes the text of the external labels, so a changed label renames the control without a focus. A label observed
     * once stays observed: a change of one no longer associated only renders the same name again.
     */
    protected observeLabels(): void;
    /** Whether the control is invalid for assistive technology: an error, or a host `aria-invalid="true"`. */
    protected invalidForAT(): boolean;
    /** Whether the control has `aria-required="true"`: a host `aria-required="true"` (only `required` sets the constraint). */
    protected requiredForAT(): boolean;
    /** Whether the control has `aria-disabled="true"`: a host `aria-disabled="true"`, the control staying focusable. */
    protected disabledForAT(): boolean;
    /** Whether the control is disabled, by `disabled` or by a disabled fieldset. */
    protected effectivelyDisabled(): boolean;
    /** Whether the value changed since the last change event. */
    protected uncommitted(): boolean;
    /** A committed change: the change event, when the value changed since the last one. */
    protected commit(): void;
    /** The user edited the value: the form value and the validity follow it. */
    protected edited(value: string): void;
    /** A form reset: the default value, not dirty, with no event. */
    protected resetValue(): void;
    /** A history restore: the restored value, with no event. */
    protected restoreValue(state: unknown): void;
    /** The default value changed: it becomes the current value while the value is not dirty. */
    protected defaultChanged(): void;
    /** The first-load query: constructed by the registration, or connected while the document is loading (R-02). */
    protected isFirstLoad(): boolean;
    /** The move query: connected while the move flag is set. */
    protected isMove(): boolean;
    /** On disconnect: the move flag set. */
    protected startMove(): void;
    /** In the task after a disconnect: the move flag cleared, and a control still removed cancels. */
    protected endMove(): void;
    connectedCallback(): void;
    disconnectedCallback(): void;
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    /** A connection: a move, the first load, or an insertion after parsing, which announces the error. */
    protected onConnect(): void;
    /** `hidden` set or removed: a cancel, or a reveal announced as an insertion. */
    protected onHidden(hidden: boolean): void;
    /** An `error` change: cleared, it resets the baseline; to a new text while shown, it is announced. */
    protected onError(): void;
    /** The error cleared: any pending announcement cancelled and the baseline empty. */
    protected clearError(): void;
    protected updated(changed: PropertyValues): void;
    protected render(): unknown;
}
