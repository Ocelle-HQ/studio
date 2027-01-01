// The behaviour of the screen as one pure function (specs/030 plan D2, data-model.md "Session"): `step` takes the state,
// an event and the data, and gives the next state, at most one intent and where the focus goes. What a person does is
// here, in a form in `formstep.ts`; new data is in `arrival.ts`, and what a modal offers in `offers.ts`. No browser is needed.
import type { RulesIntent, RulesView, Sent, Snapshot } from '../types.ts';
import { takeData } from './arrival.ts';
import { goOn, hasContent, proposalContent, questionContent, versionIn } from './differences.ts';
import type { Item } from './differences.ts';
import { closeForm, comeBack, edit, openForm, openFormMessage, pressForm, UNTIL_GOING_ON } from './formstep.ts';
import { isShort, present, withoutOld, withoutThis } from './messages.ts';
import { closed, focusAfter, show } from './modal.ts';
import { offers } from './offers.ts';
import { reachOf } from './publicreach.ts';
import { isLoss, leave, namesOf, noteShown } from './results.ts';
import {
  hasTabs,
  highest,
  keyOf,
  NOTHING_AWAITED,
  openItem,
  refusalOf,
  SELECTED_TAB,
  standingOf,
  START_LINE,
  targetOf,
  tilesOf,
  without,
} from './state.ts';
import { noteKnown } from './known.ts';
import { cutMessages } from './tocome.ts';
import type { Action, Followed, OfRule, ScreenData, ScreenSession, SessionEvent, Step } from './state.ts';

export { offers } from './offers.ts';
export { createSession } from './state.ts';

function close(session: ScreenSession): Step {
  const { modal, opener } = session;
  if (modal?.is === 'form') return closeForm(session, modal.rule);
  const item = openItem(session);
  if (modal === null || item === null) return { session, intent: null, focus: null };
  if (modal.is === 'item' && modal.step !== 'read') {
    const action = modal.step === 'confirm-stop' ? 'stop' : 'reject';
    return { session: { ...session, modal: { ...modal, step: 'read' } }, intent: null, focus: { is: 'action', action } };
  }
  const isThere = opener?.is === 'tile' && session.tiles.some((tile) => keyOf(tile) === keyOf(opener.subject));
  return closed(leave(session, item), isThere ? opener : focusAfter(session));
}

/** Opens an item: from its tile, or from a message, which can also name one that has no tile. */
function openAt(session: ScreenSession, target: Item, from: OfRule, view: RulesView): Step {
  const key = keyOf(target);
  const { kind, id } = target;
  const opened: ScreenSession = {
    ...session,
    modal: { is: 'item', kind, id, rule: from.rule, step: 'read' },
    // A change that came while it was closed is shown as a change.
    agreed: (session.waitingFor[key] ?? session.standing[key])?.state ?? null,
    shown: null,
    last: null,
    given: null,
    awaited: NOTHING_AWAITED,
    from,
    opener: { is: 'tile', subject: { kind: from.kind, id: from.id } },
    around: session.tiles,
  };
  return { session: show(opened, view), intent: { name: 'studio-rules-open-item', detail: { kind, id } }, focus: START_LINE };
}

export function open(session: ScreenSession, { kind, id }: Item, view: RulesView | null): Step {
  const nothing: Step = { session, intent: null, focus: null };
  if (session.modal !== null || session.status !== 'ready' || view === null) return nothing;
  const tile = session.tiles.find((each) => each.kind === kind && each.id === id);
  return tile === undefined ? nothing : openAt(session, targetOf(session.standing, tile).item, tile, view);
}

function openMessage(session: ScreenSession, number: number | undefined, view: RulesView | null): Step {
  const message = session.messages.find((each) => !isShort(each) && each.result.order === number && each.result.outcome.is !== 'proof');
  if (message === undefined || session.status !== 'ready' || view === null) return { session, intent: null, focus: null };
  const { opens } = message;
  if (opens.kind === 'form') return openFormMessage(session, message, opens.rule, view);
  const { rule } = session.standing[keyOf(opens)] ?? namesOf(session, opens, view);
  const { kind, id } = opens;
  return openAt({ ...session, messages: session.messages.filter((each) => each !== message) }, opens, { kind, id, rule }, view);
}

/** An answer goes out: from now on it is on its way, so a second press finds nothing to press. */
function send(session: ScreenSession, action: Sent['action'], of: { text: string; rule: string | null }, view: RulesView | null, intent: RulesIntent, more: Pick<Followed, 'takenAway' | 'yes'> = { takenAway: false }): Step {
  const item = openItem(session);
  if (item === null) return { session, intent: null, focus: null };
  const key = keyOf(item);
  const old = session.standing[key]?.result.order;
  const sent: Followed = { action, sentAt: highest(view), about: of.text, state: session.agreed, signedOut: false, result: null, rule: of.rule, ...more };
  const modal = session.modal?.is === 'item' ? { ...session.modal, step: 'read' as const } : session.modal;
  return {
    session: {
      ...session,
      modal,
      standing: without(session.standing, key),
      waitingFor: { ...session.waitingFor, [key]: sent },
      unsure: without(session.unsure, key),
      messages: withoutOld(session.messages, key).filter((each) => isShort(each) || each.result.order !== old),
    },
    intent,
    focus: START_LINE,
  };
}

/** What is asked for again is being read from this moment on, so a second press finds nothing to press. */
function readingAgain(session: ScreenSession, item: Item, view: RulesView | null, isDetail: boolean, isPreview: boolean): ScreenSession {
  const { shown, awaited } = session;
  if (shown === null) return session;
  const { detail } = shown;
  // Without details it is not known if the preview is needed, so it is not shown yet; an old one can be there.
  const preview = shown.preview ?? view?.previews.find((each) => each.version === item.id) ?? null;
  const next: ScreenSession = { ...session, awaited: { ...awaited }, shown: { ...shown } };
  // A read that is under way ends under its own number. Content that is there stays.
  if (isPreview && !hasContent(preview) && preview?.content !== 'reading') {
    const order = preview?.order ?? -Infinity;
    next.awaited.preview = order;
    next.shown = { ...shown, preview: { version: item.id, order, content: 'reading' } };
  }
  // It is not offered while the details are being read.
  if (isDetail) {
    const order = detail?.order ?? -Infinity;
    next.awaited.detail = order;
    next.shown = { ...(next.shown ?? shown), detail: { kind: item.kind, id: item.id, order, content: 'reading' } };
  }
  return next;
}

function pressOnPage(session: ScreenSession, action: Action, message: number | undefined, view: RulesView | null): Step {
  const stay: Step = { session, intent: null, focus: null };
  switch (action) {
    case 'retry':
      return { ...stay, intent: { name: 'studio-rules-retry', detail: {} } };
    case 'check-address':
      return { ...stay, intent: { name: 'studio-rules-check-address', detail: {} } };
    case 'sign-in':
      return { ...stay, intent: { name: 'studio-rules-sign-in', detail: {} } };
    case 'open-message':
      return openMessage(session, message, view);
    case 'close-message':
      return { ...stay, session: { ...session, messages: session.messages.filter((each) => !isShort(each) || each.result.order !== message) }, focus: SELECTED_TAB };
    default:
      return stay;
  }
}

/** The answers and the question before them. Their facts are those of what was shown. */
function pressAnswer(session: ScreenSession, shown: Snapshot, action: Action, view: RulesView | null): Step {
  const { modal } = session;
  const stay: Step = { session, intent: null, focus: null };
  const version = versionIn(shown) ?? session.given;
  if (version === null || modal === null || modal.is === 'form') return stay;
  const orders = { detail: hasContent(shown.detail) ? (shown.detail?.order ?? null) : null, preview: shown.preview?.order ?? null };
  switch (action) {
    case 'reject':
    case 'stop':
      return modal.is === 'item' ? { session: { ...session, modal: { ...modal, step: `confirm-${action}` } }, intent: null, focus: START_LINE } : stay;
    case 'confirm-reject':
      return send(session, 'reject', version, view, { name: 'studio-rule-reject', detail: { version: version.id } });
    case 'confirm-stop':
      return send(session, 'stop', version, view, { name: 'studio-rule-stop', detail: { version: version.id } });
    case 'ask-public': {
      const asked: ScreenSession = { ...session, modal: { is: 'public', version: version.id, after: null, takenAway: false, answer: null }, given: version };
      const next = view === null ? asked : show(asked, view);
      return {
        // Content that is there is shown at once; anything else is being read from now on.
        session: readingAgain(next, { kind: 'rule', id: version.id }, view, false, true),
        intent: { name: 'studio-rule-read-public-preview', detail: { version: version.id } },
        focus: START_LINE,
      };
    }
    case 'give-to-public':
      return send(session, 'give-to-public', version, view, { name: 'studio-rule-give-to-public', detail: { version: version.id, shown: orders } });
    case 'approve':
    case 'approve-without': {
      const content = proposalContent(shown);
      if (content === null) return stay;
      const isWithout = action === 'approve-without';
      const { carries } = reachOf(content, session, isWithout);
      const detail = { version: version.id, publicStatement: carries, shown: { ...orders, preview: carries ? orders.preview : null } };
      return send(session, 'approve', version, view, { name: 'studio-rule-approve', detail }, { takenAway: isLoss(session, isWithout) });
    }
    default:
      return stay;
  }
}

/** The answer to a question names the state of the record that was shown (US6-2). */
function answerQuestion(session: ScreenSession, shown: Snapshot, yes: boolean, view: RulesView | null): Step {
  const record = questionContent(shown);
  if (record === null) return { session, intent: null, focus: null };
  const detail = { question: record.id, seen: record.seen, yes };
  return send(session, 'answer', { text: record.title, rule: null }, view, { name: 'studio-question-answer', detail }, { takenAway: false, yes });
}

function press(session: ScreenSession, { action, message }: Extract<SessionEvent, { is: 'press' }>, view: RulesView | null): Step {
  if (session.modal === null) return pressOnPage(session, action, message, view);
  if (session.modal.is === 'form') return pressForm(session, action, view);
  const { shown } = session;
  const item = openItem(session);
  const offer = offers(session);
  if (item === null || offer === null || !offer.actions.includes(action)) return { session, intent: null, focus: null };
  if (action === 'sign-in') return { session, intent: { name: 'studio-rules-sign-in', detail: {} }, focus: null };
  if (action === 'back') return close(session);
  if (shown === null) return { session, intent: null, focus: null };
  if (action === 'read-again') {
    const isPreview = offer.row === 14;
    const intent: RulesIntent =
      isPreview && session.modal.is === 'public'
        ? { name: 'studio-rule-read-public-preview', detail: { version: item.id } }
        : { name: 'studio-rules-open-item', detail: { kind: item.kind, id: item.id } };
    return { session: readingAgain(session, item, view, !isPreview, isPreview || item.kind === 'proposal'), intent, focus: START_LINE };
  }
  if (action === 'answer-yes' || action === 'answer-no') return answerQuestion(session, shown, action === 'answer-yes', view);
  if (action !== 'go-on') return pressAnswer(session, shown, action, view);
  const standing = standingOf(session);
  const isDone = standing !== null && UNTIL_GOING_ON.has(refusalOf(standing.result)?.why);
  return {
    session: {
      ...session,
      agreed: goOn(session.agreed, shown),
      standing: isDone ? without(session.standing, keyOf(item)) : session.standing,
      messages: isDone ? withoutThis(session.messages, standing.result) : session.messages,
    },
    intent: null,
    focus: START_LINE,
  };
}

/** The next state after an event, at most one intent, and where the focus goes. */
export function step(before: ScreenSession, event: SessionEvent, data: ScreenData): Step {
  const next = comeBack(stepOf(before, event, data), before, data.view);
  // What waited for the modal to close is shown, if no form has come back.
  return { ...next, session: cutMessages(noteKnown(noteShown(present(next.session)), data.view, before), data.view, before) };
}

function stepOf(before: ScreenSession, event: SessionEvent, data: ScreenData): Step {
  const isAction = event.is !== 'data' && hasTabs(before);
  const session = isAction ? { ...before, there: before.messages.map(({ result }) => result.order) } : before;
  switch (event.is) {
    case 'data':
      return takeData(session, data, event.focused ?? null);
    case 'choose-tab':
      return { session: { ...session, tab: event.tab, tiles: tilesOf(event.tab, data.view) }, intent: null, focus: null };
    case 'open-item':
      return open(session, event, data.view);
    case 'open-form':
      return openForm(session, event.how, data.view);
    case 'edit':
    case 'toggle-kind':
      return edit(session, event, data.view);
    case 'close':
      return close(session);
    case 'press':
      if (event.action !== 'see-rules' || session.modal !== null) return press(session, event, data.view);
      return { session: { ...session, tab: 'rules', tiles: tilesOf('rules', data.view) }, intent: null, focus: SELECTED_TAB };
  }
}
