// The late-result subjects of the External tools session (research R8; 030 FR-026): `<name>:<target>` from 030's subject
// names, the device scope and the tool ids, so this file spells no settings literal. The late-result helper treats a
// subject as opaque; one subject per request kind and target keeps the requests that must supersede each other together.
import { SCOPES, SUBJECT_NAMES } from '@moes-media/mission-ui/src/contract/settings/index';
import type { ToolId } from '@moes-media/mission-ui/src/contract/settings/index';

// The subject names and scopes, in the contract tables' order.
const [SETTINGS_READ, TOOLS_OBSERVE, SETTINGS_PATCH, TOOL_TEST, TOOL_BROWSE, TOOLS_RESCAN] = SUBJECT_NAMES;
const [, DEVICE] = SCOPES;

/** The preferences snapshot read. */
export const SNAPSHOT_SUBJECT: string = SETTINGS_READ;
/** The inventory read. */
export const INVENTORY_SUBJECT: string = TOOLS_OBSERVE;
/** The rescan (a subject of its own: FR-036). */
export const RESCAN_SUBJECT: string = TOOLS_RESCAN;
/** Every device-scope patch, apply and reset on every row (FR-040). */
export const DEVICE_PATCH_SUBJECT: string = `${SETTINGS_PATCH}:${DEVICE}`;

/** The test of one tool. */
export function testSubject(tool: ToolId): string {
  return `${TOOL_TEST}:${tool}`;
}

/** The browse of one tool. */
export function browseSubject(tool: ToolId): string {
  return `${TOOL_BROWSE}:${tool}`;
}
