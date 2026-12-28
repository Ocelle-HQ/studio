// Issue and PR template check (specs/010-community-files-and-licence-check, US4, FR-007, FR-011, SC-004, research R4).
// The committed forms, config.yml and PR template are read and parsed (with `yaml`) and must give no problem; every
// other case is an in-memory mutation of a valid set passed to `templateProblems`, so it needs no npm package. Each
// mutation must give at least one problem, every problem it gives names the mutated file, and one of them says what
// is wrong.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import * as YAML from 'yaml';

// The module under test is loaded so that its absence is an assertion failure, not a module error.
const mod = await import('./community-templates.mjs').catch(() => ({}));
const templateProblems = typeof mod.templateProblems === 'function'
  ? mod.templateProblems
  : () => assert.fail('community-templates.mjs does not export templateProblems');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = '.github/ISSUE_TEMPLATE';
const BUG = `${DIR}/bug.yml`;
const FEATURE = `${DIR}/feature.yml`;
const EPIC = `${DIR}/epic.yml`;
const CONFIG = `${DIR}/config.yml`;
const PR = '.github/pull_request_template.md';
const FORMS = [BUG, FEATURE, EPIC];
const COMMON_IDS = ['problem', 'evidence', 'acceptance', 'related'];
const OWN_IDS = { [BUG]: ['steps', 'expected', 'actual'], [FEATURE]: ['proposal'], [EPIC]: ['goal', 'children'] };
const REPO = 'https://github.com/Ocelle-HQ/studio';
const ROUTES = [`${REPO}/security/policy`, `${REPO}/security/advisories/new`, `${REPO}/blob/main/SECURITY.md`];

// A valid set, built afresh for every case.
const field = (type, id, label) => ({ type, id, attributes: { label }, validations: { required: true } });
const textarea = (id, label) => field('textarea', id, label);
const pointer = () => ({
  type: 'markdown',
  attributes: { value: 'Do not report a vulnerability here. Read SECURITY.md and use private vulnerability reporting.' },
});
const common = () => [
  textarea('problem', 'Problem'),
  textarea('evidence', 'Evidence'),
  textarea('acceptance', 'Acceptance criteria'),
  field('input', 'related', 'Related issues'),
];
const goodForms = () => ({
  [BUG]: {
    name: 'Bug',
    description: 'Something does not work as documented',
    labels: ['bug'],
    body: [pointer(), ...common(), textarea('steps', 'Steps to reproduce'), textarea('expected', 'Expected'), textarea('actual', 'Actual')],
  },
  [FEATURE]: {
    name: 'Feature',
    description: 'A new capability',
    title: 'feat: ',
    labels: ['enhancement'],
    assignees: [],
    projects: [],
    type: 'Feature',
    body: [{ type: 'markdown', attributes: { value: 'Describe the need first.' } }, ...common(), textarea('proposal', 'Proposal')],
  },
  [EPIC]: {
    name: 'Epic',
    description: 'A goal split into child issues',
    body: [...common(), textarea('goal', 'Goal'), textarea('children', 'Child issues'),
      { type: 'checkboxes', id: 'scope', attributes: { label: 'Scope', options: [{ label: 'Split into child issues' }] } },
      { type: 'dropdown', id: 'priority', attributes: { label: 'Priority', options: ['P1', 'P2'] } }],
  },
});
const goodConfig = () => ({
  blank_issues_enabled: false,
  contact_links: [
    { name: 'Report a vulnerability', url: ROUTES[0], about: 'Private vulnerability reporting, never a public issue.' },
  ],
});
const PROMPTS = ['Linked issue', 'Triage record', 'Change class', 'Test-first evidence', 'Gates run', 'Sign-off'];
const goodPr = () => `${PROMPTS.map((p) => `## ${p}\n\n<!-- ${p} -->\n`).join('\n')}`;
const good = () => ({ forms: goodForms(), config: goodConfig(), prTemplate: goodPr() });

const byId = (form, id) => form.body.findIndex((i) => i.id === id);
const without = (form, id) => { form.body.splice(byId(form, id), 1); };

/**
 * The unmutated set gives no problem; `mutate(set)` then gives at least one problem, every problem names `file`, and
 * one of them matches `what` after the file name.
 */
function expectProblem(file, mutate, what) {
  assert.deepEqual(templateProblems(good()), [], 'the unmutated set gives no problem');
  const set = good();
  mutate(set);
  const problems = templateProblems(set);
  assert.ok(Array.isArray(problems), 'templateProblems returns an array');
  assert.ok(problems.length > 0, `a problem for ${file}`);
  for (const p of problems) {
    assert.equal(typeof p, 'string', 'a problem is a string');
    assert.ok(p.startsWith(`${file}: `), `the problem names ${file}: ${p}`);
    assert.ok(!p.includes('\n'), `one-line problem: ${JSON.stringify(p)}`);
  }
  assert.ok(problems.some((p) => what.test(p.slice(file.length + 2))), `a problem matching ${what}: ${JSON.stringify(problems)}`);
}

// The committed files, read and parsed as GitHub would: a missing file is `undefined`, a parse error an Error.
function readCommitted() {
  const read = (p) => (existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), 'utf8') : undefined);
  const parse = (text) => {
    if (text === undefined) return undefined;
    try { return YAML.parse(text); } catch (e) { return e; }
  };
  return {
    forms: Object.fromEntries(FORMS.map((f) => [f, parse(read(f))])),
    config: parse(read(CONFIG)),
    prTemplate: read(PR),
  };
}

test('the committed issue forms, config.yml and PR template exist, parse and give no problem', () => {
  for (const p of [...FORMS, CONFIG, PR]) assert.ok(existsSync(join(ROOT, p)), `${p} exists`);
  const committed = readCommitted();
  for (const f of FORMS) assert.ok(!(committed.forms[f] instanceof Error), `${f} parses`);
  assert.ok(!(committed.config instanceof Error), `${CONFIG} parses`);
  assert.deepEqual(templateProblems(committed), []);
});

// Issue forms: presence and parsing.
for (const f of FORMS) {
  test(`${f}: a missing form is a problem`, () => {
    expectProblem(f, (s) => { delete s.forms[f]; }, /^missing$/);
  });
  test(`${f}: a form that does not parse is a problem`, () => {
    expectProblem(f, (s) => { s.forms[f] = new Error('bad indentation of a mapping entry'); }, /^does not parse: bad indentation/);
  });
  test(`${f}: a form that is not a mapping is a problem`, () => {
    for (const doc of [['name'], 'name: Bug', null]) {
      expectProblem(f, (s) => { s.forms[f] = doc; }, /^is not a mapping$/);
    }
  });
}

// Issue forms: top-level shape.
for (const f of FORMS) {
  for (const key of ['name', 'description', 'body']) {
    test(`${f}: no top-level ${key} is a problem`, () => {
      expectProblem(f, (s) => { delete s.forms[f][key]; }, new RegExp(`^missing top-level "${key}"$`));
    });
  }
}

test('issue forms: an empty or non-string name or description is a problem', () => {
  expectProblem(BUG, (s) => { s.forms[BUG].name = ''; }, /^missing top-level "name"$/);
  expectProblem(FEATURE, (s) => { s.forms[FEATURE].description = 3; }, /^missing top-level "description"$/);
});

test('issue forms: a body that is not a list is a problem', () => {
  expectProblem(EPIC, (s) => { s.forms[EPIC].body = { problem: 'x' }; }, /^"body" is not a list$/);
});

test('issue forms: a top-level key outside the allowed set is a problem', () => {
  expectProblem(FEATURE, (s) => { s.forms[FEATURE].assignee_team = 'x'; }, /^top-level key "assignee_team" is not allowed$/);
  expectProblem(BUG, (s) => { s.forms[BUG].Name = 'Bug'; }, /^top-level key "Name" is not allowed$/);
});

// Issue forms: body items.
test('issue forms: an unknown body type is a problem', () => {
  expectProblem(EPIC, (s) => { s.forms[EPIC].body.push(field('radio', 'extra', 'Extra')); }, /^body item 9 has unknown type "radio"$/);
  expectProblem(EPIC, (s) => { s.forms[EPIC].body.push({ id: 'extra', attributes: { label: 'Extra' } }); }, /^body item 9 has unknown type undefined$/);
});

test('issue forms: a body item that is not a mapping is a problem', () => {
  expectProblem(FEATURE, (s) => { s.forms[FEATURE].body.push('problem'); }, /^body item 7 is not a mapping$/);
});

test('issue forms: a non-markdown item without a string attributes.label is a problem', () => {
  expectProblem(BUG, (s) => { delete s.forms[BUG].body[byId(s.forms[BUG], 'evidence')].attributes.label; },
    /^body item 3 \("evidence"\) has no string attributes\.label$/);
  expectProblem(BUG, (s) => { s.forms[BUG].body[byId(s.forms[BUG], 'steps')].attributes.label = 5; },
    /^body item 6 \("steps"\) has no string attributes\.label$/);
  expectProblem(FEATURE, (s) => { delete s.forms[FEATURE].body[byId(s.forms[FEATURE], 'proposal')].attributes; },
    /^body item 6 \("proposal"\) has no string attributes\.label$/);
});

test('issue forms: a duplicate id is a problem', () => {
  expectProblem(EPIC, (s) => { s.forms[EPIC].body.push(textarea('problem', 'Problem again')); }, /^duplicate id "problem"$/);
});

test('issue forms: a malformed id is a problem, shown on one line', () => {
  expectProblem(FEATURE, (s) => { s.forms[FEATURE].body.push(textarea('bad id', 'Bad')); }, /^malformed id "bad id"$/);
  expectProblem(FEATURE, (s) => { s.forms[FEATURE].body.push(textarea('x\ny', 'Bad')); }, /^malformed id "x\\ny"$/);
  expectProblem(FEATURE, (s) => { s.forms[FEATURE].body.push(textarea(7, 'Bad')); }, /^malformed id 7$/);
});

// A value JSON.stringify cannot render (undefined, a function, a symbol, a toJSON that returns undefined) is shown
// with String() instead (review round 2, OP-01).
test('issue forms: a malformed id that JSON cannot render is shown with String()', () => {
  const cases = [
    [undefined, /^malformed id undefined$/],
    [function f() { return 1; }, /^malformed id function f\(\) \{ return 1; \}$/],
    [Symbol('x'), /^malformed id Symbol\(x\)$/],
    [{ toJSON: () => undefined }, /^malformed id \[object Object\]$/],
  ];
  for (const [id, what] of cases) {
    expectProblem(FEATURE, (s) => { s.forms[FEATURE].body.push({ ...textarea('extra', 'Extra'), id }); }, what);
  }
});

test('issue forms: a duplicate label is a problem', () => {
  expectProblem(BUG, (s) => { s.forms[BUG].body.push(textarea('extra', 'Problem')); }, /^duplicate label "Problem"$/);
});

test('issue forms: a markdown-only body is a problem', () => {
  expectProblem(FEATURE, (s) => { s.forms[FEATURE].body = [{ type: 'markdown', attributes: { value: 'Hello' } }]; },
    /^body has no input item \(markdown only\)$/);
});

// Issue forms: the fields triage reads (US4 scenario 1) and the form-specific fields.
for (const f of FORMS) {
  for (const id of [...COMMON_IDS, ...OWN_IDS[f]]) {
    test(`${f}: no ${id} field is a problem`, () => {
      expectProblem(f, (s) => { without(s.forms[f], id); }, new RegExp(`^missing field "${id}"$`));
    });
  }
}

test('issue forms: a required id on a markdown item does not count as the field', () => {
  expectProblem(EPIC, (s) => {
    const i = byId(s.forms[EPIC], 'acceptance');
    s.forms[EPIC].body[i] = { type: 'markdown', id: 'acceptance', attributes: { value: 'Acceptance' } };
  }, /^missing field "acceptance"$/);
});

// bug.yml opens with the security pointer: blank issues are off, so the bug form is the default public entry.
const POINTER = /^first body item is not the markdown security pointer to SECURITY\.md and private vulnerability reporting$/;
test('bug.yml: no security pointer is a problem', () => {
  expectProblem(BUG, (s) => { s.forms[BUG].body.shift(); }, POINTER);
});
test('bug.yml: a security pointer that is not the first item is a problem', () => {
  expectProblem(BUG, (s) => { s.forms[BUG].body.push(s.forms[BUG].body.shift()); }, POINTER);
});
test('bug.yml: a first markdown item that does not name SECURITY.md is a problem', () => {
  expectProblem(BUG, (s) => { s.forms[BUG].body[0].attributes.value = 'Use private vulnerability reporting.'; }, POINTER);
});
test('bug.yml: a first markdown item that does not name private vulnerability reporting is a problem', () => {
  expectProblem(BUG, (s) => { s.forms[BUG].body[0].attributes.value = 'Read SECURITY.md first.'; }, POINTER);
});

// config.yml.
test('config.yml: a missing, unparsable or non-mapping config is a problem', () => {
  expectProblem(CONFIG, (s) => { s.config = undefined; }, /^missing$/);
  expectProblem(CONFIG, (s) => { s.config = new Error('unexpected end of the stream'); }, /^does not parse: unexpected end/);
  expectProblem(CONFIG, (s) => { s.config = ['x']; }, /^is not a mapping$/);
});

test('config.yml: blank issues not switched off is a problem', () => {
  for (const v of [true, 'false', undefined]) {
    expectProblem(CONFIG, (s) => { s.config.blank_issues_enabled = v; }, /^blank_issues_enabled is not false$/);
  }
});

test('config.yml: contact_links that is not a list is a problem', () => {
  expectProblem(CONFIG, (s) => { delete s.config.contact_links; }, /^contact_links is not a list$/);
});

for (const key of ['name', 'url', 'about']) {
  test(`config.yml: a contact link without ${key} is a problem`, () => {
    const extra = () => ({ name: 'Questions', url: `${REPO}/discussions`, about: 'Ask here.' });
    expectProblem(CONFIG, (s) => { const l = extra(); delete l[key]; s.config.contact_links.push(l); },
      new RegExp(`^contact link 2 has no "${key}"$`));
    expectProblem(CONFIG, (s) => { const l = extra(); l[key] = ''; s.config.contact_links.push(l); },
      new RegExp(`^contact link 2 has no "${key}"$`));
  });
}

test('config.yml: a contact link that is not a mapping is a problem', () => {
  expectProblem(CONFIG, (s) => { s.config.contact_links.push(`${REPO}/discussions`); }, /^contact link 2 is not a mapping$/);
});

const NO_ROUTE = /^no contact link to this repository's security route \(SECURITY\.md\)$/;
test('config.yml: no security route is a problem', () => {
  expectProblem(CONFIG, (s) => { s.config.contact_links = [{ name: 'Questions', url: `${REPO}/discussions`, about: 'Ask.' }]; }, NO_ROUTE);
  expectProblem(CONFIG, (s) => { s.config.contact_links = []; }, NO_ROUTE);
});

test('config.yml: a security route on another host or for another repository is a problem', () => {
  for (const url of [
    'https://github.com/other/repo/security/policy',
    'https://github.com/Ocelle-HQ/studio-fork/security/policy',
    'https://gitlab.com/Ocelle-HQ/studio/security/policy',
    'http://github.com/Ocelle-HQ/studio/security/policy',
    `${REPO}/security/policy/../../../other/security/policy`,
    `${REPO}/blob/main/SECURITY.md.evil`,
  ]) {
    expectProblem(CONFIG, (s) => { s.config.contact_links[0].url = url; }, NO_ROUTE);
  }
});

test('config.yml: each of the three security routes of this repository is accepted, and only those', () => {
  for (const url of ROUTES) {
    const s = good();
    s.config.contact_links[0].url = url;
    assert.deepEqual(templateProblems(s), [], url);
  }
  expectProblem(CONFIG, (s) => { s.config.contact_links[0].url = `${REPO}/security`; }, NO_ROUTE);
});

// The PR template.
test('pull_request_template.md: a missing template is a problem', () => {
  expectProblem(PR, (s) => { s.prTemplate = undefined; }, /^missing$/);
});

for (const prompt of PROMPTS) {
  test(`pull_request_template.md: no ${prompt.toLowerCase()} prompt is a problem`, () => {
    expectProblem(PR, (s) => { s.prTemplate = s.prTemplate.replace(`## ${prompt}\n`, ''); },
      new RegExp(`^missing prompt: ${prompt.toLowerCase()}$`));
  });
}

test('pull_request_template.md: a prompt only in running text, not a heading, is a problem', () => {
  expectProblem(PR, (s) => { s.prTemplate = s.prTemplate.replace('## Gates run\n', 'Gates run\n'); }, /^missing prompt: gates run$/);
});

// What counts as a prompt heading, at its boundaries (review round 2, OP-02): up to three leading spaces, one to six
// `#`, then a space or tab; the rest of the line, trimmed and lower-cased, must start with the prompt. A line that
// holds a lone carriage return or a Unicode line or paragraph separator is not a heading.
const withGates = (heading) => goodPr().replace('## Gates run\n', `${heading}\n`);
test('pull_request_template.md: a prompt heading within the boundaries is accepted', () => {
  const headings = [
    '## Gates run', // 0 leading spaces
    '   ## Gates run', // 3 leading spaces
    '# Gates run', // 1 hash
    '###### Gates run', // 6 hashes
    '##\tGates run', // tab separator
    '## Gates run \t ', // trailing spaces and tabs
    '## \t  Gates run', // several separators
    '## \u00a0Gates run', // a no-break space after the separator is trimmed
    '## GATES RUN: pnpm hygiene', // case and trailing text
    '## Gates run\r', // a CRLF line ending
  ];
  for (const heading of headings) {
    assert.deepEqual(templateProblems({ ...good(), prTemplate: withGates(heading) }), [], JSON.stringify(heading));
  }
});

test('pull_request_template.md: a prompt heading outside the boundaries is a problem', () => {
  const headings = [
    '    ## Gates run', // 4 leading spaces
    '\t## Gates run', // a leading tab
    '####### Gates run', // 7 hashes
    '##Gates run', // no separator
    '## Gates\rrun', // a lone carriage return
    '## Gates run\u2028', // a line separator
    '## Gates\u2029run', // a paragraph separator
  ];
  for (const heading of headings) {
    expectProblem(PR, (s) => { s.prTemplate = withGates(heading); }, /^missing prompt: gates run$/);
  }
});

test('pull_request_template.md: a claim of code-owner review is a problem', () => {
  for (const claim of ['A code owner reviews every PR.', 'Review is requested from CODEOWNERS.', 'Code-owner approval: yes']) {
    expectProblem(PR, (s) => { s.prTemplate += `\n${claim}\n`; }, /^claims code-owner review$/);
  }
});
