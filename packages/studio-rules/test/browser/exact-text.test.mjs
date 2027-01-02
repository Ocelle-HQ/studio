// Literal text in the browser (plan D5, FR-007, FR-011, FR-012), on the gallery's self-test page `exact-text`: one text
// between two neighbours, once with marks as tags and once in brackets, and in both kinds of field.
/* global window, document, getComputedStyle, getSelection, navigator */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { axeProblems, startGallery, supply, tooWide, visibleWords } from '../support/gallery.mjs';

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

/** Opens the sample page with this text. */
const sample = (text, use, options = {}) =>
  gallery.visit({ selfTest: 'exact-text' }, options, async (page) => {
    await supply(page, { text });
    return use(page);
  });

/**
 * What is on the line with tags, in the order of the source: each character that a person sees, and each mark, with its
 * box. White space and hidden characters are left out: they have no place to compare.
 */
const placesOnLine = (page) =>
  page.evaluate(() => {
    const line = document.querySelector('gallery-exact-sample').shadowRoot.querySelector('[data-line="tags"]');
    const found = [];
    const box = (what, { left, right, top, bottom }) => ({ what, left, right, top, bottom });
    const walk = (node) => {
      if (node.nodeType === window.Node.TEXT_NODE) {
        for (let at = 0; at < node.data.length; at += 1) {
          if (!/[\p{L}\p{N}]/u.test(node.data[at])) continue;
          const range = document.createRange();
          range.setStart(node, at);
          range.setEnd(node, at + 1);
          found.push(box(node.data[at], range.getBoundingClientRect()));
        }
      } else if (node.localName === 'ocelle-pill-tag') {
        found.push(box(`mark: ${node.textContent.trim()}`, node.getBoundingClientRect()));
      } else {
        node.childNodes.forEach(walk);
      }
    };
    walk(line);
    return found;
  });

/** Hidden characters as escapes, so that the output of a failing test shows them and holds none. */
const escaped = (text) => text.replace(/[^\x20-\x7e]/gu, (each) => `\\u{${each.codePointAt(0).toString(16).toUpperCase()}}`);

const what = (places) => places.map((place) => escaped(place.what));
const fromLeft = (places) => [...places].sort((a, b) => a.left - b.left);
const oneLine = (places) => Math.min(...places.map((place) => place.bottom)) > Math.max(...places.map((place) => place.top));

test('markup and links are text: they add no element', async () => {
  const text = '<b>x</b> <a href="https://example.org">y</a> [z](https://example.org) <img src=x onerror=alert(1)>';
  await sample(text, async (page) => {
    const added = await page.evaluate(
      () => document.querySelector('gallery-exact-sample').shadowRoot.querySelectorAll('b, a, img').length,
    );
    assert.equal(added, 0);
    assert.ok((await visibleWords(page)).includes(text), 'the text is shown as it is');
  });
});

test('a mark stands after its character, between its neighbours', async () => {
  await sample('ab\u200Bcd', async (page) => {
    const places = await placesOnLine(page);
    assert.deepEqual(what(places), [...'before', 'a', 'b', 'mark: zero-width space', 'c', 'd', ...'after']);
    assert.deepEqual(what(fromLeft(places)), what(places));
    assert.ok(oneLine(places), 'the mark is in the line');
  });
});

test('rows of spaces and tabs have their mark with the number', async () => {
  await sample('a     b\tc\t\t\td', async (page) => {
    const places = await placesOnLine(page);
    assert.deepEqual(what(places), [...'before', 'a', 'mark: 5 spaces', 'b', 'mark: tab', 'c', 'mark: 3 tabs', 'd', ...'after']);
  });
});

test('the mark of a hidden character is a warning; one for ordinary spaces and tabs is not (FR-011)', async () => {
  await sample('a\u200Bb\u0007c\u2003\u2003d\u202Ee     f\tg\t\t\th', async (page) => {
    const marks = await page.evaluate(() =>
      [...document.querySelector('gallery-exact-sample').shadowRoot.querySelectorAll('[data-line="tags"] ocelle-pill-tag')].map((tag) => [
        tag.textContent.trim(),
        tag.getAttribute('status') === 'warning' ? 'warning' : 'no warning',
      ]),
    );
    const warns = marks.map(([name, status]) => `${name}: ${status}`);
    assert.deepEqual(warns.slice(-3), ['5 spaces: no warning', 'tab: no warning', '3 tabs: no warning']);
    assert.ok(warns.length > 6, warns.join());
    assert.deepEqual(warns.slice(0, -3).filter((each) => !each.endsWith(': warning')), []);
  });
});

test('the original character stays in the page, alone in its box before the mark', async () => {
  const text = 'a\u200B\u202Eb';
  await sample(text, async (page) => {
    const boxes = await page.evaluate(() =>
      [...document.querySelector('gallery-exact-sample').shadowRoot.querySelectorAll('[data-line="tags"] [data-hidden]')].map((each) => ({
        text: each.textContent,
        next: each.nextElementSibling?.localName,
      })),
    );
    assert.deepEqual(
      boxes.map(({ text: own, next }) => `${escaped(own)}, then ${next}`),
      ['\\u{200B}, then ocelle-pill-tag', '\\u{202E}, then ocelle-pill-tag'],
    );
  });
});

for (const [name, character, mark] of [
  ['U+202E', '\u202E', 'right-to-left override'],
  ['U+2066', '\u2066', 'left-to-right isolate'],
  ['a stray U+2069', '\u2069', 'pop directional isolate'],
]) {
  test(`${name} moves neither the text, nor its mark, nor the neighbour`, async () => {
    await sample(`one ${character}two 34`, async (page) => {
      const places = await placesOnLine(page);
      assert.deepEqual(what(places), [...'before', ...'one', `mark: ${mark}`, ...'two', '3', '4', ...'after']);
      assert.ok(oneLine(places), 'everything is in one line');
      assert.deepEqual(what(fromLeft(places)), what(places), 'the order on the screen is the order of the text');
    });
  });
}

// In a left-to-right text an isolate changes nothing that a person sees. In a right-to-left one with a number it does: the
// number would stand on the other side of the word.
for (const [name, character, mark] of [
  ['U+2066', '\u2066', 'left-to-right isolate'],
  ['a stray U+2069', '\u2069', 'pop directional isolate'],
]) {
  test(`${name} does not turn the rest of a right-to-left text`, async () => {
    await sample(`\u05D0${character}\u05D1 12`, async (page) => {
      const places = await placesOnLine(page);
      assert.ok(oneLine(places), 'everything is in one line');
      const [first, second] = ['\u05D0', '\u05D1'].map(escaped);
      assert.deepEqual(what(fromLeft(places)), [...'before', '1', '2', second, `mark: ${mark}`, first, ...'after']);
    });
  });
}

test('direction characters together reach no neighbour', async () => {
  await sample('x\u2069\u202Ey\u2066\u202Az', async (page) => {
    const places = await placesOnLine(page);
    assert.equal(places.filter((place) => place.what.startsWith('mark: ')).length, 4);
    assert.deepEqual(what(fromLeft(places)), what(places));
  });
});

test('a right-to-left text that begins with a hidden character stays right-to-left', async () => {
  const hebrew = '\u05D0\u05D1\u05D2';
  await sample(`\u200B${hebrew}`, async (page) => {
    const places = await placesOnLine(page);
    assert.deepEqual(what(places), [...'before', 'mark: zero-width space', ...[...hebrew].map(escaped), ...'after']);
    const text = places.slice(6, 10);
    assert.deepEqual(what(fromLeft(text)), what(text).reverse(), 'the text runs from right to left, its mark first');
    const direction = await page.evaluate(() =>
      getComputedStyle(document.querySelector('gallery-exact-sample').shadowRoot.querySelector('[data-line="tags"] [data-exact]')).direction,
    );
    assert.equal(direction, 'rtl');
  });
});

test('a left-to-right text beside it stays left-to-right', async () => {
  await sample('\u200Babc', async (page) => {
    const places = await placesOnLine(page);
    assert.deepEqual(what(fromLeft(places)), [...'before', 'mark: zero-width space', ...'abc', ...'after']);
  });
});

test('a mark is ordinary text in the accessibility tree', async () => {
  await sample('ab\u200Bcd', async (page) => {
    const tree = await page.locator('gallery-exact-sample [data-line="tags"]').ariaSnapshot();
    assert.match(tree, /ab.*zero-width space.*cd/s);
    assert.deepEqual(await axeProblems(page), []);
  });
});

test('in a tile the words of a mark are in brackets, without a tag', async () => {
  await sample('ab\u200Bcd', async (page) => {
    const line = page.locator('gallery-exact-sample [data-line="brackets"]');
    assert.equal(await line.locator('ocelle-pill-tag').count(), 0);
    assert.match(escaped(await line.innerText()), /^ab(\\u\{200B\})?\[zero-width space\]cd$/);
  });
});

test('in a tile too a right-to-left text that begins with a hidden character stays right-to-left', async () => {
  await sample('\u200B\u05D0\u05D1\u05D2', async (page) => {
    const direction = await page.evaluate(() =>
      getComputedStyle(document.querySelector('gallery-exact-sample').shadowRoot.querySelector('[data-line="brackets"] [data-exact]')).direction,
    );
    assert.equal(direction, 'rtl', 'the English words of the mark do not count for the direction');
  });
});

test('line breaks are kept, and a long word wraps', async () => {
  await sample(`one\ntwo ${'x'.repeat(400)}`, async (page) => {
    const places = await placesOnLine(page);
    const [first, second] = [places.find((place) => place.what === 'n'), places.find((place) => place.what === 'w')];
    assert.ok(second.top >= first.bottom, 'the second line is below the first');
    assert.deepEqual(await tooWide(page), []);
  }, { width: 390 });
});

// ---- copying ----

const CLIPBOARD = { permissions: ['clipboard-read', 'clipboard-write'] };
const EVERYTHING = 'a  b\u200Bc\u00A0\u00A0d\rX\ne     f\tg \u202Eh\u2066i\u2069j\u2028k \u2764\uFE0F <b>l</b>';

/** Copies with the keyboard, as a person does, and gives what is on the clipboard then. */
async function copy(page) {
  await page.evaluate(() => navigator.clipboard.writeText('nothing was copied'));
  await page.keyboard.press('Control+C');
  return page.evaluate(() => navigator.clipboard.readText());
}

/** Selects from before the first to after the last of the given parts of the line with tags. */
const select = (page, from, to) =>
  page.evaluate(
    ([first, last]) => {
      const line = document.querySelector('gallery-exact-sample').shadowRoot.querySelector('[data-line="tags"]');
      const end = line.querySelector(last);
      getSelection().setBaseAndExtent(line.querySelector(first), 0, end, end.childNodes.length);
    },
    [from, to],
  );

test('a copied text equals the original, character for character', async () => {
  await sample(EVERYTHING, async (page) => {
    await select(page, '[data-text]', '[data-text]');
    assert.equal(escaped(await copy(page)), escaped(EVERYTHING));
  }, CLIPBOARD);
});

test('a selection that begins and ends outside the text has no mark either', async () => {
  await sample('ab\u200B\u00A0\u00A0cd', async (page) => {
    await select(page, '[data-before]', '[data-after]');
    assert.equal(escaped(await copy(page)), escaped('before ab\u200B\u00A0\u00A0cd after'));
  }, CLIPBOARD);
});

test('a selection in the middle of the text gives only that part', async () => {
  await sample('abc\u200Bdef', async (page) => {
    const places = await placesOnLine(page);
    const [from, to] = [places.find((place) => place.what === 'b' && place.left > places[5].right), places.find((place) => place.what === 'd')];
    const middle = (from.top + from.bottom) / 2;
    await page.mouse.move(from.left + 0.5, middle);
    await page.mouse.down();
    await page.mouse.move(to.right - 0.5, middle, { steps: 5 });
    await page.mouse.up();
    assert.equal(escaped(await copy(page)), escaped('bc\u200Bd'));
  }, CLIPBOARD);
});

/** The kinds of data on the clipboard. The browser's own copy has HTML too; the listener puts only text there. */
const kindsCopied = (page) => page.evaluate(async () => (await navigator.clipboard.read()).flatMap((item) => [...item.types]).sort());

test('a selection beside the text is copied by the browser itself, one in the text by the listener', async () => {
  await sample('ab\u200Bcd', async (page) => {
    await select(page, '[data-before]', '[data-before]');
    assert.equal((await copy(page)).trim(), 'before');
    assert.deepEqual(await kindsCopied(page), ['text/html', 'text/plain']);
    await select(page, '[data-text]', '[data-text]');
    await copy(page);
    assert.deepEqual(await kindsCopied(page), ['text/plain']);
  }, CLIPBOARD);
});

test('two blocks are two lines, and the white space of a template is copied as the one space that is shown', async () => {
  await sample('a\u200Bb', async (page) => {
    await page.evaluate(() => {
      const root = document.querySelector('gallery-exact-sample').shadowRoot;
      const last = root.querySelector('[data-line="brackets"]');
      getSelection().setBaseAndExtent(root.querySelector('[data-before]'), 0, last, last.childNodes.length);
    });
    assert.equal(escaped(await copy(page)), escaped('before a\u200Bb after\na\u200Bb'));
  }, CLIPBOARD);
});

test('a selection that ends outside of the element is copied by the browser: nothing outside is lost', async () => {
  await sample('ab\u200Bcd', async (page) => {
    await page.evaluate(() => {
      const outside = document.createElement('p');
      outside.textContent = 'outside of the element';
      document.querySelector('[data-story]').append(outside);
      const text = document.querySelector('gallery-exact-sample').shadowRoot.querySelector('[data-text]');
      // From the inside to the outside: only then does the event reach the listener.
      getSelection().setBaseAndExtent(text, 0, outside, 1);
    });
    assert.match(await copy(page), /ab.*cd.*outside of the element$/s);
  }, CLIPBOARD);
});

// Engines differ in how a selection inside a shadow root is read. Each of these stands in for one of them.
for (const [what, standIn] of [
  [
    'an engine that takes the shadow roots as separate arguments',
    () => {
      const native = window.Selection.prototype.getComposedRanges;
      window.Selection.prototype.getComposedRanges = function (...roots) {
        if (roots.some((root) => !(root instanceof window.ShadowRoot))) throw new TypeError('made up: an argument is no shadow root');
        return native.call(this, { shadowRoots: roots });
      };
    },
  ],
  ['an engine without getComposedRanges', () => delete window.Selection.prototype.getComposedRanges],
]) {
  test(`copying gives the text without marks in ${what}`, async () => {
    await sample(EVERYTHING, async (page) => {
      await page.evaluate(standIn);
      await select(page, '[data-text]', '[data-text]');
      assert.equal(escaped(await copy(page)), escaped(EVERYTHING));
    }, CLIPBOARD);
  });
}

for (const [label, text] of [
  ['Several lines', 'a\u200Bb\u00A0\u00A0c\nd     e\tf\u202Eg'],
  ['One line', 'a\u200Bb\u00A0\u00A0c     d\u202Ee'],
]) {
  test(`copying from the field "${label}" gives its own text`, async () => {
    await sample(text, async (page) => {
      await page.getByLabel(label, { exact: true }).focus();
      await page.keyboard.press('Control+A');
      assert.equal(escaped(await copy(page)), escaped(text));
    }, CLIPBOARD);
  });
}
