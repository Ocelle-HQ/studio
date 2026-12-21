function clamp(value, start, end) {
    return Math.max(start, Math.min(value, end));
}
/** Choose a region from available room and the surface's viewport-bounded preferred width. */
export function choosePopoverRegion(bounds, anchor, options) {
    const { preferred, rtl, gap, minimumHeight, preferredWidth } = options;
    const above = { ...bounds, side: "above", bottom: clamp(anchor.top - gap, bounds.top, bounds.bottom) };
    const below = { ...bounds, side: "below", top: clamp(anchor.bottom + gap, bounds.top, bounds.bottom) };
    const left = { ...bounds, side: "left", right: clamp(anchor.left - gap, bounds.left, bounds.right) };
    const right = { ...bounds, side: "right", left: clamp(anchor.right + gap, bounds.left, bounds.right) };
    const adjacent = rtl ? [left, right] : [right, left];
    const choices = preferred === "above" ? [above, ...adjacent, below] : [below, above, ...adjacent];
    return choices.find((region) => {
        if (region.side === "left" || region.side === "right")
            return region.right - region.left >= preferredWidth;
        return region.bottom - region.top >= minimumHeight;
    }) ?? { ...bounds, side: "viewport" };
}
/** Clamp the measured box inside the selected region, aligning to the anchor's logical start. */
export function positionPopover(region, anchor, { width, height }, rtl) {
    return {
        left: clamp(rtl ? anchor.right - width : anchor.left, region.left, region.right - width),
        top: clamp(anchor.top, region.top, region.bottom - height),
    };
}
//# sourceMappingURL=anchored-popover-placement.js.map