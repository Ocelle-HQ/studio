// Supplementary browser test (029 T046; not red evidence): the External tools screen's view states and failure
// presentation (FR-015, FR-035, FR-038; contracts/external-tools-screen.md § Copy "Presentation"). Loading and read
// failed do not look like a scan state; the scan states never, running and partial each have their label; the last
// completed scan; the saved value `unknown`; screen-level and row-level failures in their places. The element and its
// fixtures are imported by relative specifiers; no `@ocelle/elements`, no `lit` (research R9).
import { afterEach, describe, expect, it } from 'vitest';
import {
  DESKTOP_CAPABILITIES,
  EMPTY_ROW,
  EMPTY_ROWS,
  GIT_SAVED,
  HEALTHY_INVENTORY,
  NEVER_SCANNED_INVENTORY,
  NONE_SAVED,
  PARTIAL_INVENTORY,
  RUNNING_INVENTORY,
} from '../../../mission-ui/src/elements/studio-external-tools-screen/fixtures';
import { StudioExternalToolsScreen } from '../../../mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen';
import type { ExternalToolsView } from '../../../mission-ui/src/logic/external-tools-types';

const SCAN_LABELS = ['Never scanned', 'Scanning', 'Partial scan', 'Scan complete'];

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
const text = (node: Node): string => (node.textContent ?? '').replace(/\s+/g, ' ').trim();
const rows = (el: HTMLElement): Element[] => [...root(el).querySelectorAll('ocelle-disclosure[data-tool]')];
const scanText = (el: HTMLElement): string | null => {
  const scan = root(el).querySelector('[data-scan]');
  return scan === null ? null : text(scan);
};

describe('view states (FR-015, FR-035)', () => {
  it('loading: the loading text, no rows, no scan-state label, status reflected', async () => {
    const el = await mountScreen({ status: 'loading', inventory: null });
    expect(el.getAttribute('status')).toBe('loading');
    expect(text(root(el))).toContain('Loading the tools.');
    expect(rows(el)).toHaveLength(0);
    expect(scanText(el)).toBeNull();
    for (const label of SCAN_LABELS) expect(text(root(el))).not.toContain(label);
  });

  it('read failed: the inventory read failure text, no rows, no scan-state label', async () => {
    const el = await mountScreen({ status: 'error', inventory: null, notice: { kind: 'read-inventory', code: 'host-failed' } });
    expect(el.getAttribute('status')).toBe('error');
    expect(text(root(el))).toContain('Could not read the tools: the host could not complete the request.');
    expect(rows(el)).toHaveLength(0);
    for (const label of SCAN_LABELS) expect(text(root(el))).not.toContain(label);
  });

  it('never scanned: the empty-state text under the scan-state label "Never scanned"', async () => {
    const el = await mountScreen({ status: 'empty', inventory: NEVER_SCANNED_INVENTORY });
    expect(scanText(el)).toBe('Never scanned');
    expect(text(root(el))).toContain('No tools found yet. A scan has not run.');
    expect(text(root(el))).toContain('No completed scan yet.');
  });

  it('scanning: the label "Scanning", the rows checking, no completed scan yet', async () => {
    const el = await mountScreen({ inventory: RUNNING_INVENTORY });
    expect(scanText(el)).toBe('Scanning');
    expect(rows(el).map((row) => text(row.querySelector('ocelle-pill-tag') ?? row))).toEqual(['Checking', 'Checking', 'Checking', 'Checking']);
    expect(text(root(el).querySelector('[data-last-scan]') ?? root(el))).toBe('No completed scan yet.');
  });

  it('partial scan: the label "Partial scan" and its last completed scan', async () => {
    const el = await mountScreen({ inventory: PARTIAL_INVENTORY });
    expect(scanText(el)).toBe('Partial scan');
    expect(text(root(el).querySelector('[data-last-scan]') ?? root(el))).toBe('Last completed scan: 2026-12-29T18:30:00Z.');
    expect(rows(el).map((row) => text(row.querySelector('ocelle-pill-tag') ?? row))).toEqual(['Available', 'Not tested', 'Checking']);
  });

  it('ready: status reflected, the scan state complete, the rows drawn, no loading or empty text', async () => {
    const el = await mountScreen();
    expect(el.getAttribute('status')).toBe('ready');
    expect(scanText(el)).toBe('Scan complete');
    expect(rows(el)).toHaveLength(4);
    expect(text(root(el))).not.toContain('Loading the tools.');
    expect(text(root(el))).not.toContain('No tools found yet.');
  });
});

describe('saved locations (FR-018, FR-035)', () => {
  const savedText = async (view: Partial<ExternalToolsView>): Promise<string> => {
    const el = await mountScreen({ expandTool: 'git', expandSeq: 1, ...view });
    const saved = root(el).querySelector('ocelle-disclosure[data-tool="git"] [data-saved]');
    if (saved === null) throw new Error('the expanded Git row shows no saved location');
    return text(saved);
  };

  it('a saved string, none saved, and unknown', async () => {
    expect(await savedText({ saved: GIT_SAVED })).toBe('Saved location: /opt/git/bin/git');
    expect(await savedText({ saved: NONE_SAVED })).toBe('Saved location: none.');
    expect(await savedText({ saved: 'unknown' })).toBe('Saved location: unknown.');
  });
});

describe('failures in their places (FR-038)', () => {
  it('a later read failure with an inventory shown: a screen notice, the rows kept', async () => {
    const el = await mountScreen({ notice: { kind: 'rescan', code: 'not-permitted' } });
    const notice = root(el).querySelector('ocelle-notice[data-notice]');
    expect(notice).not.toBeNull();
    expect(text(notice ?? root(el))).toBe('Rescan failed: the host refused this request.');
    expect(notice?.hasAttribute('announce')).toBe(false);
    expect(rows(el)).toHaveLength(4);
  });

  it('a snapshot read failure: a screen notice', async () => {
    const el = await mountScreen({ notice: { kind: 'read-snapshot', code: 'malformed-answer' } });
    expect(text(root(el).querySelector('ocelle-notice[data-notice]') ?? root(el))).toBe("Could not read the saved locations: the host's answer could not be used.");
  });

  it('a row failure is shown on its row, not as a screen notice', async () => {
    const el = await mountScreen({ rows: { ...EMPTY_ROWS, git: { ...EMPTY_ROW, failure: { kind: 'apply', code: 'host-failed' } } } });
    const git = root(el).querySelector('ocelle-disclosure[data-tool="git"]');
    expect(text(git?.querySelector('[data-row-failure]') ?? root(el))).toBe('Apply failed: the host could not complete the request.');
    expect(root(el).querySelector('ocelle-notice[data-notice]')).toBeNull();
  });

  it('the decode refusal of a relative candidate: invalid-value (test) on the row', async () => {
    const el = await mountScreen({
      rows: { ...EMPTY_ROWS, git: { ...EMPTY_ROW, test: { candidate: { kind: 'custom', location: 'bin/git' }, outcome: { ok: false, code: 'invalid-value' } } } },
    });
    expect(text(root(el).querySelector('ocelle-disclosure[data-tool="git"] [data-row-failure]') ?? root(el))).toBe(
      'Test connection failed: the location is not an absolute location.',
    );
  });

  it('a cancelled browse, stale and capability-missing show nothing', async () => {
    for (const code of ['cancelled', 'stale', 'capability-missing'] as const) {
      const el = await mountScreen({ rows: { ...EMPTY_ROWS, git: { ...EMPTY_ROW, failure: { kind: 'browse', code } } }, notice: { kind: 'rescan', code } });
      expect(rows(el), code).toHaveLength(4);
      expect(root(el).querySelector('[data-row-failure]'), code).toBeNull();
      expect(root(el).querySelector('ocelle-notice[data-notice]'), code).toBeNull();
    }
  });
});
