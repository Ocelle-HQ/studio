import type { CSSResultGroup, PropertyDeclarations } from "lit";
import { OcelleOverlay } from "./overlay.ts";
/**
 * A modal side drawer: a full-height panel against the inline start or end edge of the viewport, with a heading, a
 * body, footer actions and a close control; Escape, the close control and a click on the backdrop ask the host first,
 * which may keep it open.
 *
 * @tagname ocelle-drawer
 * @fires {CustomEvent<{ reason: "escape" | "close-button" | "backdrop" }>} ocelle-drawer-close-request - The user asked to close the drawer, by Escape, the close control or a primary-button click on the backdrop. Cancelable: cancelling it keeps the drawer open.
 * @fires {CustomEvent<{ reason: "escape" | "close-button" | "backdrop" | "host" }>} ocelle-drawer-close - The drawer closed, once it has left the top layer and focus has returned, with the request's reason, or `host` when the host set `open` to false or the platform closed it.
 * @slot - The body: the drawer's content, which fills the panel between the heading and the footer and scrolls when it is taller.
 * @slot footer - The actions, laid out at the end of the panel; not rendered while empty.
 * @csspart panel - The panel, the native `<dialog>`.
 * @csspart heading - The heading, which holds the `label`; visually hidden with `heading-hidden`.
 * @csspart body - The body around the default slot, a Tab stop while it overflows.
 * @csspart footer - The footer around the `footer` slot.
 * @csspart close-button - The close control, a native button named by `close-label`.
 */
export declare class OcelleDrawer extends OcelleOverlay {
    #private;
    static properties: PropertyDeclarations;
    static styles: CSSResultGroup;
    /**
     * The inline edge of the viewport the drawer is placed against, in the drawer's direction: `start` (the left edge
     * under `dir="ltr"`, the right edge under `dir="rtl"`) or `end`. Any other value gives `start`. Reflected.
     *
     * @default "start"
     */
    side: "start" | "end";
    /**
     * The drawer's ground: `sheet`, or `chrome`, the chrome ground and ink in both themes. Any other value gives `sheet`.
     * Reflected.
     *
     * @default "sheet"
     */
    ground: "sheet" | "chrome";
    /**
     * Whether the heading is hidden visually: not painted and taking no space, but kept in the accessibility tree as the
     * drawer's heading, with the accessible name unchanged. Reflected.
     *
     * @default false
     */
    headingHidden: boolean;
    protected readonly eventPrefix: string;
    constructor();
    /** The slide from the drawer's own edge (FR-028): the start edge, the end edge with `side="end"`, mirrored under `rtl`. */
    protected keyframes(entering: boolean): Keyframe[];
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-drawer": OcelleDrawer;
    }
}
