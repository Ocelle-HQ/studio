// The External tools session (029 data-model "Session transitions", research R8, plan D8 to D10): the visit's reads, the
// decode-first intent mapping onto 030's guarded entry points, the stale and pending rules and the announcements, as the
// screen's data. Pure apart from the injected host; no timers, no storage.
import type { CapabilitySet, IntentName } from '@moes-media/mission-ui/src/contract/settings/index';
import type { ExternalToolsView } from '@moes-media/mission-ui/src/logic/external-tools-types';
import type { LateResults } from '../core/late-results';
import type { ShellHost } from '../core/host';

export interface ExternalToolsDeps {
  readonly host: ShellHost;
  /** The mount's late-result helper. */
  readonly late: LateResults;
  /** The resolved capabilities, or `null` while the capability read is pending. */
  readonly capabilities: () => CapabilitySet | null;
  /** Whether the Diagnostics section is offered (FR-016). */
  readonly diagnosticsOffered: () => boolean;
  /** Called after every change of the view. */
  readonly changed: () => void;
}

export interface ExternalTools {
  enter(binding: string | null): void;
  leave(): void;
  projectChanged(binding: string | null): void;
  route(tool: string | null): void;
  intent(name: IntentName, detail: unknown): void;
  /** The capability read settled: reads waiting for it are issued. */
  capabilitiesResolved(): void;
  view(): ExternalToolsView;
  destroy(): void;
}

export function createExternalTools(deps: ExternalToolsDeps): ExternalTools {
  void deps;
  throw new Error('not implemented');
}

/** Decodes a `studio-open-diagnostics` detail with 030's decoder: `null` when it does not decode. */
export function decodeDiagnostics(detail: unknown): { readonly tool?: string } | null {
  void detail;
  throw new Error('not implemented');
}
