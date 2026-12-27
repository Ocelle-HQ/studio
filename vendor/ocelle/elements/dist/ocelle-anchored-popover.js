import { LitElement, css, html } from "lit";
import { choosePopoverRegion, positionPopover } from "./anchored-popover-placement.js";
import { define } from "./define.js";
function pixels(value) {
    return Number.parseFloat(value) || 0;
}
function viewportBounds(view, gutter) {
    const { clientWidth, clientHeight } = view.document.documentElement;
    const visible = view.visualViewport;
    const offsetLeft = visible?.offsetLeft ?? 0;
    const offsetTop = visible?.offsetTop ?? 0;
    const width = visible?.width ?? clientWidth;
    const height = visible?.height ?? clientHeight;
    return {
        left: Math.max(0, offsetLeft) + gutter,
        top: Math.max(0, offsetTop) + gutter,
        right: Math.min(clientWidth, offsetLeft + width) - gutter,
        bottom: Math.min(clientHeight, offsetTop + height) - gutter,
    };
}
function flatParent(element) {
    if (element.assignedSlot !== null)
        return element.assignedSlot;
    const parent = element.parentNode;
    return parent instanceof ShadowRoot ? parent.host : element.parentElement;
}
function includes(ancestor, child) {
    for (let element = child; element !== null; element = flatParent(element)) {
        if (element === ancestor)
            return true;
    }
    return false;
}
function ownsCloseRequest(element) {
    if (!(element instanceof HTMLElement))
        return false;
    if (element instanceof HTMLDialogElement && element.open) {
        const behavior = element.getAttribute("closedby");
        return element.matches(":modal") || behavior === "closerequest" || behavior === "any";
    }
    return element.matches(":popover-open") && element.popover !== "manual";
}
/**
 * A compact, nonmodal surface opened by a named native button.
 *
 * @tagname ocelle-anchored-popover
 * @slot - The native controls presented in the popover.
 * @slot trigger - Decorative icon or initials for the named trigger.
 * @csspart trigger - The native trigger button.
 * @csspart surface - The nonmodal popover surface.
 */
export class OcelleAnchoredPopover extends LitElement {
    static properties = {
        label: { converter: (value) => value ?? "" },
        placement: {},
    };
    static styles = css `
    :host {
      display: inline-block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="trigger"] {
      display: inline-grid;
      place-items: center;
      box-sizing: border-box;
      min-inline-size: var(--ocelle-target-min);
      min-block-size: var(--ocelle-target-min);
      padding: var(--ocelle-space-1);
      border: var(--ocelle-border-width) solid var(--ocelle-color-chrome-muted);
      border-radius: var(--ocelle-radius-2);
      background-color: var(--ocelle-color-chrome);
      color: var(--ocelle-color-chrome-ink);
      font: inherit;
    }

    [part="trigger"]:enabled:hover {
      background-color: var(--ocelle-color-chrome-hover);
    }

    [part="trigger"]:enabled:active {
      border-color: var(--ocelle-color-chrome-ink);
      background-color: var(--ocelle-color-chrome-active);
    }

    [part="trigger"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset);
    }

    [part="surface"] {
      display: none;
      box-sizing: border-box;
      position: fixed;
      inset: auto;
      margin: 0;
      width: max-content;
      max-inline-size: calc(100% - 2 * var(--ocelle-gutter));
      max-block-size: calc(100% - 2 * var(--ocelle-gutter));
      scroll-margin-top: var(--ocelle-gutter);
      scroll-margin-right: var(--ocelle-space-2);
      padding: var(--ocelle-space-2);
      border: var(--ocelle-border-width) solid var(--ocelle-color-control-border);
      border-radius: var(--ocelle-radius-2);
      overflow: auto;
      overscroll-behavior: contain;
      scrollbar-gutter: stable;
      background-color: var(--ocelle-color-sheet);
      color: var(--ocelle-color-ink);
    }

    [part="surface"]:popover-open {
      display: block;
    }

    ::slotted(:focus-visible) {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset);
    }

    @media (forced-colors: active) {
      [part="trigger"],
      [part="trigger"]:enabled:hover,
      [part="trigger"]:enabled:active {
        border-color: ButtonText;
        background-color: ButtonFace;
        color: ButtonText;
      }

      [part="surface"] {
        border-color: CanvasText;
        background-color: Canvas;
        color: CanvasText;
      }

      [part="trigger"]:focus-visible,
      ::slotted(:focus-visible) {
        outline-color: CanvasText;
      }
    }
  `;
    #open;
    #geometry;
    constructor() {
        super();
        this.label = "";
        this.placement = "below";
    }
    /** Close the surface and return focus to the enabled trigger when focus is still inside. */
    close() {
        const surface = this.#surface;
        if (surface !== null)
            this.#hide(includes(surface, this.#active()));
    }
    #geometryFor(root) {
        if (this.#geometry !== undefined)
            return this.#geometry;
        const sheet = new CSSStyleSheet();
        sheet.replaceSync('[part="surface"] {}');
        this.#geometry = sheet.cssRules.item(0).style;
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        return this.#geometry;
    }
    render() {
        const label = this.label.trim();
        return html `
      <button
        type="button"
        part="trigger"
        popovertarget="surface"
        aria-controls="surface"
        aria-expanded="false"
        aria-label=${label}
        ?disabled=${label === ""}
        @keydown=${this.#onKey}
      ><slot name="trigger" aria-hidden="true"></slot></button>
      <div id="surface" part="surface" popover="manual" @beforetoggle=${this.#onToggle} @keydown=${this.#onKey}><slot></slot></div>
    `;
    }
    /** @internal Release listeners and frame ownership when the host is detached. */
    disconnectedCallback() {
        this.#stop();
        super.disconnectedCallback();
    }
    get #trigger() {
        return this.shadowRoot?.querySelector("button") ?? null;
    }
    get #surface() {
        return this.shadowRoot?.querySelector("#surface") ?? null;
    }
    #active() {
        const root = this.getRootNode();
        let active = (root instanceof ShadowRoot ? root.activeElement : null) ?? this.ownerDocument.activeElement;
        while (active?.shadowRoot?.activeElement != null)
            active = active.shadowRoot.activeElement;
        return active;
    }
    #hide(restore) {
        const surface = this.#surface;
        if (surface === null || !surface.matches(":popover-open") || !surface.isConnected)
            return;
        surface.hidePopover();
        const trigger = this.#trigger;
        if (restore && trigger !== null && !trigger.disabled)
            trigger.focus({ preventScroll: true });
    }
    #onToggle(event) {
        if (event.newState !== "open") {
            this.#stop();
            return;
        }
        if (event.defaultPrevented)
            return;
        const { defaultView: view } = this.ownerDocument;
        const root = this.shadowRoot;
        if (view === null || root === null)
            return;
        // A canceled opening can leave tracking scheduled until the next frame.
        this.#releaseTracking();
        this.#trigger?.setAttribute("aria-expanded", "true");
        const open = { view, geometry: this.#geometryFor(root), listeners: new AbortController(), frame: 0, outsidePointer: undefined };
        this.#open = open;
        const options = { capture: true, signal: open.listeners.signal };
        this.ownerDocument.addEventListener("pointerdown", this.#onPointerDown, options);
        this.ownerDocument.addEventListener("pointerup", this.#onPointerUp, options);
        this.ownerDocument.addEventListener("pointercancel", this.#onPointerCancel, options);
        this.ownerDocument.addEventListener("focusin", this.#onFocus, options);
        open.frame = view.requestAnimationFrame(this.#follow);
    }
    #stop() {
        this.#releaseTracking();
        this.#trigger?.setAttribute("aria-expanded", "false");
    }
    #releaseTracking() {
        const open = this.#open;
        this.#open = undefined;
        if (open !== undefined) {
            open.listeners.abort();
            open.view.cancelAnimationFrame(open.frame);
            // Stryker disable next-line StringLiteral: equivalent. Both the empty value and the invalid generated declaration clear this CSSOM rule.
            open.geometry.cssText = "";
        }
    }
    #follow = () => {
        const open = this.#open;
        if (open === undefined)
            return;
        const surface = this.#surface;
        if (!surface?.matches(":popover-open")) {
            this.#stop();
            return;
        }
        const trigger = this.#trigger;
        if (trigger === null || trigger.disabled || trigger.getClientRects().length === 0 || !this.#place(open, trigger, surface)) {
            this.#hide(false);
            return;
        }
        this.#onFocus();
        delete open.tab;
        if (this.#open === open)
            open.frame = open.view.requestAnimationFrame(this.#follow);
    };
    #place(open, trigger, surface) {
        const triggerStyle = open.view.getComputedStyle(trigger);
        const surfaceStyle = open.view.getComputedStyle(surface);
        const gutter = pixels(surfaceStyle.scrollMarginTop);
        const gap = pixels(surfaceStyle.scrollMarginRight);
        const minimumWidth = pixels(triggerStyle.minInlineSize) + pixels(surfaceStyle.paddingLeft) + pixels(surfaceStyle.paddingRight)
            + pixels(surfaceStyle.borderLeftWidth) + pixels(surfaceStyle.borderRightWidth);
        const minimumHeight = pixels(triggerStyle.minBlockSize) + pixels(surfaceStyle.paddingTop) + pixels(surfaceStyle.paddingBottom)
            + pixels(surfaceStyle.borderTopWidth) + pixels(surfaceStyle.borderBottomWidth);
        const bounds = viewportBounds(open.view, gutter);
        const maxWidth = bounds.right - bounds.left;
        if (maxWidth < minimumWidth || bounds.bottom - bounds.top < minimumHeight)
            return false;
        // All sides share the viewport's inline cap, so the previous side cannot change which adjacent side fits.
        if (open.maxWidth !== maxWidth) {
            open.geometry.setProperty("max-width", `${String(maxWidth)}px`);
            open.maxWidth = maxWidth;
        }
        const anchor = trigger.getBoundingClientRect();
        const preferredWidth = surface.getBoundingClientRect().width;
        const options = { preferred: this.placement, rtl: triggerStyle.direction === "rtl", gap, minimumHeight, preferredWidth };
        const region = choosePopoverRegion(bounds, anchor, options);
        const maxHeight = region.bottom - region.top;
        if (open.maxHeight !== maxHeight) {
            open.geometry.setProperty("max-height", `${String(maxHeight)}px`);
            open.maxHeight = maxHeight;
        }
        const position = positionPopover(region, anchor, surface.getBoundingClientRect(), options.rtl);
        if (open.left !== position.left) {
            open.geometry.setProperty("left", `${String(position.left)}px`);
            open.left = position.left;
        }
        if (open.top !== position.top) {
            open.geometry.setProperty("top", `${String(position.top)}px`);
            open.top = position.top;
        }
        return true;
    }
    #onKey(event) {
        const open = this.#open;
        if (open === undefined || event.defaultPrevented || event.isComposing)
            return;
        const path = event.composedPath();
        const boundary = path.findIndex((target) => target === event.currentTarget);
        if (path.slice(0, boundary).some(ownsCloseRequest))
            return;
        if (event.key === "Tab") {
            open.tab = event;
            return;
        }
        if (event.key !== "Escape")
            return;
        const active = this.#active();
        if (active instanceof HTMLInputElement && active.type === "search" && !active.readOnly && !active.disabled && active.value !== "")
            return;
        event.preventDefault();
        event.stopPropagation();
        this.#hide(true);
    }
    #onFocus = () => {
        const tab = this.#open?.tab;
        if (tab === undefined || tab.defaultPrevented || tab.eventPhase !== Event.NONE)
            return;
        const active = this.#active();
        if (includes(this, active))
            return;
        for (let node = active; node !== null && !includes(node, this); node = flatParent(node)) {
            if (ownsCloseRequest(node))
                return;
        }
        this.#hide(false);
    };
    /** The root a hit retargeted to a host can actually be inside, including our containing closed roots. */
    #rootFor(host) {
        if (host.shadowRoot !== null)
            return host.shadowRoot;
        for (let root = this.getRootNode(); root instanceof ShadowRoot; root = root.host.getRootNode()) {
            if (root.host === host)
                return root;
        }
        return null;
    }
    #outside(event) {
        const { clientX, clientY } = event;
        let hit = this.ownerDocument.elementFromPoint(clientX, clientY);
        while (hit !== null) {
            const root = this.#rootFor(hit);
            if (root === null)
                break;
            const inner = root.elementFromPoint(clientX, clientY);
            if (inner === hit)
                return false;
            hit = inner;
        }
        const trigger = this.#trigger;
        const surface = this.#surface;
        return hit !== null && trigger !== null && surface !== null && !includes(trigger, hit) && !includes(surface, hit);
    }
    #onPointerDown = (event) => {
        const open = this.#open;
        if (open === undefined || !event.isPrimary || event.button !== 0)
            return;
        open.outsidePointer = this.#outside(event) ? event.pointerId : undefined;
    };
    #onPointerUp = (event) => {
        const open = this.#open;
        if (open?.outsidePointer !== event.pointerId)
            return;
        open.outsidePointer = undefined;
        if (event.isPrimary && event.button === 0 && this.#outside(event))
            this.#hide(false);
    };
    #onPointerCancel = (event) => {
        const open = this.#open;
        if (open?.outsidePointer === event.pointerId)
            open.outsidePointer = undefined;
    };
}
define("ocelle-anchored-popover", OcelleAnchoredPopover);
//# sourceMappingURL=ocelle-anchored-popover.js.map