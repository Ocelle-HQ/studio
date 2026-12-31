// Pure hygiene rules. No I/O here: callers pass content in and get findings out.
// Pattern sources are assembled from fragments so this file never matches its own rules.
import { posix } from 'node:path';

const HOME = '/' + 'home' + '/';
const USERS = '/' + 'Users' + '/';
const AUTH = '_auth' + 'Token';

const PLACEHOLDER_NAMES = new Set(['<user>', '<name>', '<repo>']);
const CI_ROOTS = [
  new RegExp(HOME + 'runner(?![^/\\s"\'`\\\\])', 'g'),
  /\/github\/workspace(?![^/\s"'`\\])/g,
  /\/__w\//g,
  /\/github\/home(?![^/\s"'`\\])/g,
];

/**
 * One entry, nothing else exempt. The spec-kitty CLI writes absolute paths (`source_path` in the charter,
 * `feedback_path` and `record_path` in a mission's `status.json` and `status.events.jsonl`); in a public repository
 * they are scrubbed before commit like any other path, so the path rules apply to every tracked file, CLI state files
 * included. The single entry below covers the three example lines of one vendored upstream file that cannot be edited
 * (#8); `--list-allowed` prints it, and it goes away with the vendored copy (#50).
 */
export const ALLOW_LIST = Object.freeze([
  Object.freeze({
    // Upstream documentation, vendored byte for byte (#8): the listbox example names three folders (kitty-desktop, ocelle-console, archive) of a fictional user `ana`.
    // The file cannot be edited (VENDOR.json pins its sha256), and the example is not a real home directory.
    file: 'vendor/ocelle/elements/README.md',
    linePattern: new RegExp(`^ {2}<ocelle-option value="${HOME}ana/(kitty-desktop|ocelle-console|archive)"(?: disabled)?><ocelle-icon slot="icon" name="folder"></ocelle-icon>\\1</ocelle-option>$`),
    reason: 'vendored ocelle-components README: fictional example folders of the user "ana" in the ocelle-listbox example (#8)',
  }),
]);

// Private-workspace markers. Assembled from fragments so this file never matches its own rules.
// An agent scratchpad path embeds the OS user id; a three-or-more-digit `SK-` id is a private tooling-ledger reference
// (two-digit `SK-NN` codes are prototype finding codes and pass).
const SCRATCHPAD = new RegExp('/' + 'tmp/' + 'claude-' + '\\d+', 'g');
const LEDGER_ID = new RegExp('\\b' + 'S' + 'K-' + '\\d{3,}\\b', 'g');

// Shared CI and service accounts: their names are ordinary words in workflow text and are not personal.
const GENERIC_ACCOUNTS = new Set([
  'admin', 'build', 'circleci', 'codespace', 'docker', 'github', 'jenkins', 'node', 'root', 'runner', 'ubuntu', 'user',
  'vscode',
]);

/**
 * The names the username rule looks for: the OS username of the account running the gate and any names in `extra`
 * (comma or whitespace separated, for example from a CI secret). Names under 4 characters and shared accounts are
 * skipped. Lower-cased and de-duplicated.
 */
export function forbiddenNames(username, extra = '') {
  const all = [username ?? '', ...String(extra ?? '').split(/[\s,]+/)].map((n) => n.trim().toLowerCase());
  return [...new Set(all.filter((n) => n.length >= 4 && !GENERIC_ACCOUNTS.has(n)))];
}

function nameRegex(name) {
  return new RegExp(`(?<![A-Za-z0-9])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9])`, 'i');
}

// E-mail rule (NFR-007, research D-13). Path scoped: the vendored contract, the contract directory of a package, and
// authored fixtures and stories. Elsewhere an address is legitimate (the CLI's own event log carries a noreply actor).
const EMAIL_SCOPE = [
  /^contracts\//,
  /^packages\/[^/]+\/src\/contract\//,
  /^packages\/[^/]+\/src\/(?:.*\/)?fixtures\.ts$/,
  /^packages\/[^/]+\/src\/(?:.*\/)?[^/]+\.fixtures\.ts$/,
  /^packages\/[^/]+\/src\/(?:.*\/)?[^/]+\.stories\.ts$/,
];
const EMAIL_ALLOWED = ['example.com', 'example.org', 'example.net'];
// local part, an at sign, a dotted domain ending in letters: `lit@3.3.3` and `name@sha256:...` do not match.
const EMAIL = new RegExp('[A-Za-z0-9._%+-]+' + '@' + '([A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,})', 'g');

function emailAllowed(domain) {
  const d = domain.toLowerCase();
  return d.endsWith('.invalid') || EMAIL_ALLOWED.some((a) => d === a || d.endsWith('.' + a));
}

// CLI-written identity (kitty-specs). The username rule above only knows the account running the gate; these rules do
// not depend on it. In a mission's `meta.json` and `status.events.jsonl` an actor-like field (`accepted_by`, `actor`,
// `actor_id`, `agent`, `author`, any `*_by`) may hold only a neutral value: the `<user>` placeholder, `claude` (or `claude:<model>`), `user`,
// the CLI's own actors (`cli`, `merge`, `finalize-tasks`, a `spec-kitty ...` command line, empty) or a noreply address.
const KITTY_RECORD = /^kitty-specs\/[^/]+\/(?:meta\.json|status\.events\.jsonl)$/;
const KITTY_FILE = /^kitty-specs\//;
const ACTOR_KEY = /^(?:actor|actor_id|accepted_by|agent|author|[a-z][a-z_]*_by)$/;
const NEUTRAL_ACTORS = new Set(['<user>', 'claude', 'user', 'cli', 'merge', 'finalize-tasks', '']);
const PATH_KEY = /^(?:record_path|feedback_path)$/;
const JSON_STRING_FIELD = /"([A-Za-z_]+)"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
const EMAIL_WITH_LOCAL = new RegExp('([A-Za-z0-9._%+-]+)' + '@' + '([A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,})', 'g');

function neutralActor(value) {
  return NEUTRAL_ACTORS.has(value) || /^claude:[a-z0-9.-]+$/.test(value) || /^spec-kitty(?: [a-z][a-z-]*)+$/.test(value) || noreplyAddress(value);
}

function noreplyAddress(value) {
  const m = /^([^@\s]+)@([^@\s]+)$/.exec(value);
  return m !== null && (/^no-?reply$/i.test(m[1]) || /(?:^|\.)noreply\./i.test(m[2]));
}

// KITTY_ABSOLUTE (a leading `/`, a drive letter with a slash or backslash, or `\\`) on the unescaped value, guarded there.
function absolutePath(value) {
  const v = value.replace(/\\\//g, '/');
  return GUARD.KITTY_ABSOLUTE.need(v) && KITTY_ABSOLUTE.test(v);
}

function kittyLineFindings(file, n, lineText, ctx = fileContext(file)) {
  const out = [];
  if (ctx.kittyRecord && ctx.may(GUARD.JSON_STRING_FIELD, lineText)) {
    for (const m of lineText.matchAll(JSON_STRING_FIELD)) {
      if (ACTOR_KEY.test(m[1]) && !neutralActor(m[2])) {
        out.push(finding('cli-identity', file, n, `${m[1]} holds a name that is not <user> or a neutral actor (value withheld)`));
      }
      if (PATH_KEY.test(m[1]) && absolutePath(m[2])) {
        out.push(finding('cli-absolute-path', file, n, `${m[1]} is an absolute path (value withheld)`));
      }
    }
  }
  if (ctx.kittyFile && ctx.may(GUARD.EMAIL_WITH_LOCAL, lineText)) {
    for (const m of lineText.matchAll(EMAIL_WITH_LOCAL)) {
      if (!noreplyAddress(`${m[1]}@${m[2]}`) && !emailAllowed(m[2])) {
        out.push(finding('email-address', file, n, 'e-mail address that is not a noreply address (value withheld)'));
      }
    }
  }
  return out;
}

const finding = (rule, file, line, message) => ({ rule, file, line, message });

// ---- Public-repository rules added for Studio #5 (import remediation, #2). Every pattern is assembled from fragments.

// Bare issue references in mission records (kitty-specs/, .kittify/). The records were written against a former
// private tracker, so a bare `#N` points at the wrong issue here; it must carry a namespace (`legacy#N`, `spec-kitty#N`,
// `spec-kitty-design#N`, `studio#N`). Not references: HTML entities (`&#74;`), escaped `\#`, markdown anchors
// (`](#4-x)`), CSS colours in a declaration (`color: #999`, `#888;`).
const RECORD_FILE = /^(?:kitty-specs|\.kittify)\//;
// An optional word prefix (`PR#17`, `Mission-ui#4`) is captured so that only the explicit namespaces pass; a prefix
// right after `.`, `/` or `#` is a file or URL fragment (`spec.md#4-x`), not a reference.
const BARE_REF = /(?:(?<![&\w/#\\.-])([A-Za-z](?:[\w-]*\w)?)|(?<![&\w/#\\])(?<!\]\())#(\d{1,6})(?!\w)/g;
const NAMESPACES = ['legacy', 'spec-kitty', 'spec-kitty-design', 'studio'];

function namespaced(prefix) {
  const p = prefix.toLowerCase();
  return NAMESPACES.some((ns) => p === ns || p.endsWith(`-${ns}`));
}
const CSS_PROPERTY_BEFORE = /(?:colou?r|background|border|fill|stroke|outline|shadow)[\w-]*\s*:\s*$/i;

/**
 * Issue references in one line that carry no namespace: a bare `#N`, or `#N` behind a prefix that is not one of the
 * explicit namespaces (`legacy`, `spec-kitty`, `spec-kitty-design`, `studio`). Per match: `index` and `length` of the
 * `#N` part, `number`, and `prefix`/`prefixStart` (null when bare).
 */
export function bareIssueRefs(line) {
  const out = [];
  for (const m of line.matchAll(BARE_REF)) {
    const prefix = m[1] ?? null;
    if (prefix !== null && namespaced(prefix)) continue;
    const digits = m[2];
    const hashAt = m.index + (prefix?.length ?? 0);
    const colourLength = [3, 4, 6, 8].includes(digits.length);
    const after = line.slice(m.index + m[0].length);
    if (prefix === null && colourLength && (CSS_PROPERTY_BEFORE.test(line.slice(0, hashAt)) || /^\s*;/.test(after))) continue;
    out.push({ index: hashAt, length: digits.length + 1, number: Number(digits), prefix, prefixStart: prefix === null ? null : m.index });
  }
  return out;
}

// Former private repository names. The org name is matched on its own (`org/name`, an org URL, prose), never as
// the `@org/` npm scope, which is the naming of #6. Extra names come from HYGIENE_PRIVATE_REPOS (comma separated).
const PRIVATE_OWNER = new RegExp('(?<![@\\w.-])' + 'moes' + '-media' + '(?![\\w-])', 'i');
const PRIVATE_REPO_NAMES = ['spec-' + 'kitty-' + 'mission-ui'];

/** Private repository names the gate rejects: the built-in list plus `extra` (comma or whitespace separated). */
export function privateRepoNames(extra = '') {
  const all = [...PRIVATE_REPO_NAMES, ...String(extra ?? '').split(/[\s,]+/)].map((n) => n.trim().toLowerCase());
  return [...new Set(all.filter((n) => n.length >= 4))];
}

/**
 * Rule exceptions (specs/011, constitution Governance): one rule, anchored path patterns, a scope, and a reason with
 * the rationale and the sunset. Kept apart from ALLOW_LIST, whose entries name one file and one line pattern;
 * `--list-allowed` prints both. The only one: the bare former organisation name, which is also the operator's id, in
 * markdown flow records and governance approvals files, in the repository scan only (`operatorRecords`).
 */
export const RULE_EXCEPTIONS = Object.freeze([
  Object.freeze({
    rule: 'private-repo-ref',
    filePatterns: Object.freeze([
      /^triage\/[0-9]{3,}-[a-z0-9-]+\.md$/,
      /^(specs|ops)\/[0-9]{3,}-[a-z0-9-]+\/[^/]+\.md$/,
      /^(specs|ops)\/[0-9]{3,}-[a-z0-9-]+\/(reviews|checklists)\/(?:[^/]+\/)*[^/]+\.md$/,
      /^docs\/governance\/[a-z0-9][a-z0-9-]*-approvals\.md$/,
    ]),
    scope: 'bare organisation-name matches only; reference forms stay findings',
    reason: 'constitution VIII records operator decisions with the operator id, which equals the former organisation '
      + 'name, in markdown flow records and in the governance approvals files (docs/governance/*-approvals.md); '
      + 'constitution VII is kept by allowing only bare occurrences there, in the repository scan only; '
      + 'sunset: removed when the organisation pattern is removed from the rules or no longer matches the recorded '
      + 'operator id (specs/011, FR-011)',
  }),
]);

/** True for a repository-relative path the operator-id exception covers (a markdown flow record or approvals file). */
export function isOperatorRecord(file) {
  return RULE_EXCEPTIONS[0].filePatterns.some((re) => re.test(file));
}

// Bare neighbours of an organisation-name match (FR-004, closed list; everything else is a reference form).
const BARE_BEFORE = new Set([' ', '"', "'", '|', '(', '`']);
const BARE_AFTER = new Set([' ', '"', "'", '|', ')', ',', ';', '`']);
const OWNER_ALL = new RegExp(PRIVATE_OWNER.source, 'gi');

/**
 * True when every organisation-name match on the line is bare: line start or a listed character (or exactly
 * `human:`) before it, line end or a listed character (or `.`/`:` not followed by a letter or digit) after it, and no
 * `://` in its whitespace-delimited token. Fail closed: any other neighbour makes the match a reference form.
 */
export function onlyBareOwner(lineText) {
  for (const m of lineText.matchAll(OWNER_ALL)) {
    const i = m.index;
    const end = i + m[0].length;
    const before = i === 0 || BARE_BEFORE.has(lineText[i - 1]) || lineText.slice(Math.max(0, i - 6), i) === 'human:';
    const next = lineText[end];
    const after = end === lineText.length || BARE_AFTER.has(next)
      || ((next === '.' || next === ':') && !/^[A-Za-z0-9]$/.test(lineText[end + 1] ?? ''));
    const start = lineText.slice(0, i).search(/\S*$/);
    const stop = lineText.slice(end).search(/\s|$/);
    const token = lineText.slice(start, end + stop);
    if (!before || !after || token.includes('://')) return false;
  }
  return true;
}

function repoNameRegex(name) {
  return new RegExp(`(?<![A-Za-z0-9_.-])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9_-])`, 'i');
}

// Agent sandbox and per-user temporary workspaces (beyond the `/tmp/claude-<n>` scratchpad rule): an agent's home
// state directory, its project transcripts and worktrees, the un-numbered sandbox temp root and the macOS per-user
// temp directory.
const SANDBOX_PATHS = [
  new RegExp('/' + 'root/' + '\\.(?:claude|ccr|codex|cursor)\\b'),
  // a concrete project or worktree below the agent folder, under any home prefix (`~`, `$HOME`, an absolute path);
  // prose naming the folder pattern itself (`.../projects/` followed by a space) is not a path
  new RegExp('(?<![\\w-])\\.' + 'claude/' + '(?:projects|worktrees|todos|shell-snapshots|statsig)/[^\\s/\'"`)]+'),
  new RegExp('(?:/private)?/' + 'tmp/' + 'claude(?:/|-[A-Za-z])'),
  new RegExp('/' + 'var/' + 'folders/' + '[A-Za-z0-9_+-]{2}/[A-Za-z0-9_+-]+/T/'),
];

// Private hostnames and addresses: in a URL, as `host:port`, or as an scp-style `user@host:` remote. Loopback
// (`localhost`, 127.0.0.0/8, `[::1]`) is fine; RFC 1918 ranges, IPv6 unique-local addresses and the private-use
// suffixes are not. A bare dotted number without a port (`10.1.2.3`) may be a version and is not matched.
const URL_HOST = /\b[a-z][a-z0-9+.-]*:\/\/(?:[^/\s@"'`<>]*@)?(\[[0-9a-f:.]+\]|[^/\s:?#"'`<>)\]]+)/gi;
const PRIVATE_SUFFIX = new RegExp('\\.(?:' + ['inter' + 'nal', 'co' + 'rp', 'l' + 'an', 'lo' + 'cal', 'intra' + 'net', 'home\\.arpa'].join('|') + ')\\.?$', 'i');
const RFC1918 = /^(?:10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})$/;

const ULA = /^f[cd][0-9a-f]{0,2}:/i;
const HOST_PORT = /(?<![\w.:/@-])((?:\d{1,3}\.){3}\d{1,3}|[a-z0-9-]+(?:\.[a-z0-9-]+)+):\d{2,5}(?!\d)/gi;
const SCP_REMOTE = /(?<![\w.-])[\w.-]+@([a-z0-9-]+(?:\.[a-z0-9-]+)+):(?!\/\/|\d)/gi;

function privateHost(host) {
  const h = host.toLowerCase();
  return PRIVATE_SUFFIX.test(h) || RFC1918.test(h) || ULA.test(h);
}

function privateHostCount(lineText, may = ALWAYS) {
  let count = 0;
  if (may(GUARD.URL_HOST, lineText)) for (const m of lineText.matchAll(URL_HOST)) if (privateHost(m[1].replace(/^\[|\]$/g, ''))) count += 1;
  if (may(GUARD.HOST_PORT, lineText)) for (const m of lineText.matchAll(HOST_PORT)) if (privateHost(m[1])) count += 1;
  if (may(GUARD.SCP_REMOTE, lineText)) for (const m of lineText.matchAll(SCP_REMOTE)) if (privateHost(m[1])) count += 1;
  return count;
}

// Credential shapes beyond the registry tokens: [kind, pattern]. The kind is printed, the value never.
const CREDENTIAL_SHAPES = [
  ['private key block', new RegExp('-----BEGIN (?:[A-Z]+ )*' + 'PRIVATE ' + 'KEY(?: BLOCK)?-----')],
  // the AWS documentation example key (ends in EXAMPLE) is a published placeholder
  ['AWS access key id', new RegExp('\\b(?:AK' + 'IA|AS' + 'IA)(?![0-9A-Z]{9}EXAMPLE\\b)[0-9A-Z]{16}\\b')],
  ['Slack token', new RegExp('\\bxo' + 'x[abposr]-[0-9A-Za-z-]{10,}')],
  ['Slack webhook', new RegExp('hooks\\.' + 'slack\\.com/services/T[0-9A-Z]+/B[0-9A-Z]+/[0-9A-Za-z]+')],
  ['Anthropic API key', new RegExp('\\bsk-' + 'ant-[a-z0-9]+-[A-Za-z0-9_-]{20,}')],
  ['OpenAI API key', new RegExp('\\bsk-' + '(?:proj|svc' + 'acct|admin)-[A-Za-z0-9_-]{20,}')],
  ['OpenAI legacy API key', new RegExp('\\bsk-' + '[A-Za-z0-9]{48}\\b')],
  ['Google API key', new RegExp('\\bAI' + 'za[0-9A-Za-z_-]{35}\\b')],
  ['Stripe secret key', new RegExp('\\b[sr]k_' + 'live_[0-9A-Za-z]{20,}')],
  ['GitLab token', new RegExp('\\bgl' + 'pat-[0-9A-Za-z_-]{20,}')],
];

// Personal e-mail beyond the original scope: stories, fixtures and snapshots anywhere in the tree are strict (only
// example domains and `.invalid`); review and charter records under .kittify/ may carry a noreply address, as
// kitty-specs/ may.
const EMAIL_SCOPE_EXTRA = [
  /(?:^|\/)[^/]+\.(?:stories|story)\.(?:[cm]?[jt]sx?|svelte|mdx)$/,
  /(?:^|\/)tests?\/data\//,
  /(?:^|\/)(?:mocks|__mocks__)\//,
  /(?:^|\/)[^/]+\.fixtures?\.[A-Za-z0-9]+$/,
  /(?:^|\/)(?:fixtures|__fixtures__|__snapshots__)\//,
  /\.snap$/,
];
const KITTIFY_FILE = /^\.kittify\//;
// The community files (specs/010, research R3): the strictest mode. Every address is a finding, the reserved example
// domains, `.invalid` and noreply addresses included; only the scp form `git@host:` is skipped, as everywhere.
const COMMUNITY_FILES = [
  /^CONTRIBUTING\.md$/,
  /^SECURITY\.md$/,
  /^CODE_OF_CONDUCT\.md$/,
  /^\.github\/ISSUE_TEMPLATE\//,
  /^\.github\/pull_request_template\.md$/,
];

function publicRepoLineFindings(file, n, lineText, repoMatchers, operatorRecords = false, ctx = fileContext(file)) {
  const out = [];
  if (ctx.recordFile && ctx.may(GUARD.BARE_REF, lineText) && bareIssueRefs(lineText).length > 0) {
    out.push(finding('legacy-issue-ref', file, n, 'bare issue reference in a mission record; namespace it (legacy#N, spec-kitty#N, spec-kitty-design#N, studio#N); see kitty-specs/LEGACY-REFERENCES.md'));
  }
  // The operator-id exception applies only in the repository scan (operatorRecords), only at a record path, and only
  // when every organisation-name match on the line is bare; the repository-name matchers are never relaxed.
  const ownerHit = ctx.may(GUARD.PRIVATE_OWNER, lineText) && PRIVATE_OWNER.test(lineText)
    && !(operatorRecords && ctx.operatorRecord && onlyBareOwner(lineText));
  if (ownerHit || repoMatchers.some((re) => re.test(lineText))) {
    out.push(finding('private-repo-ref', file, n, 'reference to a former private repository (value withheld)'));
  }
  for (let i = privateHostCount(lineText, ctx.may); i > 0; i -= 1) {
    out.push(finding('private-host', file, n, 'private hostname or address (value withheld)'));
  }
  CREDENTIAL_SHAPES.forEach(([kind, re], i) => {
    if (ctx.may(CREDENTIAL_GUARDS[i], lineText) && re.test(lineText)) out.push(finding('credential-shape', file, n, `${kind} (value withheld)`));
  });
  const { strictEmail, communityEmail } = ctx;
  if ((communityEmail || strictEmail || ctx.kittifyFile) && ctx.may(GUARD.EMAIL_WITH_LOCAL, lineText)) {
    for (const m of lineText.matchAll(EMAIL_WITH_LOCAL)) {
      // an scp-style git remote (`git@host:org/repo`) is not a person's address
      if (m[1] === 'git' && lineText[m.index + m[0].length] === ':') continue;
      if (communityEmail) {
        out.push(finding('email-address', file, n, 'e-mail address in a community file, where no address passes (value withheld)'));
        continue;
      }
      const allowed = emailAllowed(m[2]) || (!strictEmail && noreplyAddress(`${m[1]}@${m[2]}`));
      if (!allowed) out.push(finding('email-address', file, n, 'personal e-mail address in a record, story, fixture or snapshot (value withheld)'));
    }
  }
  return out;
}

function isPlaceholderName(seg) {
  return PLACEHOLDER_NAMES.has(seg) || /^\$\{[^}]*\}$/.test(seg);
}

// `entries`: the allow-list entries of this file, selected once per file by fileContext (plan D2).
function isAllowed(file, lineText, entries = ALLOW_LIST.filter((entry) => entry.file === file)) {
  return entries.some((entry) => entry.linePattern?.test(lineText));
}

/** Remove the allow-listed key/value text of strip-style entries before the path scan. */
function stripAllowed(file, lineText, entries = ALLOW_LIST.filter((entry) => entry.filePattern?.test(file))) {
  return entries.reduce((text, entry) => text.replace(entry.stripPattern, ''), lineText);
}

/**
 * The facts the line rules take from the file path alone, computed once per file instead of once per line (plan D2):
 * the path scopes of the e-mail, record, kitty and community rules, the operator-id exception's record paths and the
 * allow-list entries that apply to the file.
 */
function fileContext(file) {
  const emailScope = EMAIL_SCOPE.some((re) => re.test(file));
  return {
    isNpmrc: file === '.npmrc' || file.endsWith('/.npmrc'),
    emailScope,
    strictEmail: !emailScope && EMAIL_SCOPE_EXTRA.some((re) => re.test(file)),
    communityEmail: COMMUNITY_FILES.some((re) => re.test(file)),
    kittifyFile: KITTIFY_FILE.test(file),
    kittyRecord: KITTY_RECORD.test(file),
    kittyFile: KITTY_FILE.test(file),
    recordFile: RECORD_FILE.test(file),
    operatorRecord: isOperatorRecord(file),
    allowEntries: ALLOW_LIST.filter((entry) => entry.file === file),
    stripEntries: ALLOW_LIST.filter((entry) => entry.filePattern?.test(file)),
    // whether a raw-line regex may match the line (scanText sets the guarded form; a direct caller runs every regex)
    may: ALWAYS,
  };
}

const TOKEN_SHAPES = [
  /gh[pousr]_[A-Za-z0-9]{36}/,
  /github_pat_\w{22,}/,
  /npm_[A-Za-z0-9]{36}/,
];

const AUTH_ASSIGN = new RegExp(AUTH + '["\']?\\s*[=:]\\s*([^\\s]*)', 'g');
const AUTH_ANY = new RegExp(AUTH);
// A quoted key ending in auth-token (any prefix, optional underscore) followed by its value.
const QUOTED_KEY = new RegExp('"[^"\\n]*auth' + 'Token"(\\s*[:=]?\\s*)("[^"]*"|[^\\s,}]+)', 'ig');
const BEARER = new RegExp('Authorization:\\s*Bearer\\s+(\\S+)', 'i');

// ---- Literal guards (specs/028-hygiene-leg-cpu, plan D3). One entry per guarded regex: `need(text)` holds whenever the
// regex matches `text`, the text the regex actually runs on (`on`): the raw line (`line`), the line after the path
// rewrites of pathFindings (`path`: allow-list strip, `\/` unescaped, and without strictCi the CI roots removed), or a
// JSON string value of a kitty record after `\/` is unescaped (`kitty-path`). A regex whose guard fails on its text
// cannot match there, so the scanner may skip it; a `line` guard that fails on a whole file skips that regex for every
// line of the file. Guards are literal: a substring, or one of a set of substrings. An `i` regex (never `iu`) is guarded
// by comparing upper case, as its own case folding does. The matchers built from the scan environment (`nameMatchers`,
// `repoMatchers`) are never guarded. Literals that would trip a rule are assembled from fragments.
const HOME_PATH = new RegExp(HOME + '([^/\\s"\'`\\\\]+)', 'g');
const USERS_PATH = new RegExp(USERS + '([^/\\s"\'`\\\\]+)', 'g');
const WIN_PATH = /[A-Za-z]:\\{1,2}Users\\{1,2}([^\\/\s"'`]+)/g;
const KITTY_ABSOLUTE = /^(?:\/|[A-Za-z]:[\\/]|\\\\)/;

const has = (literal) => (text) => text.includes(literal);
// The upper-case form of the last text asked for: the case-insensitive guards of one line (or one file) share it.
let upperOf = '';
let upperText = '';
const upper = (text) => {
  if (text !== upperOf) {
    upperOf = text;
    upperText = text.toUpperCase();
  }
  return upperText;
};
const hasUpper = (literal) => (text) => upper(text).includes(literal);
// One of several literals. When they share their first character, only the places that character occurs are tried.
const anyOf = (...literals) => {
  const head = literals[0][0];
  if (!literals.every((l) => l[0] === head)) return (text) => literals.some((l) => text.includes(l));
  return (text) => {
    for (let i = text.indexOf(head); i >= 0; i = text.indexOf(head, i + 1)) {
      if (literals.some((l) => text.startsWith(l, i))) return true;
    }
    return false;
  };
};
const allOf = (...needs) => (text) => needs.every((need) => need(text));
const guard = (rule, regex, pattern, need, on = 'line') => Object.freeze({ rule, regex, pattern, need, on });
const CREDENTIAL_NEEDS = [
  allOf(has('-----BEGIN '), has('PRIVATE ' + 'KEY')),
  anyOf('AK' + 'IA', 'AS' + 'IA'),
  has('xo' + 'x'),
  has('hooks.' + 'slack.com/services/'),
  has('sk-' + 'ant-'),
  anyOf('sk-' + 'proj-', 'sk-' + 'svc' + 'acct-', 'sk-' + 'admin-'),
  has('sk-'),
  has('AI' + 'za'),
  has('k_' + 'live_'),
  has('gl' + 'pat-'),
];
const CI_ROOT_NEEDS = [has(HOME + 'runner'), has('/github' + '/workspace'), has('/__' + 'w/'), has('/github' + '/home')];

export const LINE_GUARDS = Object.freeze([
  guard('plant-hygiene-token', 'TOKEN_SHAPES[0]', TOKEN_SHAPES[0], anyOf(...['p', 'o', 'u', 's', 'r'].map((c) => 'gh' + c + '_'))),
  guard('plant-hygiene-token', 'TOKEN_SHAPES[1]', TOKEN_SHAPES[1], has('github' + '_pat_')),
  guard('plant-hygiene-token', 'TOKEN_SHAPES[2]', TOKEN_SHAPES[2], has('npm' + '_')),
  guard('auth-token-assignment', 'AUTH_ASSIGN', AUTH_ASSIGN, has(AUTH)),
  guard('npmrc-auth', 'AUTH_ANY', AUTH_ANY, has(AUTH)),
  guard('auth-token-key', 'QUOTED_KEY', QUOTED_KEY, hasUpper('AUTH' + 'TOKEN"')),
  guard('bearer-literal', 'BEARER', BEARER, hasUpper('AUTHORIZATION:')),
  guard('email-address', 'EMAIL', EMAIL, has('@')),
  guard('email-address', 'EMAIL_WITH_LOCAL', EMAIL_WITH_LOCAL, has('@')),
  guard('cli-identity', 'JSON_STRING_FIELD', JSON_STRING_FIELD, allOf(has('"'), has(':'))),
  guard('cli-absolute-path', 'KITTY_ABSOLUTE', KITTY_ABSOLUTE, anyOf('/', '\\'), 'kitty-path'),
  guard('legacy-issue-ref', 'BARE_REF', BARE_REF, has('#')),
  guard('private-repo-ref', 'PRIVATE_OWNER', PRIVATE_OWNER, hasUpper('MO' + 'ES-' + 'MEDIA')),
  guard('private-host', 'URL_HOST', URL_HOST, has('://')),
  guard('private-host', 'HOST_PORT', HOST_PORT, allOf(anyOf(...'0123456789'.split('').map((d) => ':' + d)), has('.'))),
  guard('private-host', 'SCP_REMOTE', SCP_REMOTE, allOf(has('@'), has(':'), has('.'))),
  ...CREDENTIAL_SHAPES.map(([, re], i) => guard('credential-shape', `CREDENTIAL_SHAPES[${i}]`, re, CREDENTIAL_NEEDS[i])),
  guard('scratchpad-path', 'SCRATCHPAD', SCRATCHPAD, has('/' + 'tmp/' + 'claude-')),
  guard('sandbox-path', 'SANDBOX_PATHS[0]', SANDBOX_PATHS[0], has('/' + 'root/' + '.')),
  guard('sandbox-path', 'SANDBOX_PATHS[1]', SANDBOX_PATHS[1], has('.' + 'claude/')),
  guard('sandbox-path', 'SANDBOX_PATHS[2]', SANDBOX_PATHS[2], has('tmp/' + 'claude')),
  guard('sandbox-path', 'SANDBOX_PATHS[3]', SANDBOX_PATHS[3], has('/' + 'var/' + 'folders/')),
  guard('ledger-id', 'LEDGER_ID', LEDGER_ID, has('S' + 'K-')),
  ...CI_ROOTS.map((re, i) => guard('ci-path', `CI_ROOTS[${i}]`, re, CI_ROOT_NEEDS[i], 'path')),
  guard('user-path', 'HOME_PATH', HOME_PATH, has(HOME), 'path'),
  guard('user-path', 'USERS_PATH', USERS_PATH, has(USERS), 'path'),
  guard('user-path', 'WIN_PATH', WIN_PATH, allOf(has(':\\'), has('Users\\')), 'path'),
]);

const ALWAYS = () => true;
const GUARD = Object.fromEntries(LINE_GUARDS.map((g) => [g.regex, g]));
const TOKEN_GUARDS = TOKEN_SHAPES.map((_, i) => GUARD[`TOKEN_SHAPES[${i}]`]);
const CREDENTIAL_GUARDS = CREDENTIAL_SHAPES.map((_, i) => GUARD[`CREDENTIAL_SHAPES[${i}]`]);
const SANDBOX_GUARDS = SANDBOX_PATHS.map((_, i) => GUARD[`SANDBOX_PATHS[${i}]`]);
const CI_ROOT_GUARDS = CI_ROOTS.map((_, i) => GUARD[`CI_ROOTS[${i}]`]);

/** The line as pathFindings matches it: allow-listed text stripped, `\/` unescaped, CI roots removed unless strictCi. */
function pathText(file, lineText, strictCi) {
  const text = stripAllowed(file, lineText).replace(/\\\//g, '/');
  return strictCi ? text : CI_ROOTS.reduce((t, root) => t.replace(root, ''), text);
}

/**
 * The texts one LINE_GUARDS entry's regex runs on for one line, as `scanText(file, …, options)` would run it: the line
 * itself, the rewritten path text (before the CI roots are removed for the `ci-path` entries, which run only under
 * strictCi), or each JSON string value of the line with `\/` unescaped.
 */
export function guardTexts(entry, file, lineText, options = {}) {
  if (entry.on === 'line') return [lineText];
  if (entry.on === 'kitty-path') return [...lineText.matchAll(JSON_STRING_FIELD)].map((m) => m[2].replace(/\\\//g, '/'));
  if (entry.rule === 'ci-path') return [stripAllowed(file, lineText).replace(/\\\//g, '/')];
  return [pathText(file, lineText, options.strictCi === true)];
}

function stripQuotes(v) {
  return v.replace(/^["'`]+|["'`,;]+$/g, '');
}

function isPlaceholderValue(raw) {
  const v = stripQuotes(raw);
  if (v === '' || /^<[^<>\s]+>/.test(v)) return true;
  if (v.includes('%s')) return true;
  // regex capture-group fragments in source code, e.g. (\S+), are patterns, not credentials
  return /^\(\\S[+*]\)/.test(v);
}

// Every regex here runs on rewritten text, so each is guarded on that text, at the point it runs (plan D3).
function pathFindings(file, lineNo, lineText, strictCi = false, ctx = fileContext(file)) {
  let text = stripAllowed(file, lineText, ctx.stripEntries);
  // the unescape changes nothing in a line without `\/`
  if (text.includes('\\/')) text = text.replace(/\\\//g, '/');
  const out = [];
  if (strictCi) {
    // Published output (a built site, a record) must never carry a runner path: flag instead of strip.
    CI_ROOTS.forEach((root, i) => {
      if (CI_ROOT_GUARDS[i].need(text) && [...text.matchAll(root)].length > 0) out.push(finding('ci-path', file, lineNo, 'CI runner path in published output'));
    });
  } else {
    // a root whose literal is absent cannot be removed, so the replace is skipped (evaluated on the text so far)
    CI_ROOTS.forEach((root, i) => {
      if (CI_ROOT_GUARDS[i].need(text)) text = text.replace(root, '');
    });
  }
  // HOME_PATH, USERS_PATH and WIN_PATH are built once per module (plan D2); matchAll never moves their lastIndex.
  for (const g of [GUARD.HOME_PATH, GUARD.USERS_PATH]) {
    if (!g.need(text)) continue;
    for (const m of text.matchAll(g.pattern)) {
      if (!isPlaceholderName(m[1])) out.push(finding('user-path', file, lineNo, 'absolute user path'));
    }
  }
  if (GUARD.WIN_PATH.need(text)) {
    for (const m of text.matchAll(WIN_PATH)) {
      if (!isPlaceholderName(m[1])) out.push(finding('user-path', file, lineNo, 'absolute user path'));
    }
  }
  return out;
}

/**
 * Token, credential-assignment, path, scratchpad, ledger-id and username rules over one file's text. `options.strictCi`
 * (scan-dir / built-output mode) flags CI runner roots instead of stripping them; the repository scan strips them because
 * workflow text names them. `options.names` (from `forbiddenNames`) are matched case-insensitively as whole words.
 * `options.privateRepos` (from `privateRepoNames`) replaces the built-in private repository names. The public-repository
 * rules (Studio #5) add `legacy-issue-ref`, `private-repo-ref`, `sandbox-path`, `private-host`, `credential-shape` and
 * the wider `email-address` scope. `options.operatorRecords` (the repository scan of git-listed paths only, never
 * `--record`, `--scan-dir` or built output) applies the `private-repo-ref` rule exception of RULE_EXCEPTIONS.
 */
export function scanText(file, text, options = {}) {
  const out = [];
  const ctx = fileContext(file);
  const { isNpmrc } = ctx;
  // Whole-file guards (plan D3): a raw-line regex whose guard fails on the whole text cannot match any of its lines.
  const live = new Set(LINE_GUARDS.filter((g) => g.on === 'line' && g.need(text)));
  const may = (g, lineText) => live.has(g) && g.need(lineText);
  ctx.may = may;
  const nameMatchers = (options.names ?? []).map(nameRegex);
  const repoMatchers = (options.privateRepos ?? privateRepoNames()).map(repoNameRegex);
  const lines = text.split(/\r?\n/);
  lines.forEach((lineText, i) => {
    const n = i + 1;
    if (TOKEN_SHAPES.some((re, j) => may(TOKEN_GUARDS[j], lineText) && re.test(lineText))) {
      out.push(finding('plant-hygiene-token', file, n, 'token-shaped string with a body (value withheld)'));
    }
    let assigned = false;
    if (may(GUARD.AUTH_ASSIGN, lineText)) for (const m of lineText.matchAll(AUTH_ASSIGN)) {
      if (!isPlaceholderValue(m[1])) {
        assigned = true;
        out.push(finding('auth-token-assignment', file, n, 'auth token assignment with a non-placeholder value'));
      }
    }
    if (isNpmrc && may(GUARD.AUTH_ANY, lineText) && AUTH_ANY.test(lineText)) {
      out.push(finding('npmrc-auth', file, n, 'auth token line in an .npmrc file'));
    }
    if (!assigned && may(GUARD.QUOTED_KEY, lineText)) {
      for (const m of lineText.matchAll(QUOTED_KEY)) {
        // With no `:`/`=` separator (.yarnrc v1 form) only a quoted value counts; bare prose after a
        // quoted key name (e.g. reviewer text quoting the key) is not a credential.
        const hasSeparator = /[:=]/.test(m[1]);
        if (!hasSeparator && !m[2].startsWith('"')) continue;
        if (!isPlaceholderValue(m[2])) {
          out.push(finding('auth-token-key', file, n, 'quoted auth token key with a non-placeholder value'));
        }
      }
    }
    const b = may(GUARD.BEARER, lineText) ? BEARER.exec(lineText) : null;
    if (b && !/^<[^<>\s]+>/.test(stripQuotes(b[1]))) {
      out.push(finding('bearer-literal', file, n, 'Authorization Bearer with a literal value'));
    }
    if (ctx.emailScope && may(GUARD.EMAIL, lineText)) {
      for (const m of lineText.matchAll(EMAIL)) {
        if (!emailAllowed(m[1])) out.push(finding('email-address', file, n, 'e-mail address (value withheld)'));
      }
    }
    out.push(...kittyLineFindings(file, n, lineText, ctx));
    out.push(...publicRepoLineFindings(file, n, lineText, repoMatchers, options.operatorRecords === true, ctx));
    if (!options.skipPaths) {
      for (const f of pathFindings(file, n, lineText, options.strictCi === true, ctx)) {
        if (!isAllowed(file, lineText, ctx.allowEntries)) out.push(f);
      }
      if (may(GUARD.SCRATCHPAD, lineText) && [...lineText.matchAll(SCRATCHPAD)].length > 0) {
        out.push(finding('scratchpad-path', file, n, 'agent scratchpad path (embeds the OS user id)'));
      }
      if (SANDBOX_PATHS.some((re, j) => may(SANDBOX_GUARDS[j], lineText) && re.test(lineText))) {
        out.push(finding('sandbox-path', file, n, 'agent sandbox, worktree or per-user temp path (value withheld)'));
      }
    }
    if (may(GUARD.LEDGER_ID, lineText) && [...lineText.matchAll(LEDGER_ID)].length > 0) {
      out.push(finding('ledger-id', file, n, 'private tooling-ledger id (value withheld)'));
    }
    for (const re of nameMatchers) {
      if (re.test(lineText)) out.push(finding('os-username', file, n, 'username of a forbidden account (value withheld)'));
    }
  });
  return out;
}

/**
 * Committed symbolic links (#54). A link to a directory reads as nothing and a link to a file scans its target, so a
 * link can hide content from the scan. The only links allowed are Spec Kit's skill links: a path that matches an
 * allow-glob, a relative target that resolves inside the repository (also after realpath) to a tracked regular file,
 * which the scan reads on its own, and never into vendor/ or .git/.
 */
export const SYMLINK_ALLOW_GLOBS = [
  { glob: '.claude/skills/speckit-*/SKILL.md', pattern: /^\.claude\/skills\/speckit-[^/]+\/SKILL\.md$/, reason: 'Spec Kit installs each skill as a link to its file under .specify/' },
];

const REGULAR_FILE_MODES = new Set(['100644', '100755']);

/**
 * `links`: [{ path, target, real }] from the git index (mode 120000); `target` is the link text and `real` the
 * realpath of the link relative to the repository root, or null if it does not resolve or leaves the repository.
 * `tracked`: Map of every tracked path to its git mode.
 */
export function checkSymlinks(links, tracked) {
  const out = [];
  for (const { path, target, real } of links) {
    const bad = (why) => out.push(finding('symlink', path, 0, `committed symbolic link: ${why} (#54)`));
    if (!SYMLINK_ALLOW_GLOBS.some((g) => g.pattern.test(path))) {
      bad('its path matches no allow-glob; commit the file itself');
      continue;
    }
    // A drive letter or any backslash is a Windows path: never a portable relative link.
    if (posix.isAbsolute(target) || /^[A-Za-z]:/.test(target) || target.includes('\\')) {
      bad(`its target ${target} is absolute`);
      continue;
    }
    const resolved = posix.normalize(posix.join(posix.dirname(path), target));
    const inside = (p) => typeof p === 'string' && p !== '..' && !p.startsWith('../') && !posix.isAbsolute(p);
    if (!inside(resolved) || !inside(real)) {
      bad(`its target ${target} resolves outside the repository`);
      continue;
    }
    if (/^(vendor|\.git)(\/|$)/.test(resolved) || /^(vendor|\.git)(\/|$)/.test(real)) {
      bad(`its target ${target} is under vendor/ or .git/`);
      continue;
    }
    if (real !== resolved || !REGULAR_FILE_MODES.has(tracked.get(resolved))) {
      bad(`its target ${target} is not a tracked regular file`);
    }
  }
  return out;
}

/**
 * No root .npmrc (#8): the workspace installs from the public registry with no configuration, so a committed .npmrc
 * (a scope line, a registry, anything) can only redirect or credential the install. `content` is null when absent.
 */
export function checkNpmrc(content) {
  return content === null
    ? []
    : [finding('npmrc', '.npmrc', 0, 'a committed .npmrc is not allowed: the workspace installs from the public registry with no configuration (#8)')];
}

const EXACT = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const DEP_SECTIONS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];

function specOk(spec) {
  return typeof spec === 'string' && (EXACT.test(spec) || spec === 'workspace:*');
}

/** Exact-version-only specs, including engines and pnpm overrides. */
export function checkPackageJson(file, json) {
  const out = [];
  for (const section of DEP_SECTIONS) {
    for (const [dep, spec] of Object.entries(json[section] ?? {})) {
      if (!specOk(spec)) out.push(finding('version-pin', file, 0, `${section}.${dep} is not an exact version`));
    }
  }
  for (const [dep, spec] of Object.entries(json.pnpm?.overrides ?? {})) {
    if (!specOk(spec)) out.push(finding('version-pin', file, 0, `pnpm.overrides.${dep} is not an exact version`));
  }
  if (json.packageManager !== undefined) {
    // Corepack form with the tarball hash: `pnpm@<exact>+sha512.<128 hex>`, same version as engines.pnpm.
    const m = /^pnpm@(\d+\.\d+\.\d+)\+sha512\.[0-9a-f]{128}$/.exec(String(json.packageManager));
    if (!m) out.push(finding('version-pin', file, 0, 'packageManager must be pnpm@<exact>+sha512.<hex>'));
    else if (json.engines?.pnpm !== undefined && json.engines.pnpm !== m[1]) {
      out.push(finding('version-pin', file, 0, 'packageManager version differs from engines.pnpm'));
    }
  }
  for (const [eng, spec] of Object.entries(json.engines ?? {})) {
    if (!EXACT.test(String(spec))) out.push(finding('version-pin', file, 0, `engines.${eng} is not an exact version`));
  }
  return out;
}

/** vitest and @vitest/* must all carry one version across every package.json. */
export function checkVitestFamily(manifests) {
  const seen = new Map();
  for (const { file, json } of manifests) {
    for (const section of DEP_SECTIONS) {
      for (const [dep, spec] of Object.entries(json[section] ?? {})) {
        if (dep === 'vitest' || dep.startsWith('@vitest/')) seen.set(`${file}:${dep}`, spec);
      }
    }
  }
  const versions = new Set(seen.values());
  return versions.size > 1
    ? [finding('vitest-family', 'package.json', 0, `vitest family versions differ: ${[...versions].join(', ')}`)]
    : [];
}

/** @playwright/test version must equal every Playwright image tag found in the given files. */
export function checkPlaywrightTag(version, sources) {
  const out = [];
  for (const { file, text } of sources) {
    for (const m of text.matchAll(/playwright:v(\d+\.\d+\.\d+)/g)) {
      if (m[1] !== version) {
        out.push(finding('playwright-tag', file, 0, `image tag ${m[1]} differs from @playwright/test ${version}`));
      }
    }
  }
  return out;
}

/**
 * The npm entry of `.github/dependabot.yml` must ignore `@playwright/test` unrestricted (no `versions`, no
 * `update-types`): the version is bumped by hand together with the `scripts/visual.sh` image, which Dependabot cannot
 * edit, so every Dependabot bump would break `playwright-tag` (#56). `doc` is the parsed file, null when it is
 * missing, or any non-mapping value (the caller passes '' when it does not parse). The caller runs this only where it
 * runs `checkPlaywrightTag`.
 */
export function checkDependabotPlaywrightIgnore(doc) {
  const file = '.github/dependabot.yml';
  const fail = (why) => [finding('dependabot-playwright-ignore', file, 0,
    `${why}; @playwright/test is bumped by hand with the scripts/visual.sh image (docs/ci.md)`)];
  if (doc === null || doc === undefined) return fail('the file is missing');
  if (typeof doc !== 'object' || Array.isArray(doc)) return fail('the file does not parse to a YAML mapping');
  const updates = Array.isArray(doc.updates) ? doc.updates : [];
  const npm = updates.find((u) => u && typeof u === 'object' && u['package-ecosystem'] === 'npm');
  if (!npm) return fail('no npm entry under updates');
  const ignore = Array.isArray(npm.ignore) ? npm.ignore : [];
  const entries = ignore.filter((i) => i && typeof i === 'object' && i['dependency-name'] === '@playwright/test');
  if (entries.length === 0) return fail('the npm entry does not ignore @playwright/test');
  if (entries.some((i) => !('versions' in i) && !('update-types' in i))) return [];
  return fail('the npm entry narrows the @playwright/test ignore by versions or update-types');
}

const OCELLE_TARGET = /^vendor\/ocelle\/[a-z-]+$/;

/** Where an importer's `link:` version points, relative to the repository root; null for anything but a link. */
function linkTarget(importer, version) {
  if (!version.startsWith('link:')) return null;
  const target = posix.normalize(posix.join(importer === '.' ? '' : importer, version.slice('link:'.length)));
  return target.startsWith('../') ? null : target;
}

/**
 * The lockfile resolves every package from the default registry with an integrity hash, and nothing else (#8). It is
 * parsed as YAML (`yaml` is the `yaml` package), so flow-style entries are checked like block-style ones, `<<` merge
 * keys are resolved as pnpm resolves them, and any anchor, alias or merge key is refused (#54):
 * - every `packages:` entry carries `integrity:` and no explicit `tarball:` (a tarball URL fetches from another host);
 * - no `@spec-kitty/*` entry remains (the private design library is gone);
 * - `@ocelle/*` never resolves from a registry: each importer links it to the vendored copy under vendor/ocelle/,
 *   whose bytes VENDOR.json pins (scripts/vendor/integrity.mjs).
 */
export function checkLockfile(text, yaml) {
  const at = (line, message) => finding('lockfile', 'pnpm-lock.yaml', line, message);
  if (text === null) return [at(0, 'pnpm-lock.yaml is missing')];
  const out = [];
  const lines = text.split('\n');
  // The 1-based line of the first line that contains `needle`, for the finding's location (0 if none).
  const lineOf = (needle) => lines.findIndex((l) => l.includes(needle)) + 1;
  lines.forEach((l, i) => {
    if (l.includes('@spec-kitty/')) out.push(at(i + 1, '@spec-kitty/* is still in the lockfile; the private design library is gone (#8)'));
  });
  const lineAt = (offset) => (typeof offset === 'number' ? text.slice(0, offset).split('\n').length : 0);
  // merge: true resolves `<<` as pnpm's reader does, so a merged value is checked like a written one.
  const parsed = yaml.parseDocument(text, { merge: true });
  if (parsed.errors.length > 0) {
    return [...out, at(lineAt(parsed.errors[0].pos?.[0]), `pnpm-lock.yaml is not valid YAML: ${String(parsed.errors[0].message).split('\n')[0]}`)];
  }
  // pnpm never writes anchors, aliases or merge keys; each one is a finding (#54).
  const anchored = (node) => {
    if (node.anchor) out.push(at(lineAt(node.range?.[0]), `anchor &${node.anchor} is not allowed in the lockfile (pnpm writes none)`));
  };
  let aliases = 0;
  yaml.visit(parsed, {
    Alias(_, node) {
      aliases += 1;
      out.push(at(lineAt(node.range?.[0]), `alias *${node.source} is not allowed in the lockfile (pnpm writes none)`));
    },
    Map(_, node) { anchored(node); },
    Seq(_, node) { anchored(node); },
    Scalar(_, node) { anchored(node); },
    Pair(_, pair) {
      // With merge: true the key's value is a symbol; its source text is still `<<`.
      if (yaml.isScalar(pair.key) && (pair.key.source === '<<' || pair.key.value === '<<')) {
        out.push(at(lineAt(pair.key.range?.[0]), 'merge key << is not allowed in the lockfile (pnpm writes none)'));
      }
    },
  });
  // Never expand an aliased lockfile: the findings above already fail it, and expansion could be an alias bomb.
  if (aliases > 0) return out;
  const doc = parsed.toJS();
  const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  // Every package entry, whatever its YAML style: integrity required, no tarball, no @ocelle/* from a registry.
  const packages = isMap(doc?.packages) ? Object.entries(doc.packages) : [];
  for (const [key, value] of packages) {
    const line = lineOf(key);
    const cut = key.indexOf('@', 1);
    const name = cut < 0 ? key : key.slice(0, cut);
    if (name.startsWith('@ocelle/')) out.push(at(line, `${key} resolves from a registry; @ocelle/* must be the vendored workspace packages`));
    const resolution = isMap(value?.resolution) ? value.resolution : {};
    if (typeof resolution.integrity !== 'string' || !/^sha\d+-/.test(resolution.integrity)) out.push(at(line, `${key} has no integrity`));
    if ('tarball' in resolution) out.push(at(line, `${key} has an explicit tarball URL; only the default registry is allowed`));
  }
  if (packages.length === 0) out.push(at(0, 'no package entries found'));
  // Every importer's @ocelle/* dependency links to vendor/ocelle/.
  let ocelleLinks = 0;
  for (const [importer, deps] of isMap(doc?.importers) ? Object.entries(doc.importers) : []) {
    for (const section of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      for (const [dep, spec] of isMap(deps?.[section]) ? Object.entries(deps[section]) : []) {
        if (!dep.startsWith('@ocelle/')) continue;
        const version = typeof spec?.version === 'string' ? spec.version : null;
        const target = version ? linkTarget(importer, version) : null;
        if (target && OCELLE_TARGET.test(target)) ocelleLinks += 1;
        else out.push(at(lineOf(dep), `${dep} is linked to ${version ?? 'nothing'}, not vendor/ocelle/`));
      }
    }
  }
  if (ocelleLinks === 0) out.push(at(0, 'no importer links @ocelle/* to vendor/ocelle/'));
  return out;
}

export function checkTypecheckScripts(manifests) {
  return manifests
    .filter(({ isWorkspace }) => isWorkspace)
    .filter(({ json }) => typeof json.scripts?.typecheck !== 'string')
    .map(({ file }) => finding('typecheck-script', file, 0, 'workspace package has no typecheck script'));
}

const CHANGED_ONLY = [
  new RegExp('--' + 'changed'),
  new RegExp('git\\s+' + 'diff'),
  new RegExp('lint' + '-staged'),
];

/** Gate scripts evaluate full packages; never changed-files modes. */
export function checkGateScripts(file, scripts) {
  const out = [];
  for (const [key, cmd] of Object.entries(scripts)) {
    if (typeof cmd === 'string' && CHANGED_ONLY.some((re) => re.test(cmd))) {
      out.push(finding('changed-files-gate', file, 0, `script ${key} uses a changed-files mode`));
    }
  }
  return out;
}

/**
 * Governance evidence scripts of the Spec Kit flow (docs/development-workflow.md). They diff commit ranges to bind
 * review evidence to code (what a red commit changed, whether a review is stale, what a role touched); they never run
 * a gate on changed files only. Listed file by file, canonical source and installed copy, so a new script is in scope
 * until it is added here deliberately (operator approval, PR #47).
 */
export const GOVERNANCE_EVIDENCE_SCRIPTS = Object.freeze([
  'tooling/speckit/bin/fold-history.sh',
  'tooling/speckit/bin/guard-commit.sh',
  'tooling/speckit/bin/redact-sandbox-paths.sh',
  'tooling/speckit/bin/scope-check.sh',
  'tooling/speckit/extensions/story/scripts/common.sh',
  'tooling/speckit/extensions/story/scripts/summary.sh',
  'tooling/speckit/extensions/story/scripts/tdd-check.sh',
  'tooling/speckit/extensions/triage/scripts/link.sh',
  '.specify/extensions/story/scripts/common.sh',
  '.specify/extensions/story/scripts/summary.sh',
  '.specify/extensions/story/scripts/tdd-check.sh',
  '.specify/extensions/triage/scripts/link.sh',
]);

/**
 * The shell scripts the changed-files rule applies to: every .sh, minus the governance evidence scripts. A listed
 * script is back in scope once a gate command names its path (`gateTexts`: package.json scripts, workflow and action
 * files, and the in-scope shell scripts). Order follows `files`.
 */
export function gateShellScripts(files, gateTexts = []) {
  const called = gateTexts.join('\n');
  return files
    .filter((f) => f.endsWith('.sh'))
    .filter((f) => !GOVERNANCE_EVIDENCE_SCRIPTS.includes(f) || called.includes(f));
}

const LINTABLE = new Set([
  'ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs', 'css', 'scss', 'less', 'html', 'vue', 'svelte', 'json',
]);

/** Plant payloads must not be lintable or compilable. plant.json is the one config file. */
export function checkPlantFiles(paths) {
  return paths
    .filter((p) => p.startsWith('gates/plants/'))
    .filter((p) => !p.endsWith('/plant.json'))
    .filter((p) => LINTABLE.has(p.split('.').pop()))
    .map((p) => finding('plant-lintable', p, 0, 'lintable extension under gates/plants'));
}

// `proof` is the coverage/assemble job, `all` the aggregate, and `proof-leg` / `proof-leg-<class>` the proof matrix jobs,
// one per dependency class (contracts/ci-gates.md, docs/ci.md).
const GATE_EXCLUDED = new Set(['proof', 'all']);
const PROOF_LEG = /^proof-leg(?:-[a-z0-9]+)?$/;
const notGate = (id) => GATE_EXCLUDED.has(id) || PROOF_LEG.test(id);

function walk(node, visit) {
  if (Array.isArray(node)) node.forEach((v) => walk(v, visit));
  else if (node && typeof node === 'object') {
    visit(node);
    Object.values(node).forEach((v) => walk(v, visit));
  }
}

/** Forbidden triggers, valid for any workflow file. */
export function checkWorkflowTriggers(file, doc) {
  const on = doc?.on ?? doc?.[true] ?? {};
  const keys = typeof on === 'string' ? [on] : Array.isArray(on) ? on : Object.keys(on);
  return keys
    .filter((k) => k === 'pull_request_target' || k === 'workflow_run')
    .map((k) => finding('workflow-trigger', file, 0, `forbidden trigger ${k}`));
}

/**
 * Job display names beginning `Gate:` are reserved for ci.yml, where they are the required checks. In any other
 * workflow file such a name could imitate (or shadow) a required status check, so it is rejected.
 */
export function checkGateJobNames(file, doc) {
  return Object.entries(doc?.jobs ?? {})
    .filter(([id, job]) => /^\s*gate\s*:/i.test(String(job?.name ?? '')) || /^\s*gate\s*:/i.test(id))
    .map(([id]) => finding('gate-name', file, 0, `job ${id} uses the reserved 'Gate:' name outside ci.yml`));
}

/**
 * Security rules for EVERY workflow file (F-27, B12): action SHA pins, image digests, workflow-level and job-level
 * `permissions` with `contents: read`, checkout `persist-credentials: false`, no `continue-on-error`, `upload-artifact`
 * `retention-days: 1`, no secret in a `VITE_`/`STORYBOOK_` env, and a named sanitiser on trace uploads.
 */
export function checkWorkflowSecurity(file, doc) {
  const out = [];
  const add = (rule, message) => out.push(finding(rule, file, 0, message));
  const jobs = doc?.jobs ?? {};
  const readOnly = (p) => p && typeof p === 'object' && p.contents === 'read';
  if (!readOnly(doc?.permissions)) add('workflow-permissions', 'workflow-level permissions must include contents: read');
  for (const [id, job] of Object.entries(jobs)) {
    if (!readOnly(job.permissions)) add('workflow-permissions', `job ${id} lacks permissions contents: read`);
    const images = [];
    const isMatrixImage = typeof job.container === 'string' && /^\$\{\{\s*matrix\.image\s*\}\}$/.test(job.container.trim());
    if (isMatrixImage) {
      // Container comes from the matrix: every include's image must be empty (runner leg) or digest-pinned.
      for (const inc of job.strategy?.matrix?.include ?? []) if (inc?.image) images.push(String(inc.image));
      // ... and so must every value of a plain `matrix.image` axis.
      const axis = job.strategy?.matrix?.image;
      for (const v of [axis ?? []].flat()) if (v) images.push(String(v));
    } else if (typeof job.container === 'string') images.push(job.container);
    else if (job.container?.image) images.push(job.container.image);
    for (const svc of Object.values(job.services ?? {})) if (svc?.image) images.push(svc.image);
    for (const img of images) {
      if (!/@sha256:[0-9a-f]{64}/.test(img)) add('image-digest', `job ${id} image is not digest-pinned`);
    }
  }
  walk(doc, (node) => {
    if ('continue-on-error' in node) add('continue-on-error', 'continue-on-error is forbidden');
    if (typeof node.run === 'string') {
      for (const m of node.run.matchAll(/\b[\w.-]+\.[\w.-]+\/[\w./-]+:[\w.-]+(?:@sha256:[0-9a-f]+)?/g)) {
        if (!m[0].includes('@sha256:') && /(docker|mcr|ghcr|quay|\.io|\.com)/.test(m[0])) {
          add('image-digest', 'container image reference in a run step is not digest-pinned');
        }
      }
    }
    if (node.env && typeof node.env === 'object') {
      for (const [k, v] of Object.entries(node.env)) {
        if (/^(VITE|STORYBOOK)_/.test(k) && /secrets\./.test(String(v))) add('secret-env', `${k} references a secret`);
      }
    }
    if (typeof node.uses === 'string') {
      const uses = node.uses;
      if (!uses.startsWith('./') && !/@[0-9a-f]{40}(\s|$)/.test(uses)) add('action-pin', `${uses.split('@')[0]} is not pinned to a 40-hex SHA`);
      if (uses.startsWith('actions/checkout') && node.with?.['persist-credentials'] !== false) {
        add('checkout-credentials', 'actions/checkout without persist-credentials: false');
      }
      if (uses.startsWith('actions/upload-artifact') && String(node.with?.['retention-days']) !== '1') {
        add('artifact-retention', 'upload-artifact without retention-days: 1');
      }
      if (
        uses.startsWith('actions/upload-artifact') &&
        /trace|video|playwright-report|test-results/i.test(String(node.with?.path ?? '')) &&
        !/sanitis|sanitiz/i.test(String(node.name ?? ''))
      ) {
        add('trace-upload', 'Playwright trace/video upload step does not name the sanitiser');
      }
    }
  });
  return out;
}

/** A dormant gate's reason: at least a sentence (20 characters) that names the issue blocking it (#N). */
export const dormantReasonOk = (why) => typeof why === 'string' && why.trim().length >= 20 && /#\d+/.test(why);

/**
 * gates/dormant.json: gates whose plants are kept as reference but which have no job (docs/ci.md, "Dormant gates").
 * Returns the dormant ids and findings for a malformed list or an id without a plant directory. The caller removes the
 * dormant ids from the plant set before checkGateStructure, so a dormant plant never counts as coverage and a dormant
 * id that still has a job is a gate-coverage finding there.
 */
export function readDormant(file, json, plantDirs) {
  const out = [];
  const gates = json?.gates;
  if (!gates || typeof gates !== 'object' || Array.isArray(gates)) {
    return { dormant: [], findings: [finding('dormant-gates', file, 0, '"gates" must be an object keyed by gate id')] };
  }
  for (const [id, why] of Object.entries(gates)) {
    if (!dormantReasonOk(why)) out.push(finding('dormant-gates', file, 0, `dormant gate ${id} needs a reason of at least a sentence (20 characters) that names an issue (#N)`));
    if (!plantDirs.includes(id)) out.push(finding('dormant-gates', file, 0, `dormant gate ${id} has no gates/plants directory`));
  }
  return { dormant: Object.keys(gates), findings: out };
}

/**
 * Local composite actions (.github/actions/<name>/action.yml) run inside the workflows, so every `uses:` in them gets
 * the same 40-hex SHA pin rule, and a composite action may not hand out a secret through a VITE_/STORYBOOK_ env.
 */
export function checkCompositeAction(file, doc) {
  const out = [];
  if (doc?.runs?.using !== 'composite') return out;
  walk(doc.runs.steps ?? [], (node) => {
    if (typeof node.uses === 'string' && !node.uses.startsWith('./') && !/@[0-9a-f]{40}(\s|$)/.test(node.uses)) {
      out.push(finding('action-pin', file, 0, `${node.uses.split('@')[0]} is not pinned to a 40-hex SHA`));
    }
    if ('continue-on-error' in node) out.push(finding('continue-on-error', file, 0, 'continue-on-error is forbidden'));
  });
  return out;
}

/**
 * ci.yml gate structure only (A10): the main-only trigger rule (only `pull_request` and `push` to `main`), job ids,
 * the proof matrices (the union over every `proof-leg` / `proof-leg-<class>` job), the plant directories and the
 * excluded `proof`/`all`/proof-leg jobs. Gate ids come from job ids
 * and matrix.gate values, never display names. Another workflow (for example the scheduled drift alert) is never
 * judged by it.
 */
export function checkGateStructure(file, doc, plantDirs) {
  const out = [];
  const add = (rule, message) => out.push(finding(rule, file, 0, message));
  const on = doc?.on ?? {};
  const keys = Object.keys(typeof on === 'object' && !Array.isArray(on) ? on : {});
  out.push(...checkWorkflowTriggers(file, doc));
  for (const k of keys) if (!['pull_request', 'push'].includes(k)) add('workflow-trigger', `trigger ${k} not allowed`);
  for (const k of ['pull_request', 'push']) {
    const branches = on[k]?.branches;
    if (!Array.isArray(branches) || branches.length !== 1 || branches[0] !== 'main') {
      add('workflow-trigger', `${k} must target main only`);
    }
  }
  const jobs = doc?.jobs ?? {};
  const ids = Object.keys(jobs);
  const gateIds = ids.filter((id) => !notGate(id)).sort();
  for (const ex of GATE_EXCLUDED) if (!ids.includes(ex)) add('gate-coverage', `job ${ex} is missing`);
  const legs = ids.filter((id) => PROOF_LEG.test(id));
  if (legs.length === 0) add('gate-coverage', 'job proof-leg is missing');
  const matrixIds = [];
  for (const leg of legs) {
    const matrix = jobs[leg]?.strategy?.matrix?.gate;
    if (Array.isArray(matrix)) matrixIds.push(...matrix);
    else add('gate-coverage', `${leg} job has no matrix gate list`);
  }
  const sorted = (a) => [...a].sort().join(',');
  if (new Set(matrixIds).size !== matrixIds.length) add('gate-coverage', 'proof matrix gate ids are not distinct');
  if (new Set(plantDirs).size !== plantDirs.length) add('gate-coverage', 'plant directory names are not distinct');
  if (sorted(gateIds) !== sorted(matrixIds)) add('gate-coverage', 'gate job ids differ from the proof matrix gate list');
  if (sorted(matrixIds) !== sorted(plantDirs)) add('gate-coverage', 'proof matrix gate list differs from gates/plants directories');
  // `all` is the one required check: it must need exactly every gate job, every proof-leg job and proof.
  if (jobs.all) {
    const needs = [jobs.all.needs ?? []].flat().map(String);
    const want = [...gateIds, ...legs, 'proof'];
    const lacks = want.filter((id) => !needs.includes(id)).sort();
    const extra = needs.filter((id) => !want.includes(id)).sort();
    if (lacks.length) add('gate-coverage', `all.needs lacks ${lacks.join(', ')}`);
    if (extra.length) add('gate-coverage', `all.needs has extra ${extra.join(', ')}`);
  }
  return out;
}

/** Full ci.yml rules: the gate structure plus the security rules every workflow gets. */
export function checkWorkflow(file, doc, plantDirs) {
  const structure = checkGateStructure(file, doc, plantDirs);
  const triggers = structure.filter((f) => f.rule === 'workflow-trigger');
  return [...triggers, ...checkWorkflowSecurity(file, doc), ...structure.filter((f) => f.rule !== 'workflow-trigger')];
}

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_CHUNKS = new Set(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND']);

/** Only critical chunks plus palette and transparency; fails closed on malformed input. */
export function checkPng(file, buf) {
  const bad = (message) => [finding('png-chunks', file, 0, message)];
  if (buf.length < 8 || PNG_SIG.some((b, i) => buf[i] !== b)) return bad('not a PNG');
  let pos = 8;
  let first = true;
  while (pos < buf.length) {
    if (pos + 12 > buf.length) return bad('truncated chunk');
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    if (!PNG_CHUNKS.has(type)) return bad(`chunk ${type} is not allowed`);
    if (first && type !== 'IHDR') return bad('first chunk is not IHDR');
    first = false;
    pos += 12 + len;
    if (pos > buf.length) return bad('truncated chunk');
    if (type === 'IEND') return pos === buf.length ? [] : bad('data after IEND');
  }
  return bad('missing IEND');
}

const SUFFIX = /-(chromium|firefox|webkit)(-[a-z0-9]+)?$/;

/** Baselines map 1:1 to story ids when an index is given. */
export function checkBaselines(fileNames, storyIds) {
  if (storyIds === null) return [];
  const out = [];
  const baselineIds = fileNames.filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4).replace(SUFFIX, ''));
  const stories = new Set(storyIds);
  if (baselineIds.length === 0 && stories.size > 0) {
    return [finding('baselines', 'apps/storybook/tests/visual/__snapshots__', 0, 'no baselines but stories exist')];
  }
  for (const id of baselineIds) {
    if (!stories.has(id)) out.push(finding('baselines', id, 0, 'orphan baseline with no story'));
  }
  for (const id of stories) {
    if (!baselineIds.includes(id)) out.push(finding('baselines', id, 0, 'story has no baseline'));
  }
  return out;
}
