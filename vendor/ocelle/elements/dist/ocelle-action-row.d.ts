import { LitElement } from "lit";
/**
 * An activatable row: a leading icon, a title, a description, tags and a trailing icon, activated by pointer or
 * keyboard with one `ocelle-action-row-activate` event that carries the row's id; a row or a card, bordered or flush,
 * on the ground the host states, a link with `href`, the current item of a list and an unavailable item.
 * A record link can also show plain end text and an unread mark with a localized description.
 *
 * @tagname ocelle-action-row
 * @attr {string} aria-label - Moved onto the inner control (the host keeps no copy): the row's accessible name, over
 * `label` and the title; an empty or whitespace-only value clears it; `removeAttribute` after the move changes nothing.
 * @attr {string} aria-labelledby - Moved onto the inner control: the ids, space-separated, of the elements that name
 * the row, resolved in the host's own tree when set and when the element is connected, over `aria-label`; an empty
 * value clears it.
 * @attr {string} aria-describedby - Moved onto the inner control: the ids, space-separated, of the elements that
 * describe the row, resolved in the host's own tree; it replaces the supporting description; an
 * empty value clears it.
 * @attr {string} title - Moved onto the inner control: its native tooltip, and its description when nothing else
 * describes the row; an empty value clears it.
 * @attr {string} data-ocelle-moved-aria-label - Element-owned mirror of the moved `aria-label`, so copies of the live
 * DOM keep it; hosts do not write or remove it, and the element restores it when it is removed or changed.
 * @attr {string} data-ocelle-moved-aria-labelledby - Element-owned mirror of the moved `aria-labelledby`; hosts do not
 * write or remove it.
 * @attr {string} data-ocelle-moved-aria-describedby - Element-owned mirror of the moved `aria-describedby`; hosts do
 * not write or remove it.
 * @attr {string} data-ocelle-moved-title - Element-owned mirror of the moved `title`; hosts do not write or remove it.
 * @slot - The title: the row's accessible name; supporting text and trailing artwork never join it.
 * @slot icon - One icon before the title (the slot convention): `--ocelle-icon-size` square, decorative.
 * @slot description - Elements whose text describes the row, after the title; an element without non-whitespace text
 * contributes nothing, and a slot with no such element takes no space.
 * @slot tags - Elements whose text describes the row after the description, laid out as one group with the trailing
 * icon; a slot with no element holding text takes no space.
 * @slot trailing - One icon at the end of the row (the slot convention), for example `arrow-end`.
 * @slot trailing-text - Plain end-aligned record text. It follows the description and tags in the accessible description.
 * @csspart control - The row's icon-and-title control: the inner `<button>`, or the inner `<a>` in link mode. It is not
 * the row's surface: the description, tags and trailing content are beside it, and `::part(control)` styles do not
 * reach the row's surface or border.
 * @csspart title - The title's wrapper, the row's name.
 * @csspart description - The description slot's wrapper.
 * @csspart tags - The tags slot's wrapper.
 * @fires {CustomEvent<{ rowId: string }>} ocelle-action-row-activate - Dispatched from the element on each activation
 * (a pointer click, Enter, Space in button mode, `click()`), before a link's navigation; bubbles, composed and
 * cancelable, `detail` `{ rowId }`, the current `row-id` or `""`; `preventDefault()` cancels a link's navigation. Not
 * dispatched for a Ctrl, Meta, Shift or Alt click or a middle click in link mode, nor while the row is unavailable.
 */
export declare class OcelleActionRow extends LitElement {
    #private;
    static properties: {
        rowId: {
            type: StringConstructor;
            reflect: boolean;
            attribute: string;
        };
        label: {
            type: StringConstructor;
        };
        layout: {
            type: StringConstructor;
            reflect: boolean;
        };
        presentation: {
            type: StringConstructor;
            reflect: boolean;
        };
        ground: {
            type: StringConstructor;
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
        current: {
            type: StringConstructor;
            reflect: boolean;
        };
        unreadLabel: {
            type: StringConstructor;
            reflect: boolean;
            attribute: string;
        };
        unavailable: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        busy: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    static styles: import("lit").CSSResult[];
    /**
     * The row's id, carried by its `ocelle-action-row-activate` event as `detail.rowId` (`""` when absent). Reflected as
     * `row-id`.
     *
     * @default undefined
     */
    rowId: string | undefined;
    /**
     * The accessible name of the row, trimmed; empty or whitespace-only counts as none, and the name is then the title.
     * Not reflected.
     *
     * @default undefined
     */
    label: string | undefined;
    /**
     * `row` (icon, title and description, then the tags and the trailing icon, on one line; the tags and the trailing
     * icon move to a second line together when the line cannot hold them), `card`, or `record` for a valid link.
     * Absent or any other value renders `row`. Reflected.
     *
     * @default undefined
     */
    layout: "row" | "card" | "record" | undefined;
    /**
     * `default` (a bordered row on a surface) or `flush` (no border and no surface, the compact navigation density);
     * absent or any other value renders `default`. Reflected.
     *
     * @default undefined
     */
    presentation: "default" | "flush" | undefined;
    /**
     * The ground the row sits on: `accent-low`, `inset`, `hover-bg` or `state` (a state ground) give a default row an
     * `--ocelle-color-accent-strong` border; `chrome` gives the chrome look for the chrome grounds; absent or any other
     * value means the other main grounds. Reflected.
     *
     * @default undefined
     */
    ground: "accent-low" | "inset" | "hover-bg" | "state" | "chrome" | undefined;
    /**
     * The link's URL: a non-empty `href` that parses as a URL and is not a `javascript:` URL makes the row a link (an
     * inner `<a>` with the `href` as written); any other value is button mode. Reflected.
     *
     * @default undefined
     */
    href: string | undefined;
    /**
     * The inner link's `target`, in link mode; with `_blank` and no `rel` the link gets `rel="noopener"`. Reflected.
     *
     * @default undefined
     */
    target: string | undefined;
    /** The inner link's `rel`, in link mode. Reflected.
     *
     * @default undefined
     */
    rel: string | undefined;
    /**
     * `page` or `true`: the row is the current item, reported as `aria-current` with that value on the inner control and
     * drawn with an inline-start bar in `--ocelle-color-current`. A record link also emphasizes the title and keeps the
     * shared resting and hover surface. Other layouts use `--ocelle-color-accent-low`, or `--ocelle-color-chrome-hover`
     * on chrome, for the current surface. Absent or any other value is not current. Reflected.
     *
     * @default undefined
     */
    current: "page" | "true" | undefined;
    /**
     * A nonblank localized description that shows the record link's unread mark. Reflected as `unread-label`.
     *
     * @default undefined
     */
    unreadLabel: string | undefined;
    /**
     * Unavailable: the row exists but cannot be used right now. Its inner control stays in the tab order, reports
     * `aria-disabled="true"`, keeps its name and description and is not activated (no event, no click past the element,
     * no navigation: a link row has no `href`); it shows the disabled ink and no hover. Reflected.
     *
     * @default false
     */
    unavailable: boolean;
    /**
     * Busy: the row's content is updating; its inner control reports `aria-busy`, and activation still dispatches the
     * event. Reflected.
     *
     * @default false
     */
    busy: boolean;
    constructor();
    attributeChangedCallback(name: string, old: string | null, value: string | null): void;
    connectedCallback(): void;
    disconnectedCallback(): void;
    /** Clicks the inner control, so the click passes through it and the row is activated as by any other click. */
    click(): void;
    protected render(): unknown;
    /** Relates the inner control to its name and description elements (research.md R-04, R-05). */
    protected updated(): void;
}
declare global {
    interface HTMLElementTagNameMap {
        "ocelle-action-row": OcelleActionRow;
    }
}
