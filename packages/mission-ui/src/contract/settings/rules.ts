/** The derived rules (contract § ToolObservation, § ToolInventory, § Field ownership). Scaffold: no behaviour yet. */
import type { Action, Capability, Impact, Scope } from './constants.js';
import type { CapabilitySet, InventoryTotals, ToolInventory, ToolObservation } from './types.js';

function notImplemented(...args: unknown[]): never {
  throw new Error(`not implemented (${String(args.length)} arguments)`);
}

export function capabilitySet(names: Iterable<Capability>): CapabilitySet {
  return notImplemented(names);
}
export function emptyCapabilitySet(): CapabilitySet {
  return notImplemented();
}
export function viewingImpact(observation: ToolObservation): Impact {
  return notImplemented(observation);
}
export function offerAction(observation: ToolObservation, capabilities: CapabilitySet, action: Action): boolean {
  return notImplemented(observation, capabilities, action);
}
export function offeredActions(observation: ToolObservation, capabilities: CapabilitySet): Action[] {
  return notImplemented(observation, capabilities);
}
export function inventoryTotals(inventory: ToolInventory): InventoryTotals {
  return notImplemented(inventory);
}
export function isAbsoluteLocation(text: string): boolean {
  return notImplemented(text);
}
export function locationFieldTool(path: string): string | undefined {
  return notImplemented(path);
}
export function fieldOwner(path: string): Scope | undefined {
  return notImplemented(path);
}
