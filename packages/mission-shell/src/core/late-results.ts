// The late-result helper (FR-026; mission 030 plan D12, data-model § Late-result helper state). Per subject it records the
// latest request identity, the project binding it was issued with, whether that binding is project-bound, and whether the
// request is settled. Subjects are opaque strings from the caller, so this file spells no settings literal and imports
// mission-ui by type only. The request-id source is injectable (default: a counter), so there is no time or randomness.
import type { RequestEnvelope } from '@moes-media/mission-ui/src/contract/settings/index';

/**
 * The project binding of a request (FR-026): a project-bound request is issued with the open project's identity, or with
 * none when no project is open; a project-independent request is always issued with none.
 */
export type ProjectBinding = { readonly projectBound: false } | { readonly projectBound: true; readonly projectId?: string | undefined };

/** The echoed identities of an answer: a settings result carries both. */
export interface AnswerIdentity {
  readonly requestId: string;
  readonly projectId?: string | undefined;
}

export interface LateResults {
  /** Record a new request for `subject` (an opaque string) and return its envelope; it replaces the subject's entry. */
  issue(subject: string, binding: ProjectBinding): RequestEnvelope;
  /** True when the consumer may apply the answer; false means it is dropped as `stale`. */
  accept(subject: string, result: AnswerIdentity, currentProject: string | undefined): boolean;
}

export interface LateResultsOptions {
  /** The request-id source; the default is a counter, `r1`, `r2`, … */
  readonly nextId?: () => string;
}

interface Entry {
  readonly requestId: string;
  readonly projectBound: boolean;
  /** The recorded project binding; undefined is none. */
  readonly binding: string | undefined;
  settled: boolean;
}

/** A counter source: `r1`, `r2`, … */
function counter(): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `r${n}`;
  };
}

export function createLateResults(options: LateResultsOptions = {}): LateResults {
  const nextId = options.nextId ?? counter();
  const entries = new Map<string, Entry>();
  return {
    issue(subject, binding) {
      const requestId = nextId();
      // A project-independent request is always issued with none (FR-026).
      const projectId = binding.projectBound ? binding.projectId : undefined;
      entries.set(subject, { requestId, projectBound: binding.projectBound, binding: projectId, settled: false });
      return projectId === undefined ? { requestId } : { requestId, projectId };
    },
    accept(subject, result, currentProject) {
      const entry = entries.get(subject);
      if (entry === undefined) return false;
      // (1) the latest request for the subject; (2) not yet settled; (3) the echoed project identity equals the recorded
      // binding (none equals none); (4) a project-bound request's binding is still the open project.
      if (result.requestId !== entry.requestId || entry.settled) return false;
      if (result.projectId !== entry.binding) return false;
      if (entry.projectBound && entry.binding !== currentProject) return false;
      // Accepting settles the request, whatever the outcome.
      entry.settled = true;
      return true;
    },
  };
}
