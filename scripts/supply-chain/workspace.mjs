// pnpm-workspace.yaml agreement and age-override checks for security age exceptions (specs/003-security-age-exceptions,
// data-model.md § Derived, research R-01, R-08, R-13). Node built-ins only; nothing here imports `yaml`: the hygiene
// rule parses pnpm-workspace.yaml and passes the result in, and `editExclusions` is a line editor for its fixed shape.
import { exclusionItems, isExactVersion } from './exceptions.mjs';

const MINIMUM_RELEASE_AGE = 20160;
const WORKSPACE = 'pnpm-workspace.yaml';

/** `editExclusions` refuses a pnpm-workspace.yaml it cannot edit safely; the CLI exits 1. */
export class EditRefusal extends Error {
  constructor(message) {
    super(message);
    this.exitCode = 1;
  }
}

/** Split a `minimumReleaseAgeExclude` item as pnpm 11.18.0 does: {name, versions} (versions null for a bare name). */
export function splitExclusionItem(item) {
  const at = item.indexOf('@', item.startsWith('@') ? 1 : 0);
  if (at < 0) return { name: item, versions: null };
  return { name: item.slice(0, at), versions: item.slice(at + 1).split('||') };
}

const finding = (code, message) => ({ code, file: WORKSPACE, line: 0, message: `${code}: ${message}` });

/**
 * `exclusion` and `age override` findings for the parsed pnpm-workspace.yaml against the file's entries: the set of
 * `minimumReleaseAgeExclude` items must equal the derived items exactly, and `minimumReleaseAge` must be 20160.
 */
export function checkWorkspaceAgreement(parsedWorkspace, entries) {
  const findings = [];
  const ws = parsedWorkspace ?? {};
  if (ws.minimumReleaseAge !== MINIMUM_RELEASE_AGE) {
    findings.push(finding('age override', `minimumReleaseAge is ${JSON.stringify(ws.minimumReleaseAge)}, not ${MINIMUM_RELEASE_AGE}`));
  }
  const derived = new Map(exclusionItems(entries).map((item) => [splitExclusionItem(item).name, item]));
  const raw = ws.minimumReleaseAgeExclude;
  if (raw !== undefined && raw !== null && !Array.isArray(raw)) {
    findings.push(finding('exclusion', 'minimumReleaseAgeExclude is not a list'));
  }
  const items = Array.isArray(raw) ? raw : [];
  const named = new Set();
  for (const item of items) {
    if (typeof item !== 'string') {
      findings.push(finding('exclusion', `item ${JSON.stringify(item)} is not a string`));
      continue;
    }
    const { name, versions } = splitExclusionItem(item);
    const problem = versions === null ? 'is a bare name (it exempts every version)'
      : name.includes('*') ? 'has a wildcard'
        : !versions.every(isExactVersion) ? 'is not exact versions (a range or a tag)'
          : named.has(name) ? 'splits one package over two items (pnpm reads only the first)'
            : !derived.has(name) ? 'matches no npm entry'
              : item !== derived.get(name) ? `differs from the entries; expected '${derived.get(name)}'`
                : null;
    if (problem) findings.push(finding('exclusion', `item '${item}' ${problem}`));
    named.add(name);
  }
  for (const [name, item] of derived) {
    if (!named.has(name)) findings.push({ code: 'exclusion', file: WORKSPACE, line: 0, message: `npm:${name}: exclusion: no minimumReleaseAgeExclude item; expected '${item}'` });
  }
  return findings;
}

const AGE_SETTING = /minimum[-_]?release[-_]?age/i;

/** Drop a YAML comment: `#` at the line start or after whitespace, outside quotes. */
function yamlCode(line) {
  let quote = '';
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}

const lineHits = (text, code) => text.split('\n').flatMap((line, i) => (AGE_SETTING.test(code(line)) ? [i + 1] : []));

/**
 * `age override` findings for an age setting outside pnpm-workspace.yaml (research R-13): workflows, composite actions,
 * the `scripts` of a package.json and any .npmrc, outside comments. files: [{file, text}]; other paths are ignored.
 */
export function checkAgeOverrides(files) {
  const findings = [];
  const at = (file, line, detail) => findings.push({ code: 'age override', file, line, message: `age override: ${detail}` });
  const outside = 'a release-age setting outside pnpm-workspace.yaml minimumReleaseAge / minimumReleaseAgeExclude';
  for (const { file, text } of files) {
    if (/^\.github\/workflows\/[^/]+\.ya?ml$/.test(file) || /^\.github\/actions\//.test(file)) {
      for (const line of lineHits(text, yamlCode)) at(file, line, outside);
    } else if (/(^|\/)\.npmrc$/.test(file)) {
      for (const line of lineHits(text, (l) => (/^\s*[#;]/.test(l) ? '' : l))) at(file, line, outside);
    } else if (/(^|\/)package\.json$/.test(file)) {
      let scripts;
      try {
        scripts = JSON.parse(text).scripts;
      } catch {
        continue; // an unreadable package.json is the package.json rule's finding
      }
      for (const [name, value] of Object.entries(scripts ?? {})) {
        if (typeof value === 'string' && AGE_SETTING.test(value)) at(file, 0, `${outside} (scripts.${name})`);
      }
    }
  }
  return findings;
}

const AGE_LINE = /^minimumReleaseAge: 20160$/;
const EXCLUDE_KEY = /^minimumReleaseAgeExclude:/;
const ITEM_LINE = /^ {2}- '[^']+'$/;

/**
 * Replace, insert or remove the `minimumReleaseAgeExclude` block (research R-08). The only shape handled: the key
 * directly after `minimumReleaseAge: 20160`, followed only by `  - '<item>'` lines, or absent. Anything else throws
 * EditRefusal, so the editor never guesses. Every other byte is kept.
 */
export function editExclusions(workspaceText, items) {
  const lines = workspaceText.split('\n');
  const ages = lines.flatMap((l, i) => (/^minimumReleaseAge\s*:/.test(l) ? [i] : []));
  if (ages.length !== 1 || !AGE_LINE.test(lines[ages[0]])) {
    throw new EditRefusal(`${WORKSPACE}: expected exactly one 'minimumReleaseAge: 20160' line`);
  }
  const age = ages[0];
  const keys = lines.flatMap((l, i) => (EXCLUDE_KEY.test(l) ? [i] : []));
  let end = age + 1;
  if (keys.length > 0) {
    if (keys.length !== 1 || keys[0] !== age + 1 || lines[age + 1] !== 'minimumReleaseAgeExclude:') {
      throw new EditRefusal(`${WORKSPACE}: minimumReleaseAgeExclude must be a block directly after minimumReleaseAge`);
    }
    end = age + 2;
    while (end < lines.length && /^ {2}- /.test(lines[end])) {
      if (!ITEM_LINE.test(lines[end])) throw new EditRefusal(`${WORKSPACE}:${end + 1}: an exclusion item must be written as  - '<item>'`);
      end += 1;
    }
    if (end === age + 2) throw new EditRefusal(`${WORKSPACE}: minimumReleaseAgeExclude has no items`);
    if (end < lines.length && /^\s+\S/.test(lines[end])) throw new EditRefusal(`${WORKSPACE}:${end + 1}: unexpected line in minimumReleaseAgeExclude`);
  }
  for (const item of items) {
    if (typeof item !== 'string' || item.includes("'") || item.includes('\n')) throw new EditRefusal(`cannot write item ${JSON.stringify(item)}`);
  }
  const block = items.length ? ['minimumReleaseAgeExclude:', ...items.map((item) => `  - '${item}'`)] : [];
  return [...lines.slice(0, age + 1), ...block, ...lines.slice(end)].join('\n');
}
