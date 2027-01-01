// What a person does with the form for a rule (US5; specs/030 data-model.md, "Drafts", the column F and "Cases of the form"):
// the ways into it, the edits, its buttons, and closing it. There is never a second save while one has no known result.
// The draft itself is in `form.ts`, what a row offers in `offers.ts`, and what comes of a save in `saves.ts`.
import type { Draft, FocusTarget, Message, Refusal, RulesView, RuleVersion, Snapshot } from '../types.ts';
import { hasContent, versionIn } from './differences.ts';
import type { Item } from './differences.ts';
import { asNewRule, contentOf, draftName, draftOf, edited, emptyFields, firstProblem, hiddenInDraft, kindsToSwitch, lostBySaving, newDraft, problemsAfter, savesStatement, touchedBy, withKind } from './form.ts';
import type { FormEvent, FormField, FormWay } from './form.ts';
import { isShort, withoutOld, withoutThis } from './messages.ts';
import { closed, focusAfter, show, withoutOldStep } from './modal.ts';
import { offers } from './offers.ts';
import { withMessage } from './results.ts';
import { NO_FORM, withoutForm } from './saves.ts';
import { hasTabs, highest, isLost, keyOf, NEW_STATE, NOTHING_AWAITED, openItem, refusalOf, standingOf, START_LINE, without } from './state.ts';
import type { Action, Followed, OfForm, ScreenSession, Step } from './state.ts';

const stay = (session: ScreenSession): Step => ({ session, intent: null, focus: null });
const formKey = (rule: string | null): string => keyOf({ kind: 'form', rule });
const TEXT: FocusTarget = { is: 'field', field: 'text' };

/** These end when the person goes on with a changed state. */
export const UNTIL_GOING_ON = new Set<Refusal['why'] | undefined>([...NEW_STATE, 'replaced-not-in-force', 'reach', 'separate-yes']);

/** The rule whose save has no known result; undefined without one. */
function awaitedRule({ waitingFor, standing, drafts }: ScreenSession): string | null | undefined {
  const isAwaited = (key: string): boolean => {
    const own = standing[key];
    return key in waitingFor || (own !== undefined && isLost(own.result));
  };
  if (isAwaited(formKey(null))) return null;
  return Object.keys(drafts).find((rule) => isAwaited(formKey(rule)));
}

/** Shows the form of this rule, which has a draft. What changed while it was closed is shown as a change. */
function showDraft(session: ScreenSession, rule: string | null, view: RulesView, focus: FocusTarget): Step {
  const key = formKey(rule);
  const agreed = (session.waitingFor[key] ?? session.standing[key])?.state ?? session.forms[key]?.agreed ?? null;
  const opened: ScreenSession = { ...session, modal: { is: 'form', rule, step: 'write' }, shown: null, agreed, last: null, given: null, awaited: NOTHING_AWAITED };
  return { session: show(opened, view), intent: null, focus };
}

/** The same with a new draft, and with what the person agreed to before; one that is there already, for its message, stays as it is. */
function begin(session: ScreenSession, rule: string | null, draft: Draft, base: Item | null, view: RulesView, focus: FocusTarget = TEXT, agreed: Snapshot | null = null): Step {
  const name = draftName(rule);
  const own: Partial<Pick<ScreenSession, 'drafts' | 'forms'>> =
    session.drafts[name] === undefined ? { drafts: { ...session.drafts, [name]: draft }, forms: { ...session.forms, [formKey(rule)]: { ...NO_FORM, base, agreed } } } : {};
  return showDraft({ ...session, ...own }, rule, view, focus);
}

/** The open form gives way to another one. What was written in it stays: its message opens it, and without one it comes back (`comeBack`). */
function leaveForm(session: ScreenSession, rule: string | null): ScreenSession {
  const key = formKey(rule);
  const [form, standing] = [session.forms[key], session.standing[key]];
  const left: ScreenSession = form === undefined ? session : { ...session, forms: { ...session.forms, [key]: { ...form, agreed: session.agreed } } };
  return standing === undefined ? left : withMessage(left, standing, standing.result.subject);
}

/** A form that was left, and that no message and no save opens, comes back as soon as no modal is open. */
export function comeBack(next: Step, view: RulesView | null): Step {
  const { session } = next;
  if (view === null || !hasTabs(session)) return next;
  const isLeft = (rule: string): boolean => rule !== draftName(null) && !(formKey(rule) in session.waitingFor) && !(formKey(rule) in session.standing);
  const rule = Object.keys(session.drafts).find(isLeft);
  if (rule === undefined) return next;
  // It was opened from the tile of its rule, whatever closed now. A form without a version came from a message.
  const base = session.forms[formKey(rule)]?.base ?? null;
  const from = base === null ? null : { ...base, rule };
  const opener: ScreenSession['opener'] = base === null ? { is: 'add-rule' } : { is: 'tile', subject: base };
  return { ...showDraft({ ...session, from, opener }, rule, view, START_LINE), intent: next.intent };
}

/** "Write it as a new rule" from the form of a rule: a draft of a new rule that is kept opens, and the form is left. */
function writeNew(session: ScreenSession, rule: string | null, view: RulesView): Step {
  const draft = session.drafts[draftName(rule)];
  if (draft === undefined) return stay(session);
  const isKept = rule !== null && session.drafts[draftName(null)] !== undefined;
  const left = isKept ? leaveForm(session, rule) : withoutForm(session, rule);
  return begin(left, null, asNewRule(draft), null, view);
}

/** "Add a rule", "Change the text", "Change" and "Write it as a new rule". */
export function openForm(session: ScreenSession, how: FormWay, view: RulesView | null): Step {
  const { modal } = session;
  if (view === null || session.status !== 'ready') return stay(session);
  const offer = offers(session);
  const isOffered = how === 'new' ? modal === null : how === 'change' ? offer?.canChange === true : offer?.actions.includes('write-new') === true;
  if (!isOffered) return stay(session);
  const before: ScreenSession = how === 'new' ? { ...session, opener: { is: 'add-rule' }, from: null, around: session.tiles } : session;
  const awaited = awaitedRule(session);
  if (awaited !== undefined) return showDraft(modal?.is === 'form' ? leaveForm(before, modal.rule) : before, awaited, view, TEXT);
  if (how === 'new') return begin(before, null, newDraft(view.projects), null, view);
  if (modal?.is === 'form') return writeNew(before, modal.rule, view);
  const last = session.last !== null && 'version' in session.last ? session.last.version : null;
  const version: RuleVersion | null = versionIn(session.shown) ?? versionIn(session.agreed) ?? last ?? session.given;
  if (version === null) return stay(session);
  if (how === 'write-new') return begin(before, null, asNewRule(version), null, view);
  const isReach = refusalOfOpen(session) === 'reach';
  const seen = touchedBy(session.shown?.detail ?? null).inForce?.id ?? null;
  const draft = draftOf(version, seen);
  // Newer details can have come since the last render: then they are a change, as in the modal.
  const project = view.projects.find(({ id }) => id === draft.project) ?? null;
  const agreed: Snapshot | null = session.shown === null ? null : { detail: session.shown.detail, preview: null, project, publicNow: {} };
  return begin(before, version.rule, draft, openItem(session), view, isReach ? { is: 'field', field: 'project' } : TEXT, agreed);
}

/** The reason of the refusal that stands for the open modal. */
function refusalOfOpen(session: ScreenSession): Refusal['why'] | undefined {
  const standing = standingOf(session);
  return standing === null ? undefined : refusalOf(standing.result)?.why;
}

/** Opens the form of a message. It is a way into a form too: while another save has no known result, that one opens. */
export function openFormMessage(session: ScreenSession, message: Message, rule: string | null, view: RulesView): Step {
  const before: ScreenSession = { ...session, opener: { is: 'add-rule' }, from: null, around: session.tiles };
  const without: ScreenSession = { ...before, messages: session.messages.filter((each) => each !== message) };
  const awaited = awaitedRule(session);
  if (awaited !== undefined) return showDraft(awaited === rule ? without : before, awaited, view, START_LINE);
  if (session.drafts[draftName(rule)] !== undefined) {
    const opened = showDraft(without, rule, view, START_LINE);
    return { ...opened, focus: firstProblem(opened.session) };
  }
  return rule === null ? begin(without, null, newDraft(view.projects), null, view) : stay(session);
}

/** Where the focus goes when a kind that the project does not have is switched off, and disappears. */
function afterKind(kinds: readonly string[], kind: string): FocusTarget {
  const at = kinds.indexOf(kind);
  const next = kinds[at + 1] ?? kinds[at - 1];
  return next === undefined ? { is: 'field', field: 'project' } : { is: 'kind', kind: next };
}

/** An edit. What is out, or may have arrived, cannot be changed; nor while Kiblet does not answer (rows 1 to 4). */
export function edit(session: ScreenSession, event: Exclude<FormEvent, { is: 'open-form' }>, view: RulesView | null): Step {
  const { modal, shown, agreed } = session;
  const row = offers(session)?.row;
  if (modal?.is !== 'form' || view === null || shown === null || typeof row !== 'number' || row <= 4) return stay(session);
  const name = draftName(modal.rule);
  const key = formKey(modal.rule);
  const [before, form] = [session.drafts[name], session.forms[key]];
  if (before === undefined || form === undefined) return stay(session);
  const field: FormField = event.is === 'edit' ? event.field : 'kinds';
  const draft = event.is === 'edit' ? edited(before, event.field, event.value) : withKind(before, event.kind);
  const next: ScreenSession = {
    ...session,
    drafts: { ...session.drafts, [name]: draft },
    forms: { ...session.forms, [key]: { ...form, problems: problemsAfter(form.problems, field) } },
  };
  if (field === 'project') {
    // The person chooses it as it is on the screen, so this is no change of the data; another change is not confirmed by it.
    const project = view.projects.find(({ id }) => id === draft.project) ?? null;
    next.shown = { ...shown, project };
    if (agreed !== null) next.agreed = { ...agreed, project };
  }
  const isGone = event.is === 'toggle-kind' && before.kinds.includes(event.kind) && shown.project?.kinds.includes(event.kind) !== true;
  return { session: withoutOldStep(next), intent: null, focus: isGone ? afterKind(kindsToSwitch(before, shown.project), event.kind) : null };
}

/** Closing sends nothing. What was written goes, unless it waits for a result or for its message (US5-9, US5-14). */
export function closeForm(session: ScreenSession, rule: string | null): Step {
  const key = formKey(rule);
  const standing = session.standing[key];
  const isUnseen = standing !== undefined && !standing.isShown;
  const next = isUnseen ? withMessage(session, standing, standing.result.subject) : session;
  const stays = isUnseen || key in session.waitingFor || (standing !== undefined && isLost(standing.result));
  return closed(stays ? next : withoutForm(next, rule), focusAfter(session));
}

/** Saves, or says first what is missing or what cannot be seen (US5-5, US5-7). */
function save(session: ScreenSession, rule: string | null, draft: Draft, form: OfForm, view: RulesView | null): Step {
  const { shown } = session;
  const key = formKey(rule);
  // A form that came back can be saved again while another save has no known result: that one opens, as for every way into a form.
  const awaited = awaitedRule(session);
  if (awaited !== undefined) return view === null ? stay(session) : showDraft(leaveForm(session, rule), awaited, view, START_LINE);
  const next: ScreenSession = { ...session, modal: { is: 'form', rule, step: 'write' }, drafts: { ...session.drafts, [draftName(rule)]: draft } };
  const empty = emptyFields(draft);
  const [first] = empty;
  if (first !== undefined) {
    const problems = [...form.problems.filter(({ field }) => !empty.some((each) => each === field)), ...empty.map((field) => ({ field, problem: 'empty' as const }))];
    return { session: { ...next, forms: { ...session.forms, [key]: { ...form, problems } } }, intent: null, focus: { is: 'field', field: first } };
  }
  if (!draft.charactersSeen && hiddenInDraft(draft).length > 0) return { session: { ...next, modal: { is: 'form', rule, step: 'check-characters' } }, intent: null, focus: START_LINE };
  const detail = shown?.detail ?? null;
  const project = shown?.project ?? null;
  const { inForce, ends } = touchedBy(detail);
  const takenAway = lostBySaving(draft, inForce, ends, project).length > 0;
  const sent: Followed = { action: 'save', sentAt: highest(view), about: draft.text, state: session.agreed, signedOut: false, result: null, rule, takenAway };
  const old = session.standing[key]?.result.order;
  return {
    session: {
      ...next,
      forms: { ...session.forms, [key]: { ...form, problems: [] } },
      standing: without(session.standing, key),
      waitingFor: { ...session.waitingFor, [key]: sent },
      messages: withoutOld(session.messages, key).filter((each) => isShort(each) || each.result.order !== old),
    },
    intent: {
      name: 'studio-rule-save',
      detail: { rule, seenVersion: draft.seenVersion, content: contentOf(draft), publicStatement: savesStatement(draft, inForce, project), shown: { detail: hasContent(detail) ? (detail?.order ?? null) : null, preview: null } },
    },
    focus: START_LINE,
  };
}

/** "Go on with the new state": the next save names the version that counts now, and a refusal that this answers ends. */
function goOn(session: ScreenSession, rule: string | null, draft: Draft): Step {
  const key = formKey(rule);
  const standing = session.standing[key];
  const isDone = standing !== undefined && UNTIL_GOING_ON.has(refusalOf(standing.result)?.why);
  const seenVersion = touchedBy(session.shown?.detail ?? null).inForce?.id ?? null;
  const next: ScreenSession = { ...session, agreed: session.shown, drafts: { ...session.drafts, [draftName(rule)]: { ...draft, seenVersion } } };
  return { session: isDone ? { ...next, standing: without(session.standing, key), messages: withoutThis(session.messages, standing.result) } : next, intent: null, focus: START_LINE };
}

/** The details are being read from this moment on, so a second press finds nothing to press. */
function readAgain(session: ScreenSession, { kind, id }: Item): Step {
  const order = session.shown?.detail?.order ?? -Infinity;
  const shown = session.shown === null ? null : { ...session.shown, detail: { kind, id, order, content: 'reading' as const } };
  return { session: { ...session, shown, awaited: { detail: order, preview: null } }, intent: { name: 'studio-rules-open-item', detail: { kind, id } }, focus: START_LINE };
}

/** A button of the open form; it does nothing that the row does not offer. */
export function pressForm(session: ScreenSession, action: Action, view: RulesView | null): Step {
  const { modal } = session;
  if (modal?.is !== 'form' || offers(session)?.actions.includes(action) !== true) return stay(session);
  const { rule } = modal;
  const key = formKey(rule);
  const [draft, form] = [session.drafts[draftName(rule)], session.forms[key]];
  if (draft === undefined || form === undefined) return stay(session);
  switch (action) {
    case 'sign-in':
      return { session, intent: { name: 'studio-rules-sign-in', detail: {} }, focus: null };
    case 'check-save':
      return { session: { ...session, forms: { ...session.forms, [key]: { ...form, isChecking: true } } }, intent: { name: 'studio-rule-check-save', detail: { rule } }, focus: START_LINE };
    case 'back':
      return { session: { ...session, modal: { ...modal, step: 'write' } }, intent: null, focus: TEXT };
    case 'read-again':
      return form.base === null ? stay(session) : readAgain(session, form.base);
    case 'go-on':
      return goOn(session, rule, draft);
    case 'save':
      return save(session, rule, draft, form, view);
    case 'save-without':
      return save(session, rule, { ...draft, withoutStatement: true }, form, view);
    case 'save-anyway':
      return save(session, rule, { ...draft, charactersSeen: true }, form, view);
    default:
      return stay(session);
  }
}
