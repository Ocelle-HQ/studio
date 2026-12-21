export interface PopoverRect {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
}
interface PlacementRegion extends PopoverRect {
    readonly side: "above" | "below" | "left" | "right" | "viewport";
}
interface PlacementOptions {
    readonly preferred: "above" | "below";
    readonly rtl: boolean;
    readonly gap: number;
    readonly minimumHeight: number;
    readonly preferredWidth: number;
}
/** Choose a region from available room and the surface's viewport-bounded preferred width. */
export declare function choosePopoverRegion(bounds: PopoverRect, anchor: PopoverRect, options: PlacementOptions): PlacementRegion;
/** Clamp the measured box inside the selected region, aligning to the anchor's logical start. */
export declare function positionPopover(region: PopoverRect, anchor: PopoverRect, { width, height }: {
    readonly width: number;
    readonly height: number;
}, rtl: boolean): {
    readonly left: number;
    readonly top: number;
};
export {};
