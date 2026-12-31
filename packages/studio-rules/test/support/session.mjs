// A screen without a browser, for the logic tests: it holds the session and the data as the element does.
import { createSession, offers, step } from '../../src/logic/session.ts';
import { view } from './data.mjs';

function frozen(value) {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(frozen);
  }
  return value;
}

/** A screen with its first data. Nothing may be changed in place. */
export function screen(first = view(), status = 'ready') {
  let session = frozen(createSession());
  let data = { status, view: first };
  const sent = [];
  let focus = null;
  const run = (event) => {
    const next = frozen(step(session, event, frozen(data)));
    session = next.session;
    focus = next.focus;
    if (next.intent !== null) sent.push(next.intent);
    return next;
  };
  const it = {
    /** The host supplies data; what is not given stays. */
    supply(over, more = {}) {
      it.change(over);
      return run({ is: 'data', ...more });
    },
    /** The data changes, and the screen has not shown it yet. */
    change({ status: next = data.status, ...parts }) {
      data = { status: next, view: { ...data.view, ...parts } };
    },
    open: (of, kind = 'proposal') => run({ is: 'open-item', kind, id: of.id }),
    /** `more` says which message "Close this message" or the opening belongs to: `{ message }`, the number of its result. */
    press: (action, more = {}) => run({ is: 'press', action, ...more }),
    close: () => run({ is: 'close' }),
    tab: (tab) => run({ is: 'choose-tab', tab }),
    /** The intents since the last call. */
    taken: () => sent.splice(0),
    /** How many there were since then. */
    get sent() {
      return sent.length;
    },
    offer: () => offers(session),
    row: () => offers(session)?.row,
    actions: () => [...(offers(session)?.actions ?? ['no modal is open'])].sort(),
    /** The messages on the screen, as `number: text`. */
    messages: () => session.messages.map(({ about, result }) => `${result.order}: ${about}`),
    get session() {
      return session;
    },
    get focus() {
      return focus;
    },
    get view() {
      return data.view;
    },
  };
  run({ is: 'data' });
  return it;
}

/** Every action that a person could press. None of them may do anything when it is not offered. */
export const ACTIONS = [
  'approve',
  'approve-without',
  'reject',
  'confirm-reject',
  'stop',
  'confirm-stop',
  'ask-public',
  'give-to-public',
  'write-new',
  'back',
  'go-on',
  'read-again',
  'retry',
  'check-address',
  'sign-in',
  'see-rules',
  'open-message',
  'close-message',
];

/** A small generator with a seed, so that a failing sequence can be run again. */
export function dice(seed) {
  let state = seed;
  return (sides) => {
    state = (Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0;
    return ((state ^ (state >>> 12)) >>> 0) % sides;
  };
}
