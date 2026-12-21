/** The eight token groups of FR-001; colour and elevation are theme-dependent. */
export type Group = "colour" | "type" | "space" | "shape" | "size" | "shell" | "elevation" | "motion";
export type Theme = "light" | "dark";
/** A value per theme. */
export interface Themed<T> {
    readonly light: T;
    readonly dark: T;
}
/** A foreground colour's contrast kind and intended grounds (A.8). */
export interface Contrast {
    readonly kind: "text" | "non-text";
    readonly grounds: readonly string[];
    readonly exempt?: true;
}
/** One token of the source (data-model.md § Token). */
export interface TokenRecord {
    readonly name: string;
    readonly group: Group;
    readonly value: string | Themed<string>;
    readonly ref?: readonly string[] | Themed<readonly string[]>;
    readonly contrast?: Contrast;
    /**
     * A duration of group `motion` that is a delay, not motion (operator decision C1, 2026-11-17: 008's tooltip-delay):
     * reduced motion leaves it, so the reduced-motion block and brand rule (f) skip it. Allowed only on a token of group
     * `motion` whose name ends in `-delay` (012 phase 4 round 2, O2-01: validateSource() refuses it elsewhere), and such
     * a token's value may be any one; every other motion value is a literal `<number>ms` duration, an angle or an
     * easing function (O2-02).
     */
    readonly delay?: true;
}
/** One change of the token source by key (data-model.md § Token overrides). */
export type TokenOverride = {
    readonly token: string;
    readonly light?: string;
    readonly dark?: string;
    readonly value?: string | Themed<string>;
    readonly ref?: readonly string[] | Themed<readonly string[]>;
    readonly contrast?: Contrast;
} | {
    readonly add: TokenRecord;
} | {
    readonly remove: string;
};
/** One token of the JSON export: full names, resolved values (contracts/token-package.md). */
export type JsonToken = {
    readonly name: string;
    readonly group: Group;
    readonly ref?: readonly string[] | Themed<readonly string[]>;
} & ({
    readonly light: string;
    readonly dark: string;
} | {
    readonly value: string;
});
/** The JSON export (`dist/tokens.json`). */
export interface TokenJson {
    readonly version: 1;
    readonly tokens: readonly JsonToken[];
}
/** The token names, in source order. */
export declare function names(source: readonly TokenRecord[]): string[];
/** A token's value in a theme with every `var(--ocelle-…)` reference replaced by its resolved value. */
export declare function resolve(source: readonly TokenRecord[], name: string, theme: Theme): string;
/** Throws, naming each token and rule, when the source breaks a rule of data-model.md § Token. */
export declare function validateSource(source: readonly TokenRecord[]): void;
/** The records with the overrides applied in order (data-model.md § Token overrides). */
export declare function applyOverrides(records: readonly TokenRecord[], overrides: readonly TokenOverride[]): TokenRecord[];
/**
 * The stylesheet text (research.md R-02, R-06): the font face, light and theme-independent values, dark twice, then
 * reduced motion, which sets every motion duration of the source to `0ms` (012 research.md R-07).
 */
export declare function css(source: readonly TokenRecord[]): string;
/** The JSON export (FR-008): full names, groups, resolved values, refs in full-name form. */
export declare function json(source: readonly TokenRecord[]): TokenJson;
