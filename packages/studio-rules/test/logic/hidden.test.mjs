// Hidden characters: the table of pieces, the exceptions, the names of marks and the shortening
// (specs/030 data-model.md "Hidden characters", plan D5). Hidden characters are written as escapes.
import assert from 'node:assert/strict';
import test from 'node:test';
import { markText, pieces, plainText, shortened } from '../../src/logic/hidden.ts';

const plain = (text) => ({ is: 'plain', text });
const hidden = (text) => ({ is: 'hidden', text });
const spaces = (text) => ({ is: 'spaces', text });
const tabs = (text) => ({ is: 'tabs', text });

const hex = (text) => [...text].map((each) => each.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' ');
/** Hidden characters as escapes, so that the output of a failing test shows them and holds none. */
const escaped = (text) => text.replace(/[^\x20-\x7e]/gu, (each) => `\\u{${hex(each)}}`);
const readable = (parts) => parts.map((piece) => `${piece.is}: ${escaped(piece.text)}`);
const assertPieces = (actual, expected) => assert.deepEqual(readable(actual), readable(expected));
const assertShortened = (actual, expected, cut) => {
  assertPieces(actual.pieces, expected);
  assert.equal(actual.cut, cut);
};
const joined = (parts) => parts.map((piece) => piece.text).join('');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** One test for each row: what it is, the text, its pieces. */
function table(rows) {
  for (const [what, text, expected] of rows) {
    test(what, () => assertPieces(pieces(text), expected));
  }
}

// ---- the kinds of piece ----

table([
  ['an empty text has no piece', '', []],
  ['ordinary text is one piece, with its markup and line feeds', '<b>x</b> [a](b)\nnext', [plain('<b>x</b> [a](b)\nnext')]],
  ['a hidden character is a piece of its own', 'a\u200Bb', [plain('a'), hidden('\u200B'), plain('b')]],
  ['two hidden characters are two pieces', 'a\u200B\u200Bb', [plain('a'), hidden('\u200B'), hidden('\u200B'), plain('b')]],
  ['a hidden character at the start and at the end', '\u202Ea\u2069', [hidden('\u202E'), plain('a'), hidden('\u2069')]],
  ['one and two spaces are not marked, also not at the end of a line', 'a b  c  \nd  ', [plain('a b  c  \nd  ')]],
  ['three spaces are marked', 'a   b', [plain('a'), spaces('   '), plain('b')]],
  ['a row of spaces at the end of a line is marked', 'a     \nb', [plain('a'), spaces('     '), plain('\nb')]],
  ['a single tab is marked', 'a\tb', [plain('a'), tabs('\t'), plain('b')]],
  ['a row of tabs is one piece', '\t\t\ta', [tabs('\t\t\t'), plain('a')]],
  ['a tab after one space: only the tab is marked', 'a \tb', [plain('a '), tabs('\t'), plain('b')]],
  ['a mixed row of three has one piece for each kind in a row', 'a \t b', [plain('a'), spaces(' '), tabs('\t'), spaces(' '), plain('b')]],
  ['a longer mixed row', 'a  \t\tb', [plain('a'), spaces('  '), tabs('\t\t'), plain('b')]],
  ['a carriage return before a line feed is ordinary', 'a\r\nb', [plain('a\r\nb')]],
  ['a carriage return alone is hidden', 'a\rb', [plain('a'), hidden('\r'), plain('b')]],
  ['of two carriage returns before a line feed only the first is hidden', 'a\r\r\nb', [plain('a'), hidden('\r'), plain('\r\nb')]],
  ['a carriage return after a line feed is hidden', 'a\n\rb', [plain('a\n'), hidden('\r'), plain('b')]],
  ['a carriage return at the end of the text is hidden', 'a\r', [plain('a'), hidden('\r')]],
]);

// ---- unusual spaces: every one of them, alone and at each place of a row ----

const UNUSUAL_SPACES = [
  0x00a0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a, 0x202f, 0x205f, 0x3000,
].map((code) => String.fromCodePoint(code));

test('the list of unusual spaces is the one of Unicode', () => {
  const all = [];
  for (let code = 0x21; code <= 0xffff; code += 1) if (/^\p{Zs}$/u.test(String.fromCharCode(code))) all.push(String.fromCharCode(code));
  assert.deepEqual(UNUSUAL_SPACES.map(hex), all.map(hex));
});

/** The unusual spaces for which the pieces are not the expected ones. */
const wrongSpaces = (textOf, expectedOf) => UNUSUAL_SPACES.filter((each) => !same(pieces(textOf(each)), expectedOf(each))).map(hex);

for (const [what, textOf, expectedOf] of [
  ['alone between letters: not marked', (s) => `a${s}b`, (s) => [plain(`a${s}b`)]],
  ['alone at the start and at the end of the text: not marked', (s) => `${s}ab${s}`, (s) => [plain(`${s}ab${s}`)]],
  ['two of them with a letter between: not marked', (s) => `${s}a${s}`, (s) => [plain(`${s}a${s}`)]],
  ['at the start of a row', (s) => `a${s} b`, (s) => [plain('a'), hidden(s), plain(' b')]],
  ['in the middle of a row', (s) => `a ${s} b`, (s) => [plain('a '), hidden(s), plain(' b')]],
  ['at the end of a row', (s) => `a ${s}b`, (s) => [plain('a '), hidden(s), plain('b')]],
  ['two in a row: both', (s) => `a${s}${s}b`, (s) => [plain('a'), hidden(s), hidden(s), plain('b')]],
  ['next to another unusual one: both', (s) => `a${s}\u2009b`, (s) => [plain('a'), hidden(s), hidden('\u2009'), plain('b')]],
  ['a row at the end of the text', (s) => `a ${s}`, (s) => [plain('a '), hidden(s)]],
  ['a row at the start of the text', (s) => `${s} a`, (s) => [hidden(s), plain(' a')]],
  ['after three ordinary spaces: both have a mark', (s) => `a   ${s}b`, (s) => [plain('a'), spaces('   '), hidden(s), plain('b')]],
  ['between two pairs of ordinary spaces: the pairs are not one row', (s) => `a  ${s}  b`, (s) => [plain('a  '), hidden(s), plain('  b')]],
]) {
  test(`an unusual space, ${what}`, () => assert.deepEqual(wrongSpaces(textOf, expectedOf), []));
}

// ---- every code point, by property ----

const BY_PROPERTY = /^[\p{Default_Ignorable_Code_Point}\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cn}]$/u;
const BLANK_SIGNS = [0x2800, 0x1d159, 0x16fe4];
// The signs of `Cf` that a person sees (data-model.md), and the line feed. A tab has a piece of its own.
const VISIBLE_SIGNS = [0x0600, 0x0601, 0x0602, 0x0603, 0x0604, 0x0605, 0x06dd, 0x070f, 0x0890, 0x0891, 0x08e2, 0x110bd, 0x110cd];
const TAB = 0x09;
const LINE_FEED = 0x0a;

test('every code point of the properties and every blank sign is hidden, except the named ones', () => {
  const wrong = [];
  let looked = 0;
  for (let code = 0; code <= 0x10ffff; code += 1) {
    if (code >= 0xd800 && code <= 0xdfff) continue;
    const character = String.fromCodePoint(code);
    if (!BY_PROPERTY.test(character) && !BLANK_SIGNS.includes(code)) continue;
    looked += 1;
    let expected = [plain('a'), hidden(character), plain('b')];
    if (code === TAB) expected = [plain('a'), tabs(character), plain('b')];
    if (code === LINE_FEED || VISIBLE_SIGNS.includes(code)) expected = [plain(`a${character}b`)];
    if (!same(pieces(`a${character}b`), expected)) wrong.push(hex(character));
  }
  assert.ok(looked > 100_000, `only ${looked} code points have one of the properties`);
  assert.deepEqual({ wrong: wrong.length, first: wrong.slice(0, 20) }, { wrong: 0, first: [] });
});

test('a code point without a meaning gets a mark with its number', () => {
  for (const [character, name] of [['\u0378', 'character U+0378'], ['\uFFFF', 'character U+FFFF'], ['\u{10FFFF}', 'character U+10FFFF']]) {
    assertPieces(pieces(`a${character}b`), [plain('a'), hidden(character), plain('b')]);
    assert.equal(markText(hidden(character)), name);
  }
});

test('no other code point of the basic plane is marked', () => {
  const wrong = [];
  for (let code = 0; code <= 0xffff; code += 1) {
    if (code >= 0xd800 && code <= 0xdfff) continue;
    const character = String.fromCharCode(code);
    if (BY_PROPERTY.test(character) || BLANK_SIGNS.includes(code)) continue;
    if (!same(pieces(`a${character}b`), [plain(`a${character}b`)])) wrong.push(hex(character));
  }
  assert.deepEqual(wrong.slice(0, 20), []);
});

// ---- emoji: the parts of an ordinary one are not marked, the same characters elsewhere are ----

const HEART = '\u2764\uFE0F';
const FAMILY = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
const EMOJI = {
  'with a variation selector': HEART,
  'a face with a variation selector': '\u263A\uFE0F',
  'a keycap': '1\uFE0F\u20E3',
  'a family, with joiners': FAMILY,
  'joiners and variation selectors': '\u{1F441}\uFE0F\u200D\u{1F5E8}\uFE0F',
  'with a skin colour': '\u{1F44D}\u{1F3FD}',
  'a flag of two letters': '\u{1F1E9}\u{1F1EA}',
};
for (const [what, emoji] of Object.entries(EMOJI)) {
  test(`an ordinary emoji is not marked: ${what}`, () => {
    assertPieces(pieces(emoji), [plain(emoji)]);
    assertPieces(pieces(`a${emoji}${emoji} b`), [plain(`a${emoji}${emoji} b`)]);
  });
}

const TAGS = ['\u{E0067}', '\u{E0062}', '\u{E0065}', '\u{E006E}', '\u{E0067}', '\u{E007F}'];
table([
  ['a variation selector after a letter is hidden', 'a\uFE0Fb', [plain('a'), hidden('\uFE0F'), plain('b')]],
  ['a second variation selector after an emoji is hidden', `${HEART}\uFE0Fb`, [plain(HEART), hidden('\uFE0F'), plain('b')]],
  ['the selector for the text form is hidden', '\u2764\uFE0Eb', [plain('\u2764'), hidden('\uFE0E'), plain('b')]],
  ['a variation selector after a digit without its keycap is hidden', '1\uFE0Fb', [plain('1'), hidden('\uFE0F'), plain('b')]],
  ['a joiner between letters is hidden', 'a\u200Db', [plain('a'), hidden('\u200D'), plain('b')]],
  ['a joiner that follows a whole emoji is hidden', `${FAMILY}\u200Db`, [plain(FAMILY), hidden('\u200D'), plain('b')]],
  ['a joiner between emoji that are no sequence is hidden', '\u{1F44D}\u200D\u{1F44D}', [plain('\u{1F44D}'), hidden('\u200D'), plain('\u{1F44D}')]],
  ['a flag made with tag characters: each tag is hidden', `\u{1F3F4}${TAGS.join('')}`, [plain('\u{1F3F4}'), ...TAGS.map(hidden)]],
  ['the non-joiner of a Persian word is hidden', '\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u0645', [plain('\u0645\u06CC'), hidden('\u200C'), plain('\u062E\u0648\u0627\u0647\u0645')]],
]);

// ---- joining the pieces gives the text (random texts, the same ones in each run) ----

const PARTS = [
  'a', 'b', 'word', '\u05E9', '\u0645', '1', '<b>', ' ', ' ', '  ', '   ', '\t', '\n', '\r', '\r\n', '\u00A0', '\u2009', '\u3000', '\u200B', '\u200C',
  '\u200D', '\uFE0F', '\u202E', '\u2066', '\u2069', '\u2028', '\u2800', '\u{1D159}', '\u{E0067}', '\u{E007F}', '\u{1F3F4}', '\u{1F468}', '\u{1F469}',
  '\u2764', '\u20E3', '\u{1F1E9}', '\u{1F3FD}', '\uD83D', '\uDC68', '\u0301', '\u0600',
];
function randomTexts(count) {
  // A small linear congruential generator: no run differs from another.
  let seed = 20261230;
  const next = (below) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return Math.floor((seed / 2147483648) * below);
  };
  return Array.from({ length: count }, () => Array.from({ length: next(14) }, () => PARTS[next(PARTS.length)]).join(''));
}

test('joining the pieces gives the text again, and no piece is empty', () => {
  for (const text of randomTexts(4000)) {
    const found = pieces(text);
    assert.equal(escaped(joined(found)), escaped(text));
    assert.ok(found.every((piece) => piece.text.length > 0), `an empty piece in ${hex(text)}`);
  }
});

// ---- the words of the marks ----

test('the names of marks', () => {
  const names = [
    [hidden('\u200B'), 'zero-width space'],
    [hidden('\u200C'), 'zero-width non-joiner'],
    [hidden('\u200D'), 'zero-width joiner'],
    [hidden('\u00AD'), 'soft hyphen'],
    [hidden('\u00A0'), 'no-break space'],
    [hidden('\u200E'), 'left-to-right mark'],
    [hidden('\u200F'), 'right-to-left mark'],
    [hidden('\u202E'), 'right-to-left override'],
    [hidden('\u2066'), 'left-to-right isolate'],
    [hidden('\u2069'), 'pop directional isolate'],
    [hidden('\r'), 'carriage return'],
    [hidden('\u2028'), 'line separator'],
    [spaces('     '), '5 spaces'],
    [spaces(' '), '1 space'],
    [tabs('\t'), 'tab'],
    [tabs('\t\t\t'), '3 tabs'],
    [plain('a'), ''],
  ];
  assert.deepEqual(names.map(([piece]) => markText(piece)), names.map(([, name]) => name));
});

test('a hidden character without a name of its own is named by its number', () => {
  assert.deepEqual(
    ['\u2063', '\u0007', '\u{E0067}', '\u{1D159}'].map((each) => markText(hidden(each))),
    ['character U+2063', 'character U+0007', 'character U+E0067', 'character U+1D159'],
  );
});

test('each unusual space has a name of its own', () => {
  const names = UNUSUAL_SPACES.map((each) => markText(hidden(each)));
  assert.deepEqual(names.filter((name) => !/^[a-z0-9-]+( [a-z0-9-]+)* (space|quad)$/.test(name) && name !== 'ogham space mark'), []);
  assert.equal(new Set(names).size, UNUSUAL_SPACES.length, names.join(', '));
});

// ---- places without elements ----

test('plainText has each mark in brackets, in place of its characters', () => {
  assert.equal(escaped(plainText('a\u200Bb')), escaped('a[zero-width space]b'));
  assert.equal(escaped(plainText('a     b\tc')), escaped('a[5 spaces]b[tab]c'));
  assert.equal(escaped(plainText(`<b>x</b> ${HEART}\r\n`)), escaped(`<b>x</b> ${HEART}\r\n`));
});

test('plainText of the pieces is the one of the text', () => {
  assert.equal(escaped(plainText([plain('a'), hidden('\u202E'), plain('b')])), escaped('a[right-to-left override]b'));
});

test('plainText leaves no hidden character', () => {
  const left = randomTexts(1000).filter((text) => pieces(plainText(text)).some((piece) => piece.is !== 'plain'));
  assert.deepEqual(left.slice(0, 5).map(hex), []);
});

// ---- shortening for a tile ----

const ELLIPSIS = plain('\u2026');

test('a text of up to 280 units is not cut', () => {
  assertShortened(shortened('a'.repeat(280)), [plain('a'.repeat(280))], false);
  assertShortened(shortened('a\u200Bb'), [plain('a'), hidden('\u200B'), plain('b')], false);
});

test('one unit more is cut at 280, with an ellipsis', () => {
  assertShortened(shortened('a'.repeat(281)), [plain('a'.repeat(280)), ELLIPSIS], true);
});

test('plain text of 10,000 characters is cut at 280', () => {
  const text = 'Keep each commit small. '.repeat(417).slice(0, 10_000);
  assertShortened(shortened(text), [plain(text.slice(0, 280)), ELLIPSIS], true);
});

test('one long word is cut inside', () => {
  const word = 'Rechtsschutz'.repeat(60);
  assertShortened(shortened(word), [plain(word.slice(0, 280)), ELLIPSIS], true);
});

test('an emoji across the limit is left out as a whole', () => {
  assertShortened(shortened(`${'a'.repeat(275)}${FAMILY} and more`), [plain('a'.repeat(275)), ELLIPSIS], true);
});

test('an emoji that ends at the limit is kept', () => {
  const text = `${'a'.repeat(280 - FAMILY.length)}${FAMILY}`;
  assertShortened(shortened(`${text} and more`), [plain(text), ELLIPSIS], true);
});

for (const [what, start, piece] of [
  ['a row of spaces', 278, spaces('     ')],
  ['a row of tabs', 278, tabs('\t\t\t\t')],
  ['a hidden character of two units', 279, hidden('\u{E0067}')],
]) {
  test(`${what} across the limit is left out, and never split`, () => {
    const text = `${'a'.repeat(start)}${piece.text}b`;
    assert.ok(text.length > 280 && start + piece.text.length > 280, 'the piece crosses the limit');
    assertShortened(shortened(text), [plain('a'.repeat(start)), ELLIPSIS], true);
  });
}

test('a hidden space at the limit keeps its mark, although the space beside it was cut off', () => {
  const text = `${'a'.repeat(279)}\u00A0\u00A0b`;
  assertShortened(shortened(text), [plain('a'.repeat(279)), hidden('\u00A0'), ELLIPSIS], true);
});
