// The results of saves (specs/030 data-model.md "Results", "Drafts", "Cases of the form"): what stays of what was written, and
// what is asked or said next. No browser is needed.
import type { Message, Result, RulesView } from '../types.ts';
import type { Item } from './differences.ts';
import { draftName, newDraft } from './form.ts';
import { withoutOld } from './messages.ts';
import { needsPublicYes } from './publicreach.ts';
import { asking, followed, isNew, withoutBefore } from './results.ts';
import { isLost, keyOf, NOTHING_AWAITED, nextOf, tilesOf, without } from './state.ts';
import type { Followed, OfForm, ScreenSession } from './state.ts';

/** The item of this rule in the lists, for a save that nothing is known of. */
function itemOf(rule: string | null, view: RulesView): (Item & { text: string }) | null {
  const all = [...tilesOf('proposals', view), ...tilesOf('rules', view)];
  return all.find((each) => each.rule === rule) ?? null;
}

export const NO_FORM: OfForm = { base: null, problems: [], isChecking: false, agreed: null };

/** The form of this rule is over: its draft goes, and what was said of its last save. */
export const withoutForm = (session: ScreenSession, rule: string | null): ScreenSession => {
  const key = keyOf({ kind: 'form', rule });
  return {
    ...session,
    drafts: without(session.drafts, draftName(rule)),
    forms: without(session.forms, key),
    standing: without(session.standing, key),
    messages: withoutOld(session.messages, key),
    later: withoutOld(session.later, key),
  };
};

/** What came of a save (US5-8, US5-12 to US5-14; data-model.md, "Cases of the form"). What was written stays until it is stored. */
export function takeSaved(session: ScreenSession, result: Result, rule: string | null, view: RulesView, isFirst: boolean): ScreenSession {
  const { subject, outcome } = result;
  const key = keyOf(subject);
  if (!isNew(session, result, key)) return session;
  const isOpen = session.modal?.is === 'form' && session.modal.rule === rule;
  const before = session.standing[key];
  const wasLost = before !== undefined && isLost(before.result);
  const found = itemOf(rule, view);
  const sent = followed(session.waitingFor[key] ?? before, result, { about: found?.text ?? '', rule, takenAway: false });
  const next = withoutBefore(session, key, result.order);
  if (outcome.is === 'stored') return isFirst && !isOpen ? next : takeStoredSave(withoutForm(next, rule), sent, result, isOpen, wasLost);
  const isOut = outcome.is === 'sent' || outcome.is === 'proof';
  const message: Message = { subject, opens: subject, about: sent.about, result };
  const name = draftName(rule);
  if (session.drafts[name] === undefined) {
    // What was written is not here. If it was not saved, the rule has its own words, as always.
    if (!isOut && !isLost(result)) return rule !== null && found === null ? next : { ...next, later: [...next.later, { ...message, opens: found ?? subject, isCut: true }] };
    next.drafts = { ...next.drafts, [name]: newDraft(view.projects) };
  }
  const form = next.forms[key] ?? NO_FORM;
  const newer = nextOf(result);
  next.forms = { ...next.forms, [key]: { ...form, base: newer ?? form.base, problems: outcome.is === 'fields' ? outcome.problems : form.problems, isChecking: false } };
  if (isOut) {
    next.waitingFor = { ...next.waitingFor, [key]: sent };
    return outcome.is === 'proof' && !isOpen && !isFirst ? { ...next, later: [...next.later, message] } : next;
  }
  // A sign-in that ended while a lost save was checked says nothing of the save.
  const said: Result = wasLost && outcome.is === 'signed-out' ? { ...result, outcome: { is: 'lost' } } : result;
  next.standing = { ...next.standing, [key]: { ...sent, result: said, signedInAgain: false, isShown: false, isOver: false } };
  if (!isOpen) return { ...next, later: [...next.later, { ...message, result: said }] };
  return newer === null ? next : { ...next, shown: null, agreed: sent.state ?? session.agreed, awaited: NOTHING_AWAITED };
}

/** A stored save: the form closes, or the question about public projects takes its place (US5-8), and a short message follows. */
function takeStoredSave(session: ScreenSession, sent: Followed, result: Result, isOpen: boolean, wasLost: boolean): ScreenSession {
  const version = result.outcome.is === 'stored' ? result.outcome.version : null;
  // Somebody else can have saved it.
  const answer = wasLost ? (version?.answer ?? null) : null;
  const isAsking = isOpen && needsPublicYes(version);
  const message: Message = { subject: result.subject, opens: result.subject, about: sent.about || (version?.text ?? ''), result, ...(answer === null ? {} : { answer }), ...(isAsking ? { isCut: true } : {}) };
  // A new rule counts as opened by "Add a rule", also if it began as another one: nothing that follows is about that one.
  const isNewRule = isOpen && result.subject.kind === 'form' && result.subject.rule === null;
  const from = isNewRule ? null : session.from;
  const next: ScreenSession = { ...session, from, opener: isNewRule ? { is: 'add-rule' } : session.opener, later: [...session.later, message] };
  if (isAsking) return { ...next, ...asking(version, sent.takenAway, answer, 'save'), from: from ?? { kind: 'rule', id: version.id, rule: version.rule } };
  return isOpen ? { ...next, modal: null } : next;
}
