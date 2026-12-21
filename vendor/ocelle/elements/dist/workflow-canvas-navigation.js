export function workflowCanvasEntryId(order, eligibleIds, selectedId) {
    if (selectedId !== null && eligibleIds.has(selectedId))
        return selectedId;
    return order.find((id) => eligibleIds.has(id)) ?? null;
}
export function navigateWorkflowCanvas(order, eligibleIds, currentId, key) {
    const eligibleOrder = order.filter((id) => eligibleIds.has(id));
    const currentIndex = eligibleOrder.indexOf(currentId);
    if (currentIndex === -1)
        return null;
    switch (key) {
        case "Home":
            return eligibleOrder[0] ?? null;
        case "End":
            return eligibleOrder.at(-1) ?? null;
        case "ArrowLeft":
        case "ArrowUp":
            return eligibleOrder[currentIndex - 1] ?? null;
        case "ArrowRight":
        case "ArrowDown":
            return eligibleOrder[currentIndex + 1] ?? null;
    }
}
export function recoverWorkflowCanvasFocus(previousOrder, eligibleIds, previousId) {
    if (eligibleIds.has(previousId))
        return previousId;
    const previousIndex = previousOrder.indexOf(previousId);
    if (previousIndex === -1)
        return null;
    const isEligible = (id) => eligibleIds.has(id);
    // If the forward search fails, every eligible survivor precedes previousId.
    return previousOrder.slice(previousIndex + 1).find(isEligible)
        ?? previousOrder.findLast(isEligible)
        ?? null;
}
export function workflowCanvasRevealTarget(pending, eligibleIds, currentGeneration, currentFocusEpoch) {
    if (pending?.generation !== currentGeneration
        || pending.focusEpoch !== currentFocusEpoch
        || !eligibleIds.has(pending.nodeId))
        return null;
    return pending.nodeId;
}
//# sourceMappingURL=workflow-canvas-navigation.js.map