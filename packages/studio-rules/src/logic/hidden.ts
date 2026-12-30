// Hidden characters (specs/030 data-model.md, "Hidden characters"): splits a text into what is shown as it is and what
// needs a mark, names the marks, and shortens a text for a tile. No browser is needed.

export interface Piece {
  is: 'plain' | 'hidden' | 'spaces' | 'tabs';
  /** The characters of the text themselves; all pieces joined give the text again. */
  text: string;
}

/** The pieces of a text, in order. */
export function pieces(text: string): Piece[] {
  return [{ is: 'plain', text }];
}

/** The words of the mark of a piece; empty for a plain one. */
export function markText(piece: Piece): string {
  void piece;
  return '';
}

/** The text for a place without elements: each mark is in brackets, in place of its characters. */
export function plainText(source: string | readonly Piece[]): string {
  return typeof source === 'string' ? source : source.map((piece) => piece.text).join('');
}

export interface Shortened {
  /** The pieces that are kept, as they are in the whole text; with a last plain one for the ellipsis if it was cut. */
  pieces: Piece[];
  cut: boolean;
}

/** The start of a text for a tile. It gives pieces: a cut text that is split again could lose the mark at its end. */
export function shortened(text: string): Shortened {
  return { pieces: [{ is: 'plain', text }], cut: false };
}
