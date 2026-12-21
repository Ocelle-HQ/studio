/** The names of the set (FR-017). */
export type IconName = "chevron-start" | "chevron-end" | "chevron-up" | "chevron-down" | "arrow-start" | "arrow-end" | "menu" | "close" | "folder" | "file" | "search" | "table" | "copy" | "inbox" | "history" | "settings" | "notifications" | "appearance";
/** One shape of a drawing, on the 24-unit grid (data-model.md § Icon). */
export type Shape = {
    readonly kind: "line";
    readonly x1: number;
    readonly y1: number;
    readonly x2: number;
    readonly y2: number;
} | {
    readonly kind: "polyline";
    readonly points: string;
} | {
    readonly kind: "path";
    readonly d: string;
} | {
    readonly kind: "rect";
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly rx: number;
} | {
    readonly kind: "circle";
    readonly cx: number;
    readonly cy: number;
    readonly r: number;
};
/** One icon: whether it mirrors in right-to-left text, and its shapes. */
export interface Icon {
    readonly mirror: boolean;
    readonly shapes: readonly Shape[];
}
/** The drawings by name. */
export declare const icons: Readonly<Record<IconName, Icon>>;
/** The icon of exactly this name, or undefined for any other value (an unknown, empty, missing or differently written name). */
export declare function iconOf(name: string | null | undefined): Icon | undefined;
