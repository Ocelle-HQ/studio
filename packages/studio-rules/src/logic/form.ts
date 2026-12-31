// The form for a rule (specs/030 data-model.md "Drafts", "The public statement", "What public projects lose"): the draft, what
// a save holds, what the form checks itself, and how a person comes into the form and changes it. No browser is needed.
//
// Scaffold of phase 5: the names and their types, without behaviour. Nothing uses this file yet.
import type { Draft, Ending, FieldProblem, Project, RuleContent, RuleVersion } from '../types.ts';
import type { ScreenSession } from './state.ts';

/** The fields that a person can change. */
export type FormField = 'text' | 'reason' | 'project' | 'priority' | 'kinds' | 'paths';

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

const NOTHING: Draft = {
  text: '',
  reason: '',
  priority: '',
  project: null,
  kinds: [],
  paths: [],
  source: null,
  links: [],
  seenVersion: null,
  withoutStatement: false,
  charactersSeen: false,
  edited: [],
};

/** The draft of a new rule: normal priority, for the first project. */
export const newDraft: (projects: readonly Project[]) => Draft = () => NOTHING;

/** The draft of a change to this version. `seenVersion`: the version in force that is on the screen. */
export const draftOf: (version: RuleVersion, seenVersion: string | null) => Draft = () => NOTHING;

/** The same words as a new rule: without the source and the links, which belong to the version that they came from. */
export const asNewRule: (from: Draft | RuleVersion) => Draft = () => NOTHING;

/** The draft after an edit; `value` as in `FormEvent`. */
export const edited: (draft: Draft, field: FormField, value: string | null) => Draft = (draft) => draft;

/** The draft with this kind switched on or off. */
export const withKind: (draft: Draft, kind: string) => Draft = (draft) => draft;

/** The complete rule, as the save has it. */
export const contentOf: (draft: Draft) => RuleContent = () => ({ text: '', reason: '', priority: '', project: null, kinds: [], paths: [], source: null, links: [] });

/** The fields that must not be empty, and are. */
export const emptyFields: (draft: Draft) => ('text' | 'reason')[] = () => [];

/** The fields of the rule that is saved in which a hidden character is, the source and the links too. */
export const hiddenInDraft: (draft: Draft) => string[] = () => [];

/** The fields that still have their original with a carriage return: editing removes it. */
export const returnsIn: (draft: Draft) => FormField[] = () => [];

/** The chosen kinds that the project does not have. */
export const unfitKinds: (draft: Draft, project: Project | null) => string[] = () => [];

/** Whether saving carries the public statement. `project`: the chosen one as it is on the screen. */
export const savesStatement: (draft: Draft, inForce: RuleVersion | null, project: Project | null) => boolean = () => false;

/** What public projects lose by saving (FR-040). */
export const lostBySaving: (draft: Draft, inForce: RuleVersion | null, ends: readonly Ending[], project: Project | null) => RuleVersion[] = () => [];

/** The problems that the open form shows at its fields or above them: its own, and those that the host named. */
export const problemsOf: (session: ScreenSession) => FieldProblem[] = () => [];
