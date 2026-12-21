// The container-tier rules of `ocelle-list-detail` (009 FR-025, FR-027, FR-034; research.md R-12; data-model.md
// § list-detail): the `*-below` grammar, the resolution of a length, the token default with its published fallback,
// the exclusive comparison and the tier choice. Pure functions; the element reads the computed font sizes and the
// token's computed value and passes them in. Internal, not an entry point.
/** The published value of `--ocelle-list-detail-collapse`, the fallback for a token value that does not parse. */
export const publishedCollapse = "40rem";
/** The published value of `--ocelle-list-detail-inspector-collapse`, the fallback for a token value that does not parse. */
export const publishedInspectorCollapse = "60rem";
/** ASCII whitespace (tab, line feed, form feed, carriage return, space), which the grammar trims. */
const ascii = /^[\t\n\f\r ]+|[\t\n\f\r ]+$/g;
/** The grammar of R-12: a unitless `0`, or digits with an optional fraction and a `px`, `rem` or `em` unit. */
const grammar = /^(?:0|([0-9]+(?:\.[0-9]+)?)(px|rem|em))$/i;
/** The length a `*-below` value gives after trimming ASCII whitespace, or none when it is not an accepted form. */
export function parseLength(value) {
    // Stryker disable next-line StringLiteral: equivalent, any text the grammar rejects gives none, as an absent value does
    const match = grammar.exec((value ?? "").replace(ascii, ""));
    if (match === null)
        return undefined;
    const [, number, unit] = match;
    // The unitless 0 matches neither group.
    if (unit === undefined)
        return { value: 0, unit: "px" };
    return { value: Number(number), unit: unit.toLowerCase() };
}
/** A length in px: `rem` at the root's computed font size, `em` at the host's. */
export function resolveLength(length, rootFontSize, hostFontSize) {
    if (length.unit === "rem")
        return length.value * rootFontSize;
    if (length.unit === "em")
        return length.value * hostFontSize;
    return length.value;
}
/** A threshold in px: the attribute when it parses, else the token's computed value when it parses, else the published value. */
export function threshold({ attribute, token, published, rootFontSize, hostFontSize }) {
    const length = parseLength(attribute) ?? parseLength(token) ?? parseLength(published) ?? { value: 0, unit: "px" };
    return resolveLength(length, rootFontSize, hostFontSize);
}
/** Whether a measured size is below a threshold: exclusive, so the wider layout applies at exactly the threshold. */
export function below(measured, at) {
    return measured < at;
}
/** The tier of data-model.md § list-detail. */
export function chooseTier({ measured, collapseAt, inspectorAt, narrow, hasInspector }) {
    if (narrow || below(measured, collapseAt))
        return "one";
    if (!hasInspector || below(measured, inspectorAt))
        return "two";
    return "three";
}
/** The panes a tier shows: every present pane in two or three columns; in one column the detail (and inspector) with `detail-open`, else the list. */
export function shownPanes(tier, detailOpen, hasInspector) {
    if (tier === "one" && !detailOpen)
        return ["list"];
    const panes = tier === "one" ? ["detail"] : ["list", "detail"];
    return hasInspector ? [...panes, "inspector"] : panes;
}
//# sourceMappingURL=tiers.js.map