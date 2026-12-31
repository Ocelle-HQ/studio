// The section-to-capability table (data-model "Section-to-capability table") and the offer it gives. Pure. The section
// slugs are this mission's own vocabulary (core/routes.ts); the capability names come from 030's constants, taken apart
// in the contract table's order.
import { CAPABILITIES } from '@moes-media/mission-ui/src/contract/settings/index';
import type { Capability, CapabilitySet } from '@moes-media/mission-ui/src/contract/settings/index';
import type { OfferState, SectionOffer } from '../controller/settings-port';
import type { SettingsSection } from '../core/routes';

const [SETTINGS_READ, , TOOLS_OBSERVE, , , , , DIAGNOSTICS_READ] = CAPABILITIES;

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

/** The table, in sidebar order: General, Appearance, External tools, Diagnostics, Project settings, Dashboard layout. */
export const SECTION_TABLE: readonly SectionRule[] = [
  { section: 'general', capability: SETTINGS_READ, needsProject: false, inDevelopment: true },
  { section: 'appearance', capability: SETTINGS_READ, needsProject: false, inDevelopment: true },
  { section: 'tools', capability: TOOLS_OBSERVE, needsProject: false, inDevelopment: false },
  { section: 'diagnostics', capability: DIAGNOSTICS_READ, needsProject: false, inDevelopment: true },
  { section: 'project', capability: SETTINGS_READ, needsProject: true, inDevelopment: true },
  { section: 'dashboard-layout', capability: SETTINGS_READ, needsProject: true, inDevelopment: true },
];

/** The sections offered for `capabilities` and `state`, in sidebar order (FR-007, FR-008, FR-011). */
export function sectionOffer(capabilities: CapabilitySet, state: OfferState): SectionOffer {
  return SECTION_TABLE.filter(
    (rule) =>
      capabilities.has(rule.capability) && (state.projectOpen || !rule.needsProject) && (state.inDevelopment || !rule.inDevelopment),
  ).map((rule) => rule.section);
}
