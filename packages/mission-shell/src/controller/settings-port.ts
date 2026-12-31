// The settings port (research R2, data-model "SettingsPort"): the one structural interface through which the controller
// reaches the settings session. Types only, so core, controller and intents keep their layering; the session in
// ../settings implements it and the view passes it as the controller-only `settingsPort` option. Phase 1 declares the
// offer members; the External tools members follow in phase 3.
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
  /** Calls `listener` whenever the session's state changed. Returns the unsubscribe function. */
  subscribe(listener: () => void): () => void;
  /** Releases the session: no listener is called afterwards. */
  destroy(): void;
}
