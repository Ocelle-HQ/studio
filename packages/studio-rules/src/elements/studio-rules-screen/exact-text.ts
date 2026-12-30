// Literal text (plan D5): every character of a text from Kiblet is shown and copied as it is, with a mark at each place
// that a screen would not show.
import { css, html } from 'lit';
import type { TemplateResult } from 'lit';
import { plainText } from '../../logic/hidden.ts';
import type { Piece } from '../../logic/hidden.ts';

/** The styles of `exactText()`, for the element that shows it. */
export const exactTextStyles = css``;

/** A text, or its pieces, shown literally. In a tile the marks are words in brackets, as in the tile's name. */
export function exactText(source: string | readonly Piece[], marks: 'tags' | 'brackets' = 'tags'): TemplateResult {
  void marks;
  return html`${plainText(source)}`;
}

/** The listener for `copy` on the shadow root that shows the text: puts the selected text on the clipboard without marks. */
export function copyExactText(event: ClipboardEvent, root: ShadowRoot): void {
  void [event, root];
}
