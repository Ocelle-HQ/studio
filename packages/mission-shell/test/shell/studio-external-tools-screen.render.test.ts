// Supplementary browser test (029 T046; not red evidence): the External tools screen's rows and totals (FR-014, FR-015,
// FR-016; US3 AS1, AS2; SC-006 rendering). The element is created alone with `document.createElement` and its typed
// properties; it and its fixtures are imported by relative specifiers (research R9). This file imports no
// `@ocelle/elements` and no `lit`: the element registers the Ocelle elements it renders, which the first test asserts.
// The Ocelle tokens come from test/setup/browser.ts.
import { TOOL_IDS, inventoryTotals, type ToolId, type ToolInventory } from '@moes-media/mission-ui/src/contract/settings/index';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DASHBOARD_CAPABILITIES,
  DASHBOARD_INVENTORY,
  DEGRADED_INVENTORY,
  DESKTOP_CAPABILITIES,
  EMPTY_ROWS,
  HEALTHY_INVENTORY,
  NONE_SAVED,
  PARTIAL_INVENTORY,
} from '../../../mission-ui/src/elements/studio-external-tools-screen/fixtures';
import { StudioExternalToolsScreen } from '../../../mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen';
import type { ExternalToolsView } from '../../../mission-ui/src/logic/external-tools-types';

const OCELLE_TAGS = [
  'ocelle-disclosure',
  'ocelle-status-indicator',
  'ocelle-pill-tag',
  'ocelle-facts',
  'ocelle-fact',
  'ocelle-segmented-choice',
  'ocelle-form-input',
  'ocelle-button',
  'ocelle-notice',
  'ocelle-metric',
  'ocelle-empty-state',
  'ocelle-link',
] as const;

const READY: ExternalToolsView = {
  status: 'ready',
  inventory: HEALTHY_INVENTORY,
  saved: NONE_SAVED,
  capabilities: DESKTOP_CAPABILITIES,
  notice: null,
  expandTool: null,
  expandSeq: 0,
  rows: EMPTY_ROWS,
  rescanPending: false,
  patchPending: false,
  announcements: [],
  diagnosticsLink: false,
};

const live: HTMLElement[] = [];
afterEach(() => {
  for (const el of live.splice(0)) el.remove();
});

/** Sets every property of the view on the element. */
function apply(el: StudioExternalToolsScreen, view: ExternalToolsView): void {
  el.status = view.status;
  el.inventory = view.inventory;
  el.saved = view.saved;
  el.capabilities = view.capabilities;
  el.notice = view.notice;
  el.expandTool = view.expandTool;
  el.expandSeq = view.expandSeq;
  el.rows = view.rows;
  el.rescanPending = view.rescanPending;
  el.patchPending = view.patchPending;
  el.announcements = view.announcements;
  el.diagnosticsLink = view.diagnosticsLink;
}

async function mountScreen(view: Partial<ExternalToolsView> = {}): Promise<StudioExternalToolsScreen> {
  const el = document.createElement('studio-external-tools-screen') as StudioExternalToolsScreen;
  apply(el, { ...READY, ...view });
  document.body.append(el);
  live.push(el);
  await el.updateComplete;
  await new Promise((resolve) => setTimeout(resolve, 0));
  return el;
}

const root = (el: HTMLElement): ShadowRoot => {
  if (el.shadowRoot === null) throw new Error('the screen has no shadow root');
  return el.shadowRoot;
};
const rows = (el: HTMLElement): HTMLElement[] => [...root(el).querySelectorAll<HTMLElement>('ocelle-disclosure[data-tool]')];
const rowOf = (el: HTMLElement, tool: ToolId): HTMLElement => {
  const found = root(el).querySelector<HTMLElement>(`ocelle-disclosure[data-tool="${tool}"]`);
  if (found === null) throw new Error(`no row for ${tool}`);
  return found;
};
/** The label → text of a row's facts. */
const facts = (row: HTMLElement): Record<string, string> =>
  Object.fromEntries([...row.querySelectorAll('ocelle-fact')].map((fact) => [fact.getAttribute('label') ?? '', (fact.textContent ?? '').replace(/\s+/g, ' ').trim()]));
const pill = (row: HTMLElement): string => (row.querySelector('ocelle-pill-tag')?.textContent ?? '').trim();
const text = (node: Node): string => (node.textContent ?? '').replace(/\s+/g, ' ').trim();

describe('registration (research R7)', () => {
  it.each(OCELLE_TAGS)('importing the element module defines %s', (tag) => {
    expect(customElements.get(tag)).toBeDefined();
  });

  it('the element is defined under studio-external-tools-screen', () => {
    expect(customElements.get('studio-external-tools-screen')).toBe(StudioExternalToolsScreen);
  });
});

describe('rows (FR-014; SC-006)', () => {
  it('healthy: one named row per inventory row, in the known tools’ order', async () => {
    const el = await mountScreen();
    expect(rows(el).map((row) => row.dataset['tool'])).toEqual([...TOOL_IDS]);
    expect(rows(el).map((row) => text(row.querySelector('[slot="summary"]') ?? row))).toEqual([
      expect.stringContaining('Git'),
      expect.stringContaining('Spec Kitty CLI'),
      expect.stringContaining('Mission Status'),
      expect.stringContaining('Spec Kit CLI'),
    ]);
  });

  it('a row shows its role, version, a labelled status, its source, its location and its viewing impact', async () => {
    const el = await mountScreen();
    const git = rowOf(el, 'git');
    expect(pill(git)).toBe('Available');
    expect(git.querySelector('ocelle-status-indicator')?.getAttribute('label')).toBe('Available');
    const shown = facts(git);
    expect(Object.keys(shown)).toEqual(expect.arrayContaining(['Role', 'Version', 'Source', 'Location', 'Viewing']));
    expect(shown['Version']).toBe('2.47.1');
    expect(shown['Source']).toBe('Automatic (search path)');
    expect(shown['Location']).toBe('/usr/bin/git');
    expect(shown['Viewing']).toBe('Viewing not affected.');
  });

  it('a row with no version and no location shows neither', async () => {
    const el = await mountScreen({ inventory: DEGRADED_INVENTORY });
    const shown = facts(rowOf(el, 'mission-status'));
    expect(shown).not.toHaveProperty('Version');
    expect(shown).not.toHaveProperty('Location');
  });

  it('degraded: three distinct labels and impact texts for the missing service, the incompatible CLI and the missing optional CLI', async () => {
    const el = await mountScreen({ inventory: DEGRADED_INVENTORY });
    expect(pill(rowOf(el, 'mission-status'))).toBe('Unavailable (required)');
    expect(pill(rowOf(el, 'spec-kitty'))).toBe('Incompatible');
    expect(pill(rowOf(el, TOOL_IDS[3]))).toBe('Unavailable (optional)');
    expect(facts(rowOf(el, 'mission-status'))['Viewing']).toBe('Viewing is blocked: a required tool is unavailable.');
    expect(facts(rowOf(el, 'spec-kitty'))['Viewing']).toBe('Viewing is blocked: this version is not compatible.');
    expect(facts(rowOf(el, TOOL_IDS[3]))['Viewing']).toBe('Viewing works with less information: an optional tool is unavailable. Missions are read from files only.');
  });

  it('the files-only sentence appears on the missing Spec Kit CLI row only (FR-016)', async () => {
    const el = await mountScreen({ inventory: DEGRADED_INVENTORY });
    const withSentence = rows(el).filter((row) => text(row).includes('Missions are read from files only.'));
    expect(withSentence.map((row) => row.dataset['tool'])).toEqual([TOOL_IDS[3]]);
  });

  it('partial scan: only the inventory’s three rows, no placeholder for the missing tool', async () => {
    const el = await mountScreen({ inventory: PARTIAL_INVENTORY });
    expect(rows(el).map((row) => row.dataset['tool'])).toEqual(PARTIAL_INVENTORY.tools.map((row) => row.tool));
    expect(text(root(el))).not.toContain('Mission Status');
  });

  it('status is text as well as colour: every row’s pill has text and its indicator a label', async () => {
    const el = await mountScreen({ inventory: DEGRADED_INVENTORY });
    expect(rows(el)).toHaveLength(DEGRADED_INVENTORY.tools.length);
    for (const row of rows(el)) {
      expect(pill(row), row.dataset['tool']).not.toBe('');
      expect(row.querySelector('ocelle-status-indicator')?.getAttribute('label'), row.dataset['tool']).toBe(pill(row));
    }
  });
});

describe('totals and scan (FR-014, FR-015)', () => {
  const metrics = (el: HTMLElement): { label: string | null; value: string | null }[] =>
    [...root(el).querySelectorAll('ocelle-metric')].map((metric) => ({ label: metric.getAttribute('label'), value: metric.getAttribute('display-value') }));

  it.each([
    ['healthy', HEALTHY_INVENTORY],
    ['degraded', DEGRADED_INVENTORY],
    ['partial', PARTIAL_INVENTORY],
  ] as const)('%s: the totals are 030’s inventoryTotals and add up to the rows shown', async (_name, inventory: ToolInventory) => {
    const el = await mountScreen({ inventory });
    const totals = inventoryTotals(inventory);
    expect(metrics(el)).toEqual([
      { label: 'available', value: String(totals.available) },
      { label: 'need attention', value: String(totals.attention) },
      { label: 'not tested', value: String(totals.untested) },
    ]);
    expect(metrics(el).reduce((sum, metric) => sum + Number(metric.value), 0)).toBe(rows(el).length);
  });

  it('the scan-state label and the last completed scan head the rows', async () => {
    const el = await mountScreen();
    expect(text(root(el).querySelector('[data-scan]') ?? root(el))).toBe('Scan complete');
    expect(text(root(el).querySelector('[data-last-scan]') ?? root(el))).toBe('Last completed scan: 2026-12-30T09:00:00Z.');
  });
});

describe('paths and links by capability (FR-014, FR-016)', () => {
  it('without tools.edit-path no location is shown, even when an observation carries one', async () => {
    const el = await mountScreen({ capabilities: DASHBOARD_CAPABILITIES });
    expect(rows(el)).toHaveLength(4);
    expect(HEALTHY_INVENTORY.tools.every((row) => row.location !== undefined)).toBe(true);
    for (const row of rows(el)) expect(facts(row), row.dataset['tool']).not.toHaveProperty('Location');
  });

  it('the dashboard inventory: rows, statuses and impact, and no location', async () => {
    const el = await mountScreen({ inventory: DASHBOARD_INVENTORY, capabilities: DASHBOARD_CAPABILITIES });
    expect(rows(el)).toHaveLength(4);
    for (const row of rows(el)) expect(facts(row)).toHaveProperty('Viewing');
  });

  it('a Diagnostics link renders only when the row lists open-diagnostics and Diagnostics is offered', async () => {
    const off = await mountScreen({ inventory: DEGRADED_INVENTORY });
    expect(root(off).querySelectorAll('ocelle-link')).toHaveLength(0);
    const on = await mountScreen({ inventory: DEGRADED_INVENTORY, diagnosticsLink: true });
    expect(root(on).querySelectorAll('ocelle-link').length).toBe(DEGRADED_INVENTORY.tools.length);
  });

  it('no row renders a setup guidance link, even when its actions list it (FR-016)', async () => {
    const el = await mountScreen({ inventory: DEGRADED_INVENTORY, diagnosticsLink: true, expandTool: 'mission-status', expandSeq: 1 });
    expect((rowOf(el, 'mission-status') as HTMLElement & { open?: boolean }).open).toBe(true);
    expect(rowOf(el, 'mission-status').querySelectorAll('ocelle-link')).toHaveLength(1);
    expect(text(root(el)).toLowerCase()).not.toContain('setup');
    expect(text(root(el)).toLowerCase()).not.toContain('guidance');
  });
});
