// The FR-012 old-name check (specs/005-rust-crate-rename, FR-010 to FR-013, research R4 and R5). It rejects the old
// crate-owned names (groups A to C) in every listed file outside the closed FR-010 exclusions, after masking the two
// FR-013 allowed forms. The whole text is scanned, not line by line, so a name wrapped across one line break is
// caught; a finding's line is the line of the match's first character. A finding never carries the matched text.
// Node built-ins only (the hygiene job runs without node_modules), and every name below is built from parts, so this
// file holds no checked name. Called by scripts/check-hygiene.mjs in its default mode only.

const RULE = 'old-crate-name';
const MESSAGE = 'old crate-owned name (value withheld)';

const W = 'kit' + 'ty';
const WU = W.toUpperCase();
const CORE = W + '-core';
// One separator: `-`, `_`, or a run of spaces and tabs holding at most one line break (at least one character).
const SEP = String.raw`(?:-|_|[ \t]*\r?\n[ \t]*|[ \t]+)`;
// Whitespace between the words of the allowed phrase: a run of spaces and tabs, or one line break with them.
const WS = String.raw`(?:[ \t]*\r?\n[ \t]*|[ \t]+)`;
const PATH_CHAR = '[A-Za-z0-9._/-]';
const SEGMENT_CHAR = '[A-Za-z0-9._-]';

/** The checked names (FR-012). `group` A and C honour the `spec` exception. */
export const CHECKED = Object.freeze([
  Object.freeze({ group: 'A', pattern: new RegExp(`(?<![A-Za-z0-9])${W}${SEP}(?:core|stub|fake)`, 'gi') }),
  Object.freeze({
    group: 'B',
    pattern: new RegExp(`${WU}_MISSION_STATUS_SERVICE|${WU}_SUPERVISION_TEST_HOST_ROOT`, 'g'),
  }),
  Object.freeze({ group: 'C', pattern: new RegExp(`(?<![A-Za-z0-9])${W}${SEP}(?:desktop|dashboard)`, 'gi') }),
]);

// A group A or C match whose word is immediately preceded by `spec` and one separator names the upstream project.
// The separator is walked back from the word: one `-` or `_`, or spaces and tabs around at most one line break.
function afterSpec(text, at) {
  let j = at;
  if (text[j - 1] === '-' || text[j - 1] === '_') j -= 1;
  else {
    while (text[j - 1] === ' ' || text[j - 1] === '\t') j -= 1;
    if (text[j - 1] === '\n') {
      j -= 1;
      if (text[j - 1] === '\r') j -= 1;
      while (text[j - 1] === ' ' || text[j - 1] === '\t') j -= 1;
    }
    if (j === at) return false;
  }
  return j >= 4 && text.slice(j - 4, j).toLowerCase() === 'spec';
}

/** The FR-013 allowed forms, masked before matching; case-sensitive as written and bounded on both sides. */
export const ALLOWED = Object.freeze([
  // (a) The record path alone or with `/` segments below it (none of them `..`), not glued to a path character.
  Object.freeze({
    form: 'a',
    pattern: new RegExp(
      `(?<!${PATH_CHAR})${W}-specs/${CORE}-01M50D10(?:/(?!\\.\\.(?!${SEGMENT_CHAR}))${SEGMENT_CHAR}+)*(?!${PATH_CHAR})`,
      'g',
    ),
  }),
  // (b) The phrase naming the historical mission, with no letter or digit before or after it.
  Object.freeze({ form: 'b', pattern: new RegExp(`(?<![A-Za-z0-9])the${WS}${CORE}${WS}mission(?![A-Za-z0-9])`, 'g') }),
]);

const PLANT_FILE = 'gates/plants/hygiene/plant.json';
const PLANT_PATTERN = '[old-crate-name] plant-hygiene-crate-name.txt';

/**
 * FR-010: exactly these, and nothing else. `scope` says how far each entry reaches:
 *   whole-file      every file under one of `prefixes`, or one of `paths`
 *   line-span       the lines from the one holding `from` to the next one that is exactly `to`
 *   anchored-lines  the exact `value` on the anchored lines only
 *   group           matches of the listed `groups` only, under `prefixes`
 *   exact-string    the exact `values` only, in `paths`
 *   plant-leg       the one leg object of `paths` whose `expectFailPattern` is `pattern`
 */
export const EXCLUDED = Object.freeze([
  Object.freeze({ item: 1, scope: 'whole-file', prefixes: Object.freeze([`${W}-specs/`, '.kittify/', 'vendor/']) }),
  Object.freeze({ item: 2, scope: 'whole-file', prefixes: Object.freeze(['specs/', 'ops/', 'triage/']) }),
  Object.freeze({
    item: 3,
    scope: 'line-span',
    paths: Object.freeze(['scripts/hygiene/legacy-refs.mjs']),
    from: 'export const LEGACY = Object.freeze({',
    to: '});',
  }),
  Object.freeze({
    item: 4,
    scope: 'anchored-lines',
    value: `${W}-desktop`,
    anchors: Object.freeze({
      // The allow-list entry's comment line and its linePattern line.
      'scripts/hygiene/rules.mjs': Object.freeze([
        Object.freeze({ holds: 'the listbox example names three folders (' }),
        Object.freeze({ holds: `ana/(${W}-desktop|ocelle-console|archive)` }),
      ]),
      // The test's comment line and the `for` line directly after it.
      'scripts/hygiene/hygiene.test.mjs': Object.freeze([
        Object.freeze({ holds: 'only the three folders of the upstream example' }),
        Object.freeze({ holds: 'only the three folders of the upstream example', next: 'for (const folder of [' }),
      ]),
    }),
  }),
  Object.freeze({ item: 5, scope: 'group', prefixes: Object.freeze(['packages/mission-ui/']), groups: Object.freeze(['C']) }),
  Object.freeze({
    item: 6,
    scope: 'exact-string',
    paths: Object.freeze([
      'packages/mission-shell/src/ui/copy.ts',
      'packages/mission-shell/test/shell/banners.test.ts',
      'packages/mission-shell/README.md',
    ]),
    values: Object.freeze([`${W} desktop`, `${W} dashboard`]),
  }),
  Object.freeze({
    item: 7,
    scope: 'whole-file',
    paths: Object.freeze(['scripts/hygiene/crate-names.mjs', 'scripts/hygiene/crate-names.test.mjs']),
  }),
  Object.freeze({ item: 7, scope: 'plant-leg', paths: Object.freeze([PLANT_FILE]), pattern: PLANT_PATTERN }),
]);

const applies = (entry, file) => (entry.prefixes ?? []).some((p) => file.startsWith(p))
  || (entry.paths ?? []).includes(file) || Object.hasOwn(entry.anchors ?? {}, file);

// The 1-based line of every offset: the start offset of each line, searched by bisection.
function lineIndex(text) {
  const starts = [0];
  for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

const splitLines = (text) => text.split('\n').map((l) => l.replace(/\r$/, ''));

// line-span: the 1-based lines from the first line holding `from` to the next line that is exactly `to`. No closing
// line, no span (the exclusion never reaches the end of the file by default).
function spanLines(entry, text) {
  const all = splitLines(text);
  const start = all.findIndex((l) => l.includes(entry.from));
  if (start === -1) return new Set();
  const end = all.findIndex((l, i) => i > start && l === entry.to);
  if (end === -1) return new Set();
  const set = new Set();
  for (let i = start; i <= end; i += 1) set.add(i + 1);
  return set;
}

// anchored-lines: the first line holding each anchor (or the line directly after it, when `next` is given and that
// line, trimmed, starts with `next`).
function anchoredLines(anchors, text) {
  const all = splitLines(text);
  const set = new Set();
  for (const a of anchors) {
    const at = all.findIndex((l) => l.includes(a.holds));
    if (at === -1) continue;
    if (a.next === undefined) set.add(at + 1);
    else if (at + 1 < all.length && all[at + 1].trimStart().startsWith(a.next)) set.add(at + 2);
  }
  return set;
}

// plant-leg: the offset range of each top-level object of a JSON array, by a string-aware brace scan; the range of
// the one whose `expectFailPattern` is `pattern` is returned. A text that is not such an array excludes nothing.
function legRange(text, pattern) {
  let depth = 0;
  let inString = false;
  let start = -1;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (inString) {
      if (c === '\\') i += 1;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === '[' || c === '{') {
      depth += 1;
      if (c === '{' && depth === 2) start = i;
    } else if (c === ']' || c === '}') {
      if (c === '}' && depth === 2 && start !== -1) {
        let leg = null;
        try {
          leg = JSON.parse(text.slice(start, i + 1));
        } catch {
          leg = null;
        }
        if (leg && leg.expectFailPattern === pattern) return [start, i + 1];
        start = -1;
      }
      depth -= 1;
    }
  }
  return null;
}

// Masks each allowed form by replacing it, line breaks kept, with NUL (neither a word character nor a separator).
function mask(text) {
  let out = text;
  for (const { pattern } of ALLOWED) {
    out = out.replace(new RegExp(pattern.source, pattern.flags), (m) => m.replace(/[^\r\n]/g, '\0'));
  }
  return out;
}

/** The FR-012 findings of one file: `file` is the repository-relative path with `/`, `text` its content. */
export function crateNameFindings(file, text) {
  const entries = EXCLUDED.filter((e) => applies(e, file));
  if (entries.some((e) => e.scope === 'whole-file')) return [];
  const lineOf = lineIndex(text);
  const masked = mask(text);
  const skipped = [];
  for (const e of entries) {
    if (e.scope === 'line-span') {
      const span = spanLines(e, text);
      skipped.push((m) => span.has(m.line));
    } else if (e.scope === 'anchored-lines') {
      const anchored = anchoredLines(e.anchors[file], text);
      skipped.push((m) => anchored.has(m.line) && m.text === e.value);
    } else if (e.scope === 'group') {
      skipped.push((m) => e.groups.includes(m.group));
    } else if (e.scope === 'exact-string') {
      skipped.push((m) => e.values.includes(m.text));
    } else if (e.scope === 'plant-leg') {
      const range = legRange(text, e.pattern);
      if (range) skipped.push((m) => m.index >= range[0] && m.index < range[1]);
    }
  }
  const findings = [];
  for (const { group, pattern } of CHECKED) {
    const re = new RegExp(pattern.source, pattern.flags);
    for (let m = re.exec(masked); m !== null; m = re.exec(masked)) {
      if (group !== 'B' && afterSpec(masked, m.index)) continue;
      const match = { group, index: m.index, line: lineOf(m.index), text: m[0] };
      if (skipped.some((skip) => skip(match))) continue;
      findings.push({ rule: RULE, file, line: match.line, message: MESSAGE });
    }
  }
  return findings.sort((a, b) => a.line - b.line);
}
