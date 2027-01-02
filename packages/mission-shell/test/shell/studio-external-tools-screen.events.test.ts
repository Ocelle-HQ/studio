// Supplementary browser test (029 T046; not red evidence): what leaves the External tools screen (FR-017, FR-019,
// FR-021, FR-028, FR-039; contracts/external-tools-screen.md § Events). Each control fires its 030 intent with the
// exact payload, bubbling and composed, by pointer and by keyboard; a document-level list of every event that reaches
// the document holds only those intents (a positive control proves the list records); expanding and collapsing,
// including the disclosure's own `click()`, emits nothing; a busy control sends no second intent. The element and its
// fixtures are imported by relative specifiers; no `@ocelle/elements`, no `lit` (research R9).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
  DEGRADED_INVENTORY,
  EMPTY_ROW,
  EMPTY_ROWS,
  GIT_SAVED,
} from '../../../mission-ui/src/elements/studio-external-tools-screen/fixtures';
import { controlOf, must, root, rowOf, screenMounter, settle } from './studio-external-tools-screen.fixture';

const INTENTS = ['studio-tool-test', 'studio-tool-browse', 'studio-settings-patch', 'studio-tools-rescan', 'studio-open-diagnostics', 'studio-open-setup-guidance'];
// Every event an Ocelle element this screen renders can dispatch, and the native events an interaction makes.
const OCELLE_EVENTS = [
  'ocelle-button-activate',
  'ocelle-disclosure-toggle',
  'ocelle-form-input-change',
  'ocelle-segmented-choice-change',
  'ocelle-link-activate',
  'ocelle-pill-tag-activate',
];

const live: HTMLElement[] = [];
/** Every intent or Ocelle event that reached the document, in order, with its flags. */
const reached: { type: string; detail: unknown; bubbles: boolean; composed: boolean }[] = [];
const record = (event: Event): void =>
  void reached.push({ type: event.type, detail: (event as CustomEvent).detail, bubbles: event.bubbles, composed: event.composed });
beforeEach(() => {
  for (const name of [...INTENTS, ...OCELLE_EVENTS]) document.addEventListener(name, record);
});
afterEach(() => {
  for (const name of [...INTENTS, ...OCELLE_EVENTS]) document.removeEventListener(name, record);
  for (const el of live.splice(0)) el.remove();
  reached.splice(0);
});

const mountScreen = screenMounter(live, settle);

const inner = (host: HTMLElement): HTMLElement => must(host.shadowRoot?.querySelector<HTMLElement>('.control, [part="anchor"]'), 'the inner control');
const intents = (): { type: string; detail: unknown }[] => reached.filter((event) => INTENTS.includes(event.type)).map(({ type, detail }) => ({ type, detail }));

describe('the document-level event list', () => {
  it('positive control: an Ocelle event and an intent dispatched by the screen host, bubbling and composed, are recorded', async () => {
    const el = await mountScreen();
    el.dispatchEvent(new CustomEvent('ocelle-button-activate', { bubbles: true, composed: true, detail: {} }));
    el.dispatchEvent(new CustomEvent('studio-tools-rescan', { bubbles: true, composed: true, detail: { schemaVersion: 1 } }));
    expect(reached.map((event) => event.type)).toEqual(['ocelle-button-activate', 'studio-tools-rescan']);
  });

  it('an Ocelle event raised inside the screen’s shadow root is stopped there', async () => {
    const el = await mountScreen();
    rowOf(el, 'git').dispatchEvent(new CustomEvent('ocelle-button-activate', { bubbles: true, composed: true, detail: {} }));
    expect(reached).toEqual([]);
  });

  it('every intent bubbles and is composed; no Ocelle event leaves the screen', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1, diagnosticsLink: true });
    await userEvent.type(must(controlOf(el, 'git', 'draft').shadowRoot?.querySelector('input'), 'the draft input'), '/opt/a');
    await userEvent.click(inner(controlOf(el, 'git', 'test')));
    await userEvent.click(inner(controlOf(el, 'git', 'browse')));
    await userEvent.click(inner(controlOf(el, 'git', 'reset')));
    await userEvent.click(inner(must(root(el).querySelector<HTMLElement>('[data-control="rescan"]'), 'Rescan')));
    await userEvent.click(inner(controlOf(el, 'git', 'diagnostics')));
    await userEvent.click(must(rowOf(el, 'specify').shadowRoot?.querySelector<HTMLElement>('summary'), 'the Spec Kit summary'));
    await settle(el);
    expect(reached.filter((event) => event.type.startsWith('ocelle-'))).toEqual([]);
    expect(reached.map((event) => event.type)).toEqual(['studio-tool-test', 'studio-tool-browse', 'studio-settings-patch', 'studio-tools-rescan', 'studio-open-diagnostics']);
    for (const event of reached) expect([event.type, event.bubbles, event.composed]).toEqual([event.type, true, true]);
  });
});

describe('exact payloads (FR-019, FR-028)', () => {
  it('Test connection, Automatic: the automatic candidate', async () => {
    const el = await mountScreen({ expandTool: 'git', expandSeq: 1 });
    inner(controlOf(el, 'git', 'test')).click();
    expect(intents()).toEqual([{ type: 'studio-tool-test', detail: { schemaVersion: 1, tool: 'git', candidate: { kind: 'automatic' } } }]);
  });

  it('Test connection, Custom, by keyboard (Enter): the draft as typed', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1 });
    await userEvent.type(must(controlOf(el, 'git', 'draft').shadowRoot?.querySelector('input'), 'the draft input'), '/opt/Tool Kit/bïn/git');
    inner(controlOf(el, 'git', 'test')).focus();
    await userEvent.keyboard('{Enter}');
    expect(intents()).toEqual([{ type: 'studio-tool-test', detail: { schemaVersion: 1, tool: 'git', candidate: { kind: 'custom', location: '/opt/Tool Kit/bïn/git' } } }]);
  });

  it('Browse, by keyboard (Space)', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1 });
    inner(controlOf(el, 'git', 'browse')).focus();
    await userEvent.keyboard(' ');
    expect(intents()).toEqual([{ type: 'studio-tool-browse', detail: { schemaVersion: 1, tool: 'git' } }]);
  });

  it('Reset to automatic', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1 });
    inner(controlOf(el, 'git', 'reset')).click();
    expect(intents()).toEqual([{ type: 'studio-settings-patch', detail: { schemaVersion: 1, scope: 'device', reset: ['tools.git.customLocation'] } }]);
  });

  it('Rescan', async () => {
    const el = await mountScreen();
    inner(must(root(el).querySelector<HTMLElement>('[data-control="rescan"]'), 'Rescan')).click();
    expect(intents()).toEqual([{ type: 'studio-tools-rescan', detail: { schemaVersion: 1 } }]);
  });

  it('the Diagnostics link, by keyboard (Enter), with the row’s tool', async () => {
    const el = await mountScreen({ inventory: DEGRADED_INVENTORY, diagnosticsLink: true, expandTool: 'mission-status', expandSeq: 1 });
    inner(controlOf(el, 'mission-status', 'diagnostics')).focus();
    await userEvent.keyboard('{Enter}');
    expect(intents()).toEqual([{ type: 'studio-open-diagnostics', detail: { schemaVersion: 1, tool: 'mission-status' } }]);
    expect(location.hash).not.toContain('diagnostics');
  });
});

describe('expanding and collapsing emit nothing (FR-017)', () => {
  it('the disclosure’s click() (find in page) opens the row and closes the others; nothing reaches the document', async () => {
    const el = await mountScreen({ expandTool: 'git', expandSeq: 1 });
    rowOf(el, 'specify').click();
    await vi.waitFor(() => expect((rowOf(el, 'git') as HTMLElement & { open?: boolean }).open).toBe(false));
    expect((rowOf(el, 'specify') as HTMLElement & { open?: boolean }).open).toBe(true);
    expect(reached).toEqual([]);
  });

  it('Enter on a row header toggles it, keeps focus on the header and emits nothing', async () => {
    const el = await mountScreen();
    must(rowOf(el, 'git').shadowRoot?.querySelector<HTMLElement>('summary'), 'the summary').focus();
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect((rowOf(el, 'git') as HTMLElement & { open?: boolean }).open).toBe(true));
    await settle(el);
    expect(root(el).activeElement).toBe(rowOf(el, 'git'));
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect((rowOf(el, 'git') as HTMLElement & { open?: boolean }).open).toBe(false));
    expect(root(el).activeElement).toBe(rowOf(el, 'git'));
    expect(reached).toEqual([]);
  });
});

describe('repeats while pending (FR-021, FR-040)', () => {
  it('Test of the pending candidate is busy: activating it again sends nothing, and it keeps focus', async () => {
    const el = await mountScreen({ expandTool: 'git', expandSeq: 1 });
    inner(controlOf(el, 'git', 'test')).focus();
    await userEvent.keyboard('{Enter}');
    el.rows = { ...EMPTY_ROWS, git: { ...EMPTY_ROW, pending: 'test', pendingCandidate: { kind: 'automatic' } } };
    await settle(el);
    expect(controlOf(el, 'git', 'test').hasAttribute('busy')).toBe(true);
    await userEvent.keyboard('{Enter}');
    expect(intents()).toHaveLength(1);
    expect(root(el).activeElement).toBe(controlOf(el, 'git', 'test'));
  });

  it('Rescan while a rescan is pending is busy and sends nothing', async () => {
    const el = await mountScreen({ rescanPending: true });
    const rescan = must(root(el).querySelector<HTMLElement>('[data-control="rescan"]'), 'Rescan');
    expect(rescan.hasAttribute('busy')).toBe(true);
    inner(rescan).click();
    expect(intents()).toEqual([]);
  });

  it('Reset while a device patch is pending is busy and sends nothing', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1, patchPending: true });
    expect(controlOf(el, 'git', 'reset').hasAttribute('busy')).toBe(true);
    inner(controlOf(el, 'git', 'reset')).click();
    expect(intents()).toEqual([]);
  });

  it('Apply that is not submittable sends nothing', async () => {
    const el = await mountScreen({ saved: GIT_SAVED, expandTool: 'git', expandSeq: 1 });
    await userEvent.type(must(controlOf(el, 'git', 'draft').shadowRoot?.querySelector('input'), 'the draft input'), '/opt/a');
    inner(controlOf(el, 'git', 'apply')).click();
    expect(intents()).toEqual([]);
  });
});
