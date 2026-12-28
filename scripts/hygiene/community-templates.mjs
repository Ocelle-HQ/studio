// Issue and PR template check (specs/010-community-files-and-licence-check, FR-007, FR-011, research R4). Pure: the
// caller reads and parses the files; this module only judges them. Input:
//   forms       { [path]: document } for the three issue forms; a document is the parsed YAML value, an Error when
//               the file does not parse, or `undefined` when it is missing
//   config      the parsed `.github/ISSUE_TEMPLATE/config.yml`, same convention
//   prTemplate  the text of `.github/pull_request_template.md`, or `undefined` when it is missing
// Output: problem strings, `<path>: <what is wrong>`, one line each. Untrusted values are shown JSON-escaped in
// printable ASCII and cut to 40 characters.

const DIR = '.github/ISSUE_TEMPLATE';
export const BUG = `${DIR}/bug.yml`;
export const FEATURE = `${DIR}/feature.yml`;
export const EPIC = `${DIR}/epic.yml`;
export const CONFIG = `${DIR}/config.yml`;
export const PR_TEMPLATE = '.github/pull_request_template.md';

// The fields triage reads (spec US4 scenario 1) in every form, and each form's own fields.
const COMMON_IDS = ['problem', 'evidence', 'acceptance', 'related'];
const FORM_IDS = { [BUG]: ['steps', 'expected', 'actual'], [FEATURE]: ['proposal'], [EPIC]: ['goal', 'children'] };
// What GitHub accepts in an issue form.
const TOP_KEYS = new Set(['name', 'description', 'title', 'labels', 'assignees', 'projects', 'type', 'body']);
const TYPES = new Set(['markdown', 'textarea', 'input', 'dropdown', 'checkboxes']);
const ID = /^[A-Za-z0-9_-]+$/;
// This repository's security route: exactly one of these URLs (a contact link needs an absolute URL).
const REPO = 'https://github.com/Ocelle-HQ/studio';
const SECURITY_ROUTES = new Set([`${REPO}/security/policy`, `${REPO}/security/advisories/new`, `${REPO}/blob/main/SECURITY.md`]);
// The six PR prompts, each a Markdown heading whose text starts with the prompt.
const PROMPTS = ['linked issue', 'triage record', 'change class', 'test-first evidence', 'gates run', 'sign-off'];
const CODE_OWNER = /code[\s_-]?owner/i;
// A Markdown heading opens with up to three spaces, one to six `#` and a space or tab; the rest of the line, trimmed, is
// its text. The opening is matched alone and the text sliced off, so no pattern can backtrack. A line holding a lone
// carriage return, U+2028 or U+2029 is not a heading (the earlier `(.*)$` never matched across them).
const HEADING_OPEN = /^ {0,3}#{1,6}[ \t]/;
const LINE_TERMINATOR = /[\r\u2028\u2029]/;
const MAX = 40;

const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Error);
const isText = (v) => typeof v === 'string' && v.trim() !== '';

/** An untrusted value as one printable-ASCII token of at most 40 characters (`...` appended when cut). */
function show(value) {
  // JSON.stringify gives undefined for undefined, a function, a symbol or a toJSON that returns undefined.
  const text = (JSON.stringify(value) ?? String(value))
    .replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  return text.length > MAX ? `${text.slice(0, MAX)}...` : text;
}

const oneLine = (text) => show(String(text)).replace(/^"|"$/g, '');

/** The parsed document of `file`, or the problem that stops further checks. */
function documentProblem(doc) {
  if (doc === undefined) return 'missing';
  if (doc instanceof Error) return `does not parse: ${oneLine(doc.message)}`;
  if (!isMap(doc)) return 'is not a mapping';
  return null;
}

function bodyProblems(file, body) {
  const out = [];
  const ids = new Map();
  const labels = new Map();
  let inputs = 0;
  body.forEach((item, i) => {
    const n = i + 1;
    if (!isMap(item)) { out.push(`body item ${n} is not a mapping`); return; }
    if (!TYPES.has(item.type)) { out.push(`body item ${n} has unknown type ${show(item.type)}`); return; }
    if ('id' in item) {
      if (typeof item.id !== 'string' || !ID.test(item.id)) out.push(`malformed id ${show(item.id)}`);
      else ids.set(item.id, (ids.get(item.id) ?? 0) + 1);
    }
    if (item.type === 'markdown') return;
    inputs += 1;
    const label = isMap(item.attributes) ? item.attributes.label : undefined;
    const name = typeof item.id === 'string' && ID.test(item.id) ? ` (${show(item.id)})` : '';
    if (typeof label !== 'string' || label.trim() === '') out.push(`body item ${n}${name} has no string attributes.label`);
    else labels.set(label, (labels.get(label) ?? 0) + 1);
  });
  for (const [id, count] of ids) if (count > 1) out.push(`duplicate id ${show(id)}`);
  for (const [label, count] of labels) if (count > 1) out.push(`duplicate label ${show(label)}`);
  if (inputs === 0) out.push('body has no input item (markdown only)');
  // Fields are matched by id on non-markdown items only.
  const fieldIds = new Set(body.filter((i) => isMap(i) && TYPES.has(i.type) && i.type !== 'markdown').map((i) => i.id));
  for (const id of [...COMMON_IDS, ...FORM_IDS[file]]) if (!fieldIds.has(id)) out.push(`missing field ${show(id)}`);
  if (file === BUG && !isSecurityPointer(body[0])) {
    out.push('first body item is not the markdown security pointer to SECURITY.md and private vulnerability reporting');
  }
  return out;
}

// bug.yml is the default public entry (blank issues are off), so it opens by sending vulnerability reports away.
function isSecurityPointer(item) {
  if (!isMap(item) || item.type !== 'markdown' || !isMap(item.attributes)) return false;
  const text = item.attributes.value;
  return typeof text === 'string' && text.includes('SECURITY.md') && /private\s+vulnerability\s+report/i.test(text);
}

function formProblems(file, doc) {
  const stop = documentProblem(doc);
  if (stop) return [stop];
  const out = [];
  for (const key of ['name', 'description']) if (!isText(doc[key])) out.push(`missing top-level ${show(key)}`);
  for (const key of Object.keys(doc)) if (!TOP_KEYS.has(key)) out.push(`top-level key ${show(key)} is not allowed`);
  if (!('body' in doc)) out.push('missing top-level "body"');
  else if (!Array.isArray(doc.body)) out.push('"body" is not a list');
  else out.push(...bodyProblems(file, doc.body));
  return out;
}

function configProblems(doc) {
  const stop = documentProblem(doc);
  if (stop) return [stop];
  const out = [];
  if (doc.blank_issues_enabled !== false) out.push('blank_issues_enabled is not false');
  const links = doc.contact_links;
  if (!Array.isArray(links)) out.push('contact_links is not a list');
  let route = false;
  for (const [i, link] of (Array.isArray(links) ? links : []).entries()) {
    if (!isMap(link)) { out.push(`contact link ${i + 1} is not a mapping`); continue; }
    for (const key of ['name', 'url', 'about']) if (!isText(link[key])) out.push(`contact link ${i + 1} has no ${show(key)}`);
    if (SECURITY_ROUTES.has(link.url)) route = true;
  }
  if (!route) out.push("no contact link to this repository's security route (SECURITY.md)");
  return out;
}

function prProblems(text) {
  if (typeof text !== 'string') return ['missing'];
  const headings = text.split(/\r?\n/)
    .map((l) => (LINE_TERMINATOR.test(l) ? null : HEADING_OPEN.exec(l)))
    .filter(Boolean)
    .map((m) => m.input.slice(m[0].length).trim().toLowerCase());
  const out = PROMPTS.filter((p) => !headings.some((h) => h.startsWith(p))).map((p) => `missing prompt: ${p}`);
  // CODEOWNERS does not exist (studio#4): the template must not claim code-owner review.
  if (CODE_OWNER.test(text)) out.push('claims code-owner review');
  return out;
}

/** The problems of the issue forms, the issue-template config and the PR template, one string each. */
export function templateProblems({ forms = {}, config, prTemplate } = {}) {
  const at = (file, list) => list.map((p) => `${file}: ${p}`);
  return [
    ...[BUG, FEATURE, EPIC].flatMap((f) => at(f, formProblems(f, forms[f]))),
    ...at(CONFIG, configProblems(config)),
    ...at(PR_TEMPLATE, prProblems(prTemplate)),
  ];
}
