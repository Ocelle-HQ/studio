import type { WorkflowCanvasPoint as Point } from "./workflow-canvas-types.ts";
import type { CanvasBounds as Bounds } from "./workflow-canvas-viewport.ts";
export type Rule = "evenodd" | "nonzero";
export interface Bezier {
    readonly kind: "bezier";
    readonly points: readonly [Point, Point, ...Point[]];
}
export interface Arc {
    readonly kind: "arc";
    readonly first: Point;
    readonly last: Point;
    readonly center: Point;
    readonly u: Point;
    readonly v: Point;
    readonly angle: number;
    readonly sweep: number;
}
export type Segment = Bezier | Arc;
export type Contour = readonly [Segment, ...Segment[]];
export declare const maxWork = 12000;
export declare function split(segment: Segment, fraction: number): readonly [Segment, Segment];
export declare function stationaryFractions(segment: Segment, axis: "x" | "y"): number[];
export declare function segmentBounds(segment: Segment): Bounds;
interface MeasuredSegment {
    readonly segment: Segment;
    readonly bounds: Bounds;
}
export declare function outlineWinding(geometry: readonly MeasuredSegment[], outline: Bounds, work: {
    left: number;
}): number | undefined;
export declare function separatedPieces(a: Segment, b: Segment, work: {
    left: number;
}, join?: Point, depth?: number): boolean;
export declare function effectiveBoundaries(contours: readonly Contour[], rule: Rule): readonly Contour[] | undefined;
export {};
