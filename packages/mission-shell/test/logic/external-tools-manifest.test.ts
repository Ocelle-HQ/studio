// The External tools screen's events in the custom-elements manifest (029 T040; research R12; FR-019, FR-030,
// FR-039). The element dispatches 030's intents with literal names (the manifest gate requires literals), so this test
// pins the manifest's events to 030's intent-name constants: the five fired intents, and no
// `studio-open-setup-guidance`. It also pins the screen contract members the shell binds (`status` and the data
// properties of contracts/external-tools-screen.md § Properties).
import { readFileSync } from 'node:fs';
import { INTENT_NAMES } from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';

const MANIFEST = new URL('../../../mission-ui/custom-elements.json', import.meta.url);
const TAG = 'studio-external-tools-screen';

interface Declaration {
  readonly tagName?: string;
  readonly customElement?: boolean;
  readonly events?: readonly { readonly name: string; readonly type?: { readonly text?: string } }[];
  readonly members?: readonly { readonly kind: string; readonly name: string }[];
}

function declaration(): Declaration {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as { modules: { declarations?: Declaration[] }[] };
  const found = manifest.modules.flatMap((mod) => mod.declarations ?? []).filter((decl) => decl.tagName === TAG);
  expect(found, `one ${TAG} declaration in the manifest`).toHaveLength(1);
  return found[0] as Declaration;
}

const [SETTINGS_PATCH, TOOL_TEST, TOOL_BROWSE, TOOLS_RESCAN, OPEN_SETUP_GUIDANCE, OPEN_DIAGNOSTICS] = INTENT_NAMES;

describe(`${TAG} in custom-elements.json (research R12)`, () => {
  it('declares exactly the five fired 030 intents', () => {
    const names = (declaration().events ?? []).map((event) => event.name).sort();
    expect(names).toEqual([SETTINGS_PATCH, TOOL_TEST, TOOL_BROWSE, TOOLS_RESCAN, OPEN_DIAGNOSTICS].sort());
  });

  it('declares no studio-open-setup-guidance', () => {
    expect((declaration().events ?? []).map((event) => event.name)).not.toContain(OPEN_SETUP_GUIDANCE);
  });

  it('every event is typed CustomEvent<Detail>', () => {
    const events = declaration().events ?? [];
    expect(events.length).toBeGreaterThan(0);
    for (const event of events) expect(event.type?.text, event.name).toMatch(/^CustomEvent<\w+>$/);
  });

  it('declares the contract properties', () => {
    const fields = (declaration().members ?? []).filter((member) => member.kind === 'field').map((member) => member.name);
    for (const name of [
      'status',
      'inventory',
      'saved',
      'capabilities',
      'rows',
      'rescanPending',
      'patchPending',
      'notice',
      'expandTool',
      'expandSeq',
      'diagnosticsLink',
      'announcements',
    ]) {
      expect(fields, name).toContain(name);
    }
  });
});
