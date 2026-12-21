import { LitElement } from "lit";
import "./ocelle-tooltip.ts";
/**
 * A state pill or a count badge: its text, with an optional leading icon, on its status's colours with the pill radius;
 * with `interactive` a toggle or filter button, with a link `href` a link.
 *
 * @tagname ocelle-pill-tag
 * @attr {"info" | "success" | "warning" | "danger" | "neutral"} status - The status the pill shows, in its colours: `info`, `success`, `warning`, `danger` or `neutral`. Absent, empty or any other value shows `neutral` and stays in the attribute as written.
 * @attr {"pill" | "badge"} variant - `pill`, the default, filled with the status ground; `badge`, outlined in the status colour with no fill, its text in tabular figures. Any other value is `pill` and stays in the attribute as written.
 * @attr {"default" | "compact"} density - `default` or `compact` (the extra-small text, line height `--ocelle-line-height-snug`, padding `--ocelle-space-1` / `--ocelle-space-2`). Any other value is `default` and stays in the attribute as written.
 * @attr {string} aria-label - On an interactive pill, moved onto the inner control (the host keeps no copy): its accessible name, over `label` and the text; an empty or whitespace-only value clears it. On a static pill it stays on the host.
 * @attr {string} aria-labelledby - On an interactive pill, moved onto the inner control: the ids, space-separated, of the elements that name it, resolved in the host's own tree, over `aria-label`; an empty value clears it.
 * @attr {string} aria-describedby - On an interactive pill, moved onto the inner control: the ids, space-separated, of the elements that describe it, resolved in the host's own tree; an empty value clears it.
 * @attr {string} aria-controls - On an interactive pill, moved onto the inner control: the ids, space-separated, of the elements it controls, resolved in the host's own tree; an empty value clears it.
 * @attr {string} aria-current - On an interactive pill, moved onto the inner control with any value; `"false"` or an empty value applies none. It draws no mark.
 * @attr {string} aria-pressed - On an interactive pill, moved and held; applied to the inner button as written in button mode only (a link cannot be pressed): `"true"` reports pressed and gives the pressed look, `"false"` not pressed, `"mixed"` mixed; an empty value clears it.
 * @attr {string} title - On an interactive pill, moved onto the inner control: the browser's own tooltip and description (the README advises against it). On a static pill it stays on the host.
 * @attr {string} data-ocelle-moved-aria-label - Element-owned mirror of the moved `aria-label`, so copies of the live DOM keep it; hosts do not write or remove it, and a pill made static gives it back as `aria-label`.
 * @attr {string} data-ocelle-moved-aria-labelledby - Element-owned mirror of the moved `aria-labelledby`; hosts do not write or remove it.
 * @attr {string} data-ocelle-moved-aria-describedby - Element-owned mirror of the moved `aria-describedby`; hosts do not write or remove it.
 * @attr {string} data-ocelle-moved-aria-controls - Element-owned mirror of the moved `aria-controls`; hosts do not write or remove it.
 * @attr {string} data-ocelle-moved-aria-current - Element-owned mirror of the moved `aria-current`; hosts do not write or remove it.
 * @attr {string} data-ocelle-moved-aria-pressed - Element-owned mirror of the moved `aria-pressed`, kept in link mode too; hosts do not write or remove it.
 * @attr {string} data-ocelle-moved-title - Element-owned mirror of the moved `title`; hosts do not write or remove it.
 * @cssstate pressed - While the pill is in button mode and its moved `aria-pressed` is `"true"`; never in link mode.
 * @cssstate current - While the pill is interactive and its moved `aria-current` is set to any value other than `"false"`.
 * @slot - The text. A static or disabled pill wraps a text that does not fit onto further lines; an enabled interactive pill truncates it with an ellipsis and shows it whole in a tooltip on hover and keyboard focus.
 * @slot icon - One decorative icon before the text (the slot convention), one line tall.
 * @csspart pill - The visual box: the padding, the colours, the border and the radius; on an interactive pill, the inner control itself.
 * @csspart control - The inner `<button>`, or the inner `<a>` in link mode, of an interactive pill.
 * @fires {MouseEvent} click - The native click of an interactive pill's inner control, retargeted to the element, once per activation; a disabled pill delivers none.
 * @fires {CustomEvent<Record<string, never>>} ocelle-pill-tag-activate - Dispatched from the element on each activation of an enabled interactive pill that delivers a `click` (a pointer click, Enter, Space in button mode, `click()`), before the `click` reaches any bubble-phase listener on the element or its ancestors; bubbles, composed and cancelable, `detail` `{}`. Calling `preventDefault()` on it cancels the click's default action (in link mode the navigation; in button mode the `click` is still delivered). Not dispatched for a link-mode click with Ctrl, Meta, Shift or Alt held, nor for a middle click, nor by a disabled or static pill.
 */
export declare class OcellePillTag extends LitElement {
    #private;
    static properties: {
        interactive: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        href: {
            type: StringConstructor;
            reflect: boolean;
        };
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        label: {
            type: StringConstructor;
        };
    };
    static styles: import("lit").CSSResult[];
    /**
     * Button mode: with it, or with a link-mode `href`, the pill is interactive; without either it is static, inert
     * content with no role of its own. Reflected.
     *
     * @default false
     */
    interactive: boolean;
    /**
     * The link's URL: a non-empty `href` that parses as a URL and is not a `javascript:` URL puts the pill in link mode
     * (an inner `<a>` with the `href` as written); any other value leaves it static, or in button mode with
     * `interactive`. Reflected.
     *
     * @default undefined
     */
    href: string | undefined;
    /**
     * Disabled, for an interactive pill: out of the tab order, reported disabled and not activated (no `click`, no
     * `ocelle-pill-tag-activate`), a link without its `href`, in the disabled look; no effect while the pill is static.
     * Reflected.
     *
     * @default false
     */
    disabled: boolean;
    /**
     * The accessible name of an interactive pill's inner control, trimmed; empty or whitespace-only counts as none, and the
     * name is then the text. It changes no visible text and has no effect while the pill is static. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    constructor();
    /**
     * The status the pill shows: the `status` attribute when it is one of `info`, `success`, `warning`, `danger` and
     * `neutral`, else `neutral`. Setting it writes the attribute as given.
     *
     * @default "neutral"
     */
    get status(): "info" | "success" | "warning" | "danger" | "neutral";
    set status(value: string);
    /**
     * The look: the `variant` attribute when it is `badge`, else `pill`. Setting it writes the attribute as given.
     *
     * @default "pill"
     */
    get variant(): "pill" | "badge";
    set variant(value: string);
    /**
     * The spacing: the `density` attribute when it is `compact`, else `default`. Setting it writes the attribute as given.
     *
     * @default "default"
     */
    get density(): "default" | "compact";
    set density(value: string);
    /** Focuses the inner control of an interactive pill; a static pill, which has none, takes no focus. */
    focus(options?: FocusOptions): void;
    /**
     * Clicks the inner control of an interactive pill, so the click passes through it and is guarded like any other (a
     * disabled pill ignores it); on a static pill, the element's own native click.
     */
    click(): void;
    /** Removed: the truncation observers end; a reconnection's update creates them again (R-09). */
    disconnectedCallback(): void;
    protected render(): unknown;
    /**
     * Relates the inner control to the resolved references, sets the custom states from the applied values, adopts the
     * interactive host sheet while the pill is interactive (and removes it while static), and gives focus to a new inner
     * control after a switch between button and link, in a microtask after the commit.
     */
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-pill-tag": OcellePillTag;
    }
}
