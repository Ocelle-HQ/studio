/** The direction of an arrow key on an axis: 1 forward, -1 back, 0 not a move of the axis. */
function direction(key, axis, rtl) {
    const inline = rtl ? -1 : 1;
    if (axis !== "inline" && key === "ArrowDown")
        return 1;
    if (axis !== "inline" && key === "ArrowUp")
        return -1;
    if (axis !== "block" && key === "ArrowRight")
        return inline;
    if (axis !== "block" && key === "ArrowLeft")
        return -inline;
    return 0;
}
/** The index a key moves focus to, or null for a key that is not a move of this axis. */
export function target(key, move) {
    const { index, enabled } = move;
    const first = enabled.indexOf(true);
    if (key === "Home" || key === "End")
        return first === -1 ? null : key === "Home" ? first : enabled.lastIndexOf(true);
    const step = direction(key, move.axis, move.rtl);
    if (step === 0 || first === -1)
        return null;
    // The children in the order the key walks them from the focused one, coming round only when the parent wraps.
    const all = enabled.map((_, at) => at);
    const ahead = step === 1 ? all.slice(index + 1) : all.slice(0, index).reverse();
    // Stryker disable next-line MethodExpression,ArithmeticOperator: equivalent, `behind` is read only after every child `ahead` was found disabled, so a longer list that repeats them, or adds the focused child, finds the same child or falls back to it
    const behind = step === 1 ? all.slice(0, index) : all.slice(index + 1).reverse();
    return (move.wrap ? [...ahead, ...behind] : ahead).find((at) => enabled[at] === true) ?? index;
}
/** Whether a keydown is the parent's to handle: its target is one of `children` itself and it is not handled yet. */
export function owns(event, children) {
    return !event.defaultPrevented && children.includes(event.target);
}
/** The parent's keydown handling: the origin filter, the key map and the focus move. */
export class RovingController {
    #host;
    #options;
    constructor(host, options) {
        this.#host = host;
        this.#options = options;
        host.addController(this);
    }
    hostConnected() {
        this.#host.addEventListener("keydown", this.#keydown);
    }
    // Stryker disable next-line BlockStatement: equivalent, a detached host receives no keydown, and the listener a re-connected host adds again finds every key it shares with the first already handled (`owns` reads `defaultPrevented`)
    hostDisconnected() {
        this.#host.removeEventListener("keydown", this.#keydown);
    }
    #keydown = (event) => {
        const children = this.#options.children();
        if (!owns(event, children))
            return;
        const child = event.target;
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            this.#options.choose(child, event.key);
            return;
        }
        const rtl = getComputedStyle(this.#host).direction === "rtl";
        const index = target(event.key, { index: children.indexOf(child), enabled: children.map(this.#options.enabled), wrap: this.#options.wrap, rtl, axis: this.#options.axis });
        if (index === null)
            return;
        event.preventDefault();
        // Focus scrolls the child into view, its scroll margin included (FR-017).
        // `target` returns an index of `children` (equivalent to drop the guard; it only narrows the type).
        const next = children[index];
        if (next === undefined)
            return;
        // Stryker disable next-line ObjectLiteral,BooleanLiteral: equivalent in Chromium, whose focus heuristic shows the ring after a keyboard-driven focus() anyway
        next.focus({ focusVisible: true });
        this.#options.moved?.(next);
    };
}
//# sourceMappingURL=roving.js.map