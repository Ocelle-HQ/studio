// The tests' own data for the Rules screens, in the shape of src/types.ts. All of it is made up. Each function gives a
// new object, so a test can change what it gets. It imports nothing, so logic and browser tests can both use it.

export const NOW = '2026-12-30T10:00:00Z';
export const TIME_ZONE = 'Europe/Berlin';
export const ADDRESS = 'http://localhost:8181';

export const WEBSHOP = { id: 'p-webshop', name: 'webshop', public: false };
export const DOCS_SITE = { id: 'p-docs', name: 'docs-site', public: true };
export const STARTER_KIT = { id: 'p-starter', name: 'starter-kit', public: true };

/** The projects of the host; `flags` sets the public flag of some of them by id, null leaves one out. */
export const projects = (flags = {}) =>
  [WEBSHOP, DOCS_SITE, STARTER_KIT]
    .filter(({ id }) => flags[id] !== null)
    .map((project) => ({ ...project, public: flags[project.id] ?? project.public, kinds: ['code', 'text'] }));

/** One version of a rule: a waiting one for a private project. */
export const version = (over = {}) => ({
  id: 'v-tests-1',
  rule: 'r-tests',
  number: 1,
  state: 'waiting',
  text: 'Write the failing test first, then the code that makes it pass.',
  reason: 'Three reviews in one week found code with no test that would have caught the mistake.',
  priority: 'P2',
  project: { ...WEBSHOP },
  appliesToPublicProject: false,
  kinds: ['code'],
  paths: ['src/'],
  source: 'Review of pull request 41',
  links: [],
  proposedBy: { name: 'Claude Code on webshop', agent: true },
  proposedAt: '2026-12-30T08:12:00Z',
  answer: null,
  publicApproval: null,
  hiddenCharacters: [],
  ...over,
});

/** A waiting version for one public project; its yes carries the public statement. */
export const publicVersion = (over = {}) =>
  version({
    id: 'v-dates-2',
    rule: 'r-dates',
    number: 2,
    text: 'Dates in the interface are written as 30 December 2026.',
    reason: 'Visitors read 2026-12-30 as a code.',
    project: { ...DOCS_SITE },
    appliesToPublicProject: true,
    source: 'docs/style-guide.md',
    proposedBy: { name: 'Codex on docs-site', agent: true },
    proposedAt: '2026-12-29T15:40:00Z',
    ...over,
  });

/** An approved version. */
export const approved = (over = {}) =>
  version({
    id: 'v-formats-1',
    rule: 'r-formats',
    state: 'in-force',
    text: 'Never use two date formats in one project.',
    reason: 'Readers lose time when dates look different on each page.',
    project: null,
    answer: { yes: true, by: 'Ada', at: '2026-12-03T09:00:00Z' },
    ...over,
  });

/** The tile's data of a waiting version. */
export const proposal = (of = version(), hasVersionInForce = false) => ({ ...of, hasVersionInForce });

/** What was read after a waiting version was opened; `content` can also be 'reading', 'unread' or 'gone'. */
export const detail = (of, order, content = {}) => ({
  kind: 'proposal',
  id: of.id,
  order,
  content: typeof content === 'string' ? content : { version: of, inForce: null, ends: [], clashes: [], partly: [], ...content },
});

/** One group of public projects and what it gets. */
export const variant = (of, over = {}) => {
  const { text, reason, priority, project, kinds, paths, hiddenCharacters } = of;
  return {
    projects: [{ id: DOCS_SITE.id, name: DOCS_SITE.name }],
    rule: { text, reason, priority, project, kinds, paths, links: [], hiddenCharacters },
    sourceLeftOut: true,
    leftOut: [],
    ...over,
  };
};

/** The public preview of a version; `content` can also be 'reading' or 'unread'. */
export const preview = (of, order, content = [variant(of)]) => ({ version: of.id, order, content });

export const result = (of, action, order, outcome) => ({ subject: { kind: 'proposal', id: of.id }, action, order, outcome });

export const read = (items) => ({ state: 'read', items });

/** A view in which only the given lists and details are not empty. */
export const view = (over = {}) => ({
  now: NOW,
  timeZone: TIME_ZONE,
  address: ADDRESS,
  projects: projects(),
  proposals: read([]),
  rules: read([]),
  questions: read([]),
  details: [],
  previews: [],
  results: [],
  ...over,
});

/** Five waiting rules, as in RUL-02: one of them has high priority and is not the first in the data. */
export const five = () => [
  proposal(publicVersion({ text: 'Dates are written out.\u200B', hiddenCharacters: ['text'] }), true),
  proposal(version({ priority: 'P0' })),
  proposal(version({ id: 'v-dependency-1', rule: 'r-dependency', text: 'Ask before you add a dependency.', project: null, proposedAt: '2026-12-29T10:05:00Z' })),
  proposal(version({ id: 'v-sort-1', rule: 'r-sort', text: 'Always give .sort() a compare function.', project: null, proposedAt: '2026-12-28T14:20:00Z' })),
  proposal(version({ id: 'v-errors-1', rule: 'r-errors', text: 'An error message says what the reader can do next.', proposedAt: '2026-12-28T09:02:00Z' })),
];
