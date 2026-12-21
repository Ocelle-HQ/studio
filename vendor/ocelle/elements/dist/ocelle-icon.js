// `ocelle-icon` (005 FR-011 to FR-016, FR-034; research.md R-04, R-13; data-model.md § `ocelle-icon`): one icon of the
// set drawn inline in its shadow root, sized by the `--ocelle-icon-size` token, painted in `currentColor`, hidden from
// the accessibility tree unless a `label` or a host `aria-label` names it. An unknown, empty or missing name draws
// nothing and keeps the box. The four inline-direction icons carry the class `mirror` and are mirrored under
// right-to-left text (R-08). The drawing itself is src/icon-svg.ts's (specs/010-feedback-forms research.md R-07),
// shared with `ocelle-form-select`'s indicator. Importing this module defines `ocelle-icon` and no other element.
import { LitElement, css, nothing } from "lit";
import { define } from "./define.js";
import { iconSvg } from "./icon-svg.js";
import { iconOf } from "./icons.js";
import { accessibleName, expose } from "./naming.js";
/**
 * An icon of the set, inline SVG in `currentColor` at the `--ocelle-icon-size` token, decorative unless labelled.
 *
 * @tagname ocelle-icon
 */
export class OcelleIcon extends LitElement {
    static properties = {
        name: { type: String, reflect: true },
        // Stryker disable next-line ObjectLiteral: equivalent, {} gives Lit's default options, which are type String's (attribute "label", the default converter, not reflected)
        label: { type: String },
    };
    /** `aria-label` is observed, not a property: a host `aria-label` names the icon (FR-034), so its change updates the element. */
    static get observedAttributes() {
        return [...super.observedAttributes, "aria-label"];
    }
    static styles = css `
    :host {
      display: inline-block;
      inline-size: var(--ocelle-icon-size);
      block-size: var(--ocelle-icon-size);
      vertical-align: middle;
      flex: none;
    }

    :host([hidden]) {
      display: none;
    }

    svg {
      display: block;
      inline-size: 100%;
      block-size: 100%;
    }

    :host(:dir(rtl)) .mirror {
      scale: -1 1;
    }
  `;
    #internals = this.attachInternals();
    attributeChangedCallback(name, old, value) {
        super.attributeChangedCallback(name, old, value);
        this.requestUpdate();
    }
    updated() {
        expose(this.#internals, accessibleName(this.label, this.getAttribute("aria-label")), iconOf(this.name) !== undefined);
    }
    render() {
        const icon = iconOf(this.name);
        if (icon === undefined)
            return nothing;
        return iconSvg(icon);
    }
}
define("ocelle-icon", OcelleIcon);
//# sourceMappingURL=ocelle-icon.js.map