// Public reach (specs/030 data-model.md "The public statement", "What public projects lose"). No browser is needed.
import type { Ending, Preview, RuleVersion, Session } from '../types.ts';

/** What was on the screen, and what the person went on with. */
type Seen = Pick<Session, 'shown' | 'agreed'>;

/**
 * The public flag of the version's own project, as the person saw it last. It comes with the preview; while that is not
 * there, the one that the person went on with counts. Undefined if the preview does not name the project.
 */
export function flagNow({ project }: RuleVersion, { shown, agreed }: Seen): boolean | null | undefined {
  const seen = typeof shown?.preview?.content === 'object' ? shown : agreed;
  return project === null ? undefined : seen?.publicNow[project.id];
}

/**
 * The version with its project as it is now (FR-014): one that is not known to be public any more counts as private. If
 * there is no flag, what the details say counts. This never makes a private project public.
 */
export function asNow(version: RuleVersion, seen: Seen): RuleVersion {
  const flag = flagNow(version, seen);
  if (version.project === null || flag === undefined || flag === true) return version;
  return { ...version, project: { ...version.project, public: false }, appliesToPublicProject: false };
}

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
