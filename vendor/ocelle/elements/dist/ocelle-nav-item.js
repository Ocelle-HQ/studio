import { LitElement, css, html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { linkHref } from "./control.js";
import { define } from "./define.js";
import "./ocelle-tooltip.js";
const shellPresentation = new WeakMap();
/** @internal Sets the shell's temporary compact and chrome presentation together. */
export function setNavItemPresentation(item, compact, chrome) {
    shellPresentation.set(item, { compact, chrome });
    item.requestUpdate();
}
/** @internal Sets the shell's temporary compact presentation independently. */
export function setNavItemCompact(item, compact) {
    setNavItemPresentation(item, compact, shellPresentation.get(item)?.chrome ?? false);
}
/**
 * A vertical destination link. Compact mode keeps the accessible label and provides a visual label bubble.
 *
 * @tagname ocelle-nav-item
 * @slot icon - A decorative destination icon.
 * @csspart link - The native link, when a destination is supplied.
 * @csspart label - The visible label, hidden while the link is compact.
 * @csspart bubble - The compact label bubble.
 */
export class OcelleNavItem extends LitElement {
    static properties = {
        href: {},
        label: {},
        current: {},
        compact: { type: Boolean },
    };
    static styles = css `
    :host {
      display: block;
      min-inline-size: 0;
    }

    :host([hidden]),
    [part="label"][hidden] {
      display: none;
    }

    .destination {
      display: flex;
      align-items: center;
      gap: var(--ocelle-space-2);
      box-sizing: border-box;
      min-block-size: var(--ocelle-size-rail-item);
      padding-block: var(--ocelle-space-1);
      padding-inline: var(--ocelle-space-2);
      border-inline-start: var(--ocelle-focus-width) solid transparent;
      border-radius: var(--ocelle-radius-2);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-sm);
      line-height: var(--ocelle-line-height-normal);
      overflow-wrap: anywhere;
    }

    .compact {
      justify-content: center;
      inline-size: var(--ocelle-size-rail-item);
      max-inline-size: 100%;
      padding-inline: var(--ocelle-space-1);
    }

    .icon {
      display: inline-flex;
      flex: none;
    }

    slot[name="icon"]::slotted(*) {
      inline-size: var(--ocelle-icon-size);
      block-size: var(--ocelle-icon-size);
      color: inherit;
    }

    [part="link"] {
      text-decoration: none;
    }

    [part="link"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media not (forced-colors: active) {
      [part="link"] {
        color: var(--ocelle-color-link);
      }

      [part="link"]:hover {
        background: var(--ocelle-color-hover-bg);
      }

      [part="link"][aria-current] {
        border-inline-start-color: var(--ocelle-color-current);
        background: var(--ocelle-color-accent-low);
      }
    }

    @media not (forced-colors: active) {
      [part="link"].on-chrome {
        color: var(--ocelle-color-chrome-ink);
      }

      [part="link"].on-chrome:hover,
      [part="link"].on-chrome[aria-current] {
        background: var(--ocelle-color-chrome-hover);
      }
    }

    @media (forced-colors: active) {
      [part="link"][aria-current] {
        border-inline-start-color: Highlight;
        font-weight: var(--ocelle-font-weight-strong);
      }

      [part="link"]:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
    constructor() {
        super();
        this.label = "";
        this.compact = false;
    }
    render() {
        const href = linkHref(this.href, this.baseURI);
        const presentation = shellPresentation.get(this);
        const compact = href !== undefined && (presentation?.compact ?? this.compact);
        const current = this.current === "page" || this.current === "true" ? this.current : nothing;
        const contents = html `
      <span class="icon" aria-hidden="true"><slot name="icon"></slot></span>
      <span part="label" ?hidden=${compact}>${this.label}</span>
    `;
        if (href === undefined)
            return html `<span class="destination">${contents}</span>`;
        return html `
      <ocelle-tooltip placement="bottom" exportparts="bubble" .text=${this.label} .disabled=${!compact}>
        <a class=${classMap({ destination: true, compact, "on-chrome": presentation?.chrome ?? false })} part="link" href=${href}
          aria-label=${this.label || nothing} aria-current=${current}>${contents}</a>
      </ocelle-tooltip>
    `;
    }
}
define("ocelle-nav-item", OcelleNavItem);
//# sourceMappingURL=ocelle-nav-item.js.map