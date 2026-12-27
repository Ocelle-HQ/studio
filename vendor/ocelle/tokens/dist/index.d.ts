import type { TokenJson } from "./generate.ts";
import { records } from "./source.ts";
/** The name of a token of the source, without the `--ocelle-` prefix. */
export type TokenName = (typeof records)[number]["name"];
/** Every token name, in source order. */
export declare const tokenNames: readonly TokenName[];
/** The JSON export (`@ocelle/tokens/tokens.json`) as data. */
export declare const tokens: TokenJson;
/** The CSS custom property name of a token (`color-canvas` → `--ocelle-color-canvas`); throws for a name that is not a token. */
export declare function cssName(name: TokenName): string;
