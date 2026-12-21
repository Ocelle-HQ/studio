import { LitElement, css, html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { define } from "./define.js";
import { deepActive, walk } from "./focusable.js";
import { accessibleName } from "./naming.js";
import { OcelleContextSidebar, setContextSidebarCompact } from "./ocelle-context-sidebar.js";
import { OcelleDrawer } from "./ocelle-drawer.js";
import { OcelleNavItem, setNavItemPresentation } from "./ocelle-nav-item.js";
import { setOverlayInitialFocus } from "./overlay.js";
import { CompactSections } from "./shell-compact-sections.js";
import { below, parseLength, resolveLength } from "./tiers.js";
import "./ocelle-top-bar.js";
const narrowToken = "--ocelle-app-shell-narrow-below";
const collapseToken = "--ocelle-app-shell-collapse-below";
const landmark = "nav:not([role]), [role=navigation], ocelle-context-sidebar:not([role]), ocelle-personal-rail:not([role])";
const contentWrappers = "nav, [role=navigation], ocelle-context-sidebar, ocelle-personal-rail, div, span, p, ul, ol, li, section, article, aside";
// Tokens let the most recent owner be identified without retaining the shell.
const presentationOwners = new WeakMap();
function assignedRegion(host, name) {
    return [...host.children].filter((child) => child.getAttribute("slot") === name);
}
function navItems(elements) {
    return elements.flatMap((element) => element instanceof OcelleNavItem ? [element] : [...element.querySelectorAll("ocelle-nav-item")]);
}
function hasContent(node) {
    if (node instanceof Text)
        return node.data.trim() !== "";
    if (!(node instanceof Element) || node.matches("[hidden], template, script"))
        return false;
    if (!node.matches(contentWrappers))
        return true;
    return [...node.childNodes].some(hasContent);
}
function navigationContent(nodes, roots) {
    let result = "empty";
    for (const node of nodes) {
        const next = navigationNode(node, roots);
        if (next === "supplied")
            result = next;
        else if (next === "bare" && result === "empty")
            result = "bare";
    }
    return result;
}
function navigationNode(node, roots) {
    if (node instanceof Text)
        return node.data.trim() === "" ? "empty" : "bare";
    if (!(node instanceof Element) || node.matches("[hidden], template, script, style"))
        return "empty";
    const root = node.shadowRoot;
    if (root !== null)
        roots.add(root);
    if (node instanceof HTMLSlotElement)
        return navigationContent(node.assignedNodes({ flatten: true }), roots);
    const children = navigationContent((root ?? node).childNodes, roots);
    if (node.matches(landmark))
        return children === "empty" ? "empty" : "supplied";
    if (children === "supplied" || root !== null || node.matches(contentWrappers))
        return children;
    return "bare";
}
/** A composed parent follows assignment first, then an ordinary parent or the host of an open shadow root. */
function composedParent(node) {
    const root = node.getRootNode();
    return node.assignedSlot ?? node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
}
function composedWithin(target, root) {
    for (let node = target; node !== null; node = composedParent(node)) {
        if (node === root)
            return true;
    }
    return false;
}
function visible(target) {
    return target.getClientRects().length > 0 && getComputedStyle(target).visibility === "visible";
}
/** Resolves a candidate using the shared length grammar, without accepting a numeric overflow. */
function length(value, rootFont, hostFont) {
    const parsed = parseLength(value);
    if (parsed === undefined)
        return undefined;
    const pixels = resolveLength(parsed, rootFont, hostFont);
    return Number.isFinite(pixels) ? pixels : undefined;
}
/**
 * App frame with top bar, mission rail, context or personal sidebar, and one stable content destination.
 *
 * @tagname ocelle-app-shell
 * @slot skip-link - Optional keyboard shortcut to the main content.
 * @slot brand-accessory - Optional content shown beside the top bar's product name.
 * @slot actions - The top bar's host-owned actions.
 * @slot rail - Mission destinations.
 * @slot sidebar - Context, project or personal destinations.
 * @slot - Main content.
 * @csspart main - The main content destination and its padding.
 * @csspart navigation - A visible rail or sidebar wrapper.
 * @fires {CustomEvent<{ tier: AppShellTier; previousTier: AppShellTier }>} ocelle-app-shell-tier-change -
 * Dispatched after the navigation changes tier. Bubbles and is composed.
 */
export class OcelleAppShell extends LitElement {
    static styles = css `
    :host {
      display: block;
      box-sizing: border-box;
      contain: inline-size;
      min-inline-size: 0;
    }

    :host([hidden]),
    [part="navigation"][hidden] {
      display: none;
    }

    .frame {
      display: grid;
      grid-template-columns: auto auto minmax(0, 1fr);
      grid-template-areas: "rail sidebar main";
    }

    .rail {
      grid-area: rail;
      inline-size: var(--ocelle-shell-rail-width);
    }

    .sidebar {
      grid-area: sidebar;
      inline-size: var(--ocelle-shell-sidebar-width);
    }

    .frame[data-compact-sidebar] .sidebar {
      inline-size: var(--ocelle-shell-rail-width);
    }

    .drawer-navigation [part="navigation"] {
      inline-size: auto;
      min-inline-size: 0;
      overflow-wrap: anywhere;
    }

    [part="main"] {
      grid-area: main;
      box-sizing: border-box;
      min-inline-size: 0;
      padding: var(--ocelle-gutter);
      overflow-wrap: anywhere;
    }

    [part="main"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset-inset);
    }

    @media (forced-colors: active) {
      [part="main"]:focus-visible {
        outline-color: Highlight;
      }
    }

    [part="main"].flush-block-end {
      padding-block-end: 0;
    }

    [part="main"].flush-inline-end {
      padding-inline-end: 0;
    }

    @media not (forced-colors: active) {
      .rail {
        color-scheme: dark;
        background: var(--ocelle-color-chrome);
        color: var(--ocelle-color-chrome-ink);
        --ocelle-color-link: var(--ocelle-color-chrome-ink);
        --ocelle-color-link-hover: var(--ocelle-color-chrome-ink);
      }

      .sidebar {
        background: var(--ocelle-color-rail);
      }
    }
  `;
    static properties = {
        layout: {},
        productName: { attribute: "product-name" },
        menuLabel: { attribute: "menu-label" },
        drawerLabel: { attribute: "drawer-label" },
        closeLabel: { attribute: "close-label" },
        railLabel: { attribute: "rail-label" },
        sidebarLabel: { attribute: "sidebar-label" },
        narrowBelow: { attribute: "narrow-below" },
        collapseBelow: { attribute: "collapse-below" },
        flushBlockEnd: { type: Boolean, attribute: "flush-block-end" },
        flushInlineEnd: { type: Boolean, attribute: "flush-inline-end" },
    };
    #tier = "expanded";
    #layout = "mission";
    // Lit runs willUpdate before the first read of slot presence in render.
    #rail;
    #sidebar;
    #brandAccessory;
    #actions;
    #settlement;
    #focusSource;
    #announcedTier;
    #drawerState = "closed";
    #drawerFocus;
    #restoreDrawerFocus = false;
    #presentationOwner = Symbol();
    #managedPresentation = new Set();
    #compactSections = new CompactSections();
    #resize = new ResizeObserver(() => {
        this.remeasure();
    });
    #children = new MutationObserver(() => {
        this.requestUpdate();
    });
    #navigationChildren = new MutationObserver(() => {
        this.requestUpdate();
    });
    #observeNavigation(roots) {
        this.#navigationChildren.disconnect();
        for (const root of roots) {
            this.#navigationChildren.observe(root, {
                attributes: true,
                attributeFilter: ["slot", "name", "hidden", "role"],
                childList: true,
                characterData: true,
                subtree: true,
            });
        }
    }
    constructor() {
        super();
        this.productName = "";
        this.menuLabel = "Open navigation";
        this.drawerLabel = "Navigation";
        this.closeLabel = "Close navigation";
        this.railLabel = "Account";
        this.sidebarLabel = "Workspace";
        this.flushBlockEnd = false;
        this.flushInlineEnd = false;
    }
    /** Current measured layout tier. */
    get tier() {
        return this.#tier;
    }
    /** The stable programmatically focusable main content, available after rendering. */
    get contentTarget() {
        return this.shadowRoot?.querySelector("main") ?? null;
    }
    connectedCallback() {
        super.connectedCallback();
        this.#resize.observe(this, { box: "border-box" });
        this.#children.observe(this, {
            attributes: true,
            attributeFilter: ["slot", "hidden", "role"],
            childList: true,
            characterData: true,
            subtree: true,
        });
        this.requestUpdate();
    }
    disconnectedCallback() {
        super.disconnectedCallback();
        this.#resize.disconnect();
        this.#children.disconnect();
        this.#navigationChildren.disconnect();
        this.#settlement = undefined;
        this.#focusSource = undefined;
        this.#drawerFocus = undefined;
        this.#drawerState = "closed";
        this.#restoreDrawerFocus = false;
        this.#setPresentation([], []);
    }
    /** Rereads CSS thresholds and the current logical inline size. */
    remeasure() {
        if (this.isConnected)
            this.requestUpdate();
    }
    willUpdate() {
        const source = deepActive();
        if (!this.#drawerProjected && source !== null
            && (source === this.#menu() || this.#regions().some((region) => composedWithin(source, region)))) {
            this.#focusSource = source;
        }
        const rail = assignedRegion(this, "rail");
        const sidebar = assignedRegion(this, "sidebar");
        this.#tier = this.#measureTier();
        this.#layout = this.layout === "project" || this.layout === "personal" ? this.layout : "mission";
        const roots = new Set();
        this.#rail = this.#layout === "mission" ? navigationContent(rail, roots) : "empty";
        this.#sidebar = navigationContent(sidebar, roots);
        this.#observeNavigation(roots);
        this.#brandAccessory = assignedRegion(this, "brand-accessory").some(hasContent);
        this.#actions = assignedRegion(this, "actions").some(hasContent);
        if (this.#drawerOpen && (this.#tier !== "narrow" || !this.#hasNavigation))
            this.#drawerState = "closing";
        const managed = this.#layout === "personal" ? [] : sidebar;
        this.#setPresentation(this.#rail === "empty" ? [] : rail, managed);
    }
    get #sidebarCompact() {
        return !this.#drawerProjected && this.#layout !== "personal" && this.#tier === "collapsed";
    }
    get #drawerOpen() {
        return this.#drawerState === "open";
    }
    get #drawerProjected() {
        return this.#drawerState !== "closed";
    }
    get #hasNavigation() {
        return this.#rail !== "empty" || this.#sidebar !== "empty";
    }
    render() {
        return html `
      <slot name="skip-link"></slot>
      <ocelle-top-bar .productName=${this.productName} .menuLabel=${this.menuLabel}
        .showMenu=${this.#tier === "narrow" && this.#hasNavigation} .menuExpanded=${this.#drawerOpen}
        @ocelle-top-bar-menu-request=${this.#openDrawer}>
        ${this.#brandAccessory ? html `<slot name="brand-accessory" slot="brand-accessory"></slot>` : nothing}
        ${this.#actions ? html `<slot name="actions" slot="actions"></slot>` : nothing}
      </ocelle-top-bar>
      <div class="frame" ?data-compact-sidebar=${this.#sidebarCompact}>
        ${this.#drawerProjected ? nothing : this.#navigation(false)}
        <main part="main" tabindex="-1"
          class=${classMap({ "flush-block-end": this.flushBlockEnd, "flush-inline-end": this.flushInlineEnd })}>
          <slot></slot>
        </main>
      </div>
      <ocelle-drawer .open=${this.#drawerOpen}
        .label=${accessibleName(this.drawerLabel, null) ?? "Navigation"}
        .closeLabel=${accessibleName(this.closeLabel, null) ?? "Close navigation"}
        @focusin=${this.#recordDrawerFocus}
        @ocelle-drawer-close-request=${this.#syncDrawerClose}
        @ocelle-drawer-close=${this.#drawerClosed}>
        ${this.#drawerProjected ? html `<div class="drawer-navigation">${this.#navigation(true)}</div>` : nothing}
      </ocelle-drawer>
    `;
    }
    #navigation(inDrawer) {
        return html `
      ${this.#region("rail", this.#rail, this.railLabel, inDrawer)}
      ${this.#region("sidebar", this.#sidebar, this.sidebarLabel, inDrawer)}
    `;
    }
    firstUpdated() {
        const drawer = this.renderRoot.querySelector("ocelle-drawer");
        if (drawer !== null)
            setOverlayInitialFocus(drawer, () => this.#destinations()[0]);
    }
    #openDrawer = (event) => {
        if (event.composedPath()[0] !== event.currentTarget)
            return;
        event.stopPropagation();
        if (!event.detail.expanded || this.#drawerProjected || this.#tier !== "narrow" || !this.#hasNavigation)
            return;
        this.#menu()?.focus();
        this.#drawerFocus = undefined;
        this.#drawerState = "open";
        this.requestUpdate();
    };
    #recordDrawerFocus = (event) => {
        const target = event.composedPath()[0];
        if (this.#drawerOpen && target instanceof Element)
            this.#drawerFocus = target;
    };
    #syncDrawerClose = (event) => {
        const drawer = event.currentTarget;
        if (!(drawer instanceof OcelleDrawer))
            return;
        queueMicrotask(() => {
            if (!this.#drawerOpen || drawer.open)
                return;
            this.#drawerState = "closing";
            this.requestUpdate();
        });
    };
    #drawerClosed = (event) => {
        const drawer = event.currentTarget;
        if (!(drawer instanceof OcelleDrawer) || event.composedPath()[0] !== drawer || !this.#drawerProjected)
            return;
        this.#restoreDrawerFocus = true;
        this.#drawerState = "closed";
        this.requestUpdate();
    };
    #drawerCloseButton() {
        return this.renderRoot.querySelector("ocelle-drawer")?.shadowRoot?.querySelector('[part="close-button"]');
    }
    updated() {
        void this.#settle();
    }
    #regions() {
        return [...this.renderRoot.querySelectorAll('[part="navigation"]')];
    }
    #menu() {
        return this.renderRoot.querySelector("ocelle-top-bar")?.shadowRoot?.querySelector("button");
    }
    #region(name, content, label, inDrawer) {
        const bare = content === "bare";
        return html `
      <div part="navigation" class=${name}
        ?hidden=${content === "empty" || (!inDrawer && this.#tier === "narrow")}
        role=${bare ? "navigation" : nothing}
        aria-label=${bare ? accessibleName(label, null) ?? (name === "rail" ? "Account" : "Workspace") : nothing}>
        <slot name=${name}></slot>
      </div>
    `;
    }
    #measureTier() {
        if (this.getClientRects().length === 0)
            return this.#tier;
        const style = getComputedStyle(this);
        const inline = Number.parseFloat(style.inlineSize);
        if (!Number.isFinite(inline))
            return this.#tier;
        const edges = [style.paddingInlineStart, style.paddingInlineEnd, style.borderInlineStartWidth, style.borderInlineEndWidth];
        const measured = style.boxSizing === "border-box" ? inline : inline + edges.reduce((sum, edge) => sum + Number.parseFloat(edge), 0);
        const rootFont = Number.parseFloat(getComputedStyle(this.ownerDocument.documentElement).fontSize);
        const hostFont = Number.parseFloat(style.fontSize);
        const defaultNarrow = 45 * rootFont;
        const defaultCollapse = 68.75 * rootFont;
        let narrow = length(this.narrowBelow, rootFont, hostFont) ?? length(style.getPropertyValue(narrowToken), rootFont, hostFont) ?? defaultNarrow;
        let collapse = length(this.collapseBelow, rootFont, hostFont) ?? length(style.getPropertyValue(collapseToken), rootFont, hostFont) ?? defaultCollapse;
        if (narrow > collapse)
            [narrow, collapse] = [defaultNarrow, defaultCollapse];
        if (below(measured, narrow))
            return "narrow";
        return below(measured, collapse) ? "collapsed" : "expanded";
    }
    #setPresentation(rail, assigned) {
        const compact = this.#sidebarCompact;
        const sidebars = assigned.filter((element) => element instanceof OcelleContextSidebar);
        const sections = assigned.flatMap((element) => element instanceof OcelleContextSidebar
            ? [...element.children].filter((child) => !child.getAttribute("slot"))
            : [element]);
        const railItems = new Set(navItems(rail));
        const sidebarItems = new Set(navItems(sections));
        const items = new Set([...railItems, ...sidebarItems]);
        const presentation = new Set([...items, ...sidebars]);
        for (const element of this.#managedPresentation) {
            if (presentation.has(element) || presentationOwners.get(element) !== this.#presentationOwner)
                continue;
            if (element instanceof OcelleContextSidebar) {
                setContextSidebarCompact(element, false);
            }
            else {
                setNavItemPresentation(element, undefined, false);
            }
        }
        this.#managedPresentation = presentation;
        for (const item of items) {
            presentationOwners.set(item, this.#presentationOwner);
            setNavItemPresentation(item, sidebarItems.has(item) ? compact : undefined, railItems.has(item));
        }
        for (const sidebar of sidebars) {
            presentationOwners.set(sidebar, this.#presentationOwner);
            setContextSidebarCompact(sidebar, compact);
        }
        this.#compactSections.update(this, compact ? sections : []);
    }
    async #settle() {
        if (!this.isConnected)
            return;
        const settlement = Symbol();
        this.#settlement = settlement;
        const tier = this.#tier;
        await Promise.all([
            this.renderRoot.querySelector("ocelle-top-bar")?.updateComplete,
            ...[...this.#managedPresentation].map((element) => element.updateComplete),
        ]);
        if (settlement !== this.#settlement)
            return;
        const active = deepActive();
        if (this.#drawerProjected) {
            if (!this.#drawerOpen)
                return;
            if (this.#drawerFocus !== undefined && !visible(this.#drawerFocus)
                && (active === null || !visible(active))) {
                (this.#destinations()[0] ?? this.#drawerCloseButton())?.focus();
            }
        }
        else {
            const source = this.#focusSource;
            const fromDrawer = this.#drawerFocus;
            const restore = this.#restoreDrawerFocus;
            this.#focusSource = undefined;
            this.#drawerFocus = undefined;
            this.#restoreDrawerFocus = false;
            if (restore && (active === null || !visible(active))) {
                const destinations = this.#destinations();
                const original = destinations.find((element) => element === fromDrawer);
                const target = tier === "narrow" ? this.#menu() : original ?? destinations[0];
                (target ?? this.contentTarget)?.focus();
            }
            else if (source !== undefined && !visible(source) && (active === null || !visible(active))) {
                const destination = tier === "narrow" ? this.#menu() : this.#destinations()[0];
                (destination ?? this.contentTarget)?.focus();
            }
        }
        const previousTier = this.#announcedTier;
        this.#announcedTier = tier;
        if (previousTier !== undefined && tier !== previousTier) {
            this.dispatchEvent(new CustomEvent("ocelle-app-shell-tier-change", {
                detail: { tier, previousTier },
                bubbles: true,
                composed: true,
            }));
        }
    }
    #destinations() {
        return this.#regions().flatMap((region) => walk(region).order).filter(({ element, kind }) => {
            if (kind === "opaque" && (element.tabIndex < 0 || !visible(element)))
                return false;
            for (let node = element; node !== null && node !== this; node = composedParent(node)) {
                if (node.matches("ocelle-context-sidebar > [slot=head], ocelle-context-sidebar > [slot=footer]"))
                    return false;
            }
            return true;
        }).map(({ element }) => element);
    }
}
define("ocelle-app-shell", OcelleAppShell);
//# sourceMappingURL=ocelle-app-shell.js.map