import { LitElement } from "lit";
import type { CSSResultGroup, PropertyDeclarations } from "lit";
import "./ocelle-icon.ts";
/** Why an overlay closed: a request's reason, or `host` when the host or the platform closed it. */
export type CloseReason = "escape" | "close-button" | "backdrop" | "host";
/**
 * The internal base of `ocelle-dialog` and `ocelle-drawer`: a modal native `<dialog>` in the open shadow root, shown
 * while `open` is true.
 */
export declare class OcelleOverlay extends LitElement {
    #private;
    static properties: PropertyDeclarations;
    /** `aria-label` is observed, not a property: a host `aria-label` names the overlay (R-08). */
    static get observedAttributes(): string[];
    static styles: CSSResultGroup;
    /**
     * Whether the overlay is shown, modally in the top layer; setting it shows or closes the overlay, and the overlay
     * sets it to false whenever it closes. Reflected.
     *
     * @default false
     */
    open: boolean;
    /**
     * The overlay's heading and accessible name; a host `aria-label` names it instead when present. A label is required.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * The accessible name of the close control, in the host's language.
     *
     * @default "Close"
     */
    closeLabel: string;
    /** The event prefix, `ocelle-<element>`, that each subclass sets. */
    protected readonly eventPrefix: string;
    constructor();
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    connectedCallback(): void;
    disconnectedCallback(): void;
    protected render(): unknown;
    protected firstUpdated(): void;
    /** The state follows `open` (FR-004); in any other combination there is nothing to do. */
    protected updated(): void;
    /**
     * A subclass's own close request, such as the drawer's backdrop click (R-07): asked only while the overlay is open,
     * so a request during the exit, or once closed, dispatches nothing (R-02, R-06).
     */
    protected requestClose(reason: CloseReason): void;
    /** The keyframes of the entry (`entering`) or the exit, run on the panel. */
    protected keyframes(entering: boolean): Keyframe[];
}
