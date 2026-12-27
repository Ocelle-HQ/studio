/** The count an attribute value gives: decimal digits only after trimming, at most `Number.MAX_SAFE_INTEGER`. */
export declare function parseCount(value: string | null): number | undefined;
/** The count a property value gives: a safe integer of 0 or more, else none. */
export declare function validCount(value: unknown): number | undefined;
/** The lane's group name: the host's non-blank `aria-label`, else the title and the count text, else none. */
export declare function laneName(hostAriaLabel: string | null, label: string | undefined, count: number | undefined, countLabel: string | undefined): string | undefined;
