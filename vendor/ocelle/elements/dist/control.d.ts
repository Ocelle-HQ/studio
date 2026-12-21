/** The `href` a control renders in link mode, as written, or undefined for button mode (FR-002; research.md R-02). */
export declare function linkHref(href: string | null | undefined, base: string): string | undefined;
/** A control's state (FR-003): available, unavailable (in the tab order, not activated) or disabled. */
export type ControlState = "available" | "unavailable" | "disabled";
/** The state of a control from its `disabled` and its unavailable condition (a busy button): disabled wins. */
export declare function controlState(disabled: boolean, unavailable: boolean): ControlState;
/** The element-owned host attribute that mirrors a moved attribute (research.md R-03). */
export declare function mirrorOf(name: string): string;
/**
 * The attributes a control moves from its host onto its inner control, with their mirrors (FR-004; research.md R-03).
 * The element observes `observed()`, hands every change of them to `handle` (a change of any other attribute is
 * ignored), calls `connected()` from its `connectedCallback` and reads the stored values with `get`; `changed` is told
 * the name of each moved attribute whose stored value was set or cleared.
 */
export declare class MovedAttributes {
    #private;
    constructor(host: HTMLElement, names: readonly string[], changed: (name: string) => void);
    /** The moved attributes and their mirrors, for the element's `observedAttributes`. */
    static observed(names: readonly string[]): string[];
    /** Handles a change of an observed attribute: a moved attribute is stored, a mirror restored. */
    handle(name: string, value: string | null): void;
    /** At the first connection (the upgrade), reads back the mirror of each attribute the host did not set. */
    connected(): void;
    /**
     * After the upgrade, moves and mirrors each listed attribute the host sets, as `handle()` does at upgrade, then reads
     * back the mirror of each name still not held, as `connected()` does (018 FR-035 (b)): an element whose inner control
     * appears after its upgrade (`ocelle-pill-tag` made interactive) calls it then. It may be called any number of times.
     */
    capture(): void;
    /**
     * Gives every held value back to the host (018 FR-035 (a)): each is written as its attribute with the value last set
     * (an off value such as `"false"` included; a cleared one is not held, so it is not written), its mirror removed and
     * the value forgotten, synchronously. The element must not hand the writes back to `handle()`: it calls this when its
     * inner control goes away (`ocelle-pill-tag` made static), and ignores the listed attributes from then on.
     */
    release(): void;
    /**
     * For an element with no inner control at its upgrade (a static `ocelle-pill-tag` from copied markup; 018 FR-035
     * (e)): writes each mirror back as its attribute unless the host sets that attribute, whose value then wins, and removes
     * every mirror. Nothing is held.
     */
    adoptMirrors(): void;
    /** The stored value of a moved attribute, as written, or undefined when none is held. */
    get(name: string): string | undefined;
}
/**
 * The elements an ID-reference value names, looked up in `host`'s own tree (its document or the shadow root it is in),
 * in order, ids not found skipped; none while `host` is not connected (research.md R-04).
 */
export declare function resolveIds(host: Element, value: string | undefined): Element[];
/**
 * Registers the host guard on `host`: a `click` or `auxclick` at the host whose composed path misses the inner control
 * (`control()`, null before the first render), or any while `available()` is false, is prevented and stopped. While
 * `active()` is false (018: a static `ocelle-pill-tag`, which has no inner control) the guard lets every event through
 * untouched; without it the guard is always active, as 012's elements call it.
 */
export declare function guardHost(host: HTMLElement, control: () => Element | null, available: () => boolean, active?: () => boolean): void;
/**
 * The shared control styles: the focus ring, a link without its underline, and the forced-colours table of research.md
 * R-12 (`ButtonText` in button mode, `LinkText` in link mode).
 */
export declare const controlStyles: import("lit").CSSResult;
