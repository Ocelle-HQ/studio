// Hidden characters (specs/030 data-model.md, "Hidden characters"): splits a text into what is shown as it is and what
// needs a mark, names the marks, and shortens a text for a tile. No browser is needed.
import { HIDDEN_CHARACTER_NAMES, characterByNumber, spacesMark, tabsMark } from '../defaults/words.ts';

export interface Piece {
  is: 'plain' | 'hidden' | 'spaces' | 'tabs';
  /** The characters of the text themselves; all pieces joined give the text again. */
  text: string;
}

/** By property: a property does not miss what no list names. `Cn`: Unicode gives this number no meaning. */
const HIDDEN = /^[\p{Default_Ignorable_Code_Point}\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Cn}]$/u;
/** Signs without ink that have none of these properties. */
const BLANK_SIGNS: ReadonlySet<string> = new Set(['\u2800', '\u{1D159}', '\u{16FE4}']);
/** Signs of `Cf` that a person sees. */
const VISIBLE_SIGNS = /^[\u0600-\u0605\u06DD\u070F\u0890\u0891\u08E2\u{110BD}\u{110CD}]$/u;
const SPACE = /^\p{Zs}$/u;
/** The longest ordinary emoji at a place. The `v` flag needs a newer target in a literal. */
const EMOJI = new RegExp('\\p{RGI_Emoji}', 'vy');
const TAG_CHARACTER = /[\u{E0020}-\u{E007F}]/u;
const BLANK_ROW = /[ \t]+/y;
const ONE_KIND = / +|\t+/g;
/** What a tile shows of a text, in UTF-16 units. */
const SHORT = 280;

function matchAt(pattern: RegExp, text: string, at: number): string {
  pattern.lastIndex = at;
  return pattern.exec(text)?.[0] ?? '';
}

/** The pieces of a text, in order. */
export function pieces(text: string): Piece[] {
  const found: Piece[] = [];
  const add = (is: Piece['is'], part: string): void => {
    const last = found.at(-1);
    if (is === 'plain' && last?.is === 'plain') last.text += part;
    else found.push({ is, text: part });
  };
  let before = '';
  for (let at = 0; at < text.length; at += before.length) {
    const row = matchAt(BLANK_ROW, text, at);
    if (row !== '') {
      for (const [part] of row.matchAll(ONE_KIND)) add(part.startsWith('\t') ? 'tabs' : row.length > 2 ? 'spaces' : 'plain', part);
      before = row;
      continue;
    }
    const emoji = matchAt(EMOJI, text, at);
    if (emoji !== '' && !TAG_CHARACTER.test(emoji)) {
      add('plain', emoji);
      before = emoji;
      continue;
    }
    const character = String.fromCodePoint(text.codePointAt(at)!);
    const next = text.charAt(at + character.length);
    const ordinary = character === '\n' || (character === '\r' && next === '\n') || VISIBLE_SIGNS.test(character);
    // Every space of the basic plane is one unit, so the units beside this one are enough.
    const inRow = SPACE.test(character) && (SPACE.test(next) || SPACE.test(before.slice(-1)));
    add(!ordinary && (inRow || HIDDEN.test(character) || BLANK_SIGNS.has(character)) ? 'hidden' : 'plain', character);
    before = character;
  }
  return found;
}

/** The words of the mark of a piece; empty for a plain one. */
export function markText(piece: Piece): string {
  if (piece.is === 'plain') return '';
  if (piece.is === 'spaces') return spacesMark(piece.text.length);
  if (piece.is === 'tabs') return tabsMark(piece.text.length);
  const codePoint = piece.text.codePointAt(0)!;
  return HIDDEN_CHARACTER_NAMES.get(codePoint) ?? characterByNumber(codePoint);
}

/** The text for a place without elements: each mark is in brackets, in place of its characters. */
export function plainText(source: string | readonly Piece[]): string {
  const parts = typeof source === 'string' ? pieces(source) : source;
  return parts.map((piece) => (piece.is === 'plain' ? piece.text : `[${markText(piece)}]`)).join('');
}

export interface Shortened {
  /** The pieces that are kept, as they are in the whole text; with a last plain one for the ellipsis if it was cut. */
  pieces: Piece[];
  cut: boolean;
}

/** The start of a text for a tile. It gives pieces: a cut text that is split again could lose the mark at its end. */
export function shortened(text: string): Shortened {
  const all = pieces(text);
  if (text.length <= SHORT) return { pieces: all, cut: false };
  const kept: Piece[] = [];
  let room = SHORT;
  for (const piece of all) {
    if (piece.text.length <= room) {
      kept.push(piece);
      room -= piece.text.length;
      continue;
    }
    if (piece.is === 'plain') {
      // The cluster that holds the first unit without room begins at the last boundary before it.
      const end = new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(piece.text).containing(room)?.index ?? 0;
      if (end > 0) kept.push({ is: 'plain', text: piece.text.slice(0, end) });
    }
    break;
  }
  return { pieces: [...kept, { is: 'plain', text: '\u2026' }], cut: true };
}
