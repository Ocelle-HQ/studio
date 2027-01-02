// Questions about decision records (US6, RUL-10).
import type { Story, StoryFile } from '../../../gallery/steps.ts';
import type { QuestionDetail } from '../../types.ts';
import { answeredQuestion, asking, libraries, openedQuestion, questionsTwo, read, refused, viewOf } from './fixtures.ts';

export default { title: 'Rules/Questions', component: 'studio-rules-screen' } satisfies StoryFile;

const tab = (items: typeof questionsTwo): Story => ({ args: { status: 'ready', view: viewOf({ questions: read(items) }) }, steps: [{ press: `Questions ${items.length}` }] });
export const MosaicQuestions = tab(questionsTwo);
export const MosaicNoQuestions = tab([]);

export const Question = openedQuestion(libraries, asking(libraries));
export const QuestionDetailsReading = openedQuestion(libraries, asking(libraries, 'reading'));
export const QuestionDetailsUnread = openedQuestion(libraries, asking(libraries, 'unread'));

const EARLIER = '# Libraries come from the package registry\n\n1. Every library comes from the package registry.';
const withEarlier: QuestionDetail = { ...libraries, earlierText: EARLIER };
export const QuestionEarlierText = openedQuestion(withEarlier, asking(withEarlier));

const hidden: QuestionDetail = {
  ...libraries,
  title: 'Libraries come from the\u200B package registry',
  file: 'docs/decisions/0012-libraries\u200B.md',
  text: libraries.text.replace('every library', 'every\u200B library'),
  earlierText: EARLIER.replace('Every library', 'Every\u200B library'),
  reasons: [{ decision: 1, words: 'should\u200B probably', sentence: 'We should\u200B probably take every library from the package registry.' }],
  hiddenCharacters: ['title', 'file'],
};
export const QuestionCharacters = openedQuestion(hidden, asking(hidden));

const next: QuestionDetail = { ...libraries, seen: 'seen-libraries-2', revision: '91be044', text: libraries.text.replace('are to be discussed', 'are only for tests, but this is to be discussed') };
export const QuestionChanged = openedQuestion(libraries, asking(libraries), { supply: { view: asking(libraries, next, 8) } });

/** A yes went out, and this came back. */
const answered = (outcome: Parameters<typeof answeredQuestion>[1], now: QuestionDetail | 'gone' = libraries): Story =>
  openedQuestion(libraries, asking(libraries), { press: 'Yes, it is decided' }, { supply: { view: { ...asking(libraries, now, now === libraries ? 5 : 10), results: [answeredQuestion(libraries, outcome)] } } });
export const QuestionRecordChanged = answered(refused({ why: 'record-changed' }), next);
export const QuestionAnswered = answered(refused({ why: 'question-answered', yes: true, by: 'Ada', at: '2026-12-30T09:40:00Z' }));
export const QuestionLostGone = answered({ is: 'lost' }, 'gone');
