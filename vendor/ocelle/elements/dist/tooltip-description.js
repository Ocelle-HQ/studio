// The tooltip writes plain text and may have to reattach the node. Check ownership after those DOM operations,
// before offering the description to the button. A connected span belongs to its parent's authored tree.
export function ownsDescription(owner, root, retained, span) {
    return retained === span && span.parentElement === owner && span.isConnected && span.getRootNode() === root
        && span.slot === "description" && span.textContent !== "";
}
//# sourceMappingURL=tooltip-description.js.map