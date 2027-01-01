// Supplementary browser test (029 T023; not red evidence): the top-bar Settings action mounted alone with a fake
// controller (research R6, R9; FR-008, FR-031a, FR-034; US1 AS6). It is an `ocelle-button` toggle named "Settings",
// exposed as pressed while Settings is open, mounted only when a section is offered, activated by Enter and Space; its
// focused control shows an outline with the Ocelle tokens loaded (test/setup/browser.ts), light and dark. The test
// imports no `@ocelle/elements`: the component registers the element it renders.
import { flushSync, mount, unmount, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import SettingsAction from '../../src/ui/SettingsAction.svelte';

interface Mounted {
  readonly target: HTMLElement;
  readonly calls: string[];
}

const live: { instance: ReturnType<typeof mount>; target: HTMLElement }[] = [];

afterEach(async () => {
  for (const { instance, target } of live.splice(0)) {
    await unmount(instance);
    target.remove();
  }
  document.documentElement.removeAttribute('data-theme');
});

/** Mounts the action with a fake controller that records each command it receives. */
async function mountAction(actionMounted: boolean, actionPressed: boolean): Promise<Mounted> {
  const target = document.createElement('div');
  document.body.append(target);
  const calls: string[] = [];
  const props: ComponentProps<typeof SettingsAction> = {
    settings: { actionMounted, actionPressed },
    controller: { toggleSettings: () => void calls.push('toggleSettings') },
  };
  const instance = mount(SettingsAction, { target, props });
  live.push({ instance, target });
  flushSync();
  const button = target.querySelector('ocelle-button') as (HTMLElement & { updateComplete?: Promise<unknown> }) | null;
  await button?.updateComplete;
  return { target, calls };
}

/** The inner control the element moves its ARIA onto. */
function control(target: HTMLElement): HTMLElement {
  const host = target.querySelector('ocelle-button');
  const inner = host?.shadowRoot?.querySelector<HTMLElement>('.control');
  if (inner === null || inner === undefined) throw new Error('the action renders no ocelle-button with an inner control');
  return inner;
}

describe('registration (research R6)', () => {
  it('importing the component defines ocelle-button', () => {
    expect(customElements.get('ocelle-button')).toBeDefined();
  });
});

describe('the toggle (FR-031a)', () => {
  it('not pressed outside Settings: one ocelle-button named "Settings" in the top-bar actions slot', async () => {
    const { target } = await mountAction(true, false);
    const buttons = target.querySelectorAll('ocelle-button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.getAttribute('slot')).toBe('top-bar-actions');
    await expect.element(page.elementLocator(target).getByRole('button', { name: 'Settings', pressed: false })).toBeInTheDocument();
    expect(control(target).getAttribute('aria-pressed')).toBe('false');
  });

  it('pressed in Settings, with the same name', async () => {
    const { target } = await mountAction(true, true);
    await expect.element(page.elementLocator(target).getByRole('button', { name: 'Settings', pressed: true })).toBeInTheDocument();
    expect(control(target).getAttribute('aria-pressed')).toBe('true');
  });

  it('mounted only when a section is offered (FR-008)', async () => {
    const offered = await mountAction(true, false);
    const none = await mountAction(false, false);
    expect(offered.target.querySelectorAll('ocelle-button')).toHaveLength(1);
    expect(none.target.querySelector('ocelle-button')).toBeNull();
  });
});

describe('keyboard (FR-031: a button activates with Enter and with Space)', () => {
  it('Tab reaches the action, Enter activates it once', async () => {
    const { target, calls } = await mountAction(true, false);
    await userEvent.tab();
    expect(target.querySelector('ocelle-button')?.matches(':focus-within')).toBe(true);
    await userEvent.keyboard('{Enter}');
    expect(calls).toEqual(['toggleSettings']);
  });

  it('Space activates it once', async () => {
    const { target, calls } = await mountAction(true, true);
    await userEvent.tab();
    expect(target.querySelector('ocelle-button')?.matches(':focus-within')).toBe(true);
    await userEvent.keyboard(' ');
    expect(calls).toEqual(['toggleSettings']);
  });

  it('a pointer click activates it once', async () => {
    const { target, calls } = await mountAction(true, false);
    await userEvent.click(page.elementLocator(target).getByRole('button', { name: 'Settings' }));
    expect(calls).toEqual(['toggleSettings']);
  });
});

describe('visible focus with the Ocelle tokens (constitution IV)', () => {
  for (const theme of ['light', 'dark'] as const) {
    it(`the focused control shows an outline (${theme})`, async () => {
      document.documentElement.setAttribute('data-theme', theme);
      const { target } = await mountAction(true, false);
      await userEvent.tab();
      const style = getComputedStyle(control(target));
      expect(style.outlineStyle).not.toBe('none');
      expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThan(0);
    });
  }
});
