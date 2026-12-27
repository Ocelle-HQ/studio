// The package entry of @ocelle/tokens (FR-009, contracts/token-package.md): typed token names and the JSON data.
import { json, names } from "./generate.js";
import { records, source } from "./source.js";
const known = new Set(names(source));
/** Every token name, in source order. */
export const tokenNames = names(records);
/** The JSON export (`@ocelle/tokens/tokens.json`) as data. */
export const tokens = json(source);
/** The CSS custom property name of a token (`color-canvas` → `--ocelle-color-canvas`); throws for a name that is not a token. */
export function cssName(name) {
    if (!known.has(name))
        throw new Error(`unknown token ${name}`);
    return `--ocelle-${name}`;
}
//# sourceMappingURL=index.js.map