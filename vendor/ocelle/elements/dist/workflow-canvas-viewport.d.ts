import { type CanvasClipReference } from "./workflow-canvas-custom-clip.ts";
import type { WorkflowCanvasPoint, WorkflowCanvasViewport } from "./workflow-canvas-types.ts";
export interface CanvasBounds {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
}
type CanvasClipContour = readonly [WorkflowCanvasPoint, ...WorkflowCanvasPoint[]];
interface CanvasEllipse {
    readonly x: number;
    readonly y: number;
    readonly radiusX: number;
    readonly radiusY: number;
}
interface CanvasClipGeometry {
    readonly bounds: CanvasBounds;
    readonly contours: readonly CanvasClipContour[];
    readonly ellipses: readonly CanvasEllipse[];
}
export interface CanvasClipMeasurement extends CanvasClipGeometry {
    readonly hasCustomClip?: boolean;
    contains(outline: CanvasBounds): boolean;
}
interface CanvasClipping extends CanvasClipGeometry {
    readonly hasConvexClip: boolean;
    readonly hasCustomClip: boolean;
    readonly customClipInputs: readonly Element[];
    readonly customClipReferences: readonly CanvasClipReference[];
    containsCustomOutline(outline: CanvasBounds): boolean;
}
export declare function composedAncestors(element: Element): Generator<Element>;
export declare function canvasContourCrossesOutline(contour: CanvasClipContour, outline: CanvasBounds): boolean;
export declare function canvasClipping(element: Element, { includeSurfaceBounds }?: {
    includeSurfaceBounds?: boolean | undefined;
}): CanvasClipping;
export declare function effectiveCanvasClip(element: Element): CanvasBounds;
export declare function isInsideCanvasClip(clip: CanvasBounds, target: CanvasBounds): boolean;
export declare function canvasBoundsOverlap(first: CanvasBounds, second: CanvasBounds): boolean;
export declare function canvasFitRooms(available: CanvasBounds, panel?: CanvasBounds): readonly CanvasBounds[];
export declare function canvasActionBounds(action: HTMLButtonElement, transform: DOMMatrix | null): CanvasBounds;
export declare function canvasControlOutline(control: HTMLElement): CanvasBounds | undefined;
export declare function canvasViewport(viewport: WorkflowCanvasViewport): WorkflowCanvasViewport;
export declare function canvasViewportPoint(point: WorkflowCanvasPoint, view: WorkflowCanvasViewport): WorkflowCanvasPoint;
export declare function canvasScreenInverse(map: SVGSVGElement): DOMMatrix | null;
export declare function canvasClipSections(outline: CanvasBounds, clip: CanvasClipGeometry): {
    halfWidth: number;
    halfHeight: number;
    centers: {
        x: number;
        y: number;
    }[];
    rows(column: number): Generator<number, any, any>;
    columns(): Generator<number, any, any>;
} | undefined;
export declare function canvasRevealViewport(view: WorkflowCanvasViewport, map: SVGSVGElement, action: HTMLButtonElement, measured?: CanvasClipMeasurement, visibleActions?: readonly CanvasBounds[]): WorkflowCanvasViewport | null;
export interface CanvasGestureFrame {
    readonly inverse: DOMMatrix;
    readonly width: number;
    readonly height: number;
}
export declare function canvasGestureFrame(map: SVGSVGElement): CanvasGestureFrame | null;
export declare function sameCanvasGestureFrame(first: CanvasGestureFrame, map: SVGSVGElement): boolean;
export declare function canvasGesturePoint(frame: CanvasGestureFrame, event: PointerEvent): DOMPoint;
export declare function canvasZoomViewport(view: WorkflowCanvasViewport, width: number, height: number, factor: number): WorkflowCanvasViewport;
interface CanvasFitNode extends WorkflowCanvasPoint {
    readonly width: number;
    readonly height: number;
}
export declare function canvasFitViewport(nodes: readonly CanvasFitNode[], width: number, height: number, padding: number): WorkflowCanvasViewport | null;
export {};
