import { css, html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { live } from "lit/directives/live.js";
import { define } from "./define.js";
import { FormControl } from "./form-control.js";
/** The value and script-visible form data use the native textarea's LF line endings. */
function normalize(value) {
    return value.replace(/\r\n?/g, "\n");
}
const requiredField = document.createElement("textarea");
requiredField.required = true;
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
export class OcelleFormTextarea extends FormControl {
    // These form-critical properties reflect during requestUpdate(), before the next browser render.
    static properties = {
        name: { type: String, useDefault: true },
        required: { type: Boolean },
        disabled: { type: Boolean },
        readOnly: { type: Boolean, attribute: "readonly" },
    };
    static get observedAttributes() {
        return [...super.observedAttributes, "value"];
    }
    static styles = [
        FormControl.styles,
        css `
      [part="control"] {
        resize: vertical;
        overflow-wrap: anywhere;
      }

      [part="control"]:read-only:not(:disabled) {
        border-style: dashed;
      }

      @media (forced-colors: active) {
        [part="control"]:disabled {
          border-color: GrayText;
        }
      }
    `,
    ];
    constructor() {
        super();
        this.readOnly = false;
        this.addEventListener("invalid", () => {
            // Interactive validation may need the focus anchor in the connection task, before Lit renders.
            if (!this.hasUpdated)
                this.performUpdate();
        });
    }
    /** @internal Synchronizes form-critical reflection before scheduling the Lit update. */
    requestUpdate(property, old, options, useNewValue, newValue) {
        super.requestUpdate(property, old, options, useNewValue, newValue);
        if (property === "name" && this.name !== (this.getAttribute("name") ?? "")) {
            this.setAttribute("name", this.name);
        }
        if (property === "required" || property === "disabled" || property === "readOnly") {
            this.toggleAttribute(property, this[property]);
            this.syncValidity();
        }
    }
    get value() {
        return super.value;
    }
    set value(value) {
        super.value = normalize(value);
    }
    attributeChangedCallback(name, old, value) {
        super.attributeChangedCallback(name, old, value);
        switch (name) {
            case "value":
                this.defaultChanged();
                break;
        }
    }
    /** @internal A disabled fieldset immediately changes constraint participation. */
    formDisabledCallback(disabled) {
        super.formDisabledCallback(disabled);
        this.syncValidity();
    }
    initialValue() {
        return normalize(this.getAttribute("value") ?? "");
    }
    restoreValue(state) {
        super.restoreValue(normalize(String(state)));
    }
    control() {
        // The template supplies this control before it can dispatch input.
        return this.shadowRoot?.getElementById("control");
    }
    syncFormValue() {
        super.syncFormValue();
        this.syncValidity();
    }
    syncValidity() {
        if (this.required && !this.readOnly && !this.effectivelyDisabled() && this.current === "") {
            const anchor = this.shadowRoot?.querySelector("#control") ?? undefined;
            this.internals.setValidity({ valueMissing: true }, requiredField.validationMessage, anchor);
        }
        else {
            this.internals.setValidity({});
        }
    }
    dispatchChange() {
        this.dispatchEvent(new CustomEvent("ocelle-form-textarea-change", { detail: { value: this.value }, bubbles: true, composed: true }));
    }
    renderControl() {
        return html `<textarea
      part="control"
      id="control"
      class=${classMap({ invalid: this.errorText() !== "" })}
      .value=${live(this.current)}
      ?readonly=${this.readOnly}
      ?required=${this.required}
      ?disabled=${this.effectivelyDisabled()}
      aria-labelledby="name"
      aria-describedby="description host-description error"
      aria-invalid=${this.invalidForAT() ? "true" : nothing}
      aria-required=${this.requiredForAT() ? "true" : nothing}
      aria-disabled=${this.disabledForAT() ? "true" : nothing}
      @input=${() => {
            this.edited(this.control().value);
        }}
      @change=${() => {
            this.commit();
        }}
    ></textarea>`;
    }
}
define("ocelle-form-textarea", OcelleFormTextarea);
//# sourceMappingURL=ocelle-form-textarea.js.map