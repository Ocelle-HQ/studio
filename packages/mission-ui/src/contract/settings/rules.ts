/**
 * The derived rules of the settings vocabulary (contract § ToolObservation, § ToolInventory, § Field ownership,
 * § Absolute location). Pure. No function here takes the capability document or the host label (FR-009): the
 * capability rules take the CapabilitySet alone.
 */
import { FIXED_FIELDS, FIXED_FIELD_OWNERS, LOCATION_FIELD_PREFIX, LOCATION_FIELD_SUFFIX, TOOL_TABLE } from './constants.js';
import type { Action, Capability, FixedField, Impact, Scope } from './constants.js';
import type { CapabilitySet, InventoryTotals, ToolInventory, ToolObservation } from './types.js';

/** A capability set of the given known names (duplicates collapse). */
export function capabilitySet(names: Iterable<Capability>): CapabilitySet {
  return new Set(names);
}

/** The empty set: the shell's fallback for any capability failure (FR-010). */
export function emptyCapabilitySet(): CapabilitySet {
  return new Set<Capability>();
}

/** What an observation means for viewing missions (FR-019). */
export function viewingImpact(observation: ToolObservation): Impact {
  switch (observation.availability) {
    case 'available':
      return 'none';
    case 'untested':
    case 'pending':
      return 'unknown';
    case 'unavailable':
    case 'incompatible':
      return TOOL_TABLE[observation.tool].requirement === 'optional' ? 'reduced' : 'blocked';
  }
}

/** True iff the row lists `action` and the capabilities grant it (FR-017). */
export function offerAction(observation: ToolObservation, capabilities: CapabilitySet, action: Action): boolean {
  if (!observation.actions.includes(action)) return false;
  switch (action) {
    case 'test':
      return capabilities.has('tools.test');
    case 'browse':
      return capabilities.has('tools.browse');
    case 'set-custom-path':
    case 'reset-to-automatic':
      return capabilities.has('tools.edit-path') && capabilities.has('settings.write');
    case 'open-setup-guidance':
    case 'open-diagnostics':
      return true;
  }
}

/** The offered actions, in the row's order. */
export function offeredActions(observation: ToolObservation, capabilities: CapabilitySet): Action[] {
  return observation.actions.filter((action) => offerAction(observation, capabilities, action));
}

/** The totals of FR-018, counted by availability alone; they add up to the number of rows. */
export function inventoryTotals(inventory: ToolInventory): InventoryTotals {
  let available = 0;
  let attention = 0;
  let untested = 0;
  for (const row of inventory.tools) {
    switch (row.availability) {
      case 'available':
        available += 1;
        break;
      case 'unavailable':
      case 'incompatible':
        attention += 1;
        break;
      case 'untested':
      case 'pending':
        untested += 1;
        break;
    }
  }
  return { available, attention, untested };
}

const DRIVE = /^[A-Za-z]:[\\/]/;

/**
 * The FR-022 absolute location syntax, the same everywhere: a non-empty string that starts with `/`, or with
 * `[A-Za-z]:\` or `[A-Za-z]:/`, or with `\\` followed by a non-empty server, `\` and a non-empty share. The whole
 * string is one location, spaces included.
 */
export function isAbsoluteLocation(text: string): boolean {
  if (text.startsWith('/')) return true;
  if (DRIVE.test(text)) return true;
  if (!text.startsWith('\\\\')) return false;
  const rest = text.slice(2);
  const split = rest.indexOf('\\');
  if (split < 0) return false;
  const server = rest.slice(0, split);
  const share = rest.slice(split + 1).split('\\')[0] ?? '';
  return server !== '' && share !== '';
}

/**
 * The `<tool id>` part of a `tools.<tool id>.customLocation` path: any non-empty text between the prefix and the
 * suffix, dots included (ownership is by pattern), or `undefined` when the path does not have that shape.
 */
export function locationFieldTool(path: string): string | undefined {
  if (!path.startsWith(LOCATION_FIELD_PREFIX) || !path.endsWith(LOCATION_FIELD_SUFFIX)) return undefined;
  const tool = path.slice(LOCATION_FIELD_PREFIX.length, path.length - LOCATION_FIELD_SUFFIX.length);
  // `tools.customLocation` overlaps prefix and suffix: the slice is then negative-length and empty.
  return path.length > LOCATION_FIELD_PREFIX.length + LOCATION_FIELD_SUFFIX.length && tool !== '' ? tool : undefined;
}

const isFixedField = (path: string): path is FixedField => (FIXED_FIELDS as readonly string[]).includes(path);

/** The owning scope of a patch path, by pattern (`tools.<any>.customLocation` is device-owned), or `undefined`. */
export function fieldOwner(path: string): Scope | undefined {
  if (locationFieldTool(path) !== undefined) return 'device';
  return isFixedField(path) ? FIXED_FIELD_OWNERS[path] : undefined;
}
