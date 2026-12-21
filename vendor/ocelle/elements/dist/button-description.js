// The tooltip and its description live outside the native control's shadow tree. Both exact parent checks
// establish the same authored root, even for an enclosing closed shadow root.
export function validSupplement(host, control, owner, node) {
    return control instanceof HTMLButtonElement
        && control.isConnected
        && owner.localName === "ocelle-tooltip"
        && host.parentElement === owner
        && node.parentElement === owner
        && node.slot === "description"
        && node.textContent !== "";
}
/** The native control's reflected description while a tooltip contributes a node. */
export class ButtonDescription {
    #title;
    clear() {
        this.#title?.remove();
    }
    compose(inner, authored, node, fallback) {
        if (authored.length > 0) {
            this.clear();
            return [...authored.filter((reference) => reference !== node), node];
        }
        if (fallback === undefined) {
            this.clear();
            return [node];
        }
        // Reflection supersedes the native title. Keep its description in a stable, private text reference.
        const reference = this.#title ??= inner.ownerDocument.createElement("span");
        reference.hidden = true;
        if (reference.textContent !== fallback)
            reference.textContent = fallback;
        if (reference.parentElement !== inner)
            inner.append(reference);
        return [reference, node];
    }
}
//# sourceMappingURL=button-description.js.map