// Supplementary browser test (029 T023; not red evidence): the settings sidebar mounted alone with a fake controller
// (research R6, R9; FR-009, FR-010, FR-031b, FR-034; US1 AS6, US6). One `<nav aria-label="Settings">` landmark in the
// `sidebar-section` slot, two lists labelled by level-2 headings, `ocelle-nav-item` links whose `href` starts with `#/`,
// the current one exposed and marked by an inline-start border, a final back link; Enter on an item navigates to the
// canonical destination through the controller, Enter on the back link closes Settings; the focused link shows an
// outline with the Ocelle tokens loaded, light and dark. The test imports no `@ocelle/elements`: the component
// registers the element it renders.
import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { SectionOffer } from '../../src/controller/settings-port';
import type { Destination, SettingsSection } from '../../src/core/routes';
import type { SettingsSidebarInput } from '../../src/ui/settings-navigation';
import SettingsSidebar from '../../src/ui/SettingsSidebar.svelte';

const ALL: SectionOffer = ['general', 'appearance', 'tools', 'diagnostics', 'project', 'dashboard-layout'];
const PROJECT_NAME = 'Example project';

interface Mounted {
  readonly target: HTMLElement;
  readonly calls: unknown[][];
}

const live: { instance: ReturnType<typeof mount>; target: HTMLElement }[] = [];

afterEach(async () => {
  for (const { instance, target } of live.splice(0)) {
    await unmount(instance);
    target.remove();
  }
  document.documentElement.removeAttribute('data-theme');
});

function snapshotOf(options: { section?: SettingsSection; offer?: SectionOffer | null; closeLabel?: 'missions' | 'projects'; closeRoute?: string }): SettingsSidebarInput {
  return {
    destination: { screen: 'settings', section: options.section ?? 'appearance' } as Destination,
    settings: {
      offer: options.offer === undefined ? ALL : options.offer,
      closeLabel: options.closeLabel ?? 'missions',
      closeRoute: options.closeRoute ?? '/missions',
      projectName: PROJECT_NAME,
    },
  };
}

/** Mounts the sidebar with a fake controller that records each command and its argument. */
async function mountSidebar(options: Parameters<typeof snapshotOf>[0] = {}): Promise<Mounted> {
  const target = document.createElement('div');
  document.body.append(target);
  const calls: unknown[][] = [];
  const props: ComponentProps<typeof SettingsSidebar> = {
    snapshot: snapshotOf(options),
    controller: {
      navigate: (destination: Destination) => void calls.push(['navigate', destination]),
      closeSettings: () => void calls.push(['closeSettings']),
    },
  };
  const instance = mount(SettingsSidebar, { target, props });
  live.push({ instance, target });
  flushSync();
  for (const item of target.querySelectorAll('ocelle-nav-item')) await (item as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete;
  return { target, calls };
}

type NavItem = HTMLElement & { href?: string; label?: string; current?: string };

const items = (target: HTMLElement): NavItem[] => [...target.querySelectorAll<NavItem>('ocelle-nav-item')];
const link = (item: Element): HTMLAnchorElement => {
  const anchor = item.shadowRoot?.querySelector<HTMLAnchorElement>('a[part="link"]');
  if (anchor === null || anchor === undefined) throw new Error('the nav item renders no link');
  return anchor;
};

describe('registration (research R6)', () => {
  it('importing the component defines ocelle-nav-item', () => {
    expect(customElements.get('ocelle-nav-item')).toBeDefined();
  });
});

describe('landmark and groups (FR-009)', () => {
  it('one navigation landmark named "Settings", slotted into sidebar-section', async () => {
    const { target } = await mountSidebar();
    const navs = target.querySelectorAll('nav');
    expect(navs).toHaveLength(1);
    expect(navs[0]?.getAttribute('aria-label')).toBe('Settings');
    expect(navs[0]?.getAttribute('slot')).toBe('sidebar-section');
    await expect.element(page.elementLocator(target).getByRole('navigation', { name: 'Settings' })).toBeInTheDocument();
  });

  it('two lists, each labelled by its level-2 heading: Application and the project', async () => {
    const { target } = await mountSidebar();
    const scope = page.elementLocator(target);
    await expect.element(scope.getByRole('heading', { level: 2, name: 'Application' })).toBeInTheDocument();
    await expect.element(scope.getByRole('heading', { level: 2, name: PROJECT_NAME })).toBeInTheDocument();
    await expect.element(scope.getByRole('list', { name: 'Application' })).toBeInTheDocument();
    await expect.element(scope.getByRole('list', { name: PROJECT_NAME })).toBeInTheDocument();
    const lists = [...target.querySelectorAll('ul')];
    expect(lists.map((list) => document.getElementById(list.getAttribute('aria-labelledby') ?? '')?.tagName)).toEqual(['H2', 'H2']);
    expect(lists.map((list) => list.querySelectorAll('ocelle-nav-item').length)).toEqual([4, 2]);
  });

  it('the live offer shows one list with External tools only', async () => {
    const { target } = await mountSidebar({ offer: ['tools'], section: 'tools' });
    expect(target.querySelectorAll('ul')).toHaveLength(1);
    expect(items(target).map((item) => item.label)).toEqual(['External tools', 'Back to missions']);
  });

  it('while the offer is pending: no list, the back link only', async () => {
    const { target } = await mountSidebar({ offer: null });
    expect(target.querySelectorAll('ul')).toHaveLength(0);
    expect(items(target).map((item) => item.label)).toEqual(['Back to missions']);
  });
});

describe('items, names and links (FR-010, FR-031b, research R6)', () => {
  it('every item has its name and an href in the # route space; the back link comes last', async () => {
    const { target } = await mountSidebar({ closeRoute: '/drift' });
    const all = items(target);
    expect(all.map((item) => item.label)).toEqual([
      'General',
      'Appearance',
      'External tools',
      'Diagnostics',
      'Project settings',
      'Dashboard layout',
      'Back to missions',
    ]);
    for (const item of all) expect(item.href?.startsWith('#/'), item.label).toBe(true);
    expect(all.at(-1)?.href).toBe('#/drift');
    const scope = page.elementLocator(target);
    for (const name of ['General', 'External tools', 'Back to missions']) await expect.element(scope.getByRole('link', { name })).toBeInTheDocument();
  });

  it('"Back to projects" when closing goes to the picker', async () => {
    const { target } = await mountSidebar({ closeLabel: 'projects', closeRoute: '/projects' });
    const back = items(target).at(-1);
    expect(back?.label).toBe('Back to projects');
    expect(back?.href).toBe('#/projects');
  });

  it('only the current item is exposed as current', async () => {
    const { target } = await mountSidebar({ section: 'tools' });
    const current = items(target).filter((item) => link(item).getAttribute('aria-current') === 'page');
    expect(current.map((item) => item.label)).toEqual(['External tools']);
    expect(items(target).filter((item) => item.current === 'page').map((item) => item.label)).toEqual(['External tools']);
  });
});

describe('keyboard (FR-031: links activate with Enter)', () => {
  it('Enter on a section item navigates to its canonical destination and leaves the page URL alone', async () => {
    const { target, calls } = await mountSidebar();
    const before = location.href;
    const tools = items(target).find((item) => item.label === 'External tools');
    expect(tools).toBeDefined();
    link(tools as NavItem).focus();
    await userEvent.keyboard('{Enter}');
    expect(calls).toEqual([['navigate', { screen: 'settings', section: 'tools' }]]);
    expect(location.href).toBe(before);
  });

  it('Enter on the back link closes Settings and does not navigate to a section', async () => {
    const { target, calls } = await mountSidebar();
    const before = location.href;
    link(items(target).at(-1) as NavItem).focus();
    await userEvent.keyboard('{Enter}');
    expect(calls).toEqual([['closeSettings']]);
    expect(location.href).toBe(before);
  });

  it('Tab moves through every item in order', async () => {
    const { target } = await mountSidebar();
    const seen: string[] = [];
    for (let step = 0; step < 7; step += 1) {
      await userEvent.tab();
      const focused = items(target).find((item) => item.matches(':focus-within'));
      seen.push(focused?.label ?? '(none)');
    }
    expect(seen).toEqual(['General', 'Appearance', 'External tools', 'Diagnostics', 'Project settings', 'Dashboard layout', 'Back to missions']);
  });
});

describe('visible marker and focus with the Ocelle tokens (FR-010, SC-007 marker part)', () => {
  for (const theme of ['light', 'dark'] as const) {
    it(`the current item has a visible inline-start border, the others none (${theme})`, async () => {
      document.documentElement.setAttribute('data-theme', theme);
      const { target } = await mountSidebar({ section: 'appearance' });
      const current = items(target).find((item) => item.label === 'Appearance') as NavItem;
      const other = items(target).find((item) => item.label === 'General') as NavItem;
      const marked = getComputedStyle(link(current));
      expect(marked.borderInlineStartStyle).toBe('solid');
      expect(Number.parseFloat(marked.borderInlineStartWidth)).toBeGreaterThan(0);
      expect(marked.borderInlineStartColor).not.toBe('rgba(0, 0, 0, 0)');
      expect(getComputedStyle(link(other)).borderInlineStartColor).toBe('rgba(0, 0, 0, 0)');
    });

    it(`a focused link shows an outline (${theme})`, async () => {
      document.documentElement.setAttribute('data-theme', theme);
      const { target } = await mountSidebar();
      await userEvent.tab();
      const focused = items(target).find((item) => item.matches(':focus-within'));
      expect(focused).toBeDefined();
      const style = getComputedStyle(link(focused as NavItem));
      expect(style.outlineStyle).not.toBe('none');
      expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThan(0);
    });
  }
});
