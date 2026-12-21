import { LitElement } from "lit";
/**
 * A native button in the Ocelle look, or a link that looks like one: three variants, two sizes, a flush look, the
 * ground it sits on, a label, a disabled and a busy state, an icon slot, link mode with `href`, and host ARIA moved onto
 * the inner control.
 *
 * @tagname ocelle-button
 * @attr {string} aria-expanded - Moved onto the inner control (the host keeps no copy): `"true"` reports expanded,
 * `"false"` collapsed, an empty value clears it; `removeAttribute` after the move changes nothing.
 * @attr {string} aria-controls - Moved onto the inner control: the ids, space-separated, of the elements it controls,
 * resolved in the host's own tree when set and when the element is connected; an empty value clears it.
 * @attr {string} aria-current - Moved onto the inner control with any value; `"false"` or an empty value clears it. It
 * draws no mark.
 * @attr {string} aria-haspopup - Moved onto the inner control: the kind of popup it opens; an empty value clears it.
 * @attr {string} aria-pressed - Moved onto the inner control in button mode only: `"true"` reports pressed, `"false"`
 * not pressed, an empty value clears it.
 * @attr {string} aria-label - Moved onto the inner control: its accessible name, over `label` and the content; an empty
 * or whitespace-only value clears it.
 * @attr {string} aria-labelledby - Moved onto the inner control: the ids, space-separated, of the elements that name
 * it, resolved in the host's own tree, over `aria-label`; an empty value clears it.
 * @attr {string} aria-describedby - Moved onto the inner control: the ids, space-separated, of the elements that
 * describe it, resolved in the host's own tree; an empty value clears it.
 * @attr {string} title - Moved onto the inner control: its native tooltip and description, or its name when nothing
 * else names it; an empty value clears it.
 * @attr {string} data-ocelle-moved-aria-expanded - Element-owned mirror of the moved `aria-expanded`, so copies of the
 * live DOM keep it; hosts do not write or remove it, and the element restores it when it is removed or changed.
 * @attr {string} data-ocelle-moved-aria-controls - Element-owned mirror of the moved `aria-controls`; hosts do not
 * write or remove it.
 * @attr {string} data-ocelle-moved-aria-current - Element-owned mirror of the moved `aria-current`; hosts do not write
 * or remove it.
 * @attr {string} data-ocelle-moved-aria-haspopup - Element-owned mirror of the moved `aria-haspopup`; hosts do not
 * write or remove it.
 * @attr {string} data-ocelle-moved-aria-pressed - Element-owned mirror of the moved `aria-pressed`; hosts do not write
 * or remove it.
 * @attr {string} data-ocelle-moved-aria-label - Element-owned mirror of the moved `aria-label`; hosts do not write or
 * remove it.
 * @attr {string} data-ocelle-moved-aria-labelledby - Element-owned mirror of the moved `aria-labelledby`; hosts do not
 * write or remove it.
 * @attr {string} data-ocelle-moved-aria-describedby - Element-owned mirror of the moved `aria-describedby`; hosts do
 * not write or remove it.
 * @attr {string} data-ocelle-moved-title - Element-owned mirror of the moved `title`; hosts do not write or remove it.
 * @cssstate expanded - While the moved `aria-expanded` is `"true"`.
 * @cssstate pressed - While the moved `aria-pressed` is `"true"`, in button mode only: a link has no pressed state.
 * @cssstate current - While the moved `aria-current` is set to any value other than `"false"`.
 * @slot - The label.
 * @slot icon - One icon before the label (the slot convention): `--ocelle-icon-size` square, decorative; hidden while
 * busy, the spinner in its place.
 * @csspart control - The inner `<button>`, or the inner `<a>` in link mode.
 * @fires {CustomEvent<Record<string, never>>} ocelle-button-activate - Dispatched from the element on each activation
 * that delivers a `click` (a pointer click, Enter, Space in button mode, `click()`), before the `click` reaches any
 * bubble-phase listener on the element or its ancestors; bubbles, composed and cancelable, `detail` `{}`. Calling
 * `preventDefault()` on it cancels the click's default action (in link mode the navigation; in button mode the
 * `click` is still delivered). Not dispatched for a link-mode click with Ctrl, Meta, Shift or Alt held, nor for a
 * middle click. A disabled or busy button dispatches neither.
 */
export declare class OcelleButton extends LitElement {
    #private;
    static properties: {
        variant: {
            type: StringConstructor;
            reflect: boolean;
        };
        size: {
            type: StringConstructor;
            reflect: boolean;
        };
        flush: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        ground: {
            type: StringConstructor;
            reflect: boolean;
        };
        label: {
            type: StringConstructor;
        };
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        initials: {
            type: StringConstructor;
            reflect: boolean;
        };
        busy: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        href: {
            type: StringConstructor;
            reflect: boolean;
        };
        target: {
            type: StringConstructor;
            reflect: boolean;
        };
        rel: {
            type: StringConstructor;
            reflect: boolean;
        };
        download: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    static styles: import("lit").CSSResult[];
    /**
     * The look: `primary` (filled), `secondary` (bordered on a surface) or `quiet` (bordered, no fill); absent or any
     * other value renders `secondary`. Reflected.
     *
     * @default undefined
     */
    variant: "primary" | "secondary" | "quiet" | undefined;
    /**
     * `default` (at least `--ocelle-target-min` in both dimensions) or `compact` (the compact text scale, at least 24 px
     * in both dimensions); absent or any other value renders `default`. Reflected.
     *
     * @default undefined
     */
    size: "default" | "compact" | undefined;
    /**
     * No inline padding, no border and no fill: a text-like control whose content starts at its inline start, with only
     * its hover surface and focus ring. Reflected.
     *
     * @default false
     */
    flush: boolean;
    /**
     * The ground the button sits on: `accent-low`, `inset`, `hover-bg` or `state` (a state ground) give a bordered
     * variant an `--ocelle-color-accent-strong` border; `chrome` gives the chrome look for the chrome grounds; absent or
     * any other value means the other main grounds. Reflected.
     *
     * @default undefined
     */
    ground: "accent-low" | "inset" | "hover-bg" | "state" | "chrome" | undefined;
    /**
     * The accessible name of the button, trimmed; empty or whitespace-only counts as none, and the name is then the
     * content. Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * Disabled: out of the tab order, reported disabled and not activated (no `click`, no `ocelle-button-activate`).
     * Reflected.
     *
     * @default false
     */
    disabled: boolean;
    /**
     * Decorative one- or two-grapheme initials for a named button without a slotted icon or label. Reflected.
     *
     * @default undefined
     */
    initials: string | undefined;
    /**
     * Busy: while a host waits for the result of an action the button is unavailable (in the tab order and focusable,
     * `aria-disabled`, not activated: no `click`, no `ocelle-button-activate`), reports `aria-busy`, and shows a spinner in
     * the icon's place (six turns in 4.8 s, then still; still under reduced motion); a busy link has no `href`.
     * `disabled` wins. Reflected.
     *
     * @default false
     */
    busy: boolean;
    /**
     * The link's URL: a non-empty `href` that parses as a URL and is not a `javascript:` URL puts the button in link mode
     * (an inner `<a>` with the `href` as written); any other value is button mode. Reflected.
     *
     * @default undefined
     */
    href: string | undefined;
    /**
     * The inner link's `target`, in link mode while available; with `_blank` and no `rel` the link gets `rel="noopener"`.
     * Reflected.
     *
     * @default undefined
     */
    target: string | undefined;
    /** The inner link's `rel`, in link mode while available. Reflected.
     *
     * @default undefined
     */
    rel: string | undefined;
    /** The inner link's `download`, in link mode while available. Reflected.
     *
     * @default undefined
     */
    download: string | undefined;
    constructor();
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    connectedCallback(): void;
    /**
     * Clicks the inner control, so the click passes through it and is guarded like any other: a disabled button ignores
     * it.
     */
    click(): void;
    protected render(): unknown;
    /**
     * Relates the inner control to the resolved references (`aria-labelledby` by `#labelledBy`) and sets the custom
     * states from the moved values.
     */
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-button": OcelleButton;
    }
}
