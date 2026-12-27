import type { WorkflowCanvasPoint as Point } from "./workflow-canvas-types.ts";
import type { CanvasBounds as Bounds } from "./workflow-canvas-viewport.ts";
import type { Contour, Rule } from "./workflow-canvas-clip-geometry.ts";
type Tree = Document | ShadowRoot;
export interface CanvasClipReference {
    readonly root: Tree;
    readonly id: string;
}
export interface CanvasCustomClip {
    readonly kind: "unapplied" | "unverified" | "shape";
    readonly inputs: readonly Element[];
    readonly references: readonly CanvasClipReference[];
    contains(outline: Bounds): boolean;
}
export declare const unverifiedCanvasClip: CanvasCustomClip;
export declare class CanvasPathCache {
    #private;
    read(data: string, rule: Rule): readonly Contour[] | undefined;
}
export declare function hasUnverifiedCanvasPaint(style: CSSStyleDeclaration, allowVerifiedHostFilter?: boolean): boolean;
type SvgProperty = (name: string) => string;
export declare function readCanvasSvgPath(geometry: Element, property: SvgProperty): {
    data: string;
    rule: Rule;
} | undefined;
export declare function readCanvasCustomClip(element: Element, clipPath: string, border: Bounds, scale: Point | undefined, referenceBox: (box: string | undefined) => Bounds | undefined): CanvasCustomClip;
export {};
