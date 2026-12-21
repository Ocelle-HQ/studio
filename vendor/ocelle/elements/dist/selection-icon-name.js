// Slot changes for two controls can arrive in either order when the same SVG moves between them.
const artworkVisibility = new WeakMap();
function hideArtwork(icon, observer) {
    if (icon.getAttribute("aria-hidden") !== "true")
        icon.setAttribute("aria-hidden", "true");
    observer.takeRecords();
}
/** Keeps a bare slotted SVG's title out of a selection host's content-derived name. */
export class SelectionIconName {
    #artwork = new Set();
    slotChanged = (event) => {
        const slot = event.currentTarget;
        const next = new Set(slot.assignedElements().filter((icon) => icon.matches("svg")));
        for (const icon of next)
            this.#claim(icon);
        for (const icon of this.#artwork) {
            if (!next.has(icon))
                this.#release(icon);
        }
        this.#artwork = next;
    };
    #claim(icon) {
        const current = artworkVisibility.get(icon);
        if (current !== undefined) {
            current.owner = this;
            return;
        }
        // Hiding the wrapper alone removes the image but Chromium still uses a bare SVG's title in the name.
        const state = {
            owner: this,
            authored: icon.getAttribute("aria-hidden"),
            observer: new MutationObserver(() => {
                state.authored = icon.getAttribute("aria-hidden");
                hideArtwork(icon, state.observer);
            }),
        };
        artworkVisibility.set(icon, state);
        state.observer.observe(icon, { attributeFilter: ["aria-hidden"] });
        hideArtwork(icon, state.observer);
    }
    #release(icon) {
        const state = artworkVisibility.get(icon);
        if (state?.owner !== this)
            return;
        if (state.observer.takeRecords().length > 0)
            state.authored = icon.getAttribute("aria-hidden");
        state.observer.disconnect();
        if (state.authored === null)
            icon.removeAttribute("aria-hidden");
        else
            icon.setAttribute("aria-hidden", state.authored);
        artworkVisibility.delete(icon);
    }
}
//# sourceMappingURL=selection-icon-name.js.map