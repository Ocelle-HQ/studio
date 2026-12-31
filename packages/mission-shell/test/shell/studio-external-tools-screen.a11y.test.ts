// Supplementary browser test (029 T046; not red evidence): accessibility of the External tools screen (FR-018, FR-022,
// FR-028; US5 AS1; SC-004 element part; research R7 "Busy and disabled", "Announcements"). Accessible names, busy and
// unavailable controls, one polite live region speaking each announcement once in seq order (two identical results
// spoken twice), notices without `announce`, a keyboard tab-through of the dashboard presentation with 0 focusable
// mutating or probing controls (with the desktop presentation as the positive control), and the focus outline in light
// and dark. The element and its fixtures are imported by relative specifiers; no `@ocelle/elements`, no `lit`.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
  DASHBOARD_CAPABILITIES,
  DASHBOARD_INVENTORY,
  EMPTY_ROW,
  EMPTY_ROWS,
  GIT_SAVED,
  HEALTHY_INVENTORY,
} from '../../../mission-ui/src/elements/studio-external-tools-screen/fixtures';
import { StudioExternalToolsScreen } from '../../../mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen';
import type { Announcement, ExternalToolsView } from '../../../mission-ui/src/logic/external-tools-types';
import { controlOf, must, root, screenMounter, settle } from './studio-external-tools-screen.fixture';

const MUTATING = ['test', 'browse', 'apply', 'reset', 'rescan', 'mode', 'draft'];

const live: Element[] = [];
afterEach(() => {
  for (const el of live.splice(0)) el.remove();
  document.documentElement.removeAttribute('data-theme');
});

const mountScreen = screenMounter(live, settle);

const inner = (host: HTMLElement): HTMLElement => must(host.shadowRoot?.querySelector<HTMLElement>('.control'), 'the inner control');
const nameOf = (control: HTMLElement): string => (control.getAttribute('aria-label') ?? control.textContent ?? '').replace(/\s+/g, ' ').trim();
/**
 * An ocelle-button's accessible name: with no `aria-label` or `label`, its inner control is named by its content, the
 * host's slotted text (ocelle-button's naming order).
 */
function buttonName(host: HTMLElement): string {
  const control = inner(host);
  expect(control.getAttribute('aria-label')).toBeNull();
  expect(control.querySelector('slot:not([name])')).not.toBeNull();
  return nameOf(host);
}

/** The deepest focused element, through shadow roots. */
function deepActive(): Element | null {
  let active: Element | null = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

/** The screen's own element (a direct node of its shadow root tree) that holds `node`. */
function screenHost(el: HTMLElement, node: Element | null): Element | null {
  let current: Node | null = node;
  while (current !== null) {
    const rootNode = current.getRootNode();
    if (rootNode === root(el)) return current as Element;
    current = rootNode instanceof ShadowRoot ? rootNode.host : null;
  }
  return null;
}

describe('names and states (FR-018, FR-028)', () => {
  it('each control has its accessible name', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1, diagnosticsLink: true });
    expect(buttonName(controlOf(el, 'git', 'test'))).toBe('Test connection');
    expect(buttonName(controlOf(el, 'git', 'browse'))).toBe('Browse');
    expect(buttonName(controlOf(el, 'git', 'apply'))).toBe('Apply');
    expect(buttonName(controlOf(el, 'git', 'reset'))).toBe('Reset to automatic');
    expect(buttonName(must(root(el).querySelector<HTMLElement>('[data-control="rescan"]'), 'Rescan'))).toBe('Rescan');
    expect(controlOf(el, 'git', 'draft').getAttribute('label')).toBe('Custom location');
    expect(controlOf(el, 'git', 'mode').getAttribute('label')).toBe('Path for Git');
    expect(nameOf(controlOf(el, 'git', 'diagnostics'))).toBe('Diagnostics for Git');
  });

  it('the untested Apply is exposed as unavailable; a busy control reports aria-busy and stays focusable', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1, patchPending: true });
    expect((inner(controlOf(el, 'git', 'test')) as HTMLButtonElement).disabled).toBe(true);
    const reset = inner(controlOf(el, 'git', 'reset'));
    expect(reset.getAttribute('aria-busy')).toBe('true');
    expect(reset.getAttribute('aria-disabled')).toBe('true');
    reset.focus();
    expect(deepActive()).toBe(reset);
  });

  it('failures are not set as the draft field’s error, and notices do not announce', async () => {
    const el = await mountScreen({
      saved: GIT_SAVED,
      expandTool: 'git',
      expandSeq: 1,
      notice: { kind: 'rescan', code: 'host-failed' },
      rows: { ...EMPTY_ROWS, git: { ...EMPTY_ROW, failure: { kind: 'apply', code: 'invalid-value' } } },
    });
    expect((controlOf(el, 'git', 'draft') as HTMLElement & { error?: string }).error ?? '').toBe('');
    const notices = [...root(el).querySelectorAll('ocelle-notice')];
    expect(notices.length).toBeGreaterThan(0);
    for (const notice of notices) expect(notice.hasAttribute('announce')).toBe(false);
  });
});

describe('the live region (FR-022)', () => {
  /** Mounts the screen and records each non-empty text its live region shows. */
  async function speaking(view: Partial<ExternalToolsView> = {}): Promise<{ el: StudioExternalToolsScreen; spoken: string[] }> {
    const el = await mountScreen(view);
    const regions = [...root(el).querySelectorAll('[aria-live]')];
    expect(regions).toHaveLength(1);
    const region = must(regions[0], 'the live region');
    expect(region.getAttribute('aria-live')).toBe('polite');
    const spoken: string[] = [];
    new MutationObserver(() => {
      const now = (region.textContent ?? '').trim();
      if (now !== '') spoken.push(now);
    }).observe(region, { childList: true, characterData: true, subtree: true });
    return { el, spoken };
  }
  const a = (seq: number, key: Announcement['key'], extra: Partial<Announcement> = {}): Announcement => ({ seq, key, ...extra });

  it('each new announcement is spoken once, in seq order', async () => {
    const { el, spoken } = await speaking();
    el.announcements = [a(1, 'apply-done', { tool: 'git' }), a(2, 'rescan-failed', { code: 'host-failed' })];
    await vi.waitFor(() => expect(spoken).toHaveLength(2));
    expect(spoken).toEqual(['Custom location applied.', 'Rescan failed: the host could not complete the request.']);
    el.announcements = [...el.announcements];
    await settle(el);
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(spoken).toHaveLength(2);
  });

  it('two identical results are spoken twice', async () => {
    const { el, spoken } = await speaking();
    el.announcements = [a(1, 'rescan-done')];
    await vi.waitFor(() => expect(spoken).toHaveLength(1));
    el.announcements = [a(1, 'rescan-done'), a(2, 'rescan-done')];
    await vi.waitFor(() => expect(spoken).toHaveLength(2));
    expect(spoken).toEqual(['Rescan complete.', 'Rescan complete.']);
  });

  it('the test status label comes from the announcement’s observation; a cancelled browse says nothing', async () => {
    const { el, spoken } = await speaking();
    const observation = { ...must(HEALTHY_INVENTORY.tools[0], 'the Git row'), availability: 'incompatible' as const };
    el.announcements = [a(5, 'browse-failed', { tool: 'git', code: 'cancelled' }), a(6, 'test-not-available', { tool: 'git', observation })];
    await vi.waitFor(() => expect(spoken).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(spoken).toEqual(['Test connection: Incompatible.']);
  });
});

describe('keyboard tab-through (US5 AS1; SC-004 element part)', () => {
  /** Tabs from a button before the screen to one after it; returns the screen's controls that took focus. */
  async function tabThrough(el: StudioExternalToolsScreen): Promise<Element[]> {
    const before = document.createElement('button');
    before.textContent = 'before';
    const after = document.createElement('button');
    after.textContent = 'after';
    el.before(before);
    el.after(after);
    live.push(before, after);
    before.focus();
    const visited: Element[] = [];
    for (let i = 0; i < 80 && deepActive() !== after; i += 1) {
      await userEvent.tab();
      const host = screenHost(el, deepActive());
      if (host !== null) visited.push(host);
    }
    expect(deepActive()).toBe(after);
    return visited;
  }
  const mutating = (visited: Element[]): Element[] => visited.filter((node) => MUTATING.includes(node.getAttribute('data-control') ?? '') || node.closest('[data-control="mode"]') !== null);

  it('desktop (positive control): the expanded row’s mutating and probing controls take focus', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1 });
    expect(mutating(await tabThrough(el)).length).toBeGreaterThan(0);
  });

  it.each(['git', 'mission-status'] as const)('dashboard, row %s expanded: 0 focusable mutating or probing controls', async (tool) => {
    const el = await mountScreen({ inventory: DASHBOARD_INVENTORY, capabilities: DASHBOARD_CAPABILITIES, saved: 'unknown', expandTool: tool, expandSeq: 1 });
    const visited = await tabThrough(el);
    expect(visited.length).toBeGreaterThan(0);
    expect(mutating(visited)).toEqual([]);
  });
});

describe('themes (research R7)', () => {
  it.each(['light', 'dark'] as const)('%s: a focused control shows a solid outline', async (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    const el = await mountScreen({ expandTool: 'git', expandSeq: 1 });
    const control = inner(controlOf(el, 'git', 'test'));
    control.focus();
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    await userEvent.tab();
    expect(deepActive()).toBe(control);
    const style = getComputedStyle(control);
    expect(style.outlineStyle).toBe('solid');
    expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThan(0);
  });
});
