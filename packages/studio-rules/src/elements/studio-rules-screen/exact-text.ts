// Literal text (plan D5): every character of a text from Kiblet is shown and copied as it is, with a mark at each place
// that a screen would not show.
import '@ocelle/elements/ocelle-pill-tag.js';
import { css, html, nothing } from 'lit';
import type { TemplateResult } from 'lit';
import { markText, pieces } from '../../logic/hidden.ts';
import type { Piece } from '../../logic/hidden.ts';

/** The styles of `exactText()`, for the element that shows it. */
export const exactTextStyles = css`
  [data-exact] {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  /* A box of its own is atomic for the direction rules: the character cannot turn the text around it. */
  [data-hidden] {
    display: inline-block;
  }
`;

type Marks = 'tags' | 'brackets';

// The templates have no white space between their parts: it would be shown as a part of the text.
function mark(piece: Piece, marks: Marks): TemplateResult {
  return marks === 'tags'
    ? html`<ocelle-pill-tag data-mark dir="ltr" density="compact" variant="badge" status=${piece.is === 'hidden' ? 'warning' : nothing}>${markText(piece)}</ocelle-pill-tag>`
    : html`<span data-mark dir="ltr">[${markText(piece)}]</span>`;
}

function shown(piece: Piece, marks: Marks): TemplateResult {
  if (piece.is === 'plain') return html`${piece.text}`;
  if (piece.is === 'hidden') return html`<span data-hidden>${piece.text}</span>${mark(piece, marks)}`;
  return html`${piece.text}${mark(piece, marks)}`;
}

/** A text, or its pieces, shown literally. In a tile the marks are words in brackets, as in the tile's name. */
export function exactText(source: string | readonly Piece[], marks: Marks = 'tags'): TemplateResult {
  const parts = typeof source === 'string' ? pieces(source) : source;
  return html`<span data-exact dir="auto">${parts.map((piece) => shown(piece, marks))}</span>`;
}

/** What is selected inside `root`. An engine without `getComposedRanges` has the selection on the shadow root itself. */
function selectedPart(root: ShadowRoot): AbstractRange | null {
  const selection = root.ownerDocument.getSelection();
  if (selection && 'getComposedRanges' in selection) {
    try {
      return selection.getComposedRanges({ shadowRoots: [root] })[0] ?? null;
    } catch {
      // The older form takes the shadow roots as separate arguments, and refuses an object.
      const older = selection as unknown as { getComposedRanges(...roots: ShadowRoot[]): StaticRange[] };
      return older.getComposedRanges(root)[0] ?? null;
    }
  }
  const own = (root as ShadowRoot & { getSelection?: () => Selection | null }).getSelection?.();
  return own && own.rangeCount > 0 ? own.getRangeAt(0) : null;
}

function blockOf(node: Node): Element | null {
  let each = node.parentElement;
  while (each && getComputedStyle(each).display.startsWith('inline')) each = each.parentElement;
  return each;
}

/** Whether `node` comes after a place in the same tree. A text node that is the place itself is not asked for. */
function isAfter(node: Text, container: Node, offset: number): boolean {
  const next = container.contains(node) ? container.childNodes[offset] : container;
  if (!next) return false;
  return next === node || (next.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

/** The listener for `copy` on the shadow root that shows the text: puts the selected text on the clipboard without marks. */
export function copyExactText(event: ClipboardEvent, root: ShadowRoot): void {
  // In a form field the browser's own copy is right.
  if (event.composedPath().some((each) => each instanceof HTMLInputElement || each instanceof HTMLTextAreaElement)) return;
  const selected = selectedPart(root);
  if (!selected || !event.clipboardData) return;
  const { startContainer, startOffset, endContainer, endOffset } = selected;
  // A selection that goes beyond this root has text that is not known here: the browser copies it.
  if (!root.contains(startContainer) || !root.contains(endContainer)) return;

  let copied = '';
  let block: Element | null | undefined;
  let literal = false;
  const texts = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode as Text;
    const from = node === startContainer ? startOffset : isAfter(node, startContainer, startOffset) ? 0 : node.length;
    const to = node === endContainer ? endOffset : isAfter(node, endContainer, endOffset) ? 0 : node.length;
    if (from >= to) continue;
    const inLiteral = node.parentElement?.closest('[data-exact]') != null;
    literal ||= inLiteral;
    if (node.parentElement?.closest('[data-mark]')) continue;
    const own = blockOf(node);
    let text = node.data.slice(from, to);
    // Outside a literal text, white space is only the layout of a template: the screen shows at most one space.
    if (!inLiteral) text = text.replace(/\s+/g, ' ');
    if (!inLiteral && own !== block) text = text.trimStart();
    if (text === '') continue;
    // Two blocks, such as two fields of a rule, are two lines.
    if (copied !== '' && own !== block) copied += '\n';
    block = own;
    copied += text;
  }
  if (!literal) return;
  event.clipboardData.setData('text/plain', copied);
  event.preventDefault();
}
