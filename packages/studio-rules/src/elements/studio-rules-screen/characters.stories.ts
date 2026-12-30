// One fixture for each case of literal text (FR-029, plan D5), and the yes that takes a rule away from public projects.
import type { Story, StoryFile } from '../../../gallery/steps.ts';
import type { ProposalDetail, RuleVersion } from '../../types.ts';
import { dates, datesNow, formats, opened, ordinary, single } from './fixtures.ts';

export default { title: 'Rules/Characters', component: 'studio-rules-screen' } satisfies StoryFile;

const story = (over: Partial<RuleVersion>, content: Partial<ProposalDetail> = {}, version: RuleVersion = { ...ordinary, ...over }): Story =>
  opened(version, single(version, content));

export const FixtureMarkup = story({ text: 'Write <b>x</b>, not [x](https://example.org).' });
export const FixtureZeroWidthSpace = story({ text: 'Dates in\u200B files are written as 2026-12-30.' });
const bell = 'Ring the bell\u0007 once.';
export const FixtureControlCharacter = story(
  { text: bell, reason: bell, source: 'docs/bell\u0007.md', paths: ['src/', 'src/bell\u0007/'] },
  { partly: [{ part: 'the bell\u0007', other: formats }] },
);
export const FixtureBlankSign = story({ text: 'Leave a gap\u2800here.' });
export const FixtureUnusualSpaces = story({ text: 'Leave\u2003\u2003a gap\u00A0\u00A0here.' });
export const FixtureLongRowOfSpaces = story({ text: `Leave a gap${' '.repeat(12)}here.` });
export const FixtureTabs = story({ text: 'Leave a gap\t\t\there.' });
const HEBREW = '\u05DB\u05EA\u05D1\u05D5 \u05D1\u05D3\u05D9\u05E7\u05D4 \u05DC\u05E4\u05E0\u05D9 \u05D4\u05E7\u05D5\u05D3.';
export const FixtureRightToLeft = story({ text: HEBREW });
export const FixtureVeryLongText = story({ text: `${'Say what you do, do what you say, and write it down. '.repeat(190)}This is the very last word.` });
export const FixtureTakesAway = story({}, { inForce: { ...datesNow, project: null } }, { ...dates, text: 'Dates are written out.', hiddenCharacters: [] });
export const FixtureRightToLeftHiddenFirst = story({ text: `\u200B${HEBREW}` });
export const FixtureDirectionOverride = story({ text: 'Read this \u202Efrom left to right.' });
export const FixtureStrayIsolateEnd = story({ text: 'Read this \u2069from left to right.' });
export const FixtureKibletNamesField = story({ hiddenCharacters: ['reason'] });
