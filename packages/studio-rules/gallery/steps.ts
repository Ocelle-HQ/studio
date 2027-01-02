// The steps of a story (plan D7): what a person does (`press`, `fill`) and what a host does (`supply`), run through the
// public surface of the element. A step that does not match exactly one control fails the story.
import type { StudioRulesScreen } from '../src/index.ts';

/** What the host sets on `studio-rules-screen`. */
export type RulesArgs = Pick<StudioRulesScreen, 'status' | 'view'>;

export type Step<Args extends object = RulesArgs> =
  /** Press the one visible and enabled control with these visible words; without visible words, with this name. */
  | { press: string }
  /** Fill in the one visible and enabled field with this label; in a select, choose the option with these words. */
  | { fill: string; with: string }
  /** The host supplies the next data. */
  | { supply: Partial<Args> };

/** One story, a named export of a `*.stories.ts` file. Its id is the export's name in kebab case. */
export interface Story<Args extends object = RulesArgs> {
  args: Args;
  steps?: Step<Args>[];
}

/** The default export of a `*.stories.ts` file. */
export interface StoryFile {
  title: string;
  /** The tag of the element that the stories show. */
  component: string;
}

/** A library control: where its visible words are. `null` is its default slot. */
const LIBRARY_CONTROLS: ReadonlyMap<string, string | null> = new Map([
  ['ocelle-action-row', null],
  ['ocelle-button', null],
  ['ocelle-disclosure', 'summary'],
  ['ocelle-link', null],
  ['ocelle-option', null],
  ['ocelle-pill-tag', null],
  ['ocelle-segment', null],
  ['ocelle-tab', null],
]);
/** These are controls themselves; the others hold one in their shadow root. */
const OWN_CONTROLS = new Set(['ocelle-option', 'ocelle-segment', 'ocelle-tab']);
const NATIVE_CONTROLS = 'button, summary, a[href]';
const FIELDS = 'ocelle-form-input, ocelle-form-select, ocelle-form-textarea';

/** Every element below `root`, in all open shadow roots too. */
export function* everyElement(root: ParentNode): Generator<Element> {
  for (const child of root.children) {
    yield child;
    if (child.shadowRoot) yield* everyElement(child.shadowRoot);
    yield* everyElement(child);
  }
}

const isShown = (element: Element): boolean => element.checkVisibility({ visibilityProperty: true, opacityProperty: true });

function wordsOfNode(node: Node): string {
  if (node instanceof Text) return node.data;
  if (!(node instanceof Element)) return '';
  // A live region repeats words that are on the page already, or that nobody sees.
  if (node.localName === 'style' || node.localName === 'script' || node.hasAttribute('aria-live')) return '';
  const { display } = getComputedStyle(node);
  if (display !== 'contents' && !isShown(node)) return '';
  let words: string;
  if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) words = node.value;
  else if (node instanceof HTMLSelectElement) words = node.selectedOptions[0]?.text ?? '';
  else {
    const assigned = node instanceof HTMLSlotElement ? node.assignedNodes() : [];
    const children = node.shadowRoot?.childNodes ?? (assigned.length > 0 ? assigned : node.childNodes);
    words = [...children].map(wordsOfNode).join('');
  }
  return display === 'contents' || display.startsWith('inline') ? words : `\n${words}\n`;
}

/** Only ordinary white space is joined, so that an unusual space stays visible to a test. */
const tidy = (words: string): string => words.replace(/[ \t\r\n]+/g, ' ').trim();

/** The words that a person sees in these nodes, with the values of fields, in the order on the page. */
export const visibleWords = (...nodes: Node[]): string => tidy(nodes.map(wordsOfNode).join(''));

/** The parent in the page as it is shown, through slots and shadow roots. */
function shownParent(node: Node): Node | null {
  if (node instanceof Element && node.assignedSlot) return node.assignedSlot;
  return node.parentNode instanceof ShadowRoot ? node.parentNode.host : node.parentNode;
}

function isInside(node: Node, ancestor: Node): boolean {
  for (let each: Node | null = node; each; each = shownParent(each)) if (each === ancestor) return true;
  return false;
}

/** Only what can be reached: with an open modal dialog nothing outside it. */
function canReach(element: Element, dialogs: readonly Element[]): boolean {
  const top = dialogs.at(-1);
  return isShown(element) && (top === undefined || isInside(element, top));
}

interface Control {
  words: string;
  /** What the click goes to. */
  target: HTMLElement;
}

function controls(root: ParentNode): Control[] {
  const all = [...everyElement(root)];
  const dialogs = all.filter((element) => element.matches('dialog:modal'));
  const found: Control[] = [];
  for (const element of all) {
    if (!(element instanceof HTMLElement)) continue;
    const slot = LIBRARY_CONTROLS.get(element.localName);
    let target: HTMLElement | null = null;
    let words = '';
    if (slot !== undefined) {
      target = OWN_CONTROLS.has(element.localName) ? element : (element.shadowRoot?.querySelector<HTMLElement>(NATIVE_CONTROLS) ?? null);
      const own = [...element.childNodes].filter((node) => (node instanceof Element ? node.getAttribute('slot') || null : null) === slot);
      words = visibleWords(...own);
    } else if (element.matches(NATIVE_CONTROLS)) {
      const owner = element.getRootNode();
      if (owner instanceof ShadowRoot && LIBRARY_CONTROLS.has(owner.host.localName)) continue;
      target = element;
      words = visibleWords(...element.childNodes);
    }
    // A pill tag that is no toggle holds no control.
    if (target === null || !canReach(target, dialogs)) continue;
    if (element.matches(':disabled, [disabled]') || target.matches(':disabled, [aria-disabled="true"]')) continue;
    found.push({ words: words || (target.ariaLabel ?? '').trim(), target });
  }
  return found;
}

const list = (words: readonly string[]): string => (words.length > 0 ? words.map((each) => `"${each}"`).join(', ') : 'none');

function theOne<T>(found: readonly T[], wanted: string, what: string, seen: readonly string[]): T {
  const [first, second] = found;
  if (first === undefined) throw new Error(`no visible and enabled ${what} "${wanted}"; there are: ${list(seen)}`);
  if (second !== undefined) throw new Error(`${found.length} visible and enabled ${what}s "${wanted}", not one`);
  return first;
}

function press(root: ParentNode, words: string): void {
  const all = controls(root);
  const { target } = theOne(all.filter((control) => control.words === words), words, 'control', all.map((control) => control.words));
  // A person's click moves the focus first; `click()` alone does not.
  target.focus();
  target.click();
}

function fill(root: ParentNode, label: string, value: string): void {
  const every = [...everyElement(root)];
  const dialogs = every.filter((element) => element.matches('dialog:modal'));
  const labelOf = (field: Element): string => (field as Element & { label: string }).label.trim();
  const fields = every.filter((field) => {
    const inner = field.matches(FIELDS) ? field.shadowRoot?.getElementById('control') : null;
    return inner != null && canReach(inner, dialogs) && !inner.matches(':disabled, :read-only:not(select)');
  });
  const field = theOne(fields.filter((each) => labelOf(each) === label), label, 'field', fields.map(labelOf));
  const inner = field.shadowRoot?.getElementById('control') as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  inner.focus();
  if (inner instanceof HTMLSelectElement) {
    const options = [...inner.options].filter((option) => !option.disabled);
    inner.value = theOne(options.filter((option) => option.text === value), value, 'option', options.map((option) => option.text)).value;
  } else {
    inner.value = value;
  }
  inner.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  inner.dispatchEvent(new Event('change', { bubbles: true }));
}

const nextFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));

/** The animations and transitions that end by themselves. A spinner is none of them. */
function endingAnimations(root: Document): Animation[] {
  const roots = [...everyElement(root)].flatMap((element) => element.shadowRoot ?? []);
  const all = new Set([root, ...roots].flatMap((each) => each.getAnimations()));
  return [...all].filter((each) => each.playState === 'running' && each.effect?.getComputedTiming().endTime !== Infinity);
}

/** Waits until no element has an update to do and no animation runs. */
export async function settled(): Promise<void> {
  let quiet = 0;
  for (let round = 0; round < 200; round += 1) {
    const updating = [...everyElement(document)].filter((element) => (element as { isUpdatePending?: boolean }).isUpdatePending === true);
    const animations = endingAnimations(document);
    quiet = updating.length === 0 && animations.length === 0 ? quiet + 1 : 0;
    if (quiet === 3) return;
    await Promise.all(updating.map((element) => (element as { updateComplete?: Promise<unknown> }).updateComplete));
    await Promise.allSettled(animations.map((animation) => animation.finished));
    await nextFrame();
  }
  throw new Error('the page did not come to rest');
}

const nameOf = (step: Step<object>): string =>
  'press' in step ? `press "${step.press}"` : 'fill' in step ? `fill "${step.fill}"` : 'supply';

/** Runs the steps in order. The error of a step that does not match names the step. */
export async function runSteps(element: HTMLElement, steps: readonly Step<object>[]): Promise<void> {
  await settled();
  for (const [index, step] of steps.entries()) {
    try {
      if ('press' in step) press(document, step.press);
      else if ('fill' in step) fill(document, step.fill, step.with);
      else Object.assign(element, step.supply);
      await settled();
    } catch (error) {
      throw new Error(`step ${index + 1}, ${nameOf(step)}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
}
