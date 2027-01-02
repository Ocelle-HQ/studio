// The form for a rule (specs/030 data-model.md "Drafts", "The public statement", "What public projects lose"): the draft, what
// a save holds, and what the form checks itself. What a person does in the form is in `formstep.ts`. No browser is needed.
import type { Detail, Draft, Ending, FieldProblem, FocusTarget, Project, RuleContent, RuleVersion } from '../types.ts';
import { pieces } from './hidden.ts';
import { publicLoss, wantsStatement } from './publicreach.ts';
import { keyOf, openSubject, START_LINE } from './state.ts';
import type { ScreenSession } from './state.ts';

/** The fields that a person can change, in their order in the form. */
export const FORM_FIELDS = ['text', 'reason', 'project', 'priority', 'kinds', 'paths'] as const;
export type FormField = (typeof FORM_FIELDS)[number];

/**
 * How a person comes into the form: "Add a rule", "Change the text" or "Change", and "Write it as a new rule". While a save
 * has no known result, each of them opens the form of that save.
 */
export type FormWay = 'new' | 'change' | 'write-new';

/** What the step function takes for the form. Its buttons are presses, like all others. */
export type FormEvent =
  | { is: 'open-form'; how: FormWay }
  /** The new value as its control has it: a project by its id, null for all projects; kinds and files one per line. */
  | { is: 'edit'; field: FormField; value: string | null }
  /** A kind of work of a rule for one project is switched on or off. */
  | { is: 'toggle-kind'; kind: string };

/** What belongs to a version that is there already, and what only a person or a refusal sets. */
const FRESH = { source: null, links: [], seenVersion: null, withoutStatement: false, charactersSeen: false, edited: [] } satisfies Partial<Draft>;

/** The name of a draft in the session. */
export const draftName = (rule: string | null): string => rule ?? 'new';

/** The draft of a new rule: normal priority, for the first project. */
export const newDraft = (projects: readonly Project[]): Draft => ({ ...FRESH, text: '', reason: '', priority: 'P2', project: projects[0]?.id ?? null, kinds: [], paths: [] });

/** The draft of a change to this version. `seenVersion`: the version in force that is on the screen. */
export const draftOf = ({ text, reason, priority, project, kinds, paths, source, links }: RuleVersion, seenVersion: string | null): Draft => ({
  ...FRESH, text, reason, priority, project: project?.id ?? null, kinds, paths, source, links, seenVersion,
});

/** The same words as a new rule: without the source and the links, which belong to the version that they came from. */
export function asNewRule(from: Draft | RuleVersion): Draft {
  const { text, reason, priority, project, kinds, paths } = from;
  return { ...FRESH, text, reason, priority, project: typeof project === 'string' ? project : (project?.id ?? null), kinds, paths };
}

/** Any edit starts the check for hidden characters again. */
const touched = (draft: Draft, field: FormField): Draft => ({ ...draft, charactersSeen: false, edited: draft.edited.includes(field) ? draft.edited : [...draft.edited, field] });

/** What can be wrong only in the project that was chosen. */
const OF_PROJECT = new Set<FieldProblem['problem']>(['kinds', 'path']);

/** The problems that an edit of this field leaves. */
export const problemsAfter = (problems: readonly FieldProblem[], field: FormField): FieldProblem[] =>
  problems.filter((each) => each.field !== field && !(field === 'project' && OF_PROJECT.has(each.problem)));

/** The draft after an edit; `value` as in `FormEvent`. */
export function edited(draft: Draft, field: FormField, value: string | null): Draft {
  const text = value ?? '';
  return touched({ ...draft, [field]: field === 'kinds' || field === 'paths' ? text.split('\n') : field === 'project' ? value : text }, field);
}

/** The draft with this kind switched on or off. */
export const withKind = (draft: Draft, kind: string): Draft =>
  touched({ ...draft, kinds: draft.kinds.includes(kind) ? draft.kinds.filter((each) => each !== kind) : [...draft.kinds, kind] }, 'kinds');

const isBlank = (text: string): boolean => text.trim() === '';
const filled = (lines: readonly string[]): string[] => lines.filter((each) => !isBlank(each));

/** The complete rule, as the save has it. */
export const contentOf = ({ text, reason, priority, project, kinds, paths, source, links }: Draft): RuleContent => ({
  text, reason, priority, project, kinds: filled(kinds), paths: filled(paths), source, links,
});

/** The fields that must not be empty, and are. */
export const emptyFields = (draft: Draft): ('text' | 'reason')[] => (['text', 'reason'] as const).filter((field) => isBlank(draft[field]));

/** The texts of the rule that is saved, by field. */
export function textsOf({ text, reason, source, paths, kinds, links }: Draft): Record<string, string[]> {
  const parts = links.flatMap(({ kind, rule, version, part }) => [kind, rule, version, part]).filter((each) => each !== null);
  return { text: [text], reason: [reason], source: source === null ? [] : [source], paths, kinds, links: parts };
}

const isHidden = (text: string): boolean => pieces(text).some(({ is }) => is === 'hidden');

/** The fields of the rule that is saved in which a hidden character is, the source and the links too. */
export const hiddenInDraft = (draft: Draft): string[] => Object.entries(textsOf(draft)).flatMap(([field, texts]) => (texts.some(isHidden) ? [field] : []));

/** The fields that still have their original with a carriage return: editing removes it. */
export const returnsIn = (draft: Draft): FormField[] =>
  (['text', 'reason', 'kinds', 'paths'] as const).filter((field) => !draft.edited.includes(field) && [draft[field]].flat().some((each) => each.includes('\r')));

/** The chosen kinds that the project does not have. */
export const unfitKinds = (draft: Draft, project: Project | null): string[] => (draft.project === null ? [] : filled(draft.kinds).filter((each) => !project?.kinds.includes(each)));

/** The kinds that can be switched: those of the project, then the chosen ones that it does not have. */
export const kindsToSwitch = (draft: Draft, project: Project | null): string[] => [...new Set([...(project?.kinds ?? []), ...unfitKinds(draft, project)])];

/** Whether saving carries the public statement. `project`: the chosen one as it is on the screen. */
export const savesStatement = (draft: Draft, inForce: RuleVersion | null, project: Project | null): boolean =>
  !draft.withoutStatement && draft.links.length === 0 && draft.project !== null && wantsStatement({ project }, inForce);

/** What public projects lose by saving (FR-040). */
export const lostBySaving = (draft: Draft, inForce: RuleVersion | null, ends: readonly Ending[], project: Project | null): RuleVersion[] =>
  publicLoss({ project: draft.project === null ? null : { id: draft.project } }, inForce, ends, savesStatement(draft, inForce, project), project?.public ?? null);

/** What a save would touch, by the details that the form started from: the version that counts now, and the rules that end. */
export function touchedBy(detail: Detail | null): { inForce: RuleVersion | null; ends: readonly Ending[] } {
  if (detail === null || typeof detail.content === 'string') return { inForce: null, ends: [] };
  if (detail.kind === 'proposal') return { inForce: detail.content.inForce, ends: detail.content.ends };
  return { inForce: detail.kind === 'rule' ? detail.content.version : null, ends: [] };
}

/** The problems that the open form shows at its fields or above them: its own, and those that the host named. */
export function problemsOf(session: ScreenSession): FieldProblem[] {
  const subject = openSubject(session);
  return subject?.kind === 'form' ? (session.forms[keyOf(subject)]?.problems ?? []) : [];
}

/** The first field of the open form with a problem; for kinds that are switched, the first of them. */
export function firstProblem(session: ScreenSession): FocusTarget {
  const fields = new Set(problemsOf(session).map(({ field }) => field));
  const field = FORM_FIELDS.find((each) => fields.has(each));
  if (field === undefined) return START_LINE;
  const draft = session.modal?.is === 'form' ? session.drafts[draftName(session.modal.rule)] : undefined;
  const [kind] = field === 'kinds' && draft !== undefined && draft.project !== null ? kindsToSwitch(draft, session.shown?.project ?? null) : [];
  return kind === undefined ? { is: 'field', field } : { is: 'kind', kind };
}

/** Estimated widths in tenths of an "o", the widest of the usual small letters; each is at least what Schibsted Grotesk needs. */
const WIDTHS: readonly (readonly [RegExp, number])[] = [
  [/[ijlft .,:;!|'()[\]{}]/, 6],
  [/[mwMW@%]/, 16],
  [/[a-z-]/, 10],
  [/[\x20-\x7E]/, 13],
];
const OTHER_WIDTH = 20;
/** The room in the narrowest select that has no line below it for its own width (`formStyles`), in the same tenths. */
const ROOM = 187;

/** Whether a select could cut off this text. It is an estimate without the font: in doubt the answer is yes. */
export function mayNotFit(text: string): boolean {
  const width = [...text].reduce((sum, character) => sum + (WIDTHS.find(([letters]) => letters.test(character))?.[1] ?? OTHER_WIDTH), 0);
  return width > ROOM;
}
