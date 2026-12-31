// Supplementary browser test (029 T023; not red evidence): the DOM part of src/ui/focus-return.ts on plain DOM and in
// shadow roots (data-model "Focus return", research R5; US1 AS1, AS6, AS7; FR-005, FR-032). The view feeds it every
// snapshot synchronously; when a new return point appears it records the deep active element; after the arrival
// outside Settings it restores that element when the arrival is the return destination and the element can still take
// focus, else it calls the frame's `focusContent()`; a navigation inside Settings (a section switch) calls
// `focusContent()` too (R5, PLAN-A11Y-1-001; phase-2 ARCH-001) and keeps the record for the later close. The record is used
// once and dropped when the return point clears.
import { afterEach, describe, expect, it } from 'vitest';
import type { Destination } from '../../src/core/routes';
import { createFocusReturn, deepActiveElement, isFocusable, type FocusSnapshot } from '../../src/ui/focus-return';

const MISSIONS: Destination = { screen: 'missions' };
const DRIFT: Destination = { screen: 'drift' };
const TOOLS: Destination = { screen: 'settings', section: 'tools' } as Destination;
const APPEARANCE: Destination = { screen: 'settings', section: 'appearance' } as Destination;

const at = (destination: Destination, returnPoint: { destination: Destination; token: number } | null = null): FocusSnapshot => ({
  destination,
  settings: { returnPoint },
});

const fixtures: HTMLElement[] = [];
afterEach(() => {
  for (const node of fixtures.splice(0)) node.remove();
});

function attach<T extends HTMLElement>(node: T): T {
  document.body.append(node);
  fixtures.push(node);
  return node;
}

function button(text: string): HTMLElement {
  const element = document.createElement('div');
  element.setAttribute('role', 'button');
  element.tabIndex = 0;
  element.textContent = text;
  return element;
}

/** A host with an open shadow root holding one focusable control (and, nested, another host when `depth` > 1). */
function shadowHost(depth = 1): { host: HTMLElement; inner: HTMLElement } {
  const host = document.createElement('div');
  let root = host.attachShadow({ mode: 'open' });
  for (let level = 1; level < depth; level += 1) {
    const nested = document.createElement('div');
    root.append(nested);
    root = nested.attachShadow({ mode: 'open' });
  }
  const inner = button('inner');
  root.append(inner);
  return { host, inner };
}

function rig(): { focusReturn: ReturnType<typeof createFocusReturn>; contentCalls: () => number } {
  let calls = 0;
  const focusReturn = createFocusReturn({ focusContent: () => void (calls += 1) });
  return { focusReturn, contentCalls: () => calls };
}

describe('deepActiveElement', () => {
  it('is the focused element on plain DOM', () => {
    const target = attach(button('plain'));
    target.focus();
    expect(deepActiveElement()).toBe(target);
  });

  it('walks open shadow roots, two levels deep', () => {
    const { host, inner } = shadowHost(2);
    attach(host);
    inner.focus();
    expect(document.activeElement).toBe(host);
    expect(deepActiveElement()).toBe(inner);
  });
});

describe('isFocusable', () => {
  it('a connected, tabbable, enabled element can take focus', () => {
    expect(isFocusable(attach(button('ok')))).toBe(true);
  });

  it('an element that is hidden, inert or not focusable cannot', () => {
    const hidden = attach(button('hidden'));
    hidden.hidden = true;
    const inert = attach(document.createElement('div'));
    inert.inert = true;
    const inside = button('inside');
    inert.append(inside);
    const plain = attach(document.createElement('span'));
    expect([isFocusable(hidden), isFocusable(inside), isFocusable(plain)]).toEqual([false, false, false]);
  });
});

describe('record on entry, restore on the return (plain DOM)', () => {
  it('close back to the return destination focuses the element focused at entry', () => {
    const { focusReturn, contentCalls } = rig();
    const action = attach(button('Settings'));
    focusReturn.observe(at(MISSIONS));
    action.focus();
    focusReturn.observe(at(TOOLS, { destination: MISSIONS, token: 1 }));
    // Settings is shown: focus moves into it.
    attach(button('elsewhere')).focus();
    focusReturn.observe(at(MISSIONS));
    expect(focusReturn.restore()).toBe('recorded');
    expect(document.activeElement).toBe(action);
    expect(contentCalls()).toBe(0);
  });

  it('a removed element: focus goes to the content region', () => {
    const { focusReturn, contentCalls } = rig();
    const action = attach(button('Settings'));
    focusReturn.observe(at(MISSIONS));
    action.focus();
    focusReturn.observe(at(TOOLS, { destination: MISSIONS, token: 1 }));
    action.remove();
    focusReturn.observe(at(MISSIONS));
    expect(focusReturn.restore()).toBe('content');
    expect(contentCalls()).toBe(1);
  });

  it('an element that can no longer take focus: focus goes to the content region', () => {
    const { focusReturn, contentCalls } = rig();
    const action = attach(button('Settings'));
    focusReturn.observe(at(MISSIONS));
    action.focus();
    focusReturn.observe(at(TOOLS, { destination: MISSIONS, token: 1 }));
    action.hidden = true;
    focusReturn.observe(at(MISSIONS));
    expect(focusReturn.restore()).toBe('content');
    expect(contentCalls()).toBe(1);
  });

  it('arriving outside at another destination (a host route): the content region', () => {
    const { focusReturn, contentCalls } = rig();
    const action = attach(button('Settings'));
    focusReturn.observe(at(MISSIONS));
    action.focus();
    focusReturn.observe(at(TOOLS, { destination: MISSIONS, token: 1 }));
    focusReturn.observe(at(DRIFT));
    expect(focusReturn.restore()).toBe('content');
    expect(contentCalls()).toBe(1);
  });

  it('entered by a deep link (no return point): leaving goes to the content region', () => {
    const { focusReturn, contentCalls } = rig();
    focusReturn.observe(at(TOOLS));
    focusReturn.observe(at(MISSIONS));
    expect(focusReturn.restore()).toBe('content');
    expect(contentCalls()).toBe(1);
  });

  it('settings-internal navigation sends focus to the content region and keeps the record', () => {
    const { focusReturn, contentCalls } = rig();
    const action = attach(button('Settings'));
    const item = attach(button('Appearance'));
    focusReturn.observe(at(MISSIONS));
    action.focus();
    focusReturn.observe(at(TOOLS, { destination: MISSIONS, token: 1 }));
    item.focus();
    focusReturn.observe(at(APPEARANCE, { destination: MISSIONS, token: 1 }));
    expect(focusReturn.restore()).toBe('content');
    expect(contentCalls()).toBe(1);
    attach(button('content')).focus();
    focusReturn.observe(at(MISSIONS));
    expect(focusReturn.restore()).toBe('recorded');
    expect(document.activeElement).toBe(action);
    expect(contentCalls()).toBe(1);
  });

  it('the record is used once', () => {
    const { focusReturn, contentCalls } = rig();
    const action = attach(button('Settings'));
    focusReturn.observe(at(MISSIONS));
    action.focus();
    focusReturn.observe(at(TOOLS, { destination: MISSIONS, token: 1 }));
    focusReturn.observe(at(MISSIONS));
    expect(focusReturn.restore()).toBe('recorded');
    attach(button('other')).focus();
    expect(focusReturn.restore()).toBe('none');
    expect(contentCalls()).toBe(0);
  });

  it('a new token (Forward back into Settings) records the element focused at that moment', () => {
    const { focusReturn } = rig();
    const first = attach(button('first'));
    const second = attach(button('second'));
    focusReturn.observe(at(MISSIONS));
    first.focus();
    focusReturn.observe(at(TOOLS, { destination: MISSIONS, token: 1 }));
    focusReturn.observe(at(MISSIONS));
    focusReturn.restore();
    second.focus();
    focusReturn.observe(at(TOOLS, { destination: MISSIONS, token: 2 }));
    focusReturn.observe(at(MISSIONS));
    expect(focusReturn.restore()).toBe('recorded');
    expect(document.activeElement).toBe(second);
  });

  it('the record is dropped when the return point clears inside Settings (a client swap)', () => {
    const { focusReturn, contentCalls } = rig();
    const action = attach(button('Settings'));
    focusReturn.observe(at(MISSIONS));
    action.focus();
    focusReturn.observe(at(TOOLS, { destination: MISSIONS, token: 1 }));
    focusReturn.observe(at(TOOLS));
    focusReturn.observe(at(MISSIONS));
    expect(focusReturn.restore()).toBe('content');
    expect(contentCalls()).toBe(1);
  });
});

describe('record and restore through shadow roots', () => {
  it('records the inner control of a shadow host and focuses it again on the return', () => {
    const { focusReturn } = rig();
    const { host, inner } = shadowHost();
    attach(host);
    focusReturn.observe(at(MISSIONS));
    inner.focus();
    focusReturn.observe(at(TOOLS, { destination: MISSIONS, token: 1 }));
    attach(button('elsewhere')).focus();
    focusReturn.observe(at(MISSIONS));
    expect(focusReturn.restore()).toBe('recorded');
    expect(document.activeElement).toBe(host);
    expect(host.shadowRoot?.activeElement).toBe(inner);
  });

  it('a shadow host removed while in Settings: the content region', () => {
    const { focusReturn, contentCalls } = rig();
    const { host, inner } = shadowHost(2);
    attach(host);
    focusReturn.observe(at(MISSIONS));
    inner.focus();
    focusReturn.observe(at(TOOLS, { destination: MISSIONS, token: 1 }));
    host.remove();
    focusReturn.observe(at(MISSIONS));
    expect(focusReturn.restore()).toBe('content');
    expect(contentCalls()).toBe(1);
  });
});
