import { LitElement, css, html, nothing } from "lit";
import { controlStyles, resolveIds } from "./control.js";
import { define } from "./define.js";
import { iconSvg } from "./icon-svg.js";
import { iconOf } from "./icons.js";
const hostContext = ["aria-label", "aria-labelledby", "aria-describedby", "aria-current"];
/**
 * A workflow step with one native selection action and descriptive kind, role and outcomes.
 *
 * @tagname ocelle-workflow-node
 * @attr {string} aria-label - Additional name context if no host naming references resolve.
 * @attr {string} aria-labelledby - Space-separated IDs in the host tree supplying additional name context.
 * @attr {string} aria-describedby - Space-separated IDs in the host tree supplying additional description.
 * @attr {string} aria-current - An optional current-step state on the action.
 * @slot status - Optional noninteractive status shown with the step details and included in the action's description.
 * @csspart control - The native selection button.
 * @fires {CustomEvent<{nodeId: string}>} ocelle-workflow-node-select - A noncancelable, bubbling and composed request from the node during native activation.
 */
export class OcelleWorkflowNode extends LitElement {
    static properties = {
        nodeId: { type: String, attribute: "node-id" },
        // Stryker disable next-line ObjectLiteral: equivalent, {} observes "label" with the same string conversion, change detection and no reflection in Lit
        label: { type: String },
        // Stryker disable next-line ObjectLiteral: equivalent, {} observes "kind" with the same string conversion, change detection and no reflection in Lit
        kind: { type: String },
        accountableRole: { type: String, attribute: "accountable-role" },
        outcomes: { attribute: false },
        selected: { type: Boolean, reflect: true },
        waiting: { type: Boolean, reflect: true },
        invalid: { type: Boolean, reflect: true },
        selectionTabIndex: { attribute: false },
        presentation: { type: String, reflect: true },
        typeLabel: { type: String, attribute: "type-label" },
        icon: {},
        iconTint: { type: String, attribute: "icon-tint" },
    };
    static get observedAttributes() {
        return [...super.observedAttributes, ...hostContext];
    }
    static styles = [
        css `
      :host {
        display: block;
        box-sizing: border-box;
        min-inline-size: 0;
        padding: var(--ocelle-space-4);
        border: var(--ocelle-border-width) solid var(--ocelle-color-rule);
        border-radius: var(--ocelle-radius-row);
        font-family: var(--ocelle-font-sans);
        font-size: var(--ocelle-font-size-sm);
        line-height: var(--ocelle-line-height-normal);
      }

      :host([presentation="compact"]) {
        position: relative;
        display: grid;
        padding: 0;
        border: 0;
      }

      :host([hidden]) {
        display: none;
      }

      .face {
        display: contents;
      }

      :host([presentation="compact"]) .face {
        display: grid;
        grid-template-columns: [face-inline-start] max-content [text-column] minmax(0, 1fr) [face-inline-end];
        grid-template-rows: [face-block-start] auto [title-row] auto [states-row] auto [face-block-end];
      }

      .control {
        box-sizing: border-box;
        inline-size: 100%;
        min-inline-size: var(--ocelle-target-min);
        min-block-size: var(--ocelle-target-min);
        padding: var(--ocelle-space-2) var(--ocelle-space-3);
        border: var(--ocelle-border-width) solid;
        border-radius: var(--ocelle-radius-2);
        font: inherit;
        font-weight: var(--ocelle-font-weight-strong);
        text-align: start;
        overflow-wrap: anywhere;
        cursor: pointer;
      }

      /* The button spans the face. The sibling type and states share its tracks without becoming label text. */
      :host([presentation="compact"]) .control {
        display: grid;
        grid-area: face-block-start / face-inline-start / face-block-end / face-inline-end;
        grid-template-columns: subgrid;
        grid-template-rows: subgrid;
        align-items: start;
        padding: var(--ocelle-space-3) var(--ocelle-space-4);
        border-radius: var(--ocelle-radius-row);
      }

      :host([presentation="compact"]) .control:focus-visible {
        outline-offset: var(--ocelle-focus-offset-inset);
      }

      :host([presentation="compact"]) #title {
        grid-area: title-row / text-column / states-row / face-inline-end;
        font-size: var(--ocelle-font-size-md);
      }

      .compact-type, .compact-states {
        z-index: 1;
        margin-inline-end: calc(var(--ocelle-space-4) + var(--ocelle-border-width));
        font-weight: var(--ocelle-font-weight-strong);
        overflow-wrap: anywhere;
        pointer-events: none;
      }

      .compact-type {
        grid-area: face-block-start / text-column / title-row / face-inline-end;
        align-self: end;
        margin-block-start: calc(var(--ocelle-space-3) + var(--ocelle-border-width));
        color: var(--ocelle-color-eyebrow);
        font-size: var(--ocelle-font-size-eyebrow);
        text-transform: uppercase;
      }

      .compact-states {
        grid-area: states-row / text-column / face-block-end / face-inline-end;
        margin-block-end: calc(var(--ocelle-space-3) + var(--ocelle-border-width));
      }

      .compact-states:empty {
        display: none;
      }

      .compact-icon {
        display: grid;
        grid-area: face-block-start / face-inline-start / face-block-end / text-column;
        margin-inline-end: var(--ocelle-space-3);
        place-items: center;
        inline-size: var(--ocelle-space-8);
        block-size: var(--ocelle-space-8);
        border-radius: var(--ocelle-radius-2);
      }

      .compact-icon svg {
        inline-size: var(--ocelle-icon-size);
        block-size: var(--ocelle-icon-size);
      }

      :host(:dir(rtl)) .compact-icon .mirror {
        scale: -1 1;
      }

      .compact-state {
        display: inline-block;
        margin-block-start: var(--ocelle-space-1);
        margin-inline-end: var(--ocelle-space-2);
        padding-inline: var(--ocelle-space-2);
        border-radius: var(--ocelle-radius-2);
        font-size: var(--ocelle-font-size-xs);
      }

      /* Keep the native description target rendered so the browser can resolve its slotted content live. */
      .compact-status-source {
        position: absolute;
        inset-block-start: 0;
        inset-inline-start: 0;
        inline-size: var(--ocelle-size-visually-hidden);
        block-size: var(--ocelle-size-visually-hidden);
        overflow: hidden;
        opacity: 0;
        pointer-events: none;
      }

      .details {
        margin-block-start: var(--ocelle-space-3);
        overflow-wrap: anywhere;
      }

      dl {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        gap: var(--ocelle-space-1) var(--ocelle-space-3);
        margin: 0;
      }

      dt, .outcome-label, .state {
        font-weight: var(--ocelle-font-weight-strong);
      }

      dd {
        margin: 0;
      }

      .outcome-label, .state {
        margin-block-start: var(--ocelle-space-2);
      }

      ul {
        margin-block: 0;
        padding-inline-start: var(--ocelle-space-5);
      }

      slot[name="status"]::slotted(:not([hidden]):not(:empty)) {
        display: block;
        margin-block-start: var(--ocelle-space-2);
        overflow-wrap: anywhere;
      }

      @media not (forced-colors: active) {
        :host, .control {
          background-color: var(--ocelle-color-sheet);
          color: var(--ocelle-color-ink);
        }

        .control {
          border-color: var(--ocelle-color-control-border);
        }

        .control:hover, .control[aria-pressed="true"] {
          border-color: var(--ocelle-color-accent-strong);
        }

        .control:hover {
          background-color: var(--ocelle-color-hover-bg);
        }

        .control[aria-pressed="true"] {
          background-color: var(--ocelle-color-accent-low);
        }

        :host([presentation="compact"]) .control:hover:not([aria-pressed="true"]) {
          border-color: var(--ocelle-color-hover-border);
        }

        .compact-icon {
          color: var(--ocelle-color-neutral);
          background-color: var(--ocelle-color-neutral-bg);
        }

        .compact-icon[data-tint="accent"] {
          color: var(--ocelle-color-ink);
          background-color: var(--ocelle-color-accent-low);
        }

        .compact-icon[data-tint="info"] {
          color: var(--ocelle-color-info);
          background-color: var(--ocelle-color-info-bg);
        }

        .compact-icon[data-tint="success"] {
          color: var(--ocelle-color-success);
          background-color: var(--ocelle-color-success-bg);
        }

        .compact-icon[data-tint="warning"], .compact-waiting {
          color: var(--ocelle-color-warning);
          background-color: var(--ocelle-color-warning-bg);
        }

        .compact-invalid {
          color: var(--ocelle-color-danger);
          background-color: var(--ocelle-color-danger-bg);
        }
      }

      @media (forced-colors: active) {
        :host {
          background-color: Canvas;
          color: CanvasText;
        }

        .control {
          background-color: ButtonFace;
        }

        :host([presentation="compact"]) .control {
          forced-color-adjust: none;
        }

        :host([presentation="compact"]) .control:hover:not([aria-pressed="true"]) {
          border-color: ButtonText;
        }

        :host([presentation="compact"]) .control[aria-pressed="true"] {
          border-color: Highlight;
        }

        :host([presentation="compact"]) .control:focus-visible {
          outline-color: CanvasText;
        }

        .compact-type {
          color: ButtonText;
        }

        .compact-icon, .compact-state {
          color: CanvasText;
          background-color: Canvas;
        }
      }
    `,
        controlStyles,
    ];
    constructor() {
        super();
        this.nodeId = "";
        this.label = "";
        this.kind = "";
        this.accountableRole = "";
        this.outcomes = [];
        this.selected = false;
        this.waiting = false;
        this.invalid = false;
        this.selectionTabIndex = 0;
        this.presentation = null;
        this.typeLabel = null;
        this.icon = null;
        this.iconTint = null;
    }
    connectedCallback() {
        super.connectedCallback();
        this.requestUpdate();
    }
    attributeChangedCallback(name, previous, value) {
        if (hostContext.includes(name))
            this.requestUpdate();
        else
            super.attributeChangedCallback(name, previous, value);
    }
    /** Forwards focus to the selection action after render. */
    focus(options) {
        this.shadowRoot?.querySelector("button")?.focus(options);
    }
    #requestSelection() {
        if (!this.nodeId)
            return;
        this.dispatchEvent(new CustomEvent("ocelle-workflow-node-select", {
            bubbles: true,
            composed: true,
            detail: { nodeId: this.nodeId },
        }));
    }
    render() {
        const compact = this.presentation === "compact";
        const suppliedType = this.typeLabel?.trim() ?? "";
        const kind = (this.kind || "").trim();
        const displayedType = compact ? suppliedType || kind : "";
        const artwork = compact ? iconOf(this.icon) : undefined;
        return html `
      <div class="face">
        <button class="control" part="control" type="button" tabindex=${this.selectionTabIndex === -1 ? -1 : 0} aria-pressed=${String(this.selected)} aria-current=${this.getAttribute("aria-current") ?? nothing} @click=${this.#requestSelection}>
          ${artwork ? html `<span class="compact-icon" data-tint=${this.iconTint}>${iconSvg(artwork)}</span>` : nothing}
          <span id="title">${this.label}</span>
        </button>
        ${displayedType ? html `<span class="compact-type" aria-hidden="true">${displayedType}</span>` : nothing}
        ${compact ? html `
          <span class="compact-states" aria-hidden="true">${this.waiting
            ? html `<span class="compact-state compact-waiting">Waiting</span> ` : nothing}${this.invalid
            ? html `<span class="compact-state compact-invalid">Invalid</span>` : nothing}</span>
        ` : nothing}
      </div>
      <span id="name-context" hidden>${this.getAttribute("aria-label")?.trim()}</span>
      <div id="details" class="details" ?hidden=${compact}>
        <dl><dt>Kind</dt><dd>${this.kind}</dd><dt>Role</dt><dd>${this.accountableRole}</dd></dl>
        ${this.outcomes.length === 0 ? nothing : html `
          <div class="outcome-label">Outcomes</div>
          <ul>${this.outcomes.map((outcome) => html `<li>${outcome}</li>`)}</ul>
        `}
        ${this.selected ? html `<div class="state">Selected</div>` : nothing}
        ${this.waiting ? html `<div class="state">Waiting</div>` : nothing}
        ${this.invalid ? html `<div class="state">Invalid</div>` : nothing}
        ${compact ? nothing : html `<slot name="status"></slot>`}
      </div>
      ${compact ? html `
        <span id="compact-description" hidden>
          Kind ${kind} ${suppliedType === kind ? nothing : suppliedType}
          Role ${this.accountableRole}
          ${this.outcomes.length > 0 ? html `Outcomes ${this.outcomes.join(" ")}` : nothing}
          ${this.selected ? "Selected" : nothing} ${this.waiting ? "Waiting" : nothing} ${this.invalid ? "Invalid" : nothing}
        </span>
        <div id="compact-status" class="compact-status-source"><slot name="status"></slot></div>
      ` : nothing}
    `;
    }
    updated() {
        const compact = this.presentation === "compact";
        const naming = resolveIds(this, this.getAttribute("aria-labelledby") ?? undefined);
        if (naming.length === 0)
            naming.push(...this.renderRoot.querySelectorAll("#name-context:not(:empty)"));
        for (const action of this.renderRoot.querySelectorAll("button")) {
            action.ariaLabelledByElements = [...this.renderRoot.querySelectorAll("#title"), ...naming];
            action.ariaDescribedByElements = [
                ...this.renderRoot.querySelectorAll(compact ? "#compact-description, #compact-status" : "#details"),
                ...resolveIds(this, this.getAttribute("aria-describedby") ?? undefined),
            ];
        }
    }
}
define("ocelle-workflow-node", OcelleWorkflowNode);
//# sourceMappingURL=ocelle-workflow-node.js.map