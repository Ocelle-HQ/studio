// The settings port (research R2, data-model "SettingsPort"): the one structural interface through which the controller
// reaches the settings session. Types only, so core, controller and intents keep their layering; the session in
// ../settings implements it and the view passes it as the controller-only `settingsPort` option. Phase 1 declares the
// offer members, phase 3 the External tools members. 030's vocabulary types come by `import type` from the mission-ui
// root and the External tools view types from their own deep path; both are erased at compile time.
import type { IntentName } from '@moes-media/mission-ui';
import type { ExternalToolsView } from '@moes-media/mission-ui/src/logic/external-tools-types';
import type { SettingsSection } from '../core/routes';

/** The offered sections in sidebar order; the first is the settings landing section, empty means "no section". */
export type SectionOffer = readonly SettingsSection[];

/** What the offer depends on besides the host's capabilities (FR-007, FR-011). */
export interface OfferState {
  /** A project is open: the controller has a client. */
  readonly projectOpen: boolean;
  /** In-development sections are offered (`ShellOptions.settings.inDevelopment`). */
  readonly inDevelopment: boolean;
}

export interface SettingsPort {
  /** Whether `id` is one of the known tool ids. */
  isKnownTool(id: string): boolean;
  /**
   * The sections offered for `state`; `null` while pending, until the first capability resolution settles (FR-033).
   * (The data model writes the pending value as a string; the data-driven gate reserves that word, so it is `null`.)
   */
  offer(state: OfferState): SectionOffer | null;
  /** Calls `listener` once, when the offer becomes resolved. Returns the unsubscribe function. */
  onOfferChange(listener: () => void): () => void;
  // ---- External tools (FR-035, FR-041). Optional, so a port without the section still satisfies the interface; the
  // controller calls each only when present. ----
  /** An External tools visit starts: reads under `binding` (the open project's identity, or `null` for none). */
  enterTools?(binding: string | null): void;
  /** The External tools visit ends: later answers change nothing shown. */
  leaveTools?(): void;
  /** The open project changed while External tools is shown: project-bound state is cleared and read again. */
  projectChanged?(binding: string | null): void;
  /** The route's tool on entry and on each route change within External tools (`null`: none); sets the expanded row. */
  toolsRoute?(tool: string | null): void;
  /** An External tools intent from the screen, forwarded by the intent table with its undecoded detail. */
  intent?(name: IntentName, detail: unknown): void;
  /** Decodes a `studio-open-diagnostics` detail: `null` when it does not decode (an unknown tool included). */
  decodeDiagnostics?(detail: unknown): { readonly tool?: string } | null;
  /** The External tools screen's current data. */
  toolsView?(): ExternalToolsView;
  /** Calls `listener` whenever the session's state changed. Returns the unsubscribe function. */
  subscribe(listener: () => void): () => void;
  /** Releases the session: no listener is called afterwards. */
  destroy(): void;
}
