var _a;
// The overlays' internal base, `OcelleOverlay` (008 research.md R-01 to R-08, R-18; data-model.md § Overlay): a native
// `<dialog>` in the open shadow root, shown with `showModal()` while `open` is true, with the user-agent chrome reset
// to tokens. It owns `open`, `label` and `close-label`, the heading, the close control, the body and footer slots,
// initial focus and the Tab cycle (R-04), Escape and the veto (R-02), platform closes (R-03), focus return (R-05),
// disconnection (R-05a), the close order and motion (R-06), and hides any tooltip bubble before it opens (R-10). A
// subclass names its event prefix and adds its layout.
// Internal, not an entry point, and no tag: `ocelle-dialog` and `ocelle-drawer` extend it.
import { LitElement, css, html, nothing } from "lit";
import { bubbles } from "./bubble.js";
import { deepActive, flatChildren, isOpaqueContent, walk } from "./focusable.js";
import { accessibleName } from "./naming.js";
import "./ocelle-icon.js";
/** The open overlays in opening order, bottom first; only the top acts on Escape and Tab (R-02). */
const stack = [];
const initialFocus = new WeakMap();
/** @internal Allows a composed overlay to choose its initial target from projected content. */
export function setOverlayInitialFocus(overlay, select) {
    initialFocus.set(overlay, select);
}
// The tooltip's Escape acts only for a trigger inside the topmost open overlay (008 research.md R-12).
bubbles.top = () => stack.at(-1);
/** Dispatches the `CustomEvent` `name` with `{ reason }`, bubbling and composed; returns whether it was not cancelled. */
function dispatch(target, name, reason, cancelable) {
    return target.dispatchEvent(new CustomEvent(name, { detail: { reason }, bubbles: true, composed: true, cancelable }));
}
/** The composed parent of `node`: its parent, or the host of the shadow root it is the root of. */
function composedParent(node) {
    if (node.parentNode instanceof ShadowRoot)
        return node.parentNode.host;
    return node.parentNode;
}
/** Whether `node` is `ancestor` or inside it, through shadow roots. */
function within(node, ancestor) {
    for (let each = node; each !== null; each = composedParent(each))
        if (each === ancestor)
            return true;
    return false;
}
/** Whether `element` is inert or inside an inert subtree, through shadow roots. */
function inert(element) {
    for (let each = element; each !== null; each = composedParent(each))
        if (each instanceof HTMLElement && each.inert)
            return true;
    return false;
}
/** Every element of `root`'s flat content that is open in the top layer or as a dialog, through open shadow roots. */
function descendants(root) {
    const found = [];
    const visit = (parent) => {
        for (const child of parent.children) {
            found.push(child);
            if (child.shadowRoot !== null)
                visit(child.shadowRoot);
            visit(child);
        }
    };
    visit(root);
    return found;
}
/**
 * Whether a non-modal `<dialog>` closes on a close request by its computed closed-by state (Close Request or Any), as
 * its `closedBy` property reads it, in lower case (Chromium 134 and later); an engine without `closedby` (WebKit 17)
 * reads undefined there, and its non-modal dialogs do not close on a close request.
 */
function closesOnRequest(dialog) {
    return dialog.closedBy === "closerequest" || dialog.closedBy === "any";
}
/** Reads a duration such as `200ms` or `0.2s` in milliseconds: 0 without a unit, NaN for no number. */
function milliseconds(text) {
    const number = Number.parseFloat(text);
    return text.endsWith("ms") ? number : text.endsWith("s") ? number * 1000 : 0;
}
/** Whether a duration runs no animation: none, zero, negative or NaN. */
function still(duration) {
    // Stryker disable next-line EqualityOperator: equivalent, a duration of exactly 0 ms runs nothing either way, no animation or one that ends at the next frame, before any observation (T025, reviews/phase-2/notes.md)
    return !(duration > 0);
}
/**
 * The internal base of `ocelle-dialog` and `ocelle-drawer`: a modal native `<dialog>` in the open shadow root, shown
 * while `open` is true.
 */
export class OcelleOverlay extends LitElement {
    static properties = {
        open: { type: Boolean, reflect: true },
        // Stryker disable next-line ObjectLiteral: equivalent, {} gives Lit's default options, which are type String's (attribute "label", the default converter, not reflected)
        label: { type: String },
        closeLabel: { type: String, attribute: "close-label" },
    };
    /** `aria-label` is observed, not a property: a host `aria-label` names the overlay (R-08). */
    static get observedAttributes() {
        return [...super.observedAttributes, "aria-label"];
    }
    static styles = css `
    :host {
      display: block;
    }

    :host([hidden]) {
      display: none;
    }

    [part="panel"] {
      box-sizing: border-box;
      flex-direction: column;
      margin: auto;
      padding: 0;
      border: var(--ocelle-border-width) solid transparent;
      max-inline-size: var(--ocelle-dialog-max-inline);
      max-block-size: var(--ocelle-dialog-max-block);
      overflow-y: auto;
      background: var(--ocelle-color-sheet);
      color: var(--ocelle-color-ink);
      font-family: var(--ocelle-font-sans);
      font-size: var(--ocelle-font-size-md);
      line-height: var(--ocelle-line-height-normal);
      outline: none;
    }

    [part="panel"][open] {
      display: flex;
    }

    [part="panel"]::backdrop {
      background: var(--ocelle-color-overlay);
    }

    .header {
      display: flex;
      flex: none;
      align-items: flex-start;
      gap: var(--ocelle-space-3);
      padding-block: var(--ocelle-space-4) var(--ocelle-space-2);
      padding-inline: var(--ocelle-space-6) var(--ocelle-space-4);
    }

    [part="heading"] {
      flex: 1 1 auto;
      align-self: center;
      min-inline-size: 0;
      margin: 0;
      font-size: var(--ocelle-font-size-lg);
      font-weight: var(--ocelle-font-weight-strong);
      line-height: var(--ocelle-line-height-tight);
      overflow-wrap: anywhere;
    }

    [part="heading"][hidden] {
      display: none;
    }

    [part="close-button"] {
      display: inline-flex;
      flex: none;
      margin-inline-start: auto;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      inline-size: var(--ocelle-target-min);
      block-size: var(--ocelle-target-min);
      margin-block: 0;
      margin-inline-end: 0;
      padding: 0;
      border: 0;
      border-radius: var(--ocelle-radius-2);
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }

    [part="close-button"]:focus {
      outline: none;
    }

    [part="close-button"]:focus-visible {
      outline: var(--ocelle-focus-width) solid var(--ocelle-color-focus);
      outline-offset: var(--ocelle-focus-offset);
    }

    [part="body"] {
      box-sizing: border-box;
      flex: 0 1 auto;
      min-block-size: calc(3 * var(--ocelle-target-min));
      overflow-y: auto;
      padding-block: var(--ocelle-space-2) var(--ocelle-space-4);
      padding-inline: var(--ocelle-space-6);
    }

    [part="footer"] {
      display: flex;
      flex: none;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--ocelle-space-3);
      padding-block: var(--ocelle-space-4);
      padding-inline: var(--ocelle-space-6);
    }

    [part="footer"][hidden] {
      display: none;
    }

    .sentinel {
      display: block;
      flex: none;
      block-size: 0;
      overflow: hidden;
      outline: none;
    }

    @media not (forced-colors: active) {
      [part="panel"] {
        box-shadow: var(--ocelle-elevation-raised);
      }
    }

    @media (forced-colors: active) {
      [part="panel"] {
        border-color: CanvasText;
        background: Canvas;
        color: CanvasText;
      }

      [part="panel"]::backdrop {
        background: Canvas;
      }

      [part="close-button"]:focus-visible {
        outline-color: Highlight;
      }
    }
  `;
    #state = "closed";
    #reason = "host";
    #opener = null;
    #ownCloses = 0;
    #animation;
    /** The end of an entry or exit scheduled with no motion, until it runs or a change of state cancels it (R-06). */
    #pending;
    #below = new Set();
    #asideFor = null;
    // Stryker disable next-line BooleanLiteral: equivalent, measured before any key reaches the panel: by the body's resize observer when it gets its box at showModal() (T025, reviews/phase-2/notes.md)
    #overflowing = false;
    #footer = false;
    #observer;
    constructor() {
        super();
        this.open = false;
        this.closeLabel = "Close";
    }
    /** The inner `<dialog>`, once rendered. */
    get #dialog() {
        return this.renderRoot.querySelector("dialog");
    }
    get #close() {
        return this.renderRoot.querySelector('[part="close-button"]');
    }
    get #body() {
        return this.renderRoot.querySelector('[part="body"]');
    }
    get #sentinel() {
        return this.renderRoot.querySelector(".sentinel");
    }
    attributeChangedCallback(name, old, value) {
        super.attributeChangedCallback(name, old, value);
        this.requestUpdate();
    }
    connectedCallback() {
        super.connectedCallback();
        // R-05a: a show the update could not make while the host was out of the document is made now; the state checks of
        // `updated()` decide, so a connection of a closed overlay with `open` false, or of a shown one, changes nothing.
        this.requestUpdate();
    }
    disconnectedCallback() {
        // Stryker disable next-line CallExpression: equivalent, Lit's own disconnection serves reactive controllers and async directives, and the overlays use neither (T025, reviews/phase-2/notes.md)
        super.disconnectedCallback();
        // R-05a: an open or closing overlay closes silently, with no event and no focus move.
        if (this.#state === "closed")
            return;
        this.#stop();
        this.#closeOwn();
        this.#leave();
        this.#opener = null;
        this.#state = "closed";
        this.open = false;
    }
    render() {
        // Without a host `aria-label` the heading names the panel; `aria-labelledby` wins over the `aria-label` the
        // trimmed label then also gives it, so the name is the heading's either way (R-08).
        // R-08: the heading names the panel, or a host `aria-label`, then on the panel, instead.
        const named = this.hasAttribute("aria-label");
        const name = accessibleName(this.label, this.getAttribute("aria-label"));
        // Stryker disable next-line ConditionalExpression, LogicalOperator: equivalent, an aria-label given as well while the heading labels the panel (aria-labelledby wins), or an empty one where the host's is blank, gives the same name (T025, reviews/phase-2/notes.md)
        const ariaLabel = named && name !== undefined ? name : nothing;
        return html `<dialog
      part="panel"
      aria-labelledby=${named ? nothing : "heading"}
      aria-label=${ariaLabel}
      @keydown=${this.#onKeydown}
      @cancel=${this.#onCancel}
      @close=${{
            handleEvent: (event) => {
                this.#onClose(event);
            },
            // Stryker disable next-line BooleanLiteral: equivalent, without capture the slotted dialogs' close events are not seen, and their toggles leave the below record (T025, reviews/phase-2/notes.md)
            capture: true,
        }}
      @toggle=${{
            // Stryker disable next-line BlockStatement: equivalent, every close of a slotted dialog also fires its close event, which leaves the below record first (T025, reviews/phase-2/notes.md)
            handleEvent: (event) => {
                // Stryker disable next-line CallExpression: equivalent, every close of a slotted dialog also fires its close event, which leaves the below record first (T025, reviews/phase-2/notes.md)
                this.#onToggle(event);
            },
            // Stryker disable next-line BooleanLiteral: equivalent, without capture the slotted dialogs' toggles are not seen, and their close events leave the record (T025, reviews/phase-2/notes.md)
            capture: true,
        }}
      @focusout=${this.#onFocusout}
    ><div class="header"><h2 part="heading" id="heading" ?hidden=${(this.label ?? "") === ""}>${this.label ?? ""}</h2><button part="close-button" type="button" aria-label=${this.closeLabel} @click=${this.#onCloseClick}><ocelle-icon name="close"></ocelle-icon></button></div><div part="body" tabindex=${this.#overflowing ? "0" : nothing}><slot @slotchange=${this.#onBodySlot}></slot></div><div part="footer" ?hidden=${!this.#footer}><slot name="footer" @slotchange=${this.#onFooterSlot}></slot></div><span class="sentinel" tabindex="-1" aria-hidden="true"></span></dialog>`;
    }
    firstUpdated() {
        const body = this.#body;
        if (body === null)
            return;
        this.#observer = new ResizeObserver(() => {
            this.#measure();
        });
        // The content is observed from the default slot's first slotchange on, which fires after this first update.
        this.#observer.observe(body);
    }
    /** The state follows `open` (FR-004); in any other combination there is nothing to do. */
    updated() {
        if (this.open && this.#state === "closed")
            this.#show();
        else if (this.open && this.#state === "closing")
            this.#reopen();
        else if (!this.open && (this.#state === "opening" || this.#state === "shown"))
            this.#begin("host");
    }
    /** Adds the `document` keydown listener of the top overlay and removes the others' (R-02). */
    static #syncTop() {
        const top = stack.at(-1);
        for (const overlay of stack)
            overlay.#listen(overlay === top);
    }
    /** Adds or removes this overlay's `document` keydown listener (R-02). */
    #listen(on) {
        if (on)
            document.addEventListener("keydown", this.#onDocumentKeydown);
        else
            document.removeEventListener("keydown", this.#onDocumentKeydown);
    }
    // Opening ------------------------------------------------------------------------------------------------------
    #show() {
        const dialog = this.#dialog;
        if (dialog === null || !this.isConnected)
            return;
        let opener = deepActive();
        for (const overlay of stack)
            if (opener !== null && overlay.#state === "closing" && within(opener, overlay))
                opener = overlay.#opener;
        this.#opener = opener;
        // A modal one in the record changes nothing: an open modal dialog is a close watcher above before the record counts.
        this.#below = new Set(this.#dialogs().filter((each) => each.open));
        this.#asideFor = null;
        // Shown non-modally through the shadow root, it could not be shown modally.
        this.#closeOwn();
        // A tooltip bubble hides when an overlay opens and stays hidden until its trigger is entered again (R-10).
        bubbles.dismiss?.();
        dialog.showModal();
        stack.push(this);
        _a.#syncTop();
        this.#state = "opening";
        this.#focusInitial();
        // Stryker disable next-line BlockStatement: equivalent, opening and shown are handled alike everywhere: each check names both (T025, reviews/phase-2/notes.md)
        this.#animate(true, () => {
            // Stryker disable next-line ConditionalExpression, EqualityOperator: equivalent, opening and shown are handled alike everywhere: each check names both (T025, reviews/phase-2/notes.md)
            if (this.#state === "opening")
                this.#state = "shown";
        });
    }
    #reopen() {
        this.#stop();
        this.#state = "shown";
    }
    /** The initial focus target (R-04): autofocus in the body, else its first focusable element, else the close control. */
    #initialTargets() {
        const select = initialFocus.get(this);
        if (select !== undefined) {
            const target = select();
            return target === undefined ? [] : [target];
        }
        const slot = this.renderRoot.querySelector('[part="body"] > slot');
        const assigned = slot?.assignedElements() ?? [];
        const autofocus = [];
        for (const element of assigned) {
            for (const each of [element, ...descendants(element)])
                if (each instanceof HTMLElement && each.hasAttribute("autofocus"))
                    autofocus.push(each);
            if (element.shadowRoot !== null)
                for (const each of descendants(element.shadowRoot))
                    if (each instanceof HTMLElement && each.hasAttribute("autofocus"))
                        autofocus.push(each);
        }
        const body = this.#body;
        const content = body === null ? [] : walk(body).flat.map((each) => each.element);
        return [...autofocus, ...content];
    }
    /** The initial focus target (R-04), without focusing it: the target of focus return from an overlay above (R-05). */
    #initialTarget() {
        for (const each of this.#initialTargets())
            if (each.getClientRects().length > 0)
                return each;
        return this.#close;
    }
    #focusInitial() {
        const close = this.#close;
        this.#tryFocus([...this.#initialTargets(), ...(close === null ? [] : [close])]);
    }
    /**
     * Focuses the first of `targets` that takes focus (Focus checked, R-04): the deep active element is then the target,
     * opaque content included, whose shadow root reads null, so the deep active element stops at it.
     */
    #tryFocus(targets) {
        for (const target of targets) {
            target.focus();
            if (deepActive() === target)
                return;
        }
    }
    // Closing ------------------------------------------------------------------------------------------------------
    /**
     * A subclass's own close request, such as the drawer's backdrop click (R-07): asked only while the overlay is open,
     * so a request during the exit, or once closed, dispatches nothing (R-02, R-06).
     */
    requestClose(reason) {
        if (this.#state === "opening" || this.#state === "shown")
            this.#request(reason);
    }
    /** Asks the host whether to close (FR-013); closes when the request is not cancelled. */
    #request(reason) {
        if (dispatch(this, `${this.eventPrefix}-close-request`, reason, true) && (this.#state === "opening" || this.#state === "shown"))
            this.#begin(reason);
    }
    /** Starts a close (R-06): `open` false, then the exit animation, then the end of the close. */
    #begin(reason) {
        this.#state = "closing";
        this.#reason = reason;
        this.#stop();
        this.open = false;
        // Every change of state during the exit cancels its animation, or with no motion its scheduled end (a reopen, a
        // platform close, a removal), so the end of the exit is the end of this close. A host's `open = true` whose update
        // has not run yet (it reopens) comes before a scheduled end on the same `updateComplete`: that close is cancelled.
        this.#animate(false, () => {
            if (!this.open)
                this.#finish();
        });
    }
    /** Ends a close: the inner `close()` unless the platform closed it, focus returned while it is ours, then `…-close` (R-05, R-06). */
    #finish() {
        const before = deepActive();
        const ours = before === null || within(before, this);
        this.#closeOwn();
        this.#leave();
        this.#state = "closed";
        this.#returnFocus(ours);
        dispatch(this, `${this.eventPrefix}-close`, this.#reason, false);
    }
    /**
     * Closes the inner `<dialog>` if it is open, as the overlay's own close (R-03): the native `close` event it queues
     * consumes one count and is ignored, so one that arrives after a reopen changes nothing.
     */
    #closeOwn() {
        const dialog = this.#dialog;
        if (dialog?.open !== true)
            return;
        // Stryker disable next-line AssignmentOperator: equivalent, a count that goes down lets the queued event through to the next check, which ignores it as well: the dialog is open again (a reopen) or the overlay is closed (T025, reviews/phase-2/notes.md)
        this.#ownCloses += 1;
        dialog.close();
    }
    /** Leaves the overlay stack: this overlay, and never another; nothing when it is not on it (R-05a). */
    #leave() {
        stack.splice(0, stack.length, ...stack.filter((each) => each !== this));
        this.#listen(false);
        _a.#syncTop();
    }
    #returnFocus(ours) {
        const opener = this.#opener;
        this.#opener = null;
        // Focus another overlay took is kept: the inner close() moves focus only from inside the dialog.
        if (!ours)
            return;
        const valid = opener instanceof HTMLElement && opener.isConnected && !opener.matches(":disabled") && !inert(opener);
        if (valid) {
            opener.focus();
            return;
        }
        const beneath = stack.at(-1);
        const target = beneath === undefined ? null : beneath.#initialTarget();
        if (target !== null) {
            target.focus();
            return;
        }
        const active = deepActive();
        if (active instanceof HTMLElement)
            active.blur();
    }
    // Motion -------------------------------------------------------------------------------------------------------
    /** The keyframes of the entry (`entering`) or the exit, run on the panel. */
    keyframes(entering) {
        return entering ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }];
    }
    /** Cancels the running animation, and the end scheduled with no motion, so neither ends anything (R-06). */
    #stop() {
        this.#animation?.cancel();
        this.#animation = undefined;
        this.#pending = undefined;
    }
    /**
     * Runs the entry or exit animation, then `done`; with no motion, `done` runs after the next update unless a change
     * of state cancelled it first (`#stop`), as a host's continuation of the same `updateComplete` can (R-06).
     */
    #animate(entering, done) {
        const dialog = this.#dialog;
        const style = getComputedStyle(this);
        const duration = milliseconds(style.getPropertyValue("--ocelle-motion-base"));
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (dialog === null || reduced || still(duration)) {
            const token = {};
            this.#pending = token;
            void this.updateComplete.then(() => {
                if (this.#pending === token)
                    done();
            });
            return;
        }
        const easing = style.getPropertyValue("--ocelle-easing-standard") || "linear";
        const animation = dialog.animate(this.keyframes(entering), { duration, easing });
        this.#animation = animation;
        // A cancelled animation does not finish, so this is the current one.
        animation.onfinish = () => {
            this.#animation = undefined;
            done();
        };
    }
    // Input --------------------------------------------------------------------------------------------------------
    #onCloseClick = () => {
        this.requestClose("close-button");
    };
    #onKeydown = (event) => {
        this.#key(event);
    };
    /** The top overlay's listener alone (R-02): a key whose deep active element is the document body. */
    #onDocumentKeydown = (event) => {
        if (deepActive() === null)
            this.#key(event);
    };
    /**
     * A key that reached the panel, or the body while this is the top overlay. A key that reaches an overlay beneath
     * passed through the top one nested in its content: the top one prevented it, or it is a close watcher above (its
     * panel is `:modal`), so only the top acts (R-02).
     */
    #key(event) {
        if (event.key === "Escape")
            this.#escape(event);
        else if (event.key === "Tab")
            this.#tab(event);
    }
    #escape(event) {
        this.#asideFor = null;
        if (this.#state === "closing") {
            event.preventDefault();
            return;
        }
        if (event.defaultPrevented || event.isComposing)
            return;
        const active = deepActive();
        if (active instanceof HTMLInputElement && active.type === "search" && active.value !== "")
            return;
        if (this.#watcherAbove(false))
            return;
        event.preventDefault();
        this.#request("escape");
    }
    /** The `<dialog>` elements of the overlay's content, its own excluded. */
    #dialogs() {
        return descendants(this).filter((each) => each instanceof HTMLDialogElement);
    }
    /**
     * Whether another close watcher is open above the overlay in its content (R-02): an open `auto` or `hint` popover,
     * another modal `<dialog>`, or, for Escape only (`tab` false), a non-modal `<dialog>` opened after the overlay that
     * closes on a close request.
     */
    #watcherAbove(tab) {
        const content = descendants(this);
        for (const each of content) {
            if (!(each instanceof HTMLElement))
                continue;
            if (each.matches(":popover-open") && each.popover !== "manual")
                return true;
            if (each instanceof HTMLDialogElement && each.matches(":modal"))
                return true;
            if (!tab && each instanceof HTMLDialogElement && each.open && !this.#below.has(each) && closesOnRequest(each)) {
                this.#asideFor = each;
                return true;
            }
        }
        return false;
    }
    #onCancel = (event) => {
        if (event.target !== this.#dialog)
            return;
        // A non-cancelable cancel is a platform close, handled by its close event (R-03).
        if (!event.cancelable)
            return;
        event.preventDefault();
        if (this.#state !== "opening" && this.#state !== "shown")
            return;
        if (this.#asideFor !== null)
            this.#below.add(this.#asideFor);
        this.#asideFor = null;
        this.#request("escape");
    };
    #onClose(event) {
        // A `close` event's target is a dialog: the panel, or one in the content, which leaves the below record.
        const dialog = event.target;
        if (dialog !== this.#dialog) {
            // Stryker disable next-line CallExpression: equivalent, the toggle with oldState open of the same close leaves the below record as well (T025, reviews/phase-2/notes.md)
            this.#below.delete(dialog);
            return;
        }
        // Stryker disable next-line ConditionalExpression, BlockStatement: equivalent, an own event let through is ignored by the next check or the state, as the count would (T025, reviews/phase-2/notes.md)
        if (this.#ownCloses > 0) {
            this.#ownCloses -= 1;
            return;
        }
        // A stale event that consumed no count: the dialog is open again.
        if (dialog.open)
            return;
        if (this.#state === "opening" || this.#state === "shown") {
            // A platform close (R-03): reason host, nothing to close.
            this.#state = "closing";
            this.#reason = "host";
            this.#stop();
            this.open = false;
            this.#finish();
        }
        else if (this.#state === "closing") {
            this.#stop();
            this.#finish();
        }
    }
    /**
     * A slotted dialog leaves the below record on a `toggle` whose `oldState` is `open` (R-02); one whose `oldState` is
     * `closed` is the late event of an opening before the overlay and leaves it there.
     */
    // Stryker disable next-line BlockStatement: equivalent, every close of a slotted dialog also fires its close event, which leaves the below record (T025, reviews/phase-2/notes.md)
    #onToggle(event) {
        const target = event.target;
        // Stryker disable next-line ConditionalExpression, LogicalOperator, EqualityOperator: equivalent, the panel is never in the below record and deleting any other target changes nothing (T025, reviews/phase-2/notes.md)
        if (target === this.#dialog || !(target instanceof HTMLDialogElement))
            return;
        // Stryker disable next-line ConditionalExpression, EqualityOperator, StringLiteral: equivalent, a toggle that never matches leaves the record to the close event of the same close, and a dialog wrongly taken out of it on its opening toggle is put back by the cancel fallback on the next Escape, with the same request (T025, reviews/phase-2/notes.md)
        if (event.oldState === "open")
            this.#below.delete(target);
    }
    // Tab ----------------------------------------------------------------------------------------------------------
    /** The candidates of the cycle: the close control, then the body's and the footer's, in both orders (R-04). */
    #candidates() {
        const dialog = this.#dialog;
        if (dialog === null)
            return { flat: [], order: [] };
        // The end sentinel is no candidate: its `tabindex` is -1.
        return walk(dialog);
    }
    /**
     * The cycle's ends are the first and the last candidate in navigation order (R-04): the first is the close control;
     * when the last is opaque content, focus is never on it here (the engine moves it), so a Tab from the last stop
     * before it is a middle press and runs natively into it.
     */
    #tab(event) {
        if (event.defaultPrevented || this.#watcherAbove(true))
            return;
        const { flat, order } = this.#candidates();
        const first = order[0];
        const last = order.at(-1);
        if (first === undefined || last === undefined)
            return;
        const back = event.shiftKey;
        const active = deepActive();
        if (active === null) {
            event.preventDefault();
            this.#tryFocus((back ? [...order].reverse() : order).map((each) => each.element));
            return;
        }
        // Focus in opaque content: the engine moves it (R-04).
        if (isOpaqueContent(active))
            return;
        if (back && active === first.element) {
            // Stryker disable next-line ConditionalExpression: equivalent, the native backward move from the end sentinel also reaches the last candidate in navigation order, as every Shift+Tab wrap row measures; R-04 keeps the explicit move where the last candidate is a stop (T025, reviews/phase-2/notes.md)
            if (isOpaqueContent(last.element)) {
                // The sentinel wrap: the native move runs from the panel's end into the content, from its end.
                this.#sentinel?.focus();
                return;
            }
            event.preventDefault();
            this.#tryFocus([...order].reverse().map((each) => each.element));
            return;
        }
        if (!back && active === last.element) {
            event.preventDefault();
            this.#tryFocus(order.map((each) => each.element));
            return;
        }
        if (order.some((each) => each.element === active))
            return;
        // From a non-stop of the overlay's own tree: the next (previous) candidate by flat-tree position, wrapping.
        event.preventDefault();
        const elements = flat.map((each) => each.element);
        const later = elements.filter((each) => before(active, each));
        const earlier = elements.filter((each) => !later.includes(each));
        this.#tryFocus(back ? [...earlier.reverse(), ...later.reverse()] : [...later, ...earlier]);
    }
    /**
     * R-04's repair: a native move out of opaque content that lands on the body goes to the first stop, the close
     * control (the header comes first in the panel, and a positive `tabindex` orders only within its own scope). Only
     * the top overlay's close control takes that focus: an overlay beneath is inert under the top one's modal panel, and
     * a closed one is not rendered. During the exit the repair moves focus within the panel, which the end of the close
     * returns to the opener as it would from the body.
     */
    #onFocusout = (event) => {
        if (!(event.target instanceof Element) || !isOpaqueContent(event.target))
            return;
        setTimeout(() => {
            if (deepActive() === null)
                this.#close?.focus();
        }, 0);
    };
    // Body and footer ----------------------------------------------------------------------------------------------
    /** New content is observed; the observer reports each newly observed element at once, which measures the body. */
    #onBodySlot = () => {
        this.#observeContent();
    };
    #onFooterSlot = (event) => {
        this.#footer = event.target.assignedNodes().length > 0;
        this.requestUpdate();
    };
    #observeContent() {
        const slot = this.renderRoot.querySelector('[part="body"] > slot');
        const observer = this.#observer;
        if (slot === null || observer === undefined)
            return;
        for (const element of slot.assignedElements())
            observer.observe(element);
    }
    /**
     * The body is a Tab stop exactly while it overflows (R-04, R-18): measured when the body or its content resizes and
     * when its content changes (the body held at its minimum block size does not resize when its content shrinks).
     */
    #measure() {
        const body = this.#body;
        if (body === null)
            return;
        this.#overflowing = body.scrollHeight > body.clientHeight;
        this.requestUpdate();
    }
}
_a = OcelleOverlay;
/**
 * Whether `a` comes before `b` (an element of the same document; not itself) in the flat tree, through shadow roots and
 * slots: an ancestor comes before its descendants. Below the elements' last common flat-tree ancestor, which is an
 * element (the root element is common to both), `a` comes first when `b`'s branch is among the flat children after
 * `a`'s; the branch of an ancestor ends there, at no child (index -1), so every child comes after it.
 */
function before(a, b) {
    // Stryker disable next-line ConditionalExpression, BooleanLiteral: equivalent, every call compares the active element, which is no candidate there, with a candidate; the test only ends the walk of one element against itself, which a mutant of the walk or of the stop test brings about (T025, reviews/phase-2/notes.md)
    if (a === b)
        return false;
    const pathOf = (element) => {
        const path = [];
        for (let each = element; each !== null; each = flatParent(each))
            path.unshift(each);
        return path;
    };
    const pa = pathOf(a);
    const pb = pathOf(b);
    let index = 0;
    while (pa[index] === pb[index])
        index += 1;
    const siblings = flatChildren(pa[index - 1]);
    return siblings.slice(siblings.indexOf(pa[index]) + 1).includes(pb[index]);
}
/** The parent of `node` in the flat tree: its assigned slot, or its parent, or its shadow root's host. */
function flatParent(node) {
    if (node instanceof Element && node.assignedSlot !== null)
        return node.assignedSlot;
    if (node.parentNode instanceof ShadowRoot)
        return node.parentNode.host;
    return node.parentNode;
}
//# sourceMappingURL=overlay.js.map