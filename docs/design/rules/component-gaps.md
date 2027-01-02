# What the Ocelle library cannot draw for the Rules screens

For the design library. Each row was compared with the vendored build ([VENDOR.json](../../../vendor/ocelle/VENDOR.json))
and with the code of `packages/studio-rules`. The screens use the nearest element that exists and only layout styles of
their own. A row ends when the library has the part and the screens use it. No issue was opened from here.

## Tiles

| The mockup shows | The screens take | The library would need |
|---|---|---|
| A rule with high priority on a gold ground, with larger and bolder text (RUL-02) | The same tile over two columns, with the tag "High priority" | An emphasis for `ocelle-action-row`: a ground of its own and a larger title. Its `ground` only names what the tile lies on |
| Bold text in every tile | The regular weight | A weight for the title of `layout="card"` |
| Tags above the text | Tags below the text | A place for `tags` above the title |
| - | The screen scrolls a tile into view when the keyboard reaches it. In a low window the browser scrolls only the button inside it, and the rest of the tile with its focus frame stays outside. One edge of the frame can still touch the edge of the window | The whole tile with its frame scrolled into view on focus |

## Modals

| The mockup shows | The screens take | The library would need |
|---|---|---|
| A line with the project, the proposer and tags under the title (RUL-03, RUL-04) | The same line as the first one of the content | A slot for a description in the header of `ocelle-dialog` |
| Lines between header, content and buttons | No lines | Lines for the header and the footer |
| Buttons at the start of the footer | Buttons at the end | A choice of the side |
| - | The first line gets the focus. Its frame needs room, so a negative margin with a library token takes most of it back; the line still moves by 1 px | A focus frame for a line of text that takes no room |

## Facts, headings and boxes

| The mockup shows | The screens take | The library would need |
|---|---|---|
| Two facts in a row, each label beside its value, with lines between the rows (RUL-03) | `ocelle-facts` with `layout="grid"`: each label above its value, no lines | A grid whose cells have the label beside the value |
| Text with its usual spacing | `ocelle-facts` gives every value digits of equal width. In this font that also widens commas, full stops and colons: "Today , 09:12". The mockup has the same flaw. Rule texts and dates outside of the facts are not affected (specs/030, FR-027) | Digits of equal width only where a value asks for them |
| Headings such as "THE RULE, WORD FOR WORD" | `ocelle-section-header` with `variant="eyebrow"`; the comma stands apart from its word for the same reason | The same |
| The text of a rule in a light box with little padding; the old text paler than the new one (RUL-04) | `ocelle-card` with `inset` and `density="compact"`: a darker ground, more padding, and both texts in the same ink | A lighter inset ground, a smaller padding, and a muted text |
| - | Rule texts show every space and line break. No element fits: `ocelle-code-block` always reads from left to right. The styles are the exception E-47, in one file | An element, or a style, for literal text |

## Tabs

| The mockup shows | The screens take | The library would need |
|---|---|---|
| A line under the whole row of tabs | Only the line under the selected tab | A line for the row |
| Tabs that are not selected are paler | The same ink for all | A muted ink for them |
| A number beside the name (RUL-02) | The number is a part of the label | A slot for a number |

## The form

| The mockup shows | The screens take | The library would need |
|---|---|---|
| A text field for the kinds of work | The kinds of the project as `ocelle-pill-tag` toggles, in a group with a name | A choice of several values, with a label, a description and an error |
| The visible label "Counts for" over the two segments (RUL-09) | A text of our own over `ocelle-segmented-choice`, which has only a name for screen readers. It is a little larger than the labels of the fields, because project styles set no font sizes | A visible label, like the one of the form fields |
| - | Each segment is locked while a save is out. The library then shows none of them as pressed | `disabled` for the whole choice, and the chosen segment still shown |
| - | A select cuts off a chosen name that is too long, or with large text. The screens repeat it below the field then: "Chosen: ...". They cannot measure the field, so they estimate the width from the letters: the line is also there for some names that fit. It can be missing where the font of the library is not loaded and the other font is wider, and for rare signs that are wider than two small letters | A chosen value that wraps or is shown in full |

## Buttons, icons and colours

| The mockup shows | The screens take | The library would need |
|---|---|---|
| Icons on buttons, tags and places: a check, a check in a circle, refresh, layers, a warning sign, a clipboard and a project | The words alone | These icons. `folder`, `file`, `inbox` and `history` exist |
| - | "Stop this rule" and "Reject" cannot be taken back. They look like other buttons; a confirmation follows | A look for an action that cannot be taken back |
| - | With forced colours every `ocelle-notice` has the same frame, so a warning is told apart from a hint only by its words | A sign for each tone that does not depend on colour |
