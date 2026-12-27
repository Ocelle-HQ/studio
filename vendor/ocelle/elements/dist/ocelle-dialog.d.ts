import type { CSSResultGroup } from "lit";
import { OcelleOverlay } from "./overlay.ts";
/**
 * A modal dialog over the page, with a heading, a body, footer actions and a close control; Escape and the close
 * control ask the host first, which may keep it open.
 *
 * @tagname ocelle-dialog
 * @fires {CustomEvent<{ reason: "escape" | "close-button" }>} ocelle-dialog-close-request - The user asked to close the dialog, by Escape or the close control. Cancelable: cancelling it keeps the dialog open.
 * @fires {CustomEvent<{ reason: "escape" | "close-button" | "host" }>} ocelle-dialog-close - The dialog closed, once it has left the top layer and focus has returned, with the request's reason, or `host` when the host set `open` to false or the platform closed it.
 * @slot - The body: the dialog's content, which scrolls when it is taller than the space left.
 * @slot footer - The actions, laid out at the end of the panel; not rendered while empty.
 * @csspart panel - The panel, the native `<dialog>`.
 * @csspart heading - The visible heading, which holds the `label`.
 * @csspart body - The body around the default slot, a Tab stop while it overflows.
 * @csspart footer - The footer around the `footer` slot.
 * @csspart close-button - The close control, a native button named by `close-label`.
 * @cssprop --ocelle-dialog-inline-size - The dialog's preferred inline size, capped by `--ocelle-dialog-max-inline`; the reading measure (`--ocelle-measure-reading`) by default.
 */
export declare class OcelleDialog extends OcelleOverlay {
    static styles: CSSResultGroup;
    protected readonly eventPrefix: string;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-dialog": OcelleDialog;
    }
}
