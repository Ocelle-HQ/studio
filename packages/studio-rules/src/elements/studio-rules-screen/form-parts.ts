// The form for a rule (US5, RUL-09): its fields, the check for hidden characters, what saving does, and how the save went. The
// rows are those of data-model.md, the column F.
import '@ocelle/elements/ocelle-disclosure.js';
import '@ocelle/elements/ocelle-fact.js';
import '@ocelle/elements/ocelle-form-select.js';
import '@ocelle/elements/ocelle-form-textarea.js';
import '@ocelle/elements/ocelle-notice.js';
import '@ocelle/elements/ocelle-pill-tag.js';
import '@ocelle/elements/ocelle-segment.js';
import '@ocelle/elements/ocelle-segmented-choice.js';
import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';
import * as words from '../../defaults/words.ts';
import { hasContent, versionIn } from '../../logic/differences.ts';
import { draftName, FORM_FIELDS, hiddenInDraft, kindsToSwitch, lostBySaving, problemsOf, returnsIn, savesStatement, textsOf, touchedBy, unfitKinds } from '../../logic/form.ts';
import type { FormField } from '../../logic/form.ts';
import { pieces, plainText } from '../../logic/hidden.ts';
import { described, offers } from '../../logic/offers.ts';
import type { Offer } from '../../logic/offers.ts';
import { isLost, keyOf, refusalOf, standingOf } from '../../logic/state.ts';
import type { Action, OfForm, ScreenSession } from '../../logic/state.ts';
import { canCome, canComeTo, isStillOpen } from '../../logic/tocome.ts';
import type { Detail, Draft, FieldProblem, Result, RulesView, Snapshot } from '../../types.ts';
import { answeredBy, buttons, notice, rowKey, ruleGoneSays, seconds } from './answer-parts.ts';
import type { ModalParts, Said } from './answer-parts.ts';
import { changedParts, changeSays } from './change-parts.ts';
import { factList, isHidden, links, list, otherRule, section, source, warning, wordForWord } from './content-parts.ts';
import type { Part } from './content-parts.ts';
import { exactText } from './exact-text.ts';
import { instead, others } from './proposal-parts.ts';
import type { Act } from './state-parts.ts';

export const formStyles = css`
  [data-field-group] {
    display: grid;
    gap: var(--ocelle-space-2);
  }
  [data-kinds] {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ocelle-space-2);
  }
  [data-chosen]:not([data-long]) {
    display: none;
  }
  @container (max-width: 14.5rem) {
    [data-chosen]:not([data-long]) {
      display: block;
    }
  }
`;

/** Everything that the parts of the form need. */
interface Form {
  session: ScreenSession;
  view: RulesView;
  act: Act;
  offer: Offer;
  rule: string | null;
  /** The draft as it would be saved: after a separate yes was asked for, without the public project. */
  draft: Draft;
  base: OfForm['base'];
  /** What was read last of the item that the change started from. */
  detail: Detail | null;
  shown: Snapshot;
}

// ---- how the save went ----

/** What the form has now: what Kiblet said of the save can be about something that the person has changed since. */
interface Since {
  /** A problem with a field is shown. */
  isProblem: boolean;
  /** Public projects can still be asked about after this save. */
  isForPublic: boolean;
  /** It counts in the same places as in the save. */
  isSamePlace: boolean;
}

/** What came of a save, in the form and in its message. `offered` as in `resultSays`; `since` is that of the form. */
export function saveSays(result: Result, offered: readonly Action[] | null = null, since: Since = { isProblem: true, isForPublic: true, isSamePlace: true }): Said {
  const { outcome } = result;
  const isOffered = (action: Action): boolean => offered === null || offered.includes(action);
  const more = (first: string, action: Action, then: string): Part => html`${first}${isOffered(action) ? html` ${then}` : nothing}`;
  const again = isOffered('save') ? html`${words.SAVE_AGAIN}` : nothing;
  if (outcome.is === 'proof') return [words.PROOF, html`${words.SAVE_PROOF_MORE}`];
  if (outcome.is === 'no-proof') return [words.NO_PROOF, more(words.NOT_SAVED, 'save', words.SAVE_AGAIN)];
  if (outcome.is === 'signed-out' || outcome.is === 'not-stored') return [words.NOT_SAVED, again];
  if (outcome.is === 'fields') return [words.SAVE_NOT_TAKEN, more(words.NOT_SAVED, 'save', since.isProblem ? words.SEE_FIELDS : words.SAVE_AGAIN)];
  if (isLost(result)) return [words.SAVE_LOST, html`${outcome.is === 'not-checked' ? html`${words.NOT_CHECKED} ` : nothing}${words.SAVE_LOST_MORE}`];
  const refusal = refusalOf(result);
  switch (refusal?.why) {
    case 'newer-version':
      return [words.NEWER_VERSION, html`${words.NOT_SAVED}`];
    case 'rule-ended':
      return [words.RULE_ENDED, more(words.NOT_SAVED, 'write-new', words.CAN_WRITE_NEW)];
    case 'replaced-not-in-force':
      return [words.REPLACED_ENDED, more(words.NOT_SAVED, 'write-new', words.CAN_WRITE_NEW)];
    case 'reach':
      return since.isSamePlace ? [words.TOO_FEW_PLACES, more(words.NOT_SAVED, 'save', words.CHANGE_PLACES)] : [words.SAVE_NOT_TAKEN, more(words.NOT_SAVED, 'save', words.SAVE_AGAIN)];
    case 'separate-yes':
      return since.isForPublic ? [words.NEEDS_OWN_YES, more(words.NOT_SAVED, 'save-without', words.CAN_SAVE_WITHOUT)] : [words.SAVE_NOT_TAKEN, more(words.NOT_SAVED, 'save-without', words.SAVE_AGAIN)];
    case 'wait':
      return [words.WAIT, more(words.NOT_SAVED, 'save', `${words.TRY_AFTER} ${seconds(refusal.seconds)}.`)];
    default:
      return [words.SAVE_NOT_TAKEN, more(words.NOT_SAVED, 'save', words.SAVE_AGAIN)];
  }
}

/** What the row says beside the result; null: nothing. */
function rowSays(form: Form): Said | null {
  const { session, view, offer, base, shown, rule, detail } = form;
  const of = base?.kind === 'rule' ? words.OF_APPROVED : words.OF_WAITING;
  const version = versionIn(shown);
  const { content } = shown.detail ?? { content: null };
  switch (offer.row) {
    case 1:
      return session.waitingFor[keyOf({ kind: 'form', rule })]?.result?.outcome.is === 'proof' ? [words.PROOF, html`${words.SAVE_PROOF_MORE}`] : [words.SAVE_ON_ITS_WAY, nothing];
    case 2:
      return [words.SIGN_IN_ENDED, html`${standingOf(session)?.result.outcome.is === 'signed-out' ? html`${words.NOT_SAVED} ` : nothing}${words.SIGN_IN_TO_SAVE}`];
    case 3:
      return [words.NO_ANSWER, html`${words.NO_ANSWER_FROM} ${exactText(view.address)}. ${words.NO_ANSWER_FORM}`];
    case 5:
      return content === 'unread' ? [words.DETAILS_UNREAD, nothing] : content === 'reading' ? [of.READING_AGAIN, nothing] : null;
    case 7:
      return version?.answer == null ? null : [words.ALREADY_ANSWERED, answeredBy(version.answer, view)];
    case 8:
      return base?.kind === 'rule' ? ruleGoneSays(view, rule, base.id, of).said : [of.GONE, nothing];
    case 9:
      return [of.READING_AGAIN, nothing];
    case 10:
      return [words.DETAILS_UNREAD, nothing];
    case 11:
      return changeSays(session.agreed, shown, detail, isOtherSaving(form));
    case 12:
      return [words.STATE_NOT_KNOWN_FORM, exactText(version?.state ?? '')];
    case 13:
      return [words.TEXT_MISSING_FORM, nothing];
    default:
      return null;
  }
}

/** Texts from Kiblet in the notices and in the choices get their warning before them (FR-009). */
function hiddenHere({ offer, shown, session, draft }: Form): Part {
  const version = versionIn(shown);
  const chosen = draft.project === null ? '' : (shown.project?.name ?? nameOf(session, draft.project));
  const marked = [
    ...(offer.row === 7 && isHidden(version?.answer?.by ?? '') ? ['answer'] : []),
    ...(offer.row === 12 && isHidden(version?.state ?? '') ? ['state'] : []),
    ...(isHidden(chosen) ? ['project'] : []),
    ...(isHidden(draft.priority) ? ['priority'] : []),
    ...(draft.project !== null && kindsToSwitch(draft, shown.project).some(isHidden) ? ['kinds'] : []),
  ];
  return warning({ marked, unmarked: [] });
}

/** What is wrong with a field, in words. A problem that nobody knows gets the general sentence. */
function problemSays({ field, problem }: FieldProblem): string {
  return words.EMPTY_FIELDS.get(problem === 'empty' ? field : '') ?? words.FIELD_PROBLEMS.get(problem) ?? words.FIELD_PROBLEM;
}

/** The notices about the last save, about the state of the rule, and about parts that have no field. */
function formState(form: Form): Part {
  const { session, offer, base, rule } = form;
  const { row, actions } = offer;
  const standing = standingOf(session);
  const isHeld = row === 1 || row === 2 || row === 3 || row === 7 || row === 8;
  const result = standing === null || isHeld ? undefined : standing.result;
  const isChecking = row === 4 && session.forms[keyOf({ kind: 'form', rule })]?.isChecking === true;
  const said = rowSays(form);
  const sent = standing?.state ?? null;
  const since: Since = { isProblem: problemsOf(session).length > 0, isForPublic: isForPublic(form), isSamePlace: sent === null || (sent.project?.id ?? null) === form.draft.project };
  const apart = problemsOf(session).filter(({ field }) => !FORM_FIELDS.some((each) => each === field));
  const elsewhere = html`${apart.map((each) => html`<div>${words.FIELD_NAMES.has(each.field) ? html`${words.FIELD_NAMES.get(each.field)}: ` : nothing}${problemSays(each)}</div>`)}`;
  return html`${hiddenHere(form)}
  ${result === undefined ? nothing : notice(isChecking ? [words.SAVE_CHECKING, nothing] : saveSays(result, actions, since), `result ${result.order} ${isChecking}`, isChecking ? 'neutral' : 'warning', row)}
  ${apart.length === 0 ? nothing : html`<ocelle-notice tone="warning" size="compact" data-apart>${elsewhere}</ocelle-notice>`}
  ${base === null && rule !== null && row === 15 ? html`<div>${words.OPEN_AGAIN}</div>` : nothing}
  ${said === null ? nothing : notice(said, rowKey(row, session, standing?.result), row === 1 || row === 9 ? 'neutral' : 'warning', row)}
  ${row === 11 ? changedParts(session.agreed, form.detail) : nothing}`;
}

// ---- the fields ----

/** A text field turns a carriage return into a line feed, so it gets that at once; the draft keeps the original. */
const asLines = (text: string): string => text.replace(/\r\n?/g, '\n');

const problemAt = (session: ScreenSession, field: FormField): string => problemsOf(session).filter((each) => each.field === field).map(problemSays).join(' ');

/** A problem of a part that is no field of the library, which would show it itself. */
const fieldProblem = (problem: string): Part => html`<ocelle-notice tone="danger" size="compact" data-problem>${problem}</ocelle-notice>`;

/** In rows 1 to 4 the save is out, or can have arrived. */
const isLocked = ({ row }: Offer): boolean => typeof row === 'number' && row <= 4;

function textArea({ session, act, offer, draft }: Form, field: 'text' | 'reason' | 'kinds' | 'paths', label: string, help: string, isFirst = false): Part {
  const value = asLines([draft[field]].flat().join('\n'));
  return html`<div data-field-group>
    <ocelle-form-textarea
      data-field=${field}
      label=${label}
      description=${help}
      error=${problemAt(session, field)}
      ?readonly=${isLocked(offer)}
      ?autofocus=${isFirst}
      .value=${live(value)}
      @input=${(event: Event) => act({ is: 'edit', field, value: (event.target as HTMLTextAreaElement).value })}
    ></ocelle-form-textarea>
    ${returnsIn(draft).includes(field) ? html`<div data-return>${words.HAS_RETURN}</div>` : nothing}
  </div>`;
}

/** So many characters of the chosen option fit in the narrowest select that has no line below it (`formStyles`). */
const FITS = 22;

/** A select does not wrap: where it could cut off what is chosen, that is there once more below it. A screen reader has it already. */
function select({ session, act, offer }: Form, field: 'project' | 'priority', label: string, value: string, options: readonly (readonly [string, string])[]): Part {
  const chosen = options.find(([id]) => id === value)?.[1] ?? '';
  return html`<div data-field-group>
    <ocelle-form-select
      data-field=${field}
      label=${label}
      error=${problemAt(session, field)}
      ?disabled=${isLocked(offer)}
      @ocelle-form-select-change=${(event: CustomEvent<{ value: string }>) => act({ is: 'edit', field, value: event.detail.value })}
      >${repeat(options, ([id]) => id, ([id, name]) => html`<option value=${id} ?selected=${live(id === value)}>${name}</option>`)}</ocelle-form-select
    >
    <div data-chosen ?data-long=${chosen.length > FITS} aria-hidden="true">${words.CHOSEN} ${exactText(chosen)}</div>
  </div>`;
}

/** "One project" or "All projects", and which one. */
function places(form: Form): Part {
  const { session, view, act, offer, draft } = form;
  const isAll = draft.project === null;
  const choose = (value: string): void => act({ is: 'edit', field: 'project', value: value === 'all' ? null : (view.projects[0]?.id ?? null) });
  return html`<div data-field-group>
    <strong aria-hidden="true">${words.COUNTS_FOR}</strong>
    <ocelle-segmented-choice label=${words.COUNTS_FOR} .value=${live(isAll ? 'all' : 'one')} @ocelle-segmented-choice-change=${(event: CustomEvent<{ value: string }>) => choose(event.detail.value)}
      ><ocelle-segment value="one" ?disabled=${isLocked(offer)}>${words.ONE_PROJECT}</ocelle-segment
      ><ocelle-segment value="all" data-field=${isAll ? 'project' : nothing} ?disabled=${isLocked(offer)}>${words.ALL_PROJECTS}</ocelle-segment></ocelle-segmented-choice
    >
    ${isAll && problemAt(session, 'project') !== '' ? fieldProblem(problemAt(session, 'project')) : nothing}
  </div>`;
}

function projectAndPriority(form: Form): Part {
  const { view, draft, session, shown } = form;
  const named = (name: string): string => plainText(pieces(name));
  // While a save is out, the chosen one stays as it was, like the rest of the form.
  const listed = view.projects.map((each) => (each.id === shown.project?.id ? shown.project : each)).map((each) => [each.id, `${named(each.name)}${each.public ? ` ${words.IS_PUBLIC}` : ''}`] as const);
  // It can have left the list since it was chosen.
  const chosen = draft.project;
  const gone = chosen === null || view.projects.some(({ id }) => id === chosen) ? [] : [[chosen, `${named(nameOf(session, chosen))} ${words.NOT_IN_LIST}`] as const];
  const priorities = [['P2', words.PRIORITY_NORMAL], ['P0', words.PRIORITY_HIGH]] as const;
  const own = priorities.some(([each]) => each === draft.priority) ? [] : [[draft.priority, named(draft.priority)] as const];
  return html`<div data-pair>
    ${chosen === null ? nothing : select(form, 'project', words.PROJECT, chosen, [...listed, ...gone])}
    ${select(form, 'priority', words.PRIORITY, draft.priority, [...priorities, ...own])}
  </div>`;
}

/** The name of a project that is not in the list, as it was shown before. */
function nameOf({ agreed }: ScreenSession, id: string): string {
  const own = agreed?.project?.id === id ? agreed.project : versionIn(agreed)?.project;
  return own?.id === id ? own.name : id;
}

/** The kinds of work of the chosen project as toggles; for all projects they are written. */
function kinds(form: Form): Part {
  const { session, act, offer, draft, shown } = form;
  if (draft.project === null) return textArea(form, 'kinds', words.KINDS_LABEL, words.ONE_ON_EACH_LINE);
  const problem = problemAt(session, 'kinds');
  // Of a project that is not in the list any more nobody knows the kinds.
  const unfit = shown.project === null ? [] : unfitKinds(draft, shown.project);
  return html`<div data-field-group role="group" aria-labelledby="kinds-label" aria-describedby="kinds-problem kinds-unfit">
    <strong id="kinds-label">${words.KINDS_LABEL}</strong>
    <div data-kinds>
      ${repeat(
        kindsToSwitch(draft, shown.project),
        (kind) => kind,
        (kind) =>
          html`<ocelle-pill-tag interactive data-kind-toggle=${kind} status=${draft.kinds.includes(kind) ? 'info' : 'neutral'} aria-pressed=${draft.kinds.includes(kind)} ?disabled=${isLocked(offer)} @ocelle-pill-tag-activate=${() => act({ is: 'toggle-kind', kind })}>${exactText(kind, 'brackets')}</ocelle-pill-tag>`,
      )}
    </div>
    <div id="kinds-problem" ?hidden=${problem === ''}>${problem === '' ? nothing : fieldProblem(problem)}</div>
    <div id="kinds-unfit" ?hidden=${unfit.length === 0}>${unfit.length === 0 ? nothing : html`${words.UNFIT_KINDS} ${list(unfit, '')}. ${words.UNFIT_KINDS_MORE}`}</div>
  </div>`;
}

/** The part that most rules do not need. It is open for a rule that has kinds or files, and for a problem with one of them. */
function onlyFor(form: Form): Part {
  const { draft, session } = form;
  const result = standingOf(session)?.result;
  const isWrong = result?.outcome.is === 'fields' && result.outcome.problems.some(({ field }) => field === 'kinds' || field === 'paths');
  // What the person has touched stays open, also when nothing is left in it.
  const isOpen = isWrong || [...draft.kinds, ...draft.paths].some((each) => each !== '') || draft.edited.includes('kinds') || draft.edited.includes('paths');
  return html`${keyed(
    isWrong ? result.order : null,
    html`<ocelle-disclosure ?open=${isOpen}
      ><span slot="summary">${words.ONLY_FOR_SOME}</span>
      <div data-stack>${kinds(form)} ${textArea(form, 'paths', words.FILES_LABEL, words.ONE_ON_EACH_LINE)}</div></ocelle-disclosure
    >`,
  )}`;
}

/** The source and the links belong to the version that is changed, and stay as they are (US5-4). */
function kept({ draft }: Form): Part {
  if (draft.source === null && draft.links.length === 0) return nothing;
  const marked = hiddenInDraft(draft).filter((field) => field === 'source' || field === 'links');
  return html`${warning({ marked, unmarked: [] })}${factList([[words.COMES_FROM, source(draft.source)]])}${draft.links.length === 0 ? nothing : section(words.LINKS, links(draft.links))}`;
}

// ---- what saving does ----

/** Whether a save can still come to the version that the form started from; for a new rule always. */
function canBeSaved({ session, offer, base, rule }: Form): boolean {
  if (base === null) return rule === null;
  const standing = standingOf(described(session));
  const why = standing === null ? undefined : refusalOf(standing.result)?.why;
  if (why === 'rule-ended' || why === 'replaced-not-in-force' || base.kind === 'question') return false;
  return canComeTo(session, base.kind, base.id, versionIn(session.shown), offer.row);
}

/** Whether public projects get it, or are asked about after the save. */
const isForPublic = ({ draft, shown, view }: Form): boolean => (draft.project === null ? view.projects.some((each) => each.public) : shown.project?.public === true);

/** The public statement, or that Studio asks about public projects after it (US5-8). */
function statement(form: Form): Part {
  const { draft, detail, shown } = form;
  const { inForce } = touchedBy(detail);
  if (savesStatement(draft, inForce, shown.project)) {
    return html`<ocelle-notice tone="neutral" size="compact"><div data-stack="close"><div>${words.PUBLIC_STATEMENT}</div>${draft.source === null ? nothing : html`<div>${words.SOURCE_LEFT_OUT}</div>`}</div></ocelle-notice>`;
  }
  return isForPublic(form) ? html`<ocelle-notice tone="neutral" size="compact">${words.ASKED_AFTER_SAVING}</ocelle-notice>` : nothing;
}

/** What public projects lose by saving, with the full texts (FR-040). */
function losses(form: Form): Part {
  const { draft, detail, shown } = form;
  const { inForce, ends } = touchedBy(detail);
  const lost = lostBySaving(draft, inForce, ends, shown.project);
  if (lost.length === 0) return nothing;
  const version = { project: draft.project === null ? null : { id: draft.project }, appliesToPublicProject: isForPublic(form) };
  return html`<ocelle-notice tone="warning" size="compact"
    ><strong slot="heading">${words.LOSES_BY_SAVING}</strong>
    <div data-stack="close">
      <div>${words.LOSES}</div>
      ${lost.map((each) => otherRule(each))}
      ${instead(lost, version, savesStatement(draft, inForce, shown.project), words.ONLY_OWN_GETS_SAVED)}
    </div></ocelle-notice
  >`;
}

/** The rules that saving ends, goes against or leaves, and the version that waits. */
function touched({ session, detail }: Form): Part {
  if (detail === null || typeof detail.content === 'string') return nothing;
  if (detail.kind === 'proposal') return others(detail.content, true, { ENDS: words.SAVING_ENDS, BOTH: words.BOTH_COUNT_SAVED });
  const waiting = detail.kind === 'rule' ? detail.content.waiting : null;
  if (waiting === null || !isStillOpen(session, 'proposal', waiting.id)) return nothing;
  return html`<ocelle-notice tone="warning" size="compact"><strong slot="heading">${words.WAITS_AND_GOES}</strong><div data-stack="close">${otherRule(waiting.version)}</div></ocelle-notice>`;
}

/** Everything that the form says of saving. */
const ofSaving = (form: Form): Part => html`${statement(form)} ${touched(form)} ${losses(form)}`;

/**
 * Whether that is not what the form said of it for `agreed`: the same templates with the same values are the same. What the
 * lists have said since does not count for `agreed`: what was there was there.
 */
function isOtherSaving(form: Form): boolean {
  const { session, base } = form;
  const before = session.agreed?.detail ?? null;
  const wasPossible = base !== null && base.kind !== 'question' && canCome(base.kind, versionIn(session.agreed), null);
  const [then, now] = [wasPossible ? ofSaving({ ...form, detail: before, session: { ...session, known: {} } }) : null, canBeSaved(form) ? ofSaving(form) : null];
  return JSON.stringify(then ?? NO_SAVING) !== JSON.stringify(now ?? NO_SAVING);
}
const NO_SAVING: Part = html`${nothing} ${nothing} ${nothing}`;

// ---- the modal ----

/** The fields of the draft with a hidden character, each with its marks (US5-7). */
function check({ draft }: Form): Part {
  const marked = hiddenInDraft(draft);
  const { kinds: ofWork, paths } = textsOf(draft);
  const parts: Record<string, Part> = {
    text: section(words.RULE_LABEL, wordForWord(draft.text)),
    reason: section(words.WHY, wordForWord(draft.reason)),
    source: section(words.COMES_FROM, source(draft.source)),
    paths: section(words.FILES_LABEL, list(paths ?? [], '')),
    kinds: section(words.KINDS_LABEL, list(ofWork ?? [], '')),
    links: section(words.LINKS, links(draft.links)),
  };
  return html`<div data-modal>
    <div data-start tabindex="-1" autofocus>${words.LOOK_FIRST}</div>
    ${warning({ marked, unmarked: [] })} ${marked.map((field) => parts[field] ?? nothing)}
  </div>`;
}

/** What saving does is said only where it is offered and nothing came back or is wrong: in every other state it would not be true. */
function firstLine({ session, offer, rule, base, draft }: Form): string {
  const key = keyOf({ kind: 'form', rule });
  // A save from before the screen made this form, and nothing was written in it since.
  const isEmpty = draft.edited.length === 0 && draft.text === '' && (key in session.waitingFor || key in session.standing);
  if (rule === null ? isEmpty : base === null) return words.NOT_HERE;
  if (!offer.actions.includes('save') || standingOf(session) !== null || problemsOf(session).length > 0) return words.STILL_HERE;
  return rule === null ? words.COUNTS_AT_ONCE : base?.kind === 'rule' ? words.CURRENT_COUNTS : words.PROPOSAL_GOES;
}

/** The parts of the dialog; null if there is no draft. */
export function formModal(session: ScreenSession, view: RulesView, act: Act): ModalParts | null {
  const { modal, shown, agreed } = session;
  const offer = offers(session);
  if (modal?.is !== 'form' || offer === null || shown === null) return null;
  const { rule } = modal;
  const own = session.drafts[draftName(rule)];
  if (own === undefined) return null;
  const standing = standingOf(described(session));
  const isWithout = standing !== null && refusalOf(standing.result)?.why === 'separate-yes';
  const base = session.forms[keyOf({ kind: 'form', rule })]?.base ?? null;
  // While the details are read again, what was read before is shown.
  const detail = hasContent(shown.detail) || agreed?.detail?.id !== base?.id ? shown.detail : (agreed?.detail ?? null);
  const form: Form = { session, view, act, offer, rule, draft: isWithout ? { ...own, withoutStatement: true } : own, base, detail, shown };
  const label = rule === null ? words.ADD_RULE : base?.kind === 'proposal' ? words.CHANGE_TEXT : words.CHANGE_RULE;
  if (modal.step === 'check-characters') return { label, body: check(form), footer: buttons(session, act) };
  return {
    label,
    body: html`<div data-modal>
      <div data-start tabindex="-1">${firstLine(form)}</div>
      ${formState(form)} ${textArea(form, 'text', words.RULE_LABEL, words.RULE_HELP, true)} ${textArea(form, 'reason', words.WHY, words.WHY_HELP)}
      ${places(form)} ${projectAndPriority(form)} ${canBeSaved(form) ? ofSaving(form) : nothing}
      ${onlyFor(form)} ${kept(form)}
    </div>`,
    // Closing does not stop a save that is out or can have arrived, so nothing is called "Cancel" there.
    footer: html`${buttons(session, act, isForPublic(form) ? {} : { 'save-without': words.SAVE })}${offer.row === 1 || offer.row === 4
      ? nothing
      : html`<ocelle-button slot="footer" data-action="cancel" variant="secondary" @ocelle-button-activate=${() => act({ is: 'close' })}>${words.CANCEL}</ocelle-button>`}`,
  };
}
