// Public reach (specs/030 data-model.md "The public statement", "What public projects lose"). No browser is needed.
import type { Ending, Project, ProposalDetail, RuleVersion, Session, ShownPreview } from '../types.ts';

/** What was on the screen, and what the person went on with. */
type Seen = Pick<Session, 'shown' | 'agreed'>;

/**
 * The public flag of the version's own project, as the person saw it last. It comes with the preview; while that is not
 * there, the one that the person went on with counts. Undefined while there was no preview yet.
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
export function wantsStatement({ project }: { project: Pick<Project, 'id' | 'public'> | null }, inForce: RuleVersion | null): boolean {
  return project !== null && project.public && (inForce === null || inForce.project?.id === project.id);
}

/** Whether "Approve" carries the public statement. */
export function carriesStatement(version: RuleVersion, inForce: RuleVersion | null, preview: ShownPreview | null): boolean {
  return wantsStatement(version, inForce) && preview !== null && typeof preview.content !== 'string';
}

/**
 * The versions that public projects get today and lose with this yes (FR-040). `flag` is the public flag of the project of
 * the new version. Not lost is what is only for that project, if the yes covers it, or if the project is private.
 */
export function publicLoss(
  { project }: { project: Pick<Project, 'id'> | null },
  inForce: RuleVersion | null,
  ends: readonly Ending[],
  carries: boolean,
  flag: boolean | null | undefined,
): RuleVersion[] {
  const isOwn = (each: RuleVersion): boolean => project !== null && each.project?.id === project.id;
  return [inForce, ...ends.map((ending) => ending.version)].filter(
    (each): each is RuleVersion =>
      each !== null && each.publicApproval !== null && each.appliesToPublicProject && !(isOwn(each) && (carries || flag === false)),
  );
}

/** Whether public projects would get this approved version only with a yes of their own (FR-037). */
export const needsPublicYes = (version: RuleVersion | null): version is RuleVersion =>
  version !== null && version.appliesToPublicProject && version.publicApproval === null;

/** The approval for public projects, if the version counts: then they have the rule already. */
export const publicYesInForce = (version: RuleVersion | null): RuleVersion['publicApproval'] => (version?.state === 'in-force' ? version.publicApproval : null);

/** What "Approve" covers, as the person sees it: whether it carries the statement, and what public projects lose. */
export function reachOf({ version, inForce, ends }: ProposalDetail, seen: Seen, without: boolean): { carries: boolean; lost: RuleVersion[] } {
  const carries = !without && carriesStatement(asNow(version, seen), inForce, seen.shown?.preview ?? null);
  return { carries, lost: publicLoss(version, inForce, ends, carries, flagNow(version, seen)) };
}
