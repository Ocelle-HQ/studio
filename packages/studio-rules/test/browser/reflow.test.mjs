// 320 x 256 CSS pixels (FR-028, SC-006): what a window of 1280 x 1024 has left at 400 % zoom. The mosaic, the longest modal and
// the form do not scroll sideways, and each action is reached with the keyboard with its whole box in view.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
/* global document, window, getComputedStyle, ShadowRoot */
import { startGallery, supply, tooWide } from '../support/gallery.mjs';
import { DOCS_SITE, detail, five, preview, projects, proposal, publicVersion, read, refused, result, view } from '../support/data.mjs';
import { atRest, modal, openScreen, openTile, playHere, press } from '../support/screen.mjs';

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const SMALL = { width: 320, height: 256 };
const LONG_WORD = 'documentation-of-the-interface-and-of-everything-that-belongs-to-it';
const LONG_NAME = { ...DOCS_SITE, name: LONG_WORD };
const withLongName = projects().map((each) => (each.id === LONG_NAME.id ? { ...each, name: LONG_WORD } : each));

/**
 * Runs in the page. `all`: the name of each control that a person can use now; `at`: the one that has the focus, how many
 * pixels of its box are outside of the window or of a box that cuts it off without need, and the group of keys that it belongs to.
 */
function look() {
  const words = (node) => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const screen = document.querySelector('studio-rules-screen');
  const top = screen.shadowRoot.querySelector('ocelle-dialog[open]') ?? screen.shadowRoot;
  const isControl = (each) => each.matches('button, textarea, select, summary, ocelle-tab, ocelle-segment') && !each.matches(':disabled') && each.getAttribute('aria-disabled') !== 'true' && each.checkVisibility({ visibilityProperty: true });
  const found = [];
  const visit = (root) => {
    for (const each of root.querySelectorAll('*')) {
      if (isControl(each)) found.push(each);
      if (each.shadowRoot) visit(each.shadowRoot);
    }
  };
  if (top !== screen.shadowRoot) visit(top.shadowRoot);
  visit(top);
  const nameOf = (each) => {
    const host = each.getRootNode().host;
    const label = each.getAttribute('aria-label') ?? (host === undefined || host === screen ? '' : (host.label ?? ''));
    return `${each.localName}: ${label || words(each) || words(host)}`.slice(0, 80);
  };
  let at = document.activeElement;
  while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
  // Two controls with the same name are told apart by their order.
  const all = found.map(nameOf);
  const names = all.map((name, index) => `${name} (${all.slice(0, index).filter((each) => each === name).length + 1})`);
  if (at === null || !found.includes(at)) return { all: names, at: null };
  // A tile is pressed anywhere, not only on its text.
  const tile = at.getRootNode().host?.localName === 'ocelle-action-row' ? at.getRootNode().host : null;
  const box = (tile ?? at).getBoundingClientRect();
  let [left, upper, right, lower] = [0, 0, window.innerWidth, window.innerHeight];
  for (let each = at; each !== null; each = each.assignedSlot ?? each.parentElement ?? (each.getRootNode() instanceof ShadowRoot ? each.getRootNode().host : null)) {
    if (each === at || getComputedStyle(each).overflow === 'visible') continue;
    const clip = each.getBoundingClientRect();
    [left, upper, right, lower] = [Math.max(left, clip.left), Math.max(upper, clip.top), Math.min(right, clip.right), Math.min(lower, clip.bottom)];
  }
  const outside = Math.round(Math.max(0, left - box.left, upper - box.top, box.right - right, box.bottom - lower));
  // A tile with a long text can be higher than this window: then it fills the window.
  const tooHigh = tile === null ? 0 : Math.max(0, Math.round(box.height - window.innerHeight));
  return { all: names, at: { name: names[found.indexOf(at)], outside: outside - tooHigh, group: at.matches('ocelle-tab, ocelle-segment') ? at.parentElement.querySelectorAll(at.localName).length : 1 } };
}

/** Goes through everything with Tab, and with the arrows through tabs and segments, from the start to the start again. */
async function assertReached(page, what) {
  await atRest(page);
  assert.deepEqual(await tooWide(page), [], `${what}: nothing scrolls sideways`);
  const { all } = await page.evaluate(look);
  assert.ok(all.length > 1, `${what}: there are actions`);
  const stops = new Map();
  const take = (at) => at !== null && stops.set(at.name, at.outside);
  let first = null;
  for (let turn = 0; turn < all.length * 2 + 6; turn += 1) {
    await page.keyboard.press('Tab');
    const { at } = await page.evaluate(look);
    if (at !== null && at.name === first) break;
    first ??= at?.name ?? null;
    take(at);
    for (let more = 1; more < (at?.group ?? 1); more += 1) {
      await page.keyboard.press('ArrowRight');
      take((await page.evaluate(look)).at);
    }
    // Once around, so that the tab that was selected is so again.
    if ((at?.group ?? 1) > 1) await page.keyboard.press('ArrowRight');
  }
  assert.deepEqual(all.filter((name) => !stops.has(name)), [], `${what}: every action is reached`);
  assert.deepEqual([...stops].filter(([, outside]) => outside > 1), [], `${what}: the whole box of each is in view`);
  assert.deepEqual(await tooWide(page), [], `${what}: also after it`);
}

test('the mosaic', async () => {
  const [answered, ...others] = five();
  const waiting = [...others, proposal(publicVersion({ id: 'v-long-1', rule: 'r-long', text: `Read ${LONG_WORD} first. ${'A tile shows this much of a text. '.repeat(9)}`, project: LONG_NAME }))];
  const data = view({ projects: withLongName, proposals: read([answered, ...waiting]), details: [detail(answered, 5)], previews: [preview(answered, 6)] });
  await openScreen(gallery, { view: data }, async (page) => {
    // With a message above the tabs.
    await openTile(page, 'Dates are written out.');
    await press(page, 'Approve');
    await playHere(page, { close: true });
    await supply(page, { view: { ...data, proposals: read(waiting), results: [result(answered, 'approve', 9, { is: 'stored', version: null })] } });
    await assertReached(page, 'the mosaic');
  }, SMALL);
});

test('the longest modal, as it is and with the longest buttons, and the confirmation', async () => {
  await gallery.visit({ story: 'fixture-very-long-text' }, SMALL, async (page) => {
    await assertReached(page, 'the story');
    // No story has all of this: a long text and name, a refusal, and a yes without the public project.
    const of = publicVersion({ text: `${'Say what you do, and do what you say. '.repeat(250)}${LONG_WORD}`, project: LONG_NAME, paths: [`docs/${LONG_WORD}/${LONG_WORD}.md`] });
    await playHere(page, { close: true });
    await supply(page, { view: view({ projects: withLongName, proposals: read([proposal(of)]), details: [detail(of, 5)], previews: [preview(of, 6)] }) });
    await openTile(page, 'Say what you do');
    await press(page, 'Approve');
    await supply(page, { view: view({ projects: withLongName, proposals: read([proposal(of)]), details: [detail(of, 5)], previews: [preview(of, 6)], results: [result(of, 'approve', 9, refused('separate-yes'))] }) });
    await assertReached(page, 'after the refusal');
    await press(page, 'Reject');
    await assertReached(page, 'the confirmation');
  });
});

test('the form, with everything that it can have', async () => {
  const kinds = ['code', 'text', LONG_WORD, 'pictures'];
  const data = view({ projects: withLongName.map((each) => ({ ...each, kinds })) });
  await openScreen(gallery, { view: data }, async (page) => {
    await press(page, 'Add a rule');
    await assertReached(page, 'the empty form');
    await playHere(page, { field: 'text', value: 'Write it down.' }, { field: 'reason', value: 'So it is known.' }, { field: 'project', value: DOCS_SITE.id }, { more: true });
    await assertReached(page, 'the form with all fields');
    await press(page, 'Save and approve');
    await supply(page, { view: { ...data, results: [{ subject: { kind: 'form', rule: null }, action: 'save', order: 9, outcome: refused('separate-yes') }] } });
    await assertReached(page, 'after the refusal');
  }, SMALL);
});

test('the mouse goes down on a tile that is half below the window: nothing moves, and the tile opens', async () => {
  await openScreen(gallery, { view: view({ proposals: read(five()) }) }, async (page) => {
    const tile = page.locator('studio-rules-screen ocelle-action-row').filter({ hasText: 'Ask before you add a dependency.' });
    const topOf = () => tile.evaluate((each) => each.getBoundingClientRect().top);
    const { height } = await tile.boundingBox();
    await page.evaluate((by) => window.scrollBy(0, by), (await topOf()) + height / 2 - SMALL.height);
    const top = await topOf();
    assert.ok(top > 0 && top < SMALL.height - 10 && top + height > SMALL.height + 10, `half of the tile is below the window: ${top}, ${height}`);
    await page.mouse.move(SMALL.width / 2, (top + SMALL.height) / 2);
    await page.mouse.down();
    await atRest(page);
    assert.equal(await page.evaluate(() => document.querySelector('studio-rules-screen').shadowRoot.activeElement?.getAttribute('row-id')), 'v-dependency-1', 'the tile has the focus');
    assert.equal(await topOf(), top, 'it is where it was');
    await page.mouse.up();
    await atRest(page);
    assert.match((await modal(page))?.text ?? '', /Ask before you add a dependency\./);
  }, SMALL);
});
