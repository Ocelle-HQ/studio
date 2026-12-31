// The question about public projects (US4-3 to US4-5, RUL-06).
import type { Story, StoryFile } from '../../../gallery/steps.ts';
import type { Preview, PublicVariant, RuleVersion, RulesView } from '../../types.ts';
import { approvedForAll, approvedForOne, detailOf, oneApproved, opened, openedRule, ordinary, previewOf, read, resultOf, viewOf } from './fixtures.ts';

export default { title: 'Rules/Public projects', component: 'studio-rules-screen' } satisfies StoryFile;

const DOCS_SITE = { id: 'p-docs', name: 'docs-site' };
const STARTER_KIT = { id: 'p-starter', name: 'starter-kit' };
const WEBSHOP = { id: 'p-webshop', name: 'webshop' };
const link = { kind: 'needs', rule: 'r-language', version: 'v-language-1', part: 'Plain English' };

/** What the public projects would get: one part for each of `parts`. */
const wouldGet = (of: RuleVersion, ...parts: Partial<PublicVariant>[]): Preview => {
  const all = parts.map((each) => previewOf(of, 6, each).content).filter((each) => typeof each !== 'string');
  return { version: of.id, order: 6, content: all.flat() };
};
const ruleOf = ({ text, reason, priority, project, kinds, paths, links, hiddenCharacters }: RuleVersion): PublicVariant['rule'] => ({ text, reason, priority, project, kinds, paths, links, hiddenCharacters });
/** From the modal of an approved rule. */
const asked = (of: RuleVersion, preview: Preview, ...more: NonNullable<Story['steps']>): Story =>
  openedRule(of, oneApproved(of, {}, [preview]), { press: 'Give it to public projects' }, ...more);

const forAll: RuleVersion = { ...ordinary, project: null, appliesToPublicProject: true };
const stored: RuleVersion = { ...forAll, state: 'in-force', answer: { yes: true, by: 'Ada', at: '2026-12-30T10:00:00Z' } };
/** Right after an approval. `before` is the version that counted until then. */
const askedAfter = (preview: Preview, before: RuleVersion | null = null): Story => {
  const view: RulesView = viewOf({ proposals: read([{ ...forAll, hasVersionInForce: before !== null }]), details: [detailOf(forAll, 5, { inForce: before })] });
  const next: RulesView = { ...view, proposals: read([]), rules: read([stored]), results: [resultOf(forAll, 'approve', { is: 'stored', version: stored })], previews: [preview] };
  return opened(forAll, view, { press: 'Approve' }, { supply: { view: next } });
};
const BOTH = { projects: [DOCS_SITE, STARTER_KIT] };

export const PublicAsk = askedAfter(wouldGet(forAll, BOTH));
export const PublicVariants = asked(
  approvedForAll,
  wouldGet(
    approvedForAll,
    { projects: [DOCS_SITE, WEBSHOP], leftOut: [{ link, canAppear: true }] },
    { projects: [STARTER_KIT], rule: { ...ruleOf(approvedForAll), kinds: ['text'] } },
    { projects: [] },
  ),
);
export const PublicOneProject = asked(approvedForOne, wouldGet(approvedForOne, {}));
export const PublicTakenAway = askedAfter(wouldGet(forAll, BOTH), {
  ...stored,
  id: 'v-tests-0',
  text: 'Write a test for each mistake that was found.',
  proposedAt: '2026-12-02T13:30:00Z',
  answer: { yes: true, by: 'Ada', at: '2026-12-03T09:00:00Z' },
  publicApproval: { by: 'Ada', at: '2026-12-04T09:00:00Z' },
});
export const PublicReading = askedAfter(previewOf(forAll, 6, 'reading'));
export const PublicUnread = askedAfter(previewOf(forAll, 6, 'unread'));
const withPrivate = wouldGet(approvedForAll, { projects: [DOCS_SITE, WEBSHOP] });
export const PublicChanged = asked(approvedForAll, withPrivate, {
  supply: {
    view: {
      ...oneApproved(approvedForAll, {}, [withPrivate]),
      projects: viewOf().projects.map((each) => (each.id === WEBSHOP.id ? { ...each, public: true } : each)),
    },
  },
});
export const PublicCharacters = asked(approvedForAll, wouldGet(approvedForAll, { ...BOTH, rule: { ...ruleOf(approvedForAll), text: 'Never use two date\u200B formats in one project.' } }));
export const PublicGiven = asked(approvedForAll, wouldGet(approvedForAll, BOTH), {
  supply: { view: oneApproved({ ...approvedForAll, publicApproval: { by: 'Ada', at: '2026-12-04T09:00:00Z' } }, {}, [wouldGet(approvedForAll, BOTH)]) },
});
export const PublicProjectUnknown = openedRule(
  approvedForOne,
  { ...oneApproved(approvedForOne, {}, [wouldGet(approvedForOne, {})]), projects: viewOf().projects.filter(({ id }) => id !== DOCS_SITE.id) },
  { press: 'Give it to public projects' },
);
