// The late-result helper (FR-026; mission 030 plan D12, data-model § Late-result helper state). Scaffold: signatures only.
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

export function createLateResults(options: LateResultsOptions = {}): LateResults {
  void options;
  throw new Error('not implemented');
}
