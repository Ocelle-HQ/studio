// Supplementary browser test (029 T046; not red evidence): editing a row of the External tools screen (FR-017, FR-018,
// FR-023, FR-037, FR-041; data-model "Element-internal row state"). Mode seeding on first expansion, typing without
// blur, a draft with a space and a non-ASCII character shown and sent unchanged, the tested state, browse, applied and
// reset reactions and their focus, one expanded row, the route's tool. The element and its fixtures are imported by
// relative specifiers; no `@ocelle/elements`, no `lit` (research R9).
import type { ToolId } from '@moes-media/mission-ui/src/contract/settings/index';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
  DESKTOP_CAPABILITIES,
  EMPTY_ROW,
  EMPTY_ROWS,
  GIT_BROWSED_ROWS,
  GIT_SAVED,
  HEALTHY_INVENTORY,
  NONE_SAVED,
} from '../../../mission-ui/src/elements/studio-external-tools-screen/fixtures';
import { StudioExternalToolsScreen } from '../../../mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen';
import type { ExternalToolsView, RowState } from '../../../mission-ui/src/logic/external-tools-types';

const TYPED = '/opt/Tool Kit/bïn/git';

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
const received: CustomEvent[] = [];
const record = (event: Event): void => void received.push(event as CustomEvent);
document.addEventListener('studio-tool-test', record);
document.addEventListener('studio-settings-patch', record);
afterEach(() => {
  for (const el of live.splice(0)) el.remove();
  received.splice(0);
});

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

const settle = async (el: StudioExternalToolsScreen): Promise<void> => {
  await el.updateComplete;
  await new Promise((resolve) => setTimeout(resolve, 0));
  await el.updateComplete;
};

async function mountScreen(view: Partial<ExternalToolsView> = {}): Promise<StudioExternalToolsScreen> {
  const el = document.createElement('studio-external-tools-screen') as StudioExternalToolsScreen;
  apply(el, { ...READY, ...view });
  document.body.append(el);
  live.push(el);
  await settle(el);
  return el;
}

const root = (el: HTMLElement): ShadowRoot => {
  if (el.shadowRoot === null) throw new Error('the screen has no shadow root');
  return el.shadowRoot;
};
const rowOf = (el: HTMLElement, tool: ToolId): HTMLElement & { open?: boolean } => {
  const found = root(el).querySelector<HTMLElement>(`ocelle-disclosure[data-tool="${tool}"]`);
  if (found === null) throw new Error(`no row for ${tool}`);
  return found;
};
const controlOf = (el: HTMLElement, tool: ToolId, name: string): HTMLElement | null => rowOf(el, tool).querySelector<HTMLElement>(`[data-control="${name}"]`);
const must = <T,>(value: T | null | undefined, what: string): T => {
  if (value === null || value === undefined) throw new Error(`${what} is not rendered`);
  return value;
};
/** The native input of the row's draft field. */
const draftInput = (el: HTMLElement, tool: ToolId): HTMLInputElement => must(controlOf(el, tool, 'draft')?.shadowRoot?.querySelector('input'), 'the draft field');
/** The inner control of an ocelle-button. */
const inner = (host: HTMLElement | null): HTMLButtonElement => must(host?.shadowRoot?.querySelector<HTMLButtonElement>('.control'), 'the button');
const modeOf = (el: HTMLElement, tool: ToolId): string | undefined => (controlOf(el, tool, 'mode') as (HTMLElement & { value?: string }) | null)?.value;

/** Expands a row the way a user does (a click on its summary) and waits for the toggle. */
async function expand(el: StudioExternalToolsScreen, tool: ToolId): Promise<void> {
  rowOf(el, tool).click();
  await vi.waitFor(() => expect(controlOf(el, tool, 'mode')).not.toBeNull());
  await settle(el);
}

describe('mode seeding on first expansion (FR-018)', () => {
  it('a saved custom location: Custom with an empty draft field', async () => {
    const el = await mountScreen({ saved: GIT_SAVED });
    await expand(el, 'git');
    expect(modeOf(el, 'git')).toBe('custom');
    expect(draftInput(el, 'git').value).toBe('');
  });

  it('none saved, or unknown: Automatic, no draft field', async () => {
    for (const saved of [NONE_SAVED, 'unknown'] as const) {
      const el = await mountScreen({ saved });
      await expand(el, 'git');
      expect(modeOf(el, 'git')).toBe('automatic');
      expect(controlOf(el, 'git', 'draft')).toBeNull();
    }
  });
});

describe('the draft (FR-018, FR-021, FR-037)', () => {
  it('typing without blur: Test becomes available and sends the draft as typed, space and non-ASCII included', async () => {
    const el = await mountScreen({ saved: GIT_SAVED });
    await expand(el, 'git');
    expect(inner(controlOf(el, 'git', 'test')).disabled).toBe(true);
    await userEvent.type(draftInput(el, 'git'), TYPED);
    await settle(el);
    expect(draftInput(el, 'git').value).toBe(TYPED);
    expect(inner(controlOf(el, 'git', 'test')).disabled).toBe(false);
    inner(controlOf(el, 'git', 'test')).click();
    expect(received.map((event) => [event.type, event.detail])).toEqual([['studio-tool-test', { schemaVersion: 1, tool: 'git', candidate: { kind: 'custom', location: TYPED } }]]);
  });

  it('the tested state: an available answer for the draft makes Apply submittable; any edit makes it unavailable again', async () => {
    const el = await mountScreen({ saved: GIT_SAVED });
    await expand(el, 'git');
    await userEvent.type(draftInput(el, 'git'), '/opt/a');
    await settle(el);
    inner(controlOf(el, 'git', 'test')).click();
    expect(inner(controlOf(el, 'git', 'apply')).disabled).toBe(true);
    const observation = { ...must(HEALTHY_INVENTORY.tools[0], 'the Git row'), source: { kind: 'custom' as const }, location: '/opt/a' };
    const tested: RowState = { ...EMPTY_ROW, test: { candidate: { kind: 'custom', location: '/opt/a' }, outcome: { ok: true, observation } } };
    el.rows = { ...EMPTY_ROWS, git: tested };
    await settle(el);
    expect(inner(controlOf(el, 'git', 'apply')).disabled).toBe(false);
    inner(controlOf(el, 'git', 'apply')).click();
    expect(received.at(-1)?.detail).toEqual({ schemaVersion: 1, scope: 'device', set: { 'tools.git.customLocation': '/opt/a' } });
    await userEvent.type(draftInput(el, 'git'), 'x');
    await userEvent.keyboard('{Backspace}');
    await settle(el);
    expect(draftInput(el, 'git').value).toBe('/opt/a');
    expect(inner(controlOf(el, 'git', 'apply')).disabled).toBe(true);
  });

  it('the scope statement shows before Apply in Custom mode only', async () => {
    const el = await mountScreen({ saved: GIT_SAVED });
    await expand(el, 'git');
    expect(rowOf(el, 'git').querySelector('[data-scope]')?.textContent?.trim()).toBe('Applies to this device only.');
    const scope = must(rowOf(el, 'git').querySelector('[data-scope]'), 'the scope statement');
    const applyControl = must(controlOf(el, 'git', 'apply'), 'Apply');
    expect(scope.compareDocumentPosition(applyControl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    must(rowOf(el, 'git').querySelector<HTMLElement>('ocelle-segment[value="automatic"]'), 'the Automatic segment').click();
    await vi.waitFor(() => expect(modeOf(el, 'git')).toBe('automatic'));
    await settle(el);
    expect(rowOf(el, 'git').querySelector('[data-scope]')).toBeNull();
    expect(controlOf(el, 'git', 'apply')).toBeNull();
  });
});

describe('reactions to the row state (FR-023; data-model rules)', () => {
  it('a data-seeded browse answer becomes the draft, untested (SET-S-09)', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, rows: GIT_BROWSED_ROWS, expandTool: 'git', expandSeq: 1 });
    expect(draftInput(el, 'git').value).toBe('/opt/homebrew/bin/git');
    expect(inner(controlOf(el, 'git', 'apply')).disabled).toBe(true);
  });

  it('a browse answer after the draft was edited is ignored', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1 });
    inner(controlOf(el, 'git', 'browse')).click();
    await userEvent.type(draftInput(el, 'git'), '/opt/mine');
    el.rows = { ...EMPTY_ROWS, git: { ...EMPTY_ROW, browsed: { seq: 1, location: '/opt/other' } } };
    await settle(el);
    expect(draftInput(el, 'git').value).toBe('/opt/mine');
  });

  it('a successful apply clears the draft, stays in Custom and moves focus to the draft field', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1 });
    await userEvent.type(draftInput(el, 'git'), '/opt/a');
    el.rows = { ...EMPTY_ROWS, git: { ...EMPTY_ROW, applied: 1 } };
    await settle(el);
    expect(modeOf(el, 'git')).toBe('custom');
    expect(draftInput(el, 'git').value).toBe('');
    expect(root(el).activeElement).toBe(controlOf(el, 'git', 'draft'));
  });

  it('a successful reset sets Automatic, discards the draft and moves focus to the mode choice', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1 });
    await userEvent.type(draftInput(el, 'git'), '/opt/a');
    el.rows = { ...EMPTY_ROWS, git: { ...EMPTY_ROW, resetToAutomatic: 1 } };
    await settle(el);
    expect(modeOf(el, 'git')).toBe('automatic');
    expect(controlOf(el, 'git', 'draft')).toBeNull();
    expect(must(controlOf(el, 'git', 'mode'), 'the mode choice').contains(root(el).activeElement)).toBe(true);
  });
});

describe('expanded rows (FR-017, FR-041)', () => {
  it('at most one row is expanded: expanding another closes the first', async () => {
    const el = await mountScreen();
    await expand(el, 'git');
    await expand(el, 'specify');
    await vi.waitFor(() => expect(rowOf(el, 'git').open).toBe(false));
    expect(rowOf(el, 'specify').open).toBe(true);
  });

  it('the route’s tool expands its row; a later inventory does not change the expanded row', async () => {
    const el = await mountScreen({ expandTool: 'spec-kitty', expandSeq: 1 });
    expect(rowOf(el, 'spec-kitty').open).toBe(true);
    await expand(el, 'git');
    el.inventory = { ...HEALTHY_INVENTORY, lastCompletedScanAt: '2026-12-31T00:00:00Z' };
    await settle(el);
    expect(rowOf(el, 'git').open).toBe(true);
    expect(rowOf(el, 'spec-kitty').open).toBe(false);
  });

  it('a new expandSeq re-applies the route’s tool; no tool collapses every row', async () => {
    const el = await mountScreen({ expandTool: 'git', expandSeq: 1 });
    el.expandTool = 'specify';
    el.expandSeq = 2;
    await settle(el);
    await vi.waitFor(() => expect(rowOf(el, 'specify').open).toBe(true));
    expect(rowOf(el, 'git').open).toBe(false);
    el.expandTool = null;
    el.expandSeq = 3;
    await settle(el);
    await vi.waitFor(() => expect(rowOf(el, 'specify').open).toBe(false));
  });
});
