/** Tracks, per slot of `host`'s shadow root, whether the slot is empty, and updates `host` when that changes. */
export class SlotState {
    #host;
    #empty = new Map();
    /** Re-reads every slot of the shadow root and asks for an update when one changed state. */
    #read = () => {
        let changed = false;
        for (const slot of this.#host.renderRoot.querySelectorAll("slot")) {
            const empty = slot.assignedNodes().every((node) => node.nodeType === Node.TEXT_NODE && node.data.trim() === "");
            if (this.#empty.get(slot.name) !== empty) {
                this.#empty.set(slot.name, empty);
                changed = true;
            }
        }
        if (changed)
            this.#host.requestUpdate();
    };
    #observer = new MutationObserver(this.#read);
    constructor(host) {
        this.#host = host;
        host.addController(this);
    }
    /** Whether the slot named `name` (`""` for the default slot) is empty; true until the slot is first read. */
    empty(name) {
        return this.#empty.get(name) ?? true;
    }
    hostConnected() {
        this.#host.renderRoot.addEventListener("slotchange", this.#read);
        this.#observer.observe(this.#host, {
            characterData: true,
            // Stryker disable next-line BooleanLiteral: equivalent, a child added to or removed from the host changes a slot's assigned nodes, which fires slotchange, so the child-list records only repeat that read
            childList: true,
            subtree: true,
        });
    }
}
//# sourceMappingURL=slot-state.js.map