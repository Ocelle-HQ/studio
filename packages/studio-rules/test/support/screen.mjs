// What the browser tests of `studio-rules-screen` share: opening the screen with data of their own, finding controls as a
// person finds them, and reading the focus, the tiles and what is announced. It looks through open shadow roots.
/* global window, document, customElements, CustomEvent, Event, InputEvent, MessageChannel, requestAnimationFrame */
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

// ---- many screens, or one that is used from here, on one page and with few trips to it ----
// What a person does is done in the page: the same controls are found by their words, and each step waits until nothing has an
// update to do. Tests of real keys, of the pointer and of motion use what is above.

/**
 * Runs in the page: plays each list of steps on a screen of its own, or the first list on the screen that is there
 * (`isOwn`), and gives what each look shows. A step is data, a tab, a tile, a press, a field, closing, or the focus.
 */
async function play({ scripts, isOwn = false }) {
  await customElements.whenDefined('studio-rules-screen');
  const words = (node) => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const seen = [];
  for (const steps of scripts) {
    const screen = isOwn ? document.querySelector('studio-rules-screen') : document.createElement('studio-rules-screen');
    if (!isOwn) document.body.append(screen);
    const root = () => screen.shadowRoot;
    const dialog = () => root().querySelector('ocelle-dialog[open]');
    const inner = (each) => each.shadowRoot?.querySelector('button, textarea, select') ?? each;
    // The browser takes the focus from a control that is disabled when it draws the page.
    const rest = async (isDrawn = false) => {
      for (let turn = 0; turn < 3; turn += 1) {
        await screen.updateComplete;
        await new Promise((resolve) => {
          const { port1, port2 } = new MessageChannel();
          port1.onmessage = resolve;
          port2.postMessage(0);
        });
      }
      if (isDrawn) for (let turn = 0; turn < 2; turn += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
    };
    const only = (all, what) => {
      if (all.length !== 1) throw new Error(`${all.length} of ${what} in: ${words(dialog() ?? root())}`);
      return all[0];
    };
    const isHere = (each) => each.checkVisibility();
    /**
     * Everything that the modal shows: each text, each fact with its name and each field with its value. Without the
     * controls, the first line, what the row and the last result say, and what a form shows only as new.
     */
    const contentOf = (open) => {
      const NEW = ['The proposal now', 'The version that counts now'];
      const isLeftOut = (each) =>
        each.matches('ocelle-button, option, ocelle-notice[data-row], [data-start]') || (open.querySelector('textarea, ocelle-form-textarea') !== null && each.matches('[data-stack]') && NEW.includes(words(each.firstElementChild)));
      const all = [];
      const visit = (node) => {
        if (node.nodeType === 3 && words(node) !== '') all.push(words(node));
        if (node.nodeType !== 1 || isLeftOut(node)) return;
        if (node.localName === 'ocelle-fact') return void all.push(`${node.label}: ${words(node)}`);
        if (node.localName.startsWith('ocelle-form-')) all.push(`${node.label}: ${node.localName === 'ocelle-form-select' ? [...node.querySelectorAll('option')].filter((each) => each.selected).map(words) : node.value}`);
        for (const each of node.childNodes) visit(each);
      };
      for (const each of open.childNodes) visit(each);
      return all;
    };
    const states = [];
    const show = () => {
      const open = dialog();
      const own = root().activeElement;
      return open === null
        ? null
        : {
            title: open.label,
            text: words(open),
            first: words(open.querySelector('[data-start]')),
            actions: [...open.querySelectorAll('ocelle-button')].map(words),
            isLost: document.activeElement === document.body || document.activeElement === null,
            isStart: own?.hasAttribute('data-start') === true,
            rows: [...open.querySelectorAll('[data-row]')].map((each) => ({ row: each.dataset.row, says: words(each) })),
            content: contentOf(open),
            parts: [...open.querySelectorAll('h3')].map((heading) => {
              const part = heading.closest('[data-stack]');
              return { heading: words(heading), text: words(part), facts: Object.fromEntries([...part.querySelectorAll('ocelle-fact')].map((each) => [each.label, words(each)])) };
            }),
          };
    };
    for (const step of steps) {
      if (step.data !== undefined) Object.assign(screen, step.data);
      if (step.tab !== undefined) root().querySelector('ocelle-tabs').dispatchEvent(new CustomEvent('ocelle-tabs-change', { detail: { value: step.tab } }));
      if (step.tile !== undefined) only([...root().querySelectorAll('ocelle-action-row')].filter((row) => row.getAttribute('row-id') === step.tile), step.tile).dispatchEvent(new CustomEvent('ocelle-action-row-activate'));
      if (step.words !== undefined) only([...root().querySelectorAll('ocelle-action-row')].filter((row) => isHere(row) && words(row).includes(step.words)), `a tile with "${step.words}"`).dispatchEvent(new CustomEvent('ocelle-action-row-activate'));
      if (step.press !== undefined) {
        const found = [...(dialog() ?? root()).querySelectorAll('ocelle-button, ocelle-segment')].filter((each) => isHere(each) && words(each) === step.press);
        // The steps end here if the press is not there.
        if (step.may === true && found.length === 0) break;
        const button = inner(only(found, step.press));
        // A person can press it, but nothing comes of it: a case that goes on from there would test something else.
        if (found[0].disabled === true || button.disabled === true) throw new Error(`"${step.press}" is disabled in: ${words(dialog() ?? root())}`);
        button.focus();
        button.click();
      }
      if (step.close === true) (dialog() ?? only([], 'an open modal')).dispatchEvent(new CustomEvent('ocelle-dialog-close-request', { cancelable: true }));
      if (step.field !== undefined) {
        const field = inner(only([...dialog().querySelectorAll(`[data-field="${step.field}"]`)], step.field));
        field.value = step.value;
        field.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (step.more === true) dialog().querySelector('ocelle-disclosure').open = true;
      await rest();
      if (step.focus !== undefined) {
        const control = step.focus === 'close' ? [...dialog().shadowRoot.querySelectorAll('button')][0] : only([...dialog().querySelectorAll(step.focus)], step.focus);
        (control.localName === 'ocelle-disclosure' ? (control.querySelector('summary') ?? control.shadowRoot.querySelector('summary')) : inner(control)).focus();
        if (document.activeElement !== screen) throw new Error(`${step.focus} cannot have the focus`);
      }
      // `look: 'words'`: only what is there, without waiting for the focus.
      if (step.look !== undefined) {
        if (step.look === true) await rest(true);
        states.push(show());
      }
    }
    seen.push(states);
    if (!isOwn) screen.remove();
  }
  return seen;
}

/** What each of these screens shows: a list of states for each. */
export const playAll = (gallery, scripts) => gallery.visit({ story: 'screen-reading' }, { height: 100 }, (page) => page.evaluate(play, { scripts }));

/** These steps on the screen of the open story: what each look shows. */
export const playHere = async (page, ...steps) => (await page.evaluate(play, { scripts: [steps], isOwn: true }))[0];
