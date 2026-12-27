// The element can be unresolved and the defining entry can arrive from a separate bundle. Both copies use its state.
const key = Symbol.for("ocelle.tooltip.button");
function readiness(target) {
    const existing = target[key];
    if (existing !== undefined)
        return existing;
    const state = { callbacks: new Set() };
    Object.defineProperty(target, key, { value: state });
    return state;
}
export function tooltipButton(target) {
    return target[key]?.capability;
}
/** Observes later render changes. The caller also checks for a control already rendered on this exact host. */
export function watchTooltipButton(target, changed) {
    const { callbacks } = readiness(target);
    callbacks.add(changed);
    return () => { callbacks.delete(changed); };
}
export function publishTooltipButton(target, capability) {
    const state = readiness(target);
    const control = capability.control;
    const root = target.getRootNode();
    if (state.capability === capability && state.control === control && state.root === root)
        return;
    state.capability = capability;
    state.control = control;
    state.root = root;
    for (const callback of [...state.callbacks])
        callback();
}
//# sourceMappingURL=tooltip-button.js.map