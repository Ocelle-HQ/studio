// Public reach (specs/030 data-model.md "The public statement", "What public projects lose"). No browser is needed.
import type { Ending, Preview, RuleVersion } from '../types.ts';

/** Whether a yes to this version covers its public project, once the preview is there (FR-014). */
export const wantsStatement: (version: RuleVersion, inForce: RuleVersion | null) => boolean = () => false;

/** Whether "Approve" carries the public statement. */
export const carriesStatement: (version: RuleVersion, inForce: RuleVersion | null, preview: Preview | null) => boolean = () => false;

/** The versions that public projects get today and lose with a yes that does not cover them (FR-040). */
export const publicLoss: (version: RuleVersion, inForce: RuleVersion | null, ends: readonly Ending[], carries: boolean) => RuleVersion[] = () => [];
