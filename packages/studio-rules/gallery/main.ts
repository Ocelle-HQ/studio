// The gallery (plan D7): lists the stories, and shows one by its address: `?story=<id>` or `?self-test=<id>`, with
// `&theme=dark` for dark. When the steps of the story are done the page says `ready`, or `failed` with the step. Below
// the story it lists the `studio-` events that were sent, with their content. Tests use `window.rulesGallery`, and show
// one story after another in the same page (plan D10): each one starts in a page that is as it was when it was loaded.
import '@ocelle/tokens/tokens.css';
import '@ocelle/styles/base.css';
import '../src/index.ts';
import { everyElement, runSteps, settled, visibleWords } from './steps.ts';
import type { Step, Story, StoryFile } from './steps.ts';
import { selfTests } from './self-tests/index.ts';

/** One `studio-` event that was sent. */
export interface SentEvent {
  name: string;
  detail: unknown;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
}

/** An element that is wider inside than its own box. */
export interface TooWide {
  element: string;
  scrollWidth: number;
  clientWidth: number;
}

/** What the page shows; null: the list. */
export type Target = { story: string } | { selfTest: string } | null;

export interface RulesGallery {
  /** The ids of all stories, without the self-tests. */
  readonly stories: readonly string[];
  readonly selfTests: readonly string[];
  readonly state: 'running' | 'ready' | 'failed';
  /** Why the page says `failed`. */
  readonly problem: string | null;
  /** Shows this instead of what is there, from the start. It fails if something of the one before is left in the page. */
  show(target: Target, theme: 'light' | 'dark'): Promise<void>;
  /** Every `studio-` event since the story was opened, in order. */
  readonly events: readonly SentEvent[];
  /** Sets properties of the shown element, as a host does, and waits until the page is at rest. */
  supply(data: object): Promise<void>;
  /** The words that a person sees in the story, without this page's own. */
  words(): string;
  /** The document, and each element that can scroll sideways, whose content is wider than its box. */
  tooWide(): TooWide[];
}

declare global {
  interface Window {
    rulesGallery: RulesGallery;
  }
}

interface Entry {
  component: string;
  args: object;
  steps: readonly Step<object>[];
}

const kebab = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

function readStories(): Map<string, Entry> {
  const files = import.meta.glob<Record<string, unknown>>('../src/elements/**/*.stories.ts', { eager: true });
  const found = new Map<string, Entry>();
  for (const [path, { default: file, ...exported }] of Object.entries(files)) {
    for (const [name, value] of Object.entries(exported)) {
      const id = kebab(name);
      if (found.has(id)) throw new Error(`two stories have the id ${id}; the second is in ${path}`);
      const { args, steps = [] } = value as Story;
      found.set(id, { component: (file as StoryFile).component, args, steps });
    }
  }
  return found;
}

const page = document.querySelector<HTMLElement>('[data-page]')!;
const stage = document.querySelector<HTMLElement>('[data-story]')!;
const stories = readStories();
const events: SentEvent[] = [];
let state: RulesGallery['state'] = 'running';
let problem: string | null = null;
let shown: HTMLElement | null = null;
let log: Element | null = null;
let stateLine: Element | null = null;

function add(parent: Element, tag: string, text = ''): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

function say(next: RulesGallery['state'], why: string | null = null): void {
  state = next;
  problem = why;
  document.documentElement.dataset['state'] = next;
  if (stateLine !== null) stateLine.textContent = why === null ? next : `${next}: ${why}`;
}

/** JSON in which every character outside of plain ASCII is an escape, so the log hides nothing. */
const plainJson = (value: unknown): string =>
  JSON.stringify(value ?? null).replace(/[^\x20-\x7e]/g, (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`);

// Every event is seen where it is sent, whatever its name is and also if it does not leave its element: a listener would
// need the names, and an event that nobody expects is the one to find.
const send = EventTarget.prototype.dispatchEvent;
EventTarget.prototype.dispatchEvent = function (this: EventTarget, event: Event): boolean {
  if (log !== null && event.type.startsWith('studio-')) {
    const { type: name, bubbles, composed, cancelable } = event;
    const detail: unknown = event instanceof CustomEvent ? structuredClone(event.detail) : undefined;
    events.push({ name, detail, bubbles, composed, cancelable });
    add(log, 'li', `${name} ${plainJson(detail)}`);
  }
  return send.call(this, event);
};

function describe(element: Element): string {
  const part = element.getAttribute('part');
  const own = element.localName + (part === null ? '' : `[part="${part}"]`);
  const root = element.getRootNode();
  return root instanceof ShadowRoot ? `${describe(root.host)} > ${own}` : own;
}

function tooWide(): TooWide[] {
  const scrolling = [...everyElement(document)].filter((element) => ['auto', 'scroll'].includes(getComputedStyle(element).overflowX));
  return [...new Set([document.documentElement, ...scrolling])]
    .filter((element) => element.scrollWidth > element.clientWidth)
    .map((element) => ({ element: describe(element), scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }));
}

window.rulesGallery = {
  stories: [...stories.keys()],
  selfTests: Object.keys(selfTests),
  get state() {
    return state;
  },
  get problem() {
    return problem;
  },
  events,
  show,
  async supply(data) {
    if (shown === null) throw new Error('no story is shown');
    Object.assign(shown, data);
    await settled();
  },
  words: () => visibleWords(stage),
  tooWide,
};

function showList(): void {
  add(page, 'h1', 'Rules screens');
  const groups = [
    { heading: 'Stories', key: 'story', ids: window.rulesGallery.stories },
    { heading: 'Self-tests of this page', key: 'self-test', ids: window.rulesGallery.selfTests },
  ];
  for (const { heading, key, ids } of groups) {
    add(page, 'h2', heading);
    const items = add(page, 'ul');
    for (const id of ids) {
      const item = add(items, 'li');
      for (const each of ['light', 'dark']) {
        const link = add(item, 'a', each === 'light' ? id : 'dark');
        link.setAttribute('href', `?${new URLSearchParams({ [key]: id, theme: each }).toString()}`);
        item.append(' ');
      }
    }
  }
  say('ready');
}

async function showStory(id: string, entry: Entry | undefined): Promise<void> {
  add(page, 'h1', id);
  add(page, 'h2', 'Events that were sent');
  const list = add(page, 'ol');
  list.dataset['log'] = '';
  log = list;
  if (entry === undefined) {
    say('failed', `there is no story "${id}"`);
    return;
  }
  // A copy: what one showing would change in the data of its story is not there for the next one.
  const { component, args, steps } = structuredClone(entry);
  shown = document.createElement(component);
  Object.assign(shown, args);
  stage.append(shown);
  try {
    await document.fonts.ready;
    await runSteps(shown, steps);
    say('ready');
  } catch (error) {
    say('failed', error instanceof Error ? error.message : String(error));
  }
}

/** Everything in the page that is not the story, the gallery's own part, or what `show` sets itself. */
function surroundings(): string {
  const root = document.documentElement.cloneNode(true) as HTMLElement;
  for (const own of root.querySelectorAll('[data-page], [data-story]')) own.replaceChildren();
  delete root.dataset['theme'];
  delete root.dataset['state'];
  return `${root.outerHTML} ${document.adoptedStyleSheets.length}`;
}
let atStart: string | null = null;

async function show(target: Target, theme: 'light' | 'dark'): Promise<void> {
  log = null;
  shown = null;
  stage.replaceChildren();
  page.replaceChildren();
  events.length = 0;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  document.getSelection()?.removeAllRanges();
  window.scrollTo(0, 0);
  atStart ??= surroundings();
  if (surroundings() !== atStart) throw new Error('the page is not as it was when it was loaded: something of the story before is left');
  document.documentElement.dataset['theme'] = theme;
  stateLine = add(page, 'p');
  say('running');
  if (target === null) showList();
  else if ('story' in target) await showStory(target.story, stories.get(target.story));
  else await showStory(target.selfTest, selfTests[target.selfTest]);
}

const address = new URLSearchParams(location.search);
const [story, selfTest] = [address.get('story'), address.get('self-test')];
await show(story !== null ? { story } : selfTest !== null ? { selfTest } : null, address.get('theme') === 'dark' ? 'dark' : 'light');
