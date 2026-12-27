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

// ---- pnpmfile hook routes (specs/022-pnpmfile-age-override, research R-01 to R-03, contracts/hygiene-findings.md) ----
// No allowance path: nothing here reads an exception, a variable or a flag that could turn these findings off (D1).

const PNPMFILE_SEGMENT = /^\.pnpmfile\./i;
const FILE_MESSAGE = 'age override: a pnpmfile hook (pnpmfile hooks are never allowed; remove the file)';

/**
 * FR-001: one finding per listed path, outside node_modules/, with a segment starting `.pnpmfile.` (any case): every
 * path Node resolves for the default `.pnpmfile.cjs` / `.pnpmfile.mjs` requests (research R-01). Reads no content.
 */
export function checkPnpmfiles(paths) {
  const findings = [];
  for (const file of paths) {
    const segments = String(file).split('/');
    if (segments.includes('node_modules')) continue;
    if (segments.some((s) => PNPMFILE_SEGMENT.test(s))) findings.push({ code: 'age override', file, line: 0, message: FILE_MESSAGE });
  }
  return findings;
}

const HOOK_KEYS = ['pnpmfile', 'globalPnpmfile', 'configDependencies'];

/**
 * FR-002, research R-03: one finding per present top-level hook key of one parsed pnpm-workspace.yaml, whatever its
 * value. A document that is not a plain object (missing, empty, comments only, scalar, list) has no keys; never throws.
 */
export function checkWorkspaceHookKeys(parsed, file) {
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
  return HOOK_KEYS.filter((key) => Object.hasOwn(parsed, key)).map((key) => ({
    code: 'age override', file, line: 0, message: `age override: pnpmfile hook route: key '${key}' loads a pnpmfile (never allowed)`,
  }));
}

const hookMessage = (token) => `pnpmfile hook route: '${token}' loads a pnpmfile (never allowed)`;
const locationMessage = (token) => `config-location route: '${token}' makes pnpm read settings from a file this rule does not scan (never allowed)`;

// Research R-02 matchers over one line (or one script) of code, comments already removed. Each gives the span of the
// token it reports; `group` 1 marks the token. Case-insensitive unless the contract says exact.
const HOOK_PATTERNS = [
  /(?<![\w-])--(?:config\.)?(?:global[-_]?)?pnpmfile(?![\w-])/gi, // R6-R8
  /(?<![A-Za-z0-9_])(?:npm|pnpm)_config_(?:global[-_.]?)?pnpmfile(?![A-Za-z0-9_])/gi, // R9-R10
  // R12; pnpm global options (`--dir x`, `-C x`, `-w`) may come before `config` (operator decision, phase 1 R1-03)
  /(?<![\w-])pnpm\s+(?:-[^\s&|;]*\s+(?:[^\s&|;-][^\s&|;]*\s+)?)*?config\s+set\s+(?:[^\s&|;]+\s+)*?(?:global[-_]?)?pnpmfile(?![\w-])/gi,
  /(?<![A-Za-z0-9_])(?:configDependencies|globalPnpmfile)(?![A-Za-z0-9_])/g, // R13 key names, exact words
  /(?<![\w.-])pnpmfile(?=\s*:)/gi, // R13 `pnpmfile` as a YAML key
];
const NPMRC_KEY = /^\s*((?:global[-_.]?)?pnpmfile)\s*=/i; // R11, .npmrc only
const LOCATION_PATTERNS = [
  /(?<![\w-])--(?:config\.)?(?:user|global)config(?![\w-])/gi, // R14 flags
  /(?<![A-Za-z0-9_])(?:npm|pnpm)_config_(?:user|global)[-_.]?config(?![A-Za-z0-9_])/gi, // R14 variables
  /(?<![\w$.{-])(?:XDG_CONFIG_HOME|HOME)(?=\s*[=:])/gi, // R14 HOME / XDG_CONFIG_HOME set
  /(?<=(?<![\w-])export\s+)(?:XDG_CONFIG_HOME|HOME)(?![\w=:])/gi, // R14 `export HOME`
];
const PNPMFILE_PATH = /(?<![\w.-])\.pnpmfile\.[^\s/\\'"`;|&<>()]*/gi; // R13 default-pnpmfile write or mention
const SEGMENT_BREAK = /&&|\|\||;|\|/g;
const PNPM_INSTALL = /(?<![\w./-])pnpm(?:\s+\S+)*?\s+(?:add|install|i)(?![^\s])/i;
const BARE_CONFIG = /(?<![\w-])--config(?![.\w-])/gi;
// R13 rm exemption: rm is the command word of its command (after leading whitespace, a YAML `- run:` prefix or quote,
// env assignments or sudo), and no redirect comes before the path. A single `&`, a newline or a carriage return ends
// rm's command (R1-01, R2-01). A substitution (`$(`, backtick) or any backslash before the path refuses the exemption:
// the path may belong to a substituted command, or a YAML or shell escape may turn into a command break (ARCH-002, R2-01).
const RM_COMMAND = /^\s*(?:-\s+)?(?:run:\s+)?['"]?(?:[A-Za-z_]\w*=[^\s&|;<>]*\s+)*(?:sudo\s+)?rm\s/;
const rmArgument = (before) => {
  const command = before.slice(Math.max(before.lastIndexOf('&'), before.lastIndexOf('\n'), before.lastIndexOf('\r')) + 1);
  return RM_COMMAND.test(command) && !/[<>`\\]|\$\(/.test(command);
};

/** Command segments of a line: [start, text], split at `&&`, `||`, `;` and `|`. */
function segments(code) {
  const out = [];
  let start = 0;
  for (const m of code.matchAll(SEGMENT_BREAK)) {
    out.push([start, code.slice(start, m.index)]);
    start = m.index + m[0].length;
  }
  out.push([start, code.slice(start)]);
  return out;
}

/** Hook-route and config-location messages for one line or script: one per span, the longer token winning. */
function routeMessages(code, npmrc) {
  const hits = [];
  const add = (index, token, message) => hits.push({ start: index, end: index + token.length, token, message });
  for (const re of HOOK_PATTERNS) for (const m of code.matchAll(re)) add(m.index, m[0], hookMessage);
  for (const re of LOCATION_PATTERNS) for (const m of code.matchAll(re)) add(m.index, m[0], locationMessage);
  if (npmrc) {
    const m = NPMRC_KEY.exec(code);
    if (m) add(m.index + m[0].indexOf(m[1]), m[1], hookMessage);
  }
  for (const [offset, text] of segments(code)) {
    if (PNPM_INSTALL.test(text)) for (const m of text.matchAll(BARE_CONFIG)) add(offset + m.index, m[0], hookMessage);
    for (const m of text.matchAll(PNPMFILE_PATH)) {
      if (!rmArgument(text.slice(0, m.index))) add(offset + m.index, m[0], hookMessage);
    }
  }
  hits.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const kept = [];
  for (const h of hits) if (!kept.some((k) => h.start < k.end && k.start < h.end)) kept.push(h);
  kept.sort((a, b) => a.start - b.start);
  const seen = new Set();
  const messages = [];
  for (const { token, message } of kept) {
    const text = message(token);
    if (!seen.has(text)) messages.push(text);
    seen.add(text);
  }
  return messages;
}

/**
 * `age override` findings for an age setting outside pnpm-workspace.yaml (research R-13), and for a pnpmfile hook
 * route or a config-location route (specs/022-pnpmfile-age-override, research R-02): workflows, composite actions,
 * the `scripts` of a package.json and any .npmrc, outside comments. files: [{file, text}]; other paths are ignored.
 * A message names the matched token only, never the value after it.
 */
export function checkAgeOverrides(files) {
  const findings = [];
  const at = (file, line, detail) => findings.push({ code: 'age override', file, line, message: `age override: ${detail}` });
  const outside = 'a release-age setting outside pnpm-workspace.yaml minimumReleaseAge / minimumReleaseAgeExclude';
  const lines = (file, text, code, npmrc) => text.split('\n').forEach((raw, i) => {
    const line = code(raw);
    if (AGE_SETTING.test(line)) at(file, i + 1, outside);
    for (const message of routeMessages(line, npmrc)) at(file, i + 1, message);
  });
  for (const { file, text } of files) {
    if (/^\.github\/workflows\/[^/]+\.ya?ml$/.test(file) || /^\.github\/actions\//.test(file)) {
      lines(file, text, yamlCode, false);
    } else if (/(^|\/)\.npmrc$/.test(file)) {
      lines(file, text, (l) => (/^\s*[#;]/.test(l) ? '' : l), true);
    } else if (/(^|\/)package\.json$/.test(file)) {
      let scripts;
      try {
        scripts = JSON.parse(text).scripts;
      } catch {
        continue; // an unreadable package.json is the package.json rule's finding
      }
      for (const [name, value] of Object.entries(scripts ?? {})) {
        if (typeof value !== 'string') continue;
        if (AGE_SETTING.test(value)) at(file, 0, `${outside} (scripts.${name})`);
        for (const message of routeMessages(value, false)) at(file, 0, `${message} (scripts.${name})`);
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
