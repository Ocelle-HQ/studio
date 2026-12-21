// The tabbable walk of the overlays (008 research.md R-04; data-model.md § Overlay, Stops): the candidates of an
// overlay's Tab cycle in two orders over its flat tree, open shadow roots and slots followed. Internal, not an entry
// point.
//
// - A **stop** is an element the engine reaches by sequential navigation: focusable with a `tabindex` of 0 or more,
//   rendered (a computed `visibility` of `visible` and `checkVisibility()` true), not `disabled` and not inside an
//   `inert` or `hidden` subtree. A radio group (same `name`, same form owner or tree) is one stop: its checked radio,
//   else its first. An `<iframe>` with a layout box and a media element with `controls` are stops. A rendered element
//   without a `tabindex` whose overflow on an axis is `auto` or `scroll`, that overflows on that axis and holds no
//   stop, is a stop, as the engine's keyboard-focusable scrollers are (Chromium 130 and later).
// - An **opaque** container is a custom element whose `shadowRoot` reads null (a closed root, or none): the walk cannot
//   see into it, records it in its tree position when it is rendered (a `display: contents` host by its content) and
//   walks its light children as usual.
// - `flat` is flat-tree order. `order` is the engine's sequential navigation order: the overlay's root, each slot and
//   each open shadow root is a focus navigation scope; within a scope the elements with a positive `tabindex` come
//   first in ascending order (ties in tree order), then the rest in tree order, and a nested scope's order is
//   inserted at its owner's place.
/** Whether `element` is a custom element whose shadow root the walk cannot read. */
export function isOpaque(element) {
    return element.localName.includes("-") && element.shadowRoot === null;
}
/** Whether `element` is opaque content: an opaque custom element, an `<iframe>`, or a media element with `controls`. */
export function isOpaqueContent(element) {
    return isOpaque(element) || element.localName === "iframe" || isMedia(element);
}
function isMedia(element) {
    return element instanceof HTMLMediaElement && element.hasAttribute("controls");
}
/**
 * Whether `element` is visible and rendered: `checkVisibility()` is false for an element with no layout box (the only
 * element whose client rects are empty, CSSOM) and in a subtree the engine skips, such as the content of a closed
 * `<details>` apart from its summary (which Chromium hides with `content-visibility`, keeping its client rects and its
 * `visibility`) and a `content-visibility: hidden` subtree (op 022, #57).
 */
function rendered(element) {
    return getComputedStyle(element).visibility === "visible" && element.checkVisibility();
}
/**
 * Whether the opaque host `element` is rendered (op 022 round 2, O2-01): its flat-tree parent shows its content
 * (`shows()`), and it is rendered as `rendered()` says, except that a host with `display: contents` has no box of its
 * own, so its `checkVisibility()` is false, yet its content renders where its parent's does. The parent is read first,
 * so no style of a host in a skipped subtree is computed (Chromium logs each such read on the console).
 */
function hostRendered(element) {
    if (!shows(flatParent(element)))
        return false;
    const style = getComputedStyle(element);
    return style.visibility === "visible" && (element.checkVisibility() || style.display === "contents");
}
/**
 * Whether the content of `element` (its children in the flat tree) is rendered: that of a `display: contents` element
 * is its flat-tree parent's; otherwise the element is rendered and does not skip its content, by its own
 * `content-visibility` or by the `::details-content` of a closed `<details>` (Chromium 156: the parent of a direct
 * child of a closed `details`, the `details` itself, passes `checkVisibility()`; only its `::details-content` reads
 * `content-visibility: hidden`).
 */
function shows(element) {
    const style = getComputedStyle(element);
    if (style.display === "contents")
        return shows(flatParent(element));
    return element.checkVisibility() && style.contentVisibility !== "hidden" && getComputedStyle(element, "::details-content").contentVisibility !== "hidden";
}
/** The parent of `element` in the flat tree: its assigned slot, else its parent element, else its shadow root's host. */
function flatParent(element) {
    return element.assignedSlot ?? element.parentElement ?? element.parentNode.host;
}
/**
 * Whether `element` is focusable by sequential navigation, apart from being rendered. An `<a>` without `href` and a
 * media element without `controls` read a `tabIndex` of 0 yet are stops only with a `tabindex` attribute (an
 * `<input type="hidden">` and an `<area>` have no layout box, so they are never rendered stops); an `<iframe>` reads
 * 0 as any other focusable element.
 */
function sequential(element) {
    if (element.matches(":disabled"))
        return false;
    if (isMedia(element))
        return true;
    if ((element.localName === "a" && !element.hasAttribute("href")) || element instanceof HTMLMediaElement)
        return element.hasAttribute("tabindex") && element.tabIndex >= 0;
    return element.tabIndex >= 0;
}
/** Whether `element` scrolls on an axis where it overflows. */
function scroller(element) {
    if (element.hasAttribute("tabindex"))
        return false;
    const style = getComputedStyle(element);
    const scrolls = (value) => value === "auto" || value === "scroll";
    return (scrolls(style.overflowX) && element.scrollWidth > element.clientWidth) || (scrolls(style.overflowY) && element.scrollHeight > element.clientHeight);
}
/** The children of `node` in the flat tree: a slot's assigned elements (or its fallback), a host's shadow root's. */
export function flatChildren(node) {
    if (node instanceof HTMLSlotElement) {
        const assigned = node.assignedElements();
        return assigned.length > 0 ? assigned : [...node.children];
    }
    if (node.shadowRoot !== null)
        return [...node.shadowRoot.children];
    return [...node.children];
}
/** A closed details exposes only its first summary unless its panel is eligible to render. */
function focusChildren(node) {
    if (!(node instanceof HTMLDetailsElement) || node.open)
        return flatChildren(node);
    const visibility = getComputedStyle(node, "::details-content").contentVisibility;
    if (visibility === "visible" || visibility === "auto")
        return flatChildren(node);
    const summary = [...node.children].find((child) => child instanceof HTMLElement && child.localName === "summary");
    return summary === undefined ? [] : [summary];
}
/** The radio buttons that form one group with `radio`, in its tree. */
function sameGroup(radio, other) {
    return other.name === radio.name && other.form === radio.form && other.getRootNode() === radio.getRootNode();
}
/**
 * Walks `root` (an element, itself not a candidate): its candidates in flat-tree order and in the engine's sequential
 * navigation order.
 */
export function walk(root) {
    const flat = [];
    const radios = [];
    /** Visits `element` and its flat subtree into `scope`; returns whether it holds a stop. */
    const visit = (element, scope) => {
        // An element that is not HTML (SVG, MathML) is walked for the HTML inside it (a foreignObject's) and is no
        // candidate; a `hidden` element has no box, nor has its subtree, so only `inert` needs a check.
        if (element.hasAttribute("inert"))
            return false;
        const html = element instanceof HTMLElement ? element : undefined;
        let holds = false;
        const at = flat.length;
        const mark = scope.length;
        if (html !== undefined && isOpaque(html)) {
            // A host counts only when it is rendered (op 022 round 2, O2-01): one in a subtree the engine skips, such as a
            // closed `<details>`, would otherwise end the cycle, and Tab past it would leave the overlay. Its light children
            // are walked either way. A host without a `tabindex` reads -1, which orders as 0 does: with the rest, in tree
            // order.
            if (hostRendered(html)) {
                const candidate = { element: html, kind: "opaque" };
                flat.push(candidate);
                scope.push({ tabIndex: html.tabIndex, candidate });
            }
        }
        else if (html !== undefined && sequential(html) && rendered(html)) {
            if (html instanceof HTMLInputElement && html.type === "radio" && html.name !== "") {
                const group = radios.filter((each) => sameGroup(html, each));
                radios.push(html);
                const [first] = group;
                if (first === undefined) {
                    const candidate = { element: html, kind: "stop" };
                    flat.push(candidate);
                    scope.push({ tabIndex: html.tabIndex, candidate });
                }
                else if (html.checked) {
                    // This radio is the group's checked one (a group has one at most): it takes the place of the group's first.
                    const candidate = { element: html, kind: "stop" };
                    flat[flat.findIndex((each) => each.element === first)] = candidate;
                    replace(scopes, first, candidate);
                }
                holds = true;
            }
            else {
                const candidate = { element: html, kind: "stop" };
                flat.push(candidate);
                scope.push({ tabIndex: html.tabIndex, candidate });
                holds = true;
            }
        }
        // A slot and an open shadow root are focus navigation scopes of their own, at their owner's place.
        const nested = element instanceof HTMLSlotElement || element.shadowRoot !== null;
        const inner = nested ? [] : scope;
        if (nested) {
            scopes.push(inner);
            scope.push({ tabIndex: 0, scope: inner });
        }
        let inside = false;
        for (const child of focusChildren(element))
            inside = visit(child, inner) || inside;
        // Stryker disable next-line ConditionalExpression: equivalent, a stop that also scrolls without a tabindex (a textarea) would be listed twice, side by side, which changes neither end of the cycle nor any explicit move (T025, reviews/phase-2/notes.md)
        if (!holds && !inside && html !== undefined && !isOpaque(html) && rendered(html) && scroller(html)) {
            // Before its subtree, in both orders: its nested scope, if it opened one, and any opaque container inside it.
            const candidate = { element: html, kind: "stop" };
            flat.splice(at, 0, candidate);
            scope.splice(mark, 0, { tabIndex: 0, candidate });
            holds = true;
        }
        return holds || inside;
    };
    const top = [];
    // The nested scopes, where a radio group can be: the walks start at the panel and at the body part, whose own
    // children (the header, body and footer parts, the end sentinel; the default slot) are no radio buttons.
    const scopes = [];
    for (const child of focusChildren(root))
        visit(child, top);
    return { flat, order: ordered(top) };
}
/** Replaces the entry of `element` in any scope with `candidate`. */
function replace(scopes, element, candidate) {
    for (const scope of scopes) {
        const index = scope.findIndex((each) => each.candidate?.element === element);
        // Stryker disable next-line ConditionalExpression: equivalent, the scopes without the radio give -1, and an assignment at -1 adds a property, no entry, which no array method reads (T025, reviews/phase-2/notes.md)
        if (index >= 0)
            scope[index] = { tabIndex: candidate.element.tabIndex, candidate };
    }
}
/**
 * A scope's candidates in sequential navigation order: positive `tabindex` first, ascending, then the rest, each in
 * tree order (the sort is stable, and the rest rank alike).
 */
function ordered(scope) {
    const rank = (entry) => (entry.tabIndex > 0 ? entry.tabIndex : Number.MAX_SAFE_INTEGER);
    return [...scope].sort((a, b) => rank(a) - rank(b)).flatMap((each) => (each.scope !== undefined ? ordered(each.scope) : each.candidate !== undefined ? [each.candidate] : []));
}
/** The deepest active element of the document, through open shadow roots; null when it is the body or nothing. */
export function deepActive() {
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement != null)
        active = active.shadowRoot.activeElement;
    return active === document.body ? null : active;
}
//# sourceMappingURL=focusable.js.map