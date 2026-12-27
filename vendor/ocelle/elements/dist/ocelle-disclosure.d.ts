import { LitElement } from "lit";
import type { PropertyValues } from "lit";
import "./ocelle-icon.ts";
/**
 * A disclosure: a summary that opens and closes a panel inline, on native `details` and `summary` semantics.
 *
 * @tagname ocelle-disclosure
 * @attr {string} aria-label - Moved onto the summary: its accessible name, over the `summary` slot's text (while no
 * host `aria-labelledby` names it); an empty or whitespace-only value clears it.
 * @attr {string} aria-labelledby - Moved onto the summary: the ids, space-separated, of the elements that name it,
 * resolved in the host's own tree and related by element reference, over `aria-label` and the `summary` slot's text;
 * an empty value clears it.
 * @attr {string} aria-describedby - Moved onto the summary: the ids, space-separated, of the elements that describe
 * it, resolved in the host's own tree and related by element reference; an empty value clears it.
 * @attr {string} title - Moved onto the summary: its advisory title; an empty value clears it.
 * @attr {string} data-ocelle-moved-aria-label - Element-owned mirror of the moved `aria-label`, so copies of the live
 * DOM keep it; hosts do not write or remove it, and the element restores it when it is removed or changed.
 * @attr {string} data-ocelle-moved-aria-labelledby - Element-owned mirror of the moved `aria-labelledby`; hosts do not
 * write or remove it.
 * @attr {string} data-ocelle-moved-aria-describedby - Element-owned mirror of the moved `aria-describedby`; hosts do
 * not write or remove it.
 * @attr {string} data-ocelle-moved-title - Element-owned mirror of the moved `title`; hosts do not write or remove it.
 * @attr {"true" | "false"} aria-expanded - Mapped onto `open` and removed from the host: `"true"` opens, `"false"`
 * closes, any other value changes nothing. No mirror: `open` is the persisted state. Read after `open` at upgrade.
 * @cssstate open - While the disclosure is open.
 * @slot summary - The summary's content; with no host `aria-labelledby` or `aria-label`, its text alone names the
 * control (the summary is labelled by the slot's wrapper, so a slotted icon adds nothing); empty, the control has no
 * name. No interactive content.
 * @slot icon - An icon (`ocelle-icon` or a bare `svg`) that replaces the chevron (`chevron-end` closed, `chevron-down`
 * open) in both states; decorative, never labelled: its wrapper is hidden from assistive technology.
 * @slot - The panel's content.
 * @csspart details - The inner `details`.
 * @csspart summary - The summary control.
 * @csspart panel - The panel wrapper.
 * @fires {CustomEvent<{ open: boolean }>} ocelle-disclosure-toggle - After each change of the open state, whatever
 * caused it, in a later task after the attribute is reflected, with the new state. Changes made before the inner
 * `details`' native `toggle` runs are coalesced (always those of one task): at most one event per native `toggle`, with
 * the final state; none at upgrade or when the state ends where the last event left it. Bubbles, composed, not
 * cancelable.
 */
export declare class OcelleDisclosure extends LitElement {
    #private;
    static properties: {
        open: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    static styles: import("lit").CSSResult[];
    /**
     * Whether the panel is shown. Reflected: a user toggle, find in page and a script set the attribute alike, so server
     * markup and htmx morphs keep it.
     *
     * @default undefined
     */
    open: boolean | undefined;
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    connectedCallback(): void;
    /** Clicks the summary, so it toggles once. */
    click(): void;
    /** Focuses the summary (the shadow root has no `delegatesFocus`); before the first render it does nothing. */
    focus(options?: FocusOptions): void;
    /**
     * Notes whether this update closes the disclosure while focus is in the panel: the active element of the host's root
     * (retargeted, so a control in the panel whose focus is in its own shadow root counts) is in the host's light DOM.
     * Focus on the summary retargets to the host, which `contains` too; moving it to the summary again changes nothing.
     */
    protected willUpdate(changed: PropertyValues<this>): void;
    protected render(): unknown;
    /** Relates the summary to its name and description, sets the custom state and rescues focus out of a closed panel. */
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-disclosure": OcelleDisclosure;
    }
}
