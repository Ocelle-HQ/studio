// What the browser tests of `studio-rules-screen` share: opening the screen with data of their own, finding controls as a
// person finds them, and reading the focus, the tiles and what is announced. It looks through open shadow roots.
/* global window, document, requestAnimationFrame */
import assert from 'node:assert/strict';
import { supply } from './gallery.mjs';

/**
 * Opens the screen, supplies `{ status, view }`, and calls `use` with the page. Motion begins after the first data: the bar
 * of the first reading would keep the page from its rest for seconds.
 */
export const openScreen = (gallery, data, use, { reducedMotion = 'reduce', ...options } = {}) =>
  gallery.visit({ story: 'screen-reading' }, options, async (page) => {
    await listen(page);
    await supply(page, { status: 'ready', ...data });
    if (reducedMotion !== 'reduce') await page.emulateMedia({ reducedMotion });
    return use(page);
  });

/** Waits until the page is at rest. */
export const atRest = (page) => supply(page, {});

/** With an open modal only what is in it can be reached; what is behind it is not found. */
async function roleOf(page, role, name) {
  const open = page.locator('studio-rules-screen ocelle-dialog[open]');
  return ((await open.count()) > 0 ? open : page).getByRole(role, { name, exact: true });
}

/** The number of controls that can be reached, with this role and exact name. The role of a tab is not found this way. */
export const count = async (page, role, name) => (await roleOf(page, role, name)).count();

/** The one control with this role and name; a missing or second one fails by an assertion, without a wait. */
export async function theOne(page, role, name) {
  await atRest(page);
  const found = await roleOf(page, role, name);
  assert.equal(await found.count(), 1, `the number of controls with the role ${role} and the name "${name}"`);
  return found;
}

/** Clicks the one button with this name. */
export async function press(page, name) {
  await (await theOne(page, 'button', name)).click();
  await atRest(page);
}

/** Opens the tile whose name begins with these words. */
export async function openTile(page, words) {
  await atRest(page);
  const tile = page.locator('studio-rules-screen ocelle-action-row:visible').filter({ hasText: words });
  assert.equal(await tile.count(), 1, `the number of tiles with "${words}"`);
  await tile.click();
  await atRest(page);
}

/** Shows the tab "Approved". */
export async function showApproved(page) {
  await page.locator('studio-rules-screen ocelle-tab[value="rules"]').click();
  await atRest(page);
}

/** Opens the screen with this `view`, then the tile of an approved rule. */
export const openRule = (gallery, data, of, use, options = {}) =>
  openScreen(gallery, { view: data }, async (page) => {
    await showApproved(page);
    await openTile(page, of.text);
    return use(page, data);
  }, options);

/** The tiles in the order of the source: their words, their box and the size of the window. */
export const tiles = (page) =>
  page.evaluate(() => {
    const root = document.querySelector('studio-rules-screen').shadowRoot;
    return [...root.querySelectorAll('ocelle-action-row')]
      .filter((tile) => tile.checkVisibility())
      .map((tile) => {
        const { left, right, top, bottom, width } = tile.getBoundingClientRect();
        return { text: tile.textContent.replace(/\s+/g, ' ').trim(), id: tile.getAttribute('row-id'), left, right, top, bottom, width };
      });
  });

/**
 * Where the focus is: `tag` is the element of the screen's own shadow root that has it or holds it, `name` its words,
 * `start` whether it is a start line, `body` whether nothing has the focus.
 */
export const focused = (page) =>
  page.evaluate(() => {
    if (document.activeElement === null || document.activeElement === document.body) return { body: true, tag: 'body', name: '', start: false };
    const own = document.querySelector('studio-rules-screen').shadowRoot.activeElement;
    let inner = document.activeElement;
    while (inner.shadowRoot?.activeElement) inner = inner.shadowRoot.activeElement;
    return {
      body: false,
      tag: own?.localName ?? document.activeElement.localName,
      name: (own?.textContent ?? '').replace(/\s+/g, ' ').trim(),
      inner: inner.getAttribute('aria-label') ?? inner.localName,
      start: own?.hasAttribute('data-start') ?? false,
      inDialog: own?.closest('ocelle-dialog') != null,
    };
  });

/** The open modal: its title, all its words, its facts by label, and the names of its actions. Null without one. */
export const modal = (page) =>
  page.evaluate(() => {
    const words = (node) => node.textContent.replace(/[ \n]+/g, ' ').trim();
    const dialog = document.querySelector('studio-rules-screen').shadowRoot.querySelector('ocelle-dialog');
    if (dialog === null || !dialog.open) return null;
    return {
      title: dialog.label,
      text: words(dialog),
      facts: Object.fromEntries([...dialog.querySelectorAll('ocelle-fact')].map((fact) => [fact.label, words(fact)])),
      actions: [...dialog.querySelectorAll('ocelle-button')].filter((button) => button.checkVisibility()).map(words),
    };
  });

/** The words of the open modal; it fails by an assertion if there is none. */
export async function modalText(page) {
  const open = await modal(page);
  assert.ok(open !== null, 'a modal is open');
  return `${open.title} ${open.text}`;
}

/** The words of the selected tab, or null without tabs. */
export const selectedTab = (page) =>
  page.evaluate(() => {
    const tab = document.querySelector('studio-rules-screen').shadowRoot.querySelector('ocelle-tab[aria-selected="true"]');
    return tab?.textContent.replace(/\s+/g, ' ').trim() ?? null;
  });

/** Gives the focus to the selected tab, as Tab would from outside of the screen. */
export const focusTab = (page) =>
  page.evaluate(() => document.querySelector('studio-rules-screen').shadowRoot.querySelector('ocelle-tab[aria-selected="true"]')?.focus());

/**
 * Records every text that a live region gets, from now on. The library empties a region again, so it is recorded here. The
 * page is used for one test after another, so what was heard before is forgotten, and there is one listener.
 */
const listen = (page) =>
  page.evaluate(() => {
    const isListening = window.rulesSaid !== undefined;
    window.rulesSaid = [];
    if (isListening) return;
    const last = new WeakMap();
    const visit = (root) => {
      for (const element of root.querySelectorAll('*')) {
        if (element.shadowRoot) visit(element.shadowRoot);
        const politeness = element.getAttribute('aria-live');
        if (politeness === null || politeness === 'off') continue;
        const text = element.textContent.trim();
        if (text !== '' && text !== last.get(element)) window.rulesSaid.push(text);
        last.set(element, text);
      }
    };
    const look = () => {
      visit(document);
      requestAnimationFrame(look);
    };
    look();
  });

/** What was announced since the page was opened, in order. */
export const announced = (page) => page.evaluate(() => [...window.rulesSaid]);

/** Waits until `words` are announced; if that does not happen, it fails by an assertion that names what was. */
export async function hears(page, words) {
  await page.waitForFunction((wanted) => window.rulesSaid.some((each) => each.includes(wanted)), words, { timeout: 4000 }).catch(() => {});
  const said = await announced(page);
  assert.equal(said.filter((each) => each.includes(words)).length, 1, `"${words}" is announced once; announced was: ${JSON.stringify(said)}`);
}

/** Selects the literal text in the modal that has the words `first`, up to the end of the one that has the words `last`. */
export async function selectTexts(page, first, last = first) {
  const isFound = await page.evaluate(
    ([from, to]) => {
      const texts = [...document.querySelector('studio-rules-screen').shadowRoot.querySelectorAll('ocelle-dialog [data-exact]')];
      const [start, end] = [from, to].map((words) => texts.find((text) => text.textContent.includes(words)));
      if (start === undefined || end === undefined) return false;
      window.getSelection().setBaseAndExtent(start, 0, end, end.childNodes.length);
      return true;
    },
    [first, last],
  );
  assert.ok(isFound, `the modal shows the texts "${first}" and "${last}"`);
}

/**
 * The marks of hidden characters in the modal, and those of them without a warning before them. The first line and the
 * notice about the state stand above the warning; for them it is enough that there is one.
 */
export const marksOf = (page) =>
  page.evaluate(() => {
    const dialog = document.querySelector('studio-rules-screen').shadowRoot.querySelector('ocelle-dialog');
    const warnings = [...dialog.querySelectorAll('[data-warning]')];
    const marks = [...dialog.querySelectorAll('[data-hidden]')];
    const isWarned = (mark) => warnings.some((each) => mark.closest('[data-start], [data-row]') !== null || (each.compareDocumentPosition(mark) & 4) !== 0);
    return { marks: marks.length, unwarned: marks.filter((mark) => !isWarned(mark)).length };
  });
