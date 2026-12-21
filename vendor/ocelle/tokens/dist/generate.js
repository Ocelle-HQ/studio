const prefix = "--ocelle-";
const themes = ["light", "dark"];
/** The theme-dependent groups (FR-001). */
const themedGroups = new Set(["colour", "elevation"]);
/** The tokens spec Appendix A.6 excludes (FR-003). */
const excluded = new Set(["color-proto", "color-proto-bg", "font-size-ui", "font-size-body", "font-size-title", "radius-3"]);
/** The one token that may carry `contrast.exempt` (FR-017; landing L1-01). */
const exemptToken = "color-disabled-ink";
const namePattern = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
/** A token reference inside a value; the name is group 1. */
const reference = /var\(--ocelle-([a-z0-9]+(?:-[a-z0-9]+)*)\)/g;
/** A value that is exactly one token reference. */
const soleReference = /^var\(--ocelle-([a-z0-9]+(?:-[a-z0-9]+)*)\)$/;
const hex = /^#[0-9A-Fa-f]{6}$/;
/** A duration in milliseconds, as a motion token states one (`120ms`). */
const duration = /^\d+(?:\.\d+)?ms$/;
/**
 * A motion value that is no duration (012 plan decision 29 as amended by phase 4 round 2, O2-02; a closed list): a
 * literal angle, or an easing function or keyword.
 */
const notDuration = /^(?:\d+(?:\.\d+)?(?:deg|grad|rad|turn)|(?:cubic-bezier|steps|linear)\(.*\)|linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end)$/;
const translucent = /^rgb\(\d{1,3} \d{1,3} \d{1,3} \/ (?:0|1|0?\.\d+)\)$/;
/** A record's value in a theme (its one value for a theme-independent token). */
function valueIn(record, theme) {
    return typeof record.value === "string" ? record.value : record.value[theme];
}
/** The token names a value references, each once, in order of appearance. */
function references(value) {
    return [...new Set([...value.matchAll(reference)].map((match) => String(match[1])))];
}
/** A delay (operator decision C1; phase 4 round 2, O2-01): marked `delay: true`, of group `motion`, named `-delay`. */
function isDelay(record) {
    return record.delay === true && record.group === "motion" && record.name.endsWith("-delay");
}
function isList(ref) {
    return Array.isArray(ref);
}
/** The records by name; the first record of a name wins (a duplicate fails validation). */
function index(source) {
    const byName = new Map();
    for (const record of source)
        if (!byName.has(record.name))
            byName.set(record.name, record);
    return byName;
}
/** The token names, in source order. */
export function names(source) {
    return source.map((record) => record.name);
}
function resolveIn(byName, name, theme, path) {
    const record = byName.get(name);
    if (record === undefined)
        throw new Error(`unknown token ${name}`);
    if (path.includes(name))
        throw new Error(`reference cycle ${[...path, name].join(" -> ")}`);
    return valueIn(record, theme).replace(reference, (_, ref) => resolveIn(byName, ref, theme, [...path, name]));
}
/** A token's value in a theme with every `var(--ocelle-…)` reference replaced by its resolved value. */
export function resolve(source, name, theme) {
    return resolveIn(index(source), name, theme, []);
}
/**
 * The problems of one ref against the references of its value: unknown names first, then a set that differs. `found`
 * has each name once (references()), so a ref of the same length that holds every found name has no duplicate.
 */
function refProblems(at, ref, found, label, value) {
    const same = ref.length === found.length && found.every((name) => ref.includes(name));
    return same ? [] : [`${at}: ${label} [${ref.join(", ")}] is not the set of references in the ${value} [${found.join(", ")}]`];
}
/** The problems of a colour token's value in one theme (data-model.md § Token, *Validation*). */
function colourProblems(at, record, theme, byName) {
    const value = valueIn(record, theme);
    const overlay = record.name === "color-overlay";
    if (hex.test(value) || (overlay && translucent.test(value)))
        return [];
    const sole = soleReference.exec(value);
    if (sole === null)
        return [`${at}: ${theme} value ${value} is not a 6-digit hex colour${overlay ? ", rgb(… / α)" : ""} or one colour token reference`];
    const target = byName.get(String(sole[1]));
    if (target === undefined || (target.group === "colour" && target.name !== "color-scheme"))
        return [];
    return [`${at}: ${theme} value references ${target.name}, which is not a colour`];
}
/** The problems a record has on its own and against the names of the source (no resolution). */
function recordProblems(record, byName, seen) {
    const at = `token ${record.name}`;
    const found = [];
    if (!namePattern.test(record.name))
        found.push(`${at}: name is not lower-case words joined by hyphens`);
    if (seen.has(record.name))
        found.push(`${at}: duplicate name`);
    seen.add(record.name);
    if (excluded.has(record.name))
        found.push(`${at}: excluded token (spec Appendix A.6)`);
    const themed = themedGroups.has(record.group);
    const perTheme = typeof record.value !== "string";
    if (!themed && perTheme)
        found.push(`${at}: group ${record.group} is theme-independent but the value is per theme`);
    if (themed && !perTheme)
        found.push(`${at}: group ${record.group} is theme-dependent but the value is not per theme`);
    const { ref } = record;
    const named = ref === undefined ? [] : isList(ref) ? ref : [...ref.light, ...ref.dark];
    for (const name of new Set(named))
        if (!byName.has(name))
            found.push(`${at}: ref names an unknown token ${name}`);
    if (typeof record.value === "string") {
        if (ref !== undefined && !isList(ref))
            found.push(`${at}: ref is per theme but the value is not`);
        else
            found.push(...refProblems(at, ref ?? [], references(record.value), "ref", "value"));
    }
    else if (ref !== undefined && isList(ref)) {
        found.push(`${at}: value is per theme but the ref is not`);
    }
    else {
        for (const theme of themes)
            found.push(...refProblems(at, ref?.[theme] ?? [], references(record.value[theme]), `${theme} ref`, `${theme} value`));
    }
    for (const ground of record.contrast?.grounds ?? [])
        if (!byName.has(ground))
            found.push(`${at}: ground names an unknown token ${ground}`);
    if (record.contrast !== undefined && record.group !== "colour")
        found.push(`${at}: contrast on a token outside the colour group`);
    if (record.contrast?.exempt !== undefined && record.name !== exemptToken)
        found.push(`${at}: exempt is allowed only on ${exemptToken}`);
    if (record.delay === true && !isDelay(record))
        found.push(`${at}: delay: true is allowed only on a motion token whose name ends in -delay`);
    if (record.group === "motion" && typeof record.value === "string" && !isDelay(record) && !duration.test(record.value) && !notDuration.test(record.value)) {
        found.push(`${at}: value ${record.value} of group motion is not a literal <number>ms duration, an angle or an easing function`);
    }
    if (record.group === "colour" && perTheme) {
        if (record.name === "color-scheme") {
            if (valueIn(record, "light") !== "light" || valueIn(record, "dark") !== "dark")
                found.push(`${at}: value must be light in light and dark in dark`);
        }
        else {
            for (const theme of themes)
                found.push(...colourProblems(at, record, theme, byName));
        }
    }
    return found;
}
/** For each token on a reference cycle, in source order: the cycle from it back to it. */
function cycleProblems(source) {
    const edges = new Map();
    for (const record of source) {
        if (!edges.has(record.name))
            edges.set(record.name, themes.flatMap((theme) => references(valueIn(record, theme))));
    }
    const found = [];
    for (const start of edges.keys()) {
        const visited = new Set();
        const walk = (name, path) => {
            // Stryker disable next-line ArrayDeclaration: equivalent, walk() only gets a name of edges (a start, or a next that passed edges.has below), so the default never applies
            for (const next of edges.get(name) ?? []) {
                if (next === start)
                    return [...path, next];
                if (visited.has(next) || !edges.has(next))
                    continue;
                visited.add(next);
                const cycle = walk(next, [...path, next]);
                if (cycle !== undefined)
                    return cycle;
            }
            return undefined;
        };
        const cycle = walk(start, [start]);
        if (cycle !== undefined)
            found.push(`token ${start}: reference cycle ${cycle.join(" -> ")}`);
    }
    return found;
}
/** The opacity rules, on resolved values: contrast only on opaque colours, grounds opaque in both themes. */
function opacityProblems(source) {
    const opaque = (name) => themes.every((theme) => hex.test(resolve(source, name, theme)));
    const found = [];
    for (const record of source) {
        if (record.contrast === undefined)
            continue;
        const at = `token ${record.name}`;
        if (!opaque(record.name))
            found.push(`${at}: contrast on a colour that is not opaque in both themes`);
        for (const ground of record.contrast.grounds)
            if (!opaque(ground))
                found.push(`${at}: ground ${ground} is not opaque in both themes`);
    }
    return found;
}
/** Throws, naming each token and rule, when the source breaks a rule of data-model.md § Token. */
export function validateSource(source) {
    const byName = index(source);
    const seen = new Set();
    const problems = [...source.flatMap((record) => recordProblems(record, byName, seen)), ...cycleProblems(source)];
    if (problems.length === 0)
        problems.push(...opacityProblems(source));
    if (problems.length > 0)
        throw new Error(`invalid token source: ${problems.join("; ")}`);
}
/** The records with the overrides applied in order (data-model.md § Token overrides). */
export function applyOverrides(records, overrides) {
    let result = [...records];
    const at = (name) => result.findIndex((record) => record.name === name);
    for (const change of overrides) {
        if ("add" in change) {
            if (at(change.add.name) !== -1)
                throw new Error(`token override adds ${change.add.name}, which already exists`);
            result = [...result, change.add];
        }
        else if ("remove" in change) {
            if (at(change.remove) === -1)
                throw new Error(`token override removes an unknown token ${change.remove}`);
            result = result.filter((record) => record.name !== change.remove);
        }
        else {
            const position = at(change.token);
            const record = result[position];
            if (record === undefined)
                throw new Error(`token override names an unknown token ${change.token}`);
            let value = change.value ?? record.value;
            if (change.light !== undefined || change.dark !== undefined) {
                const both = typeof value === "string" ? { light: value, dark: value } : value;
                value = { light: change.light ?? both.light, dark: change.dark ?? both.dark };
            }
            const replaced = {
                ...record,
                value,
                ...(change.ref === undefined ? {} : { ref: change.ref }),
                ...(change.contrast === undefined ? {} : { contrast: change.contrast }),
            };
            result = result.with(position, replaced);
        }
    }
    return result;
}
/** One declaration line of the stylesheet. */
function declaration(indent, name, value) {
    return `${indent}${prefix}${name}: ${value};\n`;
}
/**
 * The brand font's face (research.md R-06, FR-012): the vendored variable font by a URL relative to the stylesheet,
 * which the build places beside it in `dist/fonts/` (constitution IV: nothing from a CDN or a font service).
 */
const fontFace = "@font-face {\n" +
    '  font-family: "Schibsted Grotesk";\n' +
    '  src: url("./fonts/SchibstedGrotesk-wght.woff2") format("woff2");\n' +
    "  font-weight: 400 900;\n" +
    "  font-style: normal;\n" +
    "  font-display: swap;\n" +
    "}\n\n";
/**
 * The motion durations of a source, in source order: every record of group `motion` whose value is a literal `ms`
 * duration (012 research.md R-07, plan decision 29), so `motion-turn` (an angle) and `easing-standard` are not among
 * them, except the delays (operator decision C1: `delay: true`, 008's tooltip-delay). Only a motion token named
 * `-delay` is a delay, so a misplaced marker exempts nothing; validateSource() refuses it, and any other motion value
 * that is not a literal `ms` duration, an angle or an easing function (012 phase 4 round 2, O2-01, O2-02).
 */
function motionDurations(source) {
    return source.filter((record) => record.group === "motion" && !isDelay(record) && typeof record.value === "string" && duration.test(record.value));
}
/**
 * The stylesheet text (research.md R-02, R-06): the font face, light and theme-independent values, dark twice, then
 * reduced motion, which sets every motion duration of the source to `0ms` (012 research.md R-07).
 */
export function css(source) {
    const dark = source.filter((record) => typeof record.value !== "string" && record.value.light !== record.value.dark);
    const lines = (indent, theme, records) => records.map((record) => declaration(indent, record.name, valueIn(record, theme))).join("");
    return (fontFace +
        `:root {\n${lines("  ", "light", source)}}\n\n` +
        `@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n${lines("    ", "dark", dark)}  }\n}\n\n` +
        `:root[data-theme="dark"] {\n${lines("  ", "dark", dark)}}\n\n` +
        `@media (prefers-reduced-motion: reduce) {\n  :root {\n${motionDurations(source)
            .map((record) => declaration("    ", record.name, "0ms"))
            .join("")}  }\n}\n`);
}
/** A ref in the JSON's full-name form, in the same shape. */
function fullRef(ref) {
    const full = (names) => names.map((name) => `${prefix}${name}`);
    return isList(ref) ? full(ref) : { light: full(ref.light), dark: full(ref.dark) };
}
/** The JSON export (FR-008): full names, groups, resolved values, refs in full-name form. */
export function json(source) {
    const byName = index(source);
    const tokens = source.map((record) => {
        const resolved = (theme) => resolveIn(byName, record.name, theme, []);
        const values = typeof record.value === "string" ? { value: resolved("light") } : { light: resolved("light"), dark: resolved("dark") };
        return { name: `${prefix}${record.name}`, group: record.group, ...values, ...(record.ref === undefined ? {} : { ref: fullRef(record.ref) }) };
    });
    return { version: 1, tokens };
}
//# sourceMappingURL=generate.js.map