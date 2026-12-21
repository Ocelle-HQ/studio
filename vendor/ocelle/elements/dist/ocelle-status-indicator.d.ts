import { LitElement } from "lit";
/**
 * A status dot in the colour of its tone, with an optional pulse ring around it, named by `label` or decorative.
 *
 * @tagname ocelle-status-indicator
 * @attr {"info" | "success" | "warning" | "danger" | "neutral"} tone - The status the dot shows, in its colour: `info`, `success`, `warning`, `danger` or `neutral`. Absent, empty or any other value shows `neutral` and stays in the attribute as written.
 * @csspart dot - The solid dot, never animated.
 * @csspart ring - The pulse ring around the dot, rendered only while `pulse` is set.
 */
export declare class OcelleStatusIndicator extends LitElement {
    #private;
    static properties: {
        label: {
            type: StringConstructor;
            reflect: boolean;
        };
        pulse: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    /** `tone` is observed, not a Lit property: its accessor parses the attribute, so its change updates the element. */
    static get observedAttributes(): string[];
    static styles: import("lit").CSSResult;
    /**
     * The accessible name, trimmed: a non-empty one exposes the indicator as one image with that name; empty,
     * whitespace-only or unset hides it from the accessibility tree, and the host then places text naming the state
     * beside it. The only way to name it: a host `aria-label` is not read. Reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * Runs the pulse: three growing, fading rings of `--ocelle-motion-pulse` each (4.8 s by default) when set, when the
     * indicator is connected or shown again with it set, and when reduced motion ends; then the dot stays solid. No
     * animation under `prefers-reduced-motion: reduce`. Reflected.
     *
     * @default undefined
     */
    pulse: boolean | undefined;
    /**
     * The status the dot shows: the `tone` attribute when it is one of `info`, `success`, `warning`, `danger` and
     * `neutral`, else `neutral`. Setting it writes the attribute as given.
     *
     * @default "neutral"
     */
    get tone(): "info" | "success" | "warning" | "danger" | "neutral";
    set tone(value: string);
    /** Every observed attribute requests an update, as `ocelle-brand-mark` does; `tone`, not a Lit property, needs it. */
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    /** Names the element from `label` alone: the host `aria-label` is never passed to `accessibleName` (plan decision 4). */
    protected updated(): void;
    protected render(): unknown;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-status-indicator": OcelleStatusIndicator;
    }
}
