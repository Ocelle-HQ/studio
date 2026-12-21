import { LitElement, css, html, nothing } from "lit";
import { define } from "./define.js";
import { accessibleName } from "./naming.js";
import { SlotState } from "./slot-state.js";
import "./ocelle-brand-mark.js";
import "./ocelle-icon.js";
/**
 * The application's brand, product name, host actions and optional navigation menu trigger.
 *
 * @tagname ocelle-top-bar
 * @slot brand-accessory - Optional content shown beside the product name.
 * @slot actions - Host-owned controls, shown after the product name.
 * @csspart bar - The chrome container.
 * @csspart brand - The decorative rosette and product name.
 * @csspart actions - The host actions region, hidden while empty.
 * @csspart menu-button - The native menu trigger.
 * @fires {CustomEvent<{ expanded: boolean }>} ocelle-top-bar-menu-request - Requests the next menu state. Bubbles
 * and is composed. The host applies the resulting state with `menuExpanded`.
 */
export class OcelleTopBar extends LitElement {
    static properties = {
        productName: { type: String, attribute: "product-name" },
        showMenu: { type: Boolean, attribute: "show-menu" },
        menuLabel: { type: String, attribute: "menu-label" },
        menuExpanded: { type: Boolean, attribute: "menu-expanded" },
    };
    static styles = css `
    :host {
      display: block;
    }

    :host([hidden]),
    [part="actions"][hidden],
    .brand-accessory[hidden] {
      display: none;
    }

    [part="bar"] {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: "menu brand actions";
      align-items: center;
      box-sizing: border-box;
      min-block-size: var(--ocelle-shell-topbar-height);
      padding-inline: var(--ocelle-space-3);
      font-family: var(--ocelle-font-sans);
      line-height: var(--ocelle-line-height-normal);
    }

    [part="brand"] {
      grid-area: brand;
      display: flex;
      align-items: center;
      gap: var(--ocelle-space-2);
      min-inline-size: 0;
      font-size: var(--ocelle-font-size-md);
      font-weight: var(--ocelle-font-weight-strong);
    }

    .product {
      min-inline-size: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .brand-accessory {
      flex: none;
    }

    [part="actions"] {
      grid-area: actions;
      display: flex;
      flex-wrap: wrap;
      justify-content: end;
      align-items: center;
      gap: var(--ocelle-space-2);
      margin-inline-start: var(--ocelle-space-2);
    }

    [part="menu-button"] {
      grid-area: menu;
      display: inline-grid;
      place-items: center;
      box-sizing: border-box;
      min-inline-size: var(--ocelle-target-min);
      min-block-size: var(--ocelle-target-min);
      margin-inline-end: var(--ocelle-space-2);
      padding: 0;
      border: var(--ocelle-border-width) solid transparent;
      border-radius: var(--ocelle-radius-2);
      background: transparent;
      color: inherit;
      cursor: pointer;
    }

    [part="menu-button"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media not (forced-colors: active) {
      [part="bar"] {
        background: var(--ocelle-color-chrome);
        color: var(--ocelle-color-chrome-ink);
      }

      [part="menu-button"]:hover {
        background: var(--ocelle-color-chrome-hover);
      }
    }

    @media (forced-colors: active) {
      [part="menu-button"] {
        border-color: ButtonText;
        color: ButtonText;
      }

      [part="menu-button"]:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
    #slots = new SlotState(this);
    constructor() {
        super();
        this.productName = "";
        this.showMenu = false;
        this.menuLabel = "Open navigation";
        this.menuExpanded = false;
    }
    render() {
        return html `
      <div part="bar">
        ${this.showMenu ? html `
          <button part="menu-button" type="button" aria-label=${accessibleName(this.menuLabel, null) ?? "Open navigation"}
            aria-expanded=${String(this.menuExpanded)} @click=${this.#requestMenu}>
            <ocelle-icon name="menu"></ocelle-icon>
          </button>
        ` : nothing}
        <div part="brand">
          <ocelle-brand-mark ground="chrome"></ocelle-brand-mark>
          <span class="product">${this.productName}</span>
          <span class="brand-accessory" ?hidden=${this.#slots.empty("brand-accessory")}><slot name="brand-accessory"></slot></span>
        </div>
        <div part="actions" ?hidden=${this.#slots.empty("actions")}><slot name="actions"></slot></div>
      </div>
    `;
    }
    #requestMenu() {
        this.dispatchEvent(new CustomEvent("ocelle-top-bar-menu-request", {
            detail: { expanded: !this.menuExpanded },
            bubbles: true,
            composed: true,
        }));
    }
}
define("ocelle-top-bar", OcelleTopBar);
//# sourceMappingURL=ocelle-top-bar.js.map