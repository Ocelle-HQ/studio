// Focus return of Settings (029 research R5, data-model "Focus return"; FR-005, FR-032). The controller keeps the
// return destination and its token; the view keeps the focus target. `focusPlan` is the pure decision; the rest is
// the DOM part: the view feeds `observe` every snapshot synchronously (before Svelte flushes the DOM, so the element
// focused at entry is still focused when a new return token appears) and calls `restore` once after `tick()`.
import type { ShellSnapshot } from '../controller/shell-controller';
import { formatRoute } from '../core/routes';

/** Where focus goes after a navigation: the recorded element, the frame's main content region, or nowhere. */
export type FocusMove = 'recorded' | 'content' | 'none';

export interface FocusPlanInput {
  /** The navigation stayed inside Settings (a section or tool change): the view moves no focus. */
  readonly withinSettings?: boolean;
  /** The shell arrived outside Settings at the destination of the return point it just cleared. */
  readonly arrivedIsReturn: boolean;
  /** The element focused when Settings was entered, as it is now; `null` when none was recorded. */
  readonly recorded: { readonly connected: boolean; readonly focusable: boolean } | null;
}

/** The pure focus decision of a navigation. */
export function focusPlan(input: FocusPlanInput): FocusMove {
  if (input.withinSettings === true) return 'none';
  const { recorded } = input;
  return input.arrivedIsReturn && recorded !== null && recorded.connected && recorded.focusable ? 'recorded' : 'content';
}

/** What the focus return reads from a snapshot. */
export type FocusSnapshot = Pick<ShellSnapshot, 'destination'> & {
  readonly settings: Pick<ShellSnapshot['settings'], 'returnPoint'>;
};

/** The focused element, walking open shadow roots down to the innermost one. */
export function deepActiveElement(root: Document | ShadowRoot = document): Element | null {
  let active = root.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

const NATIVELY_FOCUSABLE = 'a[href], area[href], button, input, select, textarea, iframe, summary, [contenteditable]:not([contenteditable="false"])';

/** The element's parent in the flat tree: its parent node, or the host of the shadow root it sits in. */
function parentOf(node: Node): Node | null {
  if (node.parentNode instanceof ShadowRoot) return node.parentNode.host;
  return node.parentNode;
}

/** Whether the element can take focus now: connected, rendered, not disabled, not inert, and focusable at all. */
export function isFocusable(element: Element): boolean {
  if (!element.isConnected || !(element instanceof HTMLElement || element instanceof SVGElement)) return false;
  if ((element as HTMLElement & { disabled?: unknown }).disabled === true) return false;
  for (let node: Node | null = element; node !== null; node = parentOf(node)) {
    if (node instanceof HTMLElement && node.inert) return false;
  }
  if (element.getClientRects().length === 0) return false;
  return element.tabIndex >= 0 || element.matches(NATIVELY_FOCUSABLE) || element.hasAttribute('tabindex');
}

export interface FocusReturnOptions {
  /** Moves focus to the frame's main content region (`sk-mission-shell`'s public `focusContent()`). */
  focusContent: () => void;
}

export interface FocusReturn {
  /**
   * Called with every snapshot, synchronously. A new return token records the deep active element; an arrival outside
   * Settings plans the move that `restore` makes; a navigation inside Settings plans none; a return point cleared
   * inside Settings drops the record.
   */
  observe(snapshot: FocusSnapshot): void;
  /** Makes the planned move once (after the view has flushed the DOM) and answers which it was. */
  restore(): FocusMove;
}

interface Recorded {
  readonly token: number;
  readonly route: string;
  readonly target: Element | null;
}

export function createFocusReturn(options: FocusReturnOptions): FocusReturn {
  let previous: FocusSnapshot['destination'] | null = null;
  let recorded: Recorded | null = null;
  let planned: { move: FocusMove; target: Element | null } = { move: 'none', target: null };

  return {
    observe(snapshot) {
      const { destination } = snapshot;
      const returnPoint = snapshot.settings.returnPoint;
      const inSettings = destination.screen === 'settings';
      const wasInSettings = previous?.screen === 'settings';
      const moved = previous !== null && formatRoute(previous) !== formatRoute(destination);
      previous = destination;
      // Any other navigation drops a move not made yet: only the latest arrival decides.
      if (moved) planned = { move: 'none', target: null };
      if (inSettings) {
        if (returnPoint === null) recorded = null;
        else if (recorded?.token !== returnPoint.token) {
          recorded = { token: returnPoint.token, route: formatRoute(returnPoint.destination), target: deepActiveElement() };
        }
        return;
      }
      if (!wasInSettings) return;
      // Arrived outside Settings: the record is used for this arrival only.
      const target = recorded?.target ?? null;
      const arrivedIsReturn = recorded !== null && recorded.route === formatRoute(destination);
      recorded = null;
      const move = focusPlan({
        arrivedIsReturn,
        recorded: target === null ? null : { connected: target.isConnected, focusable: isFocusable(target) },
      });
      planned = { move, target };
    },
    restore() {
      const { move, target } = planned;
      planned = { move: 'none', target: null };
      if (move === 'content') options.focusContent();
      else if (move === 'recorded' && target !== null) {
        // Re-checked after the flush: the element may have gone while the DOM was updated.
        if (target.isConnected && isFocusable(target)) (target as HTMLElement).focus();
        else {
          options.focusContent();
          return 'content';
        }
      }
      return move;
    },
  };
}
