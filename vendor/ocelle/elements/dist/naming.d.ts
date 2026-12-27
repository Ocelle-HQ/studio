/**
 * The element's accessible name: when the host has an `aria-label` attribute it alone decides (its value when it
 * holds a non-whitespace character, else none); otherwise the trimmed `label` when non-empty, else none.
 */
export declare function accessibleName(label: string | undefined, hostAriaLabel: string | null): string | undefined;
/**
 * Sets the element's internals: when it is drawable and named, one `img` with that name and not hidden; otherwise
 * hidden, with no role and no name, so the host (which commonly carries an `id`) is not exposed as an empty generic
 * node. A host `aria-hidden="true"` still hides it in every case (ARIA precedence over internals).
 */
export declare function expose(internals: ElementInternals, name: string | undefined, drawable: boolean): void;
