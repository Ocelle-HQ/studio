// Public reach (specs/030 data-model.md "The public statement", "What public projects lose"). No browser is needed.
import type { Ending, Preview, RuleVersion } from '../types.ts';

/** Whether a yes to this version covers its public project, once the preview is there (FR-014). */
export function wantsStatement(version: RuleVersion, inForce: RuleVersion | null): boolean {
  return version.project !== null && version.project.public && (inForce === null || inForce.project?.id === version.project.id);
}

/** Whether "Approve" carries the public statement. */
export function carriesStatement(version: RuleVersion, inForce: RuleVersion | null, preview: Preview | null): boolean {
  return wantsStatement(version, inForce) && preview !== null && typeof preview.content !== 'string';
}

/** The versions that public projects get today and lose with a yes that does not cover them (FR-040). */
export function publicLoss(
  _version: RuleVersion,
  inForce: RuleVersion | null,
  ends: readonly Ending[],
  carries: boolean,
): RuleVersion[] {
  if (carries) return [];
  return [inForce, ...ends.map((ending) => ending.version)].filter(
    (each): each is RuleVersion => each !== null && each.publicApproval !== null && each.appliesToPublicProject,
  );
}
