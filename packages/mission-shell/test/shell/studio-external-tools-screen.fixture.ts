// The mount shared by the External tools screen's browser tests (029 T046; review round 3, OP-02): the ready view, the
// element created alone with `document.createElement` and its typed properties, and the shadow-root lookups. The
// element and its fixtures are imported by relative specifiers; no `@ocelle/elements`, no `lit` (research R9), so the
// element still registers the Ocelle elements it renders. Not test/shell/helpers.ts: that module imports mountShell,
// whose shell registers Ocelle elements of its own and would void the registration test.
import type { ToolId } from '@moes-media/mission-ui/src/contract/settings/index';
import { DESKTOP_CAPABILITIES, EMPTY_ROWS, HEALTHY_INVENTORY, NONE_SAVED } from '../../../mission-ui/src/elements/studio-external-tools-screen/fixtures';
import { StudioExternalToolsScreen } from '../../../mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen';
import type { ExternalToolsView } from '../../../mission-ui/src/logic/external-tools-types';

export const READY: ExternalToolsView = {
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

/** One update and one macrotask: the first render (the rendering and state tests). */
export const firstRender = async (el: StudioExternalToolsScreen): Promise<void> => {
  await el.updateComplete;
  await new Promise((resolve) => setTimeout(resolve, 0));
};

/** An update, a macrotask and the update it caused (the interaction tests). */
export const settle = async (el: StudioExternalToolsScreen): Promise<void> => {
  await el.updateComplete;
  await new Promise((resolve) => setTimeout(resolve, 0));
  await el.updateComplete;
};

/**
 * The `mountScreen` of a test file: creates the element with the ready view and `view` over it, appends it to the
 * body, adds it to the file's `live` list (removed by the file's afterEach) and waits with `wait`.
 */
export function screenMounter(
  live: Element[],
  wait: (el: StudioExternalToolsScreen) => Promise<void>,
): (view?: Partial<ExternalToolsView>) => Promise<StudioExternalToolsScreen> {
  return async (view = {}) => {
    const el = document.createElement('studio-external-tools-screen') as StudioExternalToolsScreen;
    apply(el, { ...READY, ...view });
    document.body.append(el);
    live.push(el);
    await wait(el);
    return el;
  };
}

export const root = (el: HTMLElement): ShadowRoot => {
  if (el.shadowRoot === null) throw new Error('the screen has no shadow root');
  return el.shadowRoot;
};
export const must = <T,>(value: T | null | undefined, what: string): T => {
  if (value === null || value === undefined) throw new Error(`${what} is not rendered`);
  return value;
};
/** The row of `tool`; a missing row is an error. */
export const rowOf = (el: HTMLElement, tool: ToolId): HTMLElement => must(root(el).querySelector<HTMLElement>(`ocelle-disclosure[data-tool="${tool}"]`), `the ${tool} row`);
/** The control `name` of the row of `tool`; a missing control is an error. */
export const controlOf = (el: HTMLElement, tool: ToolId, name: string): HTMLElement => must(rowOf(el, tool).querySelector<HTMLElement>(`[data-control="${name}"]`), `${tool} ${name}`);
/** The text of a node, whitespace collapsed. */
export const text = (node: Node): string => (node.textContent ?? '').replace(/\s+/g, ' ').trim();
