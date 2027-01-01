// The data of the stories. All of it is made up. Hidden characters are escapes.
import type { RulesArgs, Step, Story } from '../../../gallery/steps.ts';
import { markText, shortened } from '../../logic/hidden.ts';
import type { Detail, List, Preview, Proposal, ProposalDetail, PublicVariant, QuestionDetail, QuestionSummary, Refusal, Result, RuleDetail, RulesView, RuleVersion } from '../../types.ts';

/** Nothing was read yet. */
export const firstReading: RulesArgs = { status: 'loading', view: null };

const WEBSHOP = { id: 'p-webshop', name: 'webshop', public: false };
const DOCS_SITE = { id: 'p-docs', name: 'docs-site', public: true };

const PROJECTS = [WEBSHOP, DOCS_SITE, { id: 'p-starter', name: 'starter-kit', public: true }].map((each) => ({ ...each, kinds: ['code', 'text'] }));

const base: RuleVersion = {
  id: 'v-tests-1',
  rule: 'r-tests',
  number: 1,
  state: 'waiting',
  text: 'Write the failing test first, then the code that makes it pass.',
  reason: 'Three reviews in one week found code with no test that would have caught the mistake.',
  priority: 'P0',
  project: WEBSHOP,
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
};

export const tests = base;
export const ordinary: RuleVersion = { ...base, priority: 'P2' };
export const dates: RuleVersion = {
  ...base,
  id: 'v-dates-2',
  rule: 'r-dates',
  number: 2,
  text: 'Dates in the interface are written as 30 December 2026. Dates in\u200B files and logs are written as 2026-12-30.',
  reason: 'Visitors read 2026-12-30 as a code. Files and logs still need dates that sort.',
  priority: 'P2',
  project: DOCS_SITE,
  appliesToPublicProject: true,
  kinds: ['code', 'text'],
  paths: [],
  source: 'docs/style-guide.md',
  proposedBy: { name: 'Codex on docs-site', agent: true },
  proposedAt: '2026-12-29T15:40:00Z',
  hiddenCharacters: ['text'],
};

const YES = { yes: true, by: 'Ada', at: '2026-12-03T09:00:00Z' };
/** What is approved was proposed before that. */
const PROPOSED = '2026-12-02T13:30:00Z';
export const datesNow: RuleVersion = {
  ...dates,
  id: 'v-dates-1',
  number: 1,
  state: 'in-force',
  text: 'Dates are written as 2026-12-30.',
  proposedAt: PROPOSED,
  answer: YES,
  publicApproval: { by: 'Ada', at: '2026-12-03T09:00:00Z' },
  hiddenCharacters: [],
};
export const formats: RuleVersion = {
  ...ordinary,
  id: 'v-formats-2',
  rule: 'r-formats',
  number: 2,
  state: 'in-force',
  text: 'Never use two date formats in one project.',
  reason: 'Readers lose time when dates look different on each page.',
  project: null,
  proposedAt: PROPOSED,
  answer: YES,
};

export const waitingFive: Proposal[] = [
  { ...dates, hasVersionInForce: true },
  { ...tests, hasVersionInForce: false },
  {
    ...ordinary,
    id: 'v-dependency-1',
    rule: 'r-dependency',
    text: 'Ask before you add a dependency. Say what it does and what it would replace.',
    project: null,
    proposedAt: '2026-12-29T10:05:00Z',
    hasVersionInForce: false,
  },
  { ...ordinary, id: 'v-sort-1', rule: 'r-sort', text: 'Always give .sort() a compare function.', project: null, proposedAt: '2026-12-28T14:20:00Z', hasVersionInForce: false },
  {
    ...ordinary,
    id: 'v-errors-1',
    rule: 'r-errors',
    text: 'An error message says what went wrong and what the reader can do next.',
    proposedAt: '2026-12-28T09:02:00Z',
    hasVersionInForce: false,
  },
];

export const read = <T>(items: T[]): List<T> => ({ state: 'read', items });

export const viewOf = (over: Partial<RulesView> = {}): RulesView => ({
  now: '2026-12-30T10:00:00Z',
  timeZone: 'Europe/Berlin',
  address: 'http://localhost:8181',
  projects: PROJECTS,
  proposals: read(waitingFive),
  rules: read([formats]),
  questions: read([]),
  details: [],
  previews: [],
  results: [],
  ...over,
});

export const detailOf = (version: RuleVersion, order: number, content: Partial<ProposalDetail> | 'reading' | 'unread' | 'gone' = {}): Detail => ({
  kind: 'proposal',
  id: version.id,
  order,
  content: typeof content === 'string' ? content : { version, inForce: null, ends: [], clashes: [], partly: [], ...content },
});

export const previewOf = (version: RuleVersion, order: number, content: Partial<PublicVariant> | 'reading' | 'unread' = {}): Preview => {
  const { text, reason, priority, project, kinds, paths, hiddenCharacters } = version;
  const variant: PublicVariant = {
    projects: [{ id: DOCS_SITE.id, name: DOCS_SITE.name }],
    rule: { text, reason, priority, project, kinds, paths, links: [], hiddenCharacters },
    sourceLeftOut: version.source !== null,
    leftOut: [],
  };
  return { version: version.id, order, content: typeof content === 'string' ? content : [{ ...variant, ...content }] };
};

/** One waiting rule with its details, and with its public preview if it needs one. */
export const single = (version: RuleVersion, content: Parameters<typeof detailOf>[2] = {}, preview?: Parameters<typeof previewOf>[2]): RulesView =>
  viewOf({
    proposals: read([{ ...version, hasVersionInForce: typeof content === 'object' && content.inForce != null }]),
    details: [detailOf(version, 5, content)],
    previews: preview === undefined ? [] : [previewOf(version, 6, preview)],
  });

/** The visible words of a tile: a hidden character is there itself, with its mark in brackets. */
const wordsOfTile = (text: string): string =>
  shortened(text)
    .pieces.map((piece) => (piece.is === 'plain' ? piece.text : `${piece.text}[${markText(piece)}]`))
    .join('')
    .replace(/[ \t\r\n]+/g, ' ')
    .trim();

/** A story that opens the tile of this rule first. */
export const opened = (version: RuleVersion, view: RulesView, ...steps: Step[]): Story => ({
  args: { status: 'ready', view },
  steps: [{ press: wordsOfTile(version.text) }, ...steps],
});

const FOR_ALL = { by: 'Ada', at: '2026-12-12T09:10:00Z' };
/** Approved rules, as in RUL-07: public projects have the first; the second and the third wait for a yes for them. */
export const approvedFirst: RuleVersion = {
  ...formats,
  id: 'v-errors-3',
  rule: 'r-messages',
  number: 3,
  text: 'An error message says what the reader can do next.',
  reason: 'Readers wrote to us because they did not know how to go on.',
  priority: 'P0',
  appliesToPublicProject: true,
  answer: { yes: true, by: 'Ada', at: '2026-12-12T09:00:00Z' },
  publicApproval: FOR_ALL,
};
export const approvedForAll: RuleVersion = { ...formats, appliesToPublicProject: true };
export const approvedForOne: RuleVersion = { ...dates, number: 1, id: 'v-dates-1', state: 'in-force', text: 'Dates are written as 30 December 2026.', proposedAt: PROPOSED, answer: YES, hiddenCharacters: [] };
export const approvedPrivate: RuleVersion = { ...ordinary, id: 'v-commits-1', rule: 'r-commits', state: 'in-force', text: 'A commit does one thing, and its first line says which.', reason: 'A change that did three things could not be taken back in part.', proposedAt: PROPOSED, answer: YES };
export const approvedRules = [approvedForAll, approvedFirst, approvedForOne, approvedPrivate];

/** A result; the number 9 is newer than the details and the preview of a story. */
export const resultOf = (version: RuleVersion, action: Result['action'], outcome: Result['outcome'], order = 9): Result => ({
  subject: { kind: action === 'stop' || action === 'give-to-public' ? 'rule' : 'proposal', id: version.id },
  action,
  order,
  outcome,
});
export const refused = (refusal: Refusal): Result['outcome'] => ({ is: 'refused', refusal });

/** Approved rules, one of them with its details, and with its public preview if it is given. */
export const oneApproved = (version: RuleVersion, content: Partial<RuleDetail> | 'reading' | 'unread' | 'gone' = {}, previews: Preview[] = []): RulesView =>
  viewOf({
    rules: read([version]),
    details: [{ kind: 'rule', id: version.id, order: 5, content: typeof content === 'string' ? content : { version, waiting: null, ...content } }],
    previews,
  });

/** A story that opens the tile of this approved rule first. */
export const openedRule = (version: RuleVersion, view: RulesView, ...steps: Step[]): Story => ({
  args: { status: 'ready', view },
  steps: [{ press: `Approved ${'items' in view.rules ? view.rules.items.length : ''}` }, { press: wordsOfTile(version.text) }, ...steps],
});

/** Questions about decision records, as in RUL-10. */
export const libraries: QuestionDetail = {
  id: 'q-libraries',
  seen: 'seen-libraries-1',
  number: 12,
  title: 'Libraries come from the package registry',
  file: 'docs/decisions/0012-libraries.md',
  revision: '7f3c2a1',
  decisions: [1, 2],
  reasons: [
    { decision: 1, words: 'should probably', sentence: 'We should probably take every library from the package registry.' },
    { decision: 2, words: 'to be discussed', sentence: 'Copies in the repository are to be discussed.' },
  ],
  since: '2026-12-29T11:20:00Z',
  text: '# Libraries come from the package registry\n\n1. We should probably take every library from the package registry.\n2. Copies in the repository are to be discussed.',
  earlierText: null,
  hiddenCharacters: [],
};
const pictures: QuestionSummary = { id: 'q-pictures', number: 15, title: 'Pictures are drawn, not photographed', file: 'docs/decisions/0015-pictures.md', hiddenCharacters: [] };
const summaryOf = ({ id, number, title, file, hiddenCharacters }: QuestionDetail): QuestionSummary => ({ id, number, title, file, hiddenCharacters });
export const questionsTwo: QuestionSummary[] = [summaryOf(libraries), pictures];

/** The two questions, the first one with its details. */
export const asking = (full: QuestionDetail, content: QuestionDetail | 'reading' | 'unread' | 'gone' = full, order = 5): RulesView =>
  viewOf({ questions: read([summaryOf(full), pictures]), details: [{ kind: 'question', id: full.id, order, content }] });

/** A story that opens the tile of this question first. */
export const openedQuestion = (full: QuestionDetail, view: RulesView, ...steps: Step[]): Story => ({
  args: { status: 'ready', view },
  steps: [{ press: `Questions ${'items' in view.questions ? view.questions.items.length : ''}` }, { press: wordsOfTile(full.title) }, ...steps],
});
export const answeredQuestion = (full: QuestionDetail, outcome: Result['outcome']): Result => ({ subject: { kind: 'question', id: full.id }, action: 'answer', order: 9, outcome });
