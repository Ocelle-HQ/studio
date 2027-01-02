// The messages above the tabs and the short ones (specs/030 data-model.md "Messages"). No browser is needed.
import type { Message, Result } from '../types.ts';
import { hasTabs, keyOf } from './state.ts';
import type { ScreenSession } from './state.ts';

export const isShort = ({ result }: Message): boolean => result.outcome.is === 'stored';

/** Without the messages about an answer that has a newer word now. A short message stays, and says only what is still true (`tocome.ts`). */
export const withoutOld = (messages: Message[], key: string): Message[] => messages.filter((each) => isShort(each) || keyOf(each.subject) !== key);

/** Without the message of this result; a short one stays. */
export const withoutThis = (messages: Message[], { order }: Result): Message[] => messages.filter((each) => isShort(each) || each.result.order !== order);

/**
 * The rule for messages: a new one waits in `later` until the tabs are on the screen, with no modal before them. Then it
 * takes the place of the short ones that were there when the person last did something, and stands beside the others: they
 * may not have been seen or heard yet. Each answer needs such an action, so short messages do not pile up.
 */
export function present(session: ScreenSession): ScreenSession {
  if (!hasTabs(session) || session.later.length === 0) return session;
  const kept = session.messages.filter((each) => !isShort(each) || !session.there.includes(each.result.order));
  return { ...session, messages: [...kept, ...session.later], later: [] };
}
