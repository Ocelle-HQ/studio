// The section-to-capability table (data-model "Section-to-capability table") and the offer it gives. Pure.
import type { Capability, CapabilitySet } from '@moes-media/mission-ui/src/contract/settings/index';
import type { OfferState, SectionOffer } from '../controller/settings-port';
import type { SettingsSection } from '../core/routes';

/** One row of the table: what a section needs to be offered. */
export interface SectionRule {
  readonly section: SettingsSection;
  /** The capability the section needs. */
  readonly capability: Capability;
  /** Offered only while a project is open. */
  readonly needsProject: boolean;
  /** Offered only with in-development sections enabled (FR-011). */
  readonly inDevelopment: boolean;
}

/** The table, in sidebar order. */
export const SECTION_TABLE: readonly SectionRule[] = [];

/** The sections offered for `capabilities` and `state`, in sidebar order. */
export function sectionOffer(capabilities: CapabilitySet, state: OfferState): SectionOffer {
  void capabilities;
  void state;
  return [];
}
