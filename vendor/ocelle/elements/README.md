# @ocelle/elements

The Ocelle web components: standards-based custom elements (Lit 3) that work in any page, a server-rendered page
under a strict Content Security Policy, a Svelte shell or a desktop webview. This release has fifty-two elements:
`ocelle-icon`, with a set of eighteen icons, `ocelle-brand-mark`, the Ocelle rosette, `ocelle-notice`, a message box
that can announce itself, `ocelle-form-input`, a labelled text field that takes part in its form,
`ocelle-form-select`, a labelled native select for closed choices that takes part in its form, `ocelle-form-textarea`,
a labelled multiline field, `ocelle-scroller`, a horizontal strip that is a tab stop only while it overflows,
`ocelle-workflow-board` with its
`ocelle-workflow-lane`s, a row of lanes that scrolls inside itself when it is narrower than they are,
`ocelle-workflow-node`, a selectable workflow step with descriptive outcomes,
`ocelle-step-indicator`, an ordered progress list,
`ocelle-workflow-canvas`, a branching workflow map with named navigation,
`ocelle-list-detail`, a list beside its detail that collapses to one column by the space it has, `ocelle-dialog`, a
modal dialog, `ocelle-drawer`, a modal side drawer, `ocelle-tooltip`, a tooltip that shows a short text beside its
trigger, the layout elements `ocelle-section-header`, `ocelle-card`, `ocelle-page-header`, `ocelle-context-sidebar`
and `ocelle-personal-rail`, two controls that follow the control conventions below, `ocelle-button` and
`ocelle-action-row`, `ocelle-facts` with its item `ocelle-fact`, a label and value sheet, `ocelle-empty-state`, an
empty or loading panel, `ocelle-progress`, a progress bar, and the three status elements, `ocelle-status-indicator`, a
status dot, `ocelle-metric`, a label and its value, and `ocelle-pill-tag`, a state pill or a count badge that can also
be a toggle button or a link. It also has `ocelle-listbox` with its `ocelle-option` children,
`ocelle-tabs` with its `ocelle-tab` and `ocelle-tab-panel` children, `ocelle-segmented-choice` with its
`ocelle-segment` children, `ocelle-copy-field`, `ocelle-link`, `ocelle-disclosure`, `ocelle-code-block`, and the
app-frame elements `ocelle-app-shell`,
`ocelle-top-bar`, `ocelle-nav-item`, `ocelle-nav-pill`, `ocelle-breadcrumbs` and `ocelle-skip-link`.

Since 019 it also has `ocelle-data-table`, a native
table in a scroll region, `ocelle-event-timeline`, an event history, with its item `ocelle-timeline-event`, and
`ocelle-evidence-chain`, an evidence chain, with its item `ocelle-evidence-step`.

The elements need Chromium 135 or WebKit 17.4 and later (see Engines). Each element has its own entry point. A parent
element's entry point also defines the elements it owns as children, and the copy field's defines `ocelle-icon`.
Examples shows each selection and input element built into a screen, with no ARIA, `ResizeObserver` or clipboard code
of the host's own.

## Entry points

| Specifier | File | Defines |
|---|---|---|
| `@ocelle/elements` | `dist/index.js` | every element; for hosts with a bundler |
| `@ocelle/elements/ocelle-anchored-popover.js` | `dist/ocelle-anchored-popover.js` | `ocelle-anchored-popover` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-icon.js` | `dist/ocelle-icon.js` | `ocelle-icon` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-brand-mark.js` | `dist/ocelle-brand-mark.js` | `ocelle-brand-mark` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-notice.js` | `dist/ocelle-notice.js` | `ocelle-notice` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-form-input.js` | `dist/ocelle-form-input.js` | `ocelle-form-input` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-form-select.js` | `dist/ocelle-form-select.js` | `ocelle-form-select` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-form-textarea.js` | `dist/ocelle-form-textarea.js` | `ocelle-form-textarea` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-scroller.js` | `dist/ocelle-scroller.js` | `ocelle-scroller` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-workflow-board.js` | `dist/ocelle-workflow-board.js` | `ocelle-workflow-board` only, not the lane; for hosts with a bundler |
| `@ocelle/elements/ocelle-workflow-lane.js` | `dist/ocelle-workflow-lane.js` | `ocelle-workflow-lane` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-workflow-canvas.js` | `dist/ocelle-workflow-canvas.js` | `ocelle-workflow-canvas` and the `ocelle-workflow-node` it renders; for hosts with a bundler |
| `@ocelle/elements/ocelle-workflow-node.js` | `dist/ocelle-workflow-node.js` | `ocelle-workflow-node` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-step-indicator.js` | `dist/ocelle-step-indicator.js` | `ocelle-step-indicator` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-list-detail.js` | `dist/ocelle-list-detail.js` | `ocelle-list-detail` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-dialog.js` | `dist/ocelle-dialog.js` | `ocelle-dialog` and the `ocelle-icon` it renders; for hosts with a bundler |
| `@ocelle/elements/ocelle-drawer.js` | `dist/ocelle-drawer.js` | `ocelle-drawer` and the `ocelle-icon` it renders; for hosts with a bundler |
| `@ocelle/elements/ocelle-tooltip.js` | `dist/ocelle-tooltip.js` | `ocelle-tooltip` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-card.js` | `dist/ocelle-card.js` | `ocelle-card` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-section-header.js` | `dist/ocelle-section-header.js` | `ocelle-section-header` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-page-header.js` | `dist/ocelle-page-header.js` | `ocelle-page-header` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-context-sidebar.js` | `dist/ocelle-context-sidebar.js` | `ocelle-context-sidebar` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-personal-rail.js` | `dist/ocelle-personal-rail.js` | `ocelle-personal-rail` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-button.js` | `dist/ocelle-button.js` | `ocelle-button` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-action-row.js` | `dist/ocelle-action-row.js` | `ocelle-action-row` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-facts.js` | `dist/ocelle-facts.js` | `ocelle-facts` and its item `ocelle-fact`; for hosts with a bundler |
| `@ocelle/elements/ocelle-fact.js` | `dist/ocelle-fact.js` | `ocelle-fact` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-empty-state.js` | `dist/ocelle-empty-state.js` | `ocelle-empty-state` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-progress.js` | `dist/ocelle-progress.js` | `ocelle-progress` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-data-table.js` | `dist/ocelle-data-table.js` | `ocelle-data-table` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-event-timeline.js` | `dist/ocelle-event-timeline.js` | `ocelle-event-timeline` and its item `ocelle-timeline-event`; for hosts with a bundler |
| `@ocelle/elements/ocelle-timeline-event.js` | `dist/ocelle-timeline-event.js` | `ocelle-timeline-event` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-evidence-chain.js` | `dist/ocelle-evidence-chain.js` | `ocelle-evidence-chain` and its item `ocelle-evidence-step`; for hosts with a bundler |
| `@ocelle/elements/ocelle-evidence-step.js` | `dist/ocelle-evidence-step.js` | `ocelle-evidence-step` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-listbox.js` | `dist/ocelle-listbox.js` | `ocelle-listbox` and `ocelle-option`; for hosts with a bundler |
| `@ocelle/elements/ocelle-option.js` | `dist/ocelle-option.js` | `ocelle-option` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-tabs.js` | `dist/ocelle-tabs.js` | `ocelle-tabs`, `ocelle-tab` and `ocelle-tab-panel`; for hosts with a bundler |
| `@ocelle/elements/ocelle-tab.js` | `dist/ocelle-tab.js` | `ocelle-tab` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-tab-panel.js` | `dist/ocelle-tab-panel.js` | `ocelle-tab-panel` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-segmented-choice.js` | `dist/ocelle-segmented-choice.js` | `ocelle-segmented-choice` and `ocelle-segment`; for hosts with a bundler |
| `@ocelle/elements/ocelle-segment.js` | `dist/ocelle-segment.js` | `ocelle-segment` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-copy-field.js` | `dist/ocelle-copy-field.js` | `ocelle-copy-field` and `ocelle-icon`; for hosts with a bundler |
| `@ocelle/elements/ocelle-link.js` | `dist/ocelle-link.js` | `ocelle-link` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-nav-item.js` | `dist/ocelle-nav-item.js` | `ocelle-nav-item` and its compact label tooltip; for hosts with a bundler |
| `@ocelle/elements/ocelle-top-bar.js` | `dist/ocelle-top-bar.js` | `ocelle-top-bar`, its brand mark and its menu icon; for hosts with a bundler |
| `@ocelle/elements/ocelle-app-shell.js` | `dist/ocelle-app-shell.js` | `ocelle-app-shell` and its frame dependencies; for hosts with a bundler |
| `@ocelle/elements/ocelle-nav-pill.js` | `dist/ocelle-nav-pill.js` | `ocelle-nav-pill` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-breadcrumbs.js` | `dist/ocelle-breadcrumbs.js` | `ocelle-breadcrumbs` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-skip-link.js` | `dist/ocelle-skip-link.js` | `ocelle-skip-link` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-disclosure.js` | `dist/ocelle-disclosure.js` | `ocelle-disclosure` and the `ocelle-icon` it renders; for hosts with a bundler |
| `@ocelle/elements/ocelle-code-block.js` | `dist/ocelle-code-block.js` | `ocelle-code-block` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-status-indicator.js` | `dist/ocelle-status-indicator.js` | `ocelle-status-indicator` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-metric.js` | `dist/ocelle-metric.js` | `ocelle-metric` only; for hosts with a bundler |
| `@ocelle/elements/ocelle-pill-tag.js` | `dist/ocelle-pill-tag.js` | `ocelle-pill-tag` and the `ocelle-tooltip` it renders; for hosts with a bundler |
| `@ocelle/elements/browser.js` | `dist/browser/ocelle-elements.js` | every element, Lit inside; for hosts without a bundler |
| `@ocelle/elements/custom-elements.json` | `custom-elements.json` | the manifest, also named by the `customElements` field |

The entry points, and the browser build's file path, are public surface.

## Builds

The package ships two builds of the same element source.

The module build, `dist/*.js`, imports `lit` by a bare specifier and needs a bundler: it is for hosts with one, such
as Kitty Desktop. `lit` 3.3.3 is its one runtime dependency, pinned exactly.

The browser build, `dist/browser/ocelle-elements.js`, holds Lit, imports nothing and defines every element: it is for
hosts without a bundler, such as the Ocelle console. A host without a bundler copies `dist/browser/ocelle-elements.js`
out of the package, serves it by path and loads it with one same-origin `<script type="module" src>` and no import
map:

```html
<link rel="stylesheet" href="/assets/tokens.css">
<script type="module" src="/assets/ocelle-elements.js"></script>
<ocelle-icon name="close"></ocelle-icon>
```

An element written in the HTML before the script loads upgrades when it does; until then an element without
light-DOM content has an empty box, and one with light-DOM content shows that content as plain inline text. A page under
`script-src 'self'` cannot load the module build directly: nothing can map its bare `lit` import there (an inline
import map is an inline script). Both builds run under `default-src 'none'; script-src 'self'; style-src 'self'` with
no exception: no inline script, no inline style, no `eval`, no network request.

The browser build starts with a licence banner naming Apache-2.0, Lit's copyright and BSD-3-Clause licence, and
`THIRD_PARTY_NOTICES`, so a copy of the file keeps its notice. The full notices are in `THIRD_PARTY_NOTICES` and
`licenses/lit-BSD-3-Clause.txt` in the package.

## Tokens

Link `tokens.css` of `@ocelle/tokens` first. The elements read their sizes and colours from its custom properties by
inheritance and bundle none of them. The package declares it as a peer dependency, `"@ocelle/tokens": "workspace:0.0.0"`.
Linked without it, `--ocelle-icon-size` is undefined, so an icon is drawn at the SVG default size (300 × 300 px in a
paragraph). Linked without it, an `ocelle-brand-mark` is drawn at the SVG default size too, and its ring is not
painted.

## `ocelle-icon`

```html
<ocelle-icon name="close"></ocelle-icon>
<ocelle-icon name="close" label="Close"></ocelle-icon>
```

- `name` (attribute and property, reflected): the icon's name, exactly as listed in Icons. Any other value, an empty
  name or no name draws nothing and keeps the box, without an error or a console message.
- `label` (attribute and property, not reflected): the accessible name of a standalone meaningful icon, trimmed. Empty
  or whitespace-only counts as none. Without a label the icon is decorative: hidden from the accessibility tree, and it
  adds nothing to the name of the control or text around it.

The icon is drawn inline in its shadow root in `currentColor`, so it takes the colour of the text around it, and in
forced colours the system colour of its context. `ocelle-icon` reads the token `--ocelle-icon-size`: overriding it on
an ancestor resizes every icon in that subtree. A host rule that sets the icon's `inline-size` or `block-size` wins; in
a box that is not square the drawing is scaled to the smaller side and centred. `ocelle-icon` has no slot, event, CSS
part or CSS custom property.

## Icons

| Name | Mirrors | Consumer need |
|---|---|---|
| `chevron-start` | yes | back navigation; the start direction of scrollers and breadcrumbs |
| `chevron-end` | yes | the disclosure (#13); the end direction of scrollers and breadcrumbs |
| `chevron-up` | no | collapsing a disclosure (#13) and scrolling up |
| `chevron-down` | no | expanding a disclosure (#13), menus and selects |
| `arrow-start` | yes | going back to the previous screen |
| `arrow-end` | yes | the action row's trailing arrow (#7) |
| `menu` | no | the top bar's menu button (#12) |
| `close` | no | closing a dialog or drawer and dismissing (#16) |
| `folder` | no | kitty-mission-ui's Projects screen ("Open project") and the folders of the Artifact Viewer's file tree, replacing its dropped folder icon (spec-kitty-design#496) |
| `file` | no | the files of kitty-mission-ui's Artifact Viewer file tree (spec-kitty-design#496) |
| `search` | no | kitty-mission-ui's Artifact Viewer, replacing its own magnifier glyph (spec-kitty-design#496) |
| `table` | no | kitty-mission-ui's Artifact Viewer, replacing its own table glyph (spec-kitty-design#496) |
| `copy` | no | the copy field's control (#14) |
| `inbox` | no | opening the inbox |
| `history` | no | reviewing recent activity |
| `settings` | no | opening settings |
| `notifications` | no | reading notifications |
| `appearance` | no | choosing an appearance |

Every drawing is the project's own, on a 24-unit grid with one stroke width, round caps and joins, painted only in
`currentColor`. `chevron-start`, `chevron-end`, `arrow-start` and `arrow-end` follow the inline direction: under
right-to-left text (`dir="rtl"` on the icon or an ancestor) they are mirrored, so start points right and end points
left; the other icons are never mirrored. The package exports no list of the names; the manifest's type of `name` is
their union. The names are public surface: renaming or removing one is a major change, adding one a minor change.

## `ocelle-brand-mark`

```html
<ocelle-brand-mark></ocelle-brand-mark>
<ocelle-brand-mark ground="chrome"></ocelle-brand-mark>
<ocelle-brand-mark tone="mono"></ocelle-brand-mark>
<ocelle-brand-mark label="Ocelle"></ocelle-brand-mark>
```

`ocelle-brand-mark` draws the Ocelle rosette, a broken ring around an ochre spot, inline in its shadow root from tokens
only. By default it is for the main grounds (`color-canvas`, `color-sheet`, `color-pane`, `color-panel`,
`color-inspector`, `color-rail`, `color-inset`, `color-accent-low` and `color-hover-bg`): ring `--ocelle-color-ink`,
spot `--ocelle-color-accent`.

- `ground` (attribute and property, reflected): `chrome` for the dark chrome grounds `color-chrome` and
  `color-chrome-hover` (the top bar and the rails, in both themes): ring `--ocelle-color-chrome-ink`, spot
  `--ocelle-color-accent`.
- `tone` (attribute and property, reflected): `mono` paints ring and spot in `currentColor`, the colour of the text
  around the mark, on any ground; it wins over `ground`.
- `label` (attribute and property, not reflected): the accessible name of the mark, trimmed; empty or whitespace-only
  counts as none. Without a label the mark is decorative: hidden from the accessibility tree, as beside the product
  name in a top bar, which carries the name.

Any other value of `ground` or `tone` gives the default. The main-ground variant on the chrome, or the chrome variant on
a main ground, is a host mistake: it is documented, not detected. `ocelle-brand-mark` reads the tokens
`--ocelle-icon-size`, `--ocelle-color-ink`, `--ocelle-color-chrome-ink` and `--ocelle-color-accent`.

The mark is `--ocelle-icon-size` high and as wide as high: a host that sets only its `block-size` gets a square, in a
flex column too, and one that sets only its `inline-size` gets a box that is not square, with the drawing scaled to
the smaller side and centred. A host that sizes the mark by percentage needs a container of definite height: against
an indefinite one (a bar with only a minimum height, or a paragraph) the percentage acts as `auto` and the mark falls
back to the SVG default size, 300 × 300 px.

In forced colours the ring and the spot are painted in `currentColor` in every variant, the system colour of their
context. On the light main grounds the ochre spot measures 2.6:1: the ring carries the mark, and a host that needs
every part at 3:1 uses `tone="mono"`. `ocelle-brand-mark` has no slot, event, CSS part or CSS custom property.

## `ocelle-notice`

```html
<ocelle-notice tone="success">Saved.</ocelle-notice>
<ocelle-notice tone="danger" announce>
  <span slot="heading">Run failed</span>
  The lane stopped at step 3. <a href="/runs/7">View run 7</a>
</ocelle-notice>
<ocelle-notice size="compact" tone="warning">Disk almost full.</ocelle-notice>
```

`ocelle-notice` shows a message about a state or result in a box whose look follows its tone, with an optional
heading, in the regular or the compact size.

- `tone` (attribute and property, reflected): `info` (the default), `success`, `warning`, `danger` or `neutral`; any
  other value behaves as `info` and the property reads `"info"`, while the attribute keeps the value as written. The
  box's ground is `--ocelle-color-<tone>-bg`, with a bar of `--ocelle-bar-width` in `--ocelle-color-<tone>` along its
  inline-start edge; the text is `--ocelle-color-ink`. The bar and the ground differ from one tone to another only by
  colour, and not at all in forced colours, so the host's text must state the tone, as "Run failed" or "Saved." does:
  the look of the box alone does not tell a warning from a success.
- `size` (attribute and property, reflected): `regular` (the default) or `compact`; any other value behaves as
  `regular` and the property reads `"regular"`, while the attribute keeps the value as written. The compact size sets
  the text in `--ocelle-font-size-sm` and `--ocelle-line-height-compact`, the scale of the base styles' compact density,
  with a smaller padding.
- `announce` (boolean attribute and property, reflected): the notice announces its text once, politely for `info`,
  `success` and `neutral` and assertively for `warning` and `danger`.

Slots: `heading` (optional; only elements are assigned to it) and the default slot, the body. CSS parts: `heading` and
`body`. The notice has no event and no CSS custom property of its own. `ocelle-notice` reads the tokens
`--ocelle-color-<tone>`, `--ocelle-color-<tone>-bg`, `--ocelle-color-ink`, `--ocelle-radius-row`,
`--ocelle-bar-width`, `--ocelle-border-width`, `--ocelle-space-1` to `--ocelle-space-4`, `--ocelle-font-size-subhead`,
`--ocelle-font-size-sm`, `--ocelle-font-weight-strong`, `--ocelle-line-height-tight` and
`--ocelle-line-height-compact`. Slotted content keeps its own semantics and focus: the notice sets no `tabindex` and
traps no focus. Long unbroken text wraps inside the box at any character. In forced colours the box has a border of
`--ocelle-border-width` in `CanvasText`, the bar in `CanvasText` too, and the text is `CanvasText` on `Canvas`.

**Heading.** The heading is absent when no element is assigned to the `heading` slot or the text content of its
elements is empty or whitespace only: it then draws no box and leaves no gap, so a server template can write
`<span slot="heading"></span>` for a null heading. The rule reads text content only, so a heading whose only content is
an `ocelle-icon` or an `img` is absent, and a heading whose only text is inside an `aria-hidden="true"` element is drawn
but adds nothing to the announced text. A present heading is drawn above the body at `--ocelle-font-weight-strong`, in
`--ocelle-font-size-subhead` and `--ocelle-line-height-tight` with a gap of `--ocelle-space-2` (compact:
`--ocelle-font-size-sm`, `--ocelle-line-height-compact`, `--ocelle-space-1`).

**Announced text.** The announced text is the heading text, then the body text, joined by one space: the text nodes, the
`label` of an `ocelle-icon` and the `alt` of an `img`, skipping elements with `hidden` or `aria-hidden="true"` and
`script`, `style` and `template` elements. Other accessible names (`title`, a slotted element's `aria-label`) do not
count. For other slotted content (an element with `role="img"` and an `aria-label`, an `svg`, CSS-generated content,
content hidden by a host rule without `hidden`) the announced text is not specified.

**When it announces.** "Announced" in this library's tests means a change of a live region's text in Chromium's
accessibility tree, read from the states that Chromium can hand to assistive technology; no screen reader runs in the
tests. With `announce`, a notice announces its text when it is inserted after the page has loaded, when its `hidden`
is removed, and on each change of its text or of its politeness. A notice that is part of the page as first loaded is
not announced: one connected while `document.readyState` is `"loading"`, or upgraded by the registration of the
definition. A notice inserted after the build has loaded is announced, however it is inserted (`innerHTML`, a
`<template>`, a `DOMParser` document, an htmx swap or `document.createElement`). Load the build before any swap or
script inserts announcing notices: a notice upgraded by the registration does not announce. Setting `announce`, or a
host `role` of `alert` or `status`, on an existing notice announces nothing: its current text is the baseline for the
next change. Moving a notice within the page in one task, or a re-render, announces nothing; the same text set again,
or a change of whitespace only, is no change. Removing `announce` stops the announcements.

**How it announces.** The notice announces through a separate live region in its shadow root, visually hidden and
atomic, that never holds the visible content: a copy of the text is written into it `W` after the last trigger. `W` is
twice Chromium's accessibility serialisation delay, 150 ms once `document.readyState` is `"complete"` and 350 ms before
(`AXObjectCacheImpl::GetDeferredEventsDelay()` in `ax_object_cache_impl.cc`), so 300 ms after load and 700 ms before;
the region is empty for that time first, so a screen reader is handed the whole text as a change. The wait also ends
no earlier than `W` of the load state in which the region last became empty, counted from then, so a change right
after a first load is written no earlier than the pre-load `W` after the notice was first rendered (about 650 to 690
ms after the change on Chromium), since the tests' reading of Chromium's serialisation holds an empty state begun
before the load to the pre-load delay. Changes closer together than `W`, in one task or in different tasks, merge: only the final text is announced, once, and a text that
is back to the last announced text when the wait ends announces nothing. A text that keeps changing more often than
every `W` is not announced until it stops changing. A copy is held for `H`, 5000 ms, or until the next announcement but
at least `W`, and then removed. `H` is a chosen figure, not measured: the tests cannot see when a screen reader fetches
the text. For up to `H` a browse-mode user may meet the text twice, in the notice and in the copy.

**Host roles.** A host `role="alert"` announces assertively and `role="status"` politely whatever the tone, with or
without `announce`; with a role that gives the host's node no live politeness, such as `note`, `region` or `none`, the
notice behaves as with no role. The host's node keeps the role and is never a second live region. For a host
`role="alert"`, the insertion, the reveal and a change of the role to `alert` write no copy: Chromium's alert event for
the host's node reads the notice (`ui/accessibility/ax_event_generator.cc`, lines 394, 416-417 and 1081-1082). The alert
event is Chromium's behaviour and is not measured; WebKit is not measured, and its live regions in shadow roots are an
open limitation. What the event does for a `role="alert"` notice of the page as first loaded is not measured either,
and a later Chromium may change it. Text or a `tone` set in the same task as that insertion, reveal or role change is
part of the alert reading and is not announced again. A change made in a later task but before Chromium's next
serialisation is read twice, by the alert event and by the copy, so set the text before, or in the same task as, the
insertion, reveal or role change. A notice inserted or revealed as `role="alert"` and changed to `role="status"` in the
same task announces its text politely once, as a `status` notice would, since no alert event fires. Later text changes
of a `role="alert"` notice announce assertively through the copy.

**Hiding.** Only the host's own `hidden` attribute hides and reveals the notice: removing it announces the current
text once, as an insertion does, and changes while hidden are not announced. A notice shown by a hidden ancestor (a
container with `hidden`, a closed `<details>`, a `display: none` panel) is not announced by its live region; a
`role="alert"` notice shown that way is read by Chromium's alert event all the same.

## Form controls

`ocelle-form-input` and later form-like elements are form-associated custom elements: the native control, its visible
label, its description and its error live in one open shadow root, so every ID reference among them stays inside it.
This is the convention every form-like element of this library follows. The host takes part in its form through
`ElementInternals`: it submits its value under `name` (nothing without `name` or while disabled), joins the form a
`form` attribute names, follows a disabled `<fieldset>`, restores its default value on a form reset and its state on
history restore, and is associated with an external `<label for>`. The `form` attribute joins the form it names, as
on a native control; it is a standard attribute and the manifest does not list it.

**Members.** Shared attributes and properties: `name`, `label`, `description`, `error`, `required` and `disabled` (all
reflected), and the `value` property. The host exposes `form`, `labels`, `validity`, `validationMessage`,
`willValidate`, `checkValidity()` and `reportValidity()` as a native control does; `focus()` on the host focuses the
inner control, and the host is not a tab stop of its own. The host's validity flags and message are the inner
control's native constraint validation, and `reportValidity()` focuses the inner control and makes the browser show its
message. CSS parts: `label`, `control`, `description` and `error`. Slots: none: the label, the description and the
error are text attributes.

**Naming.** The inner control's accessible name is a host `aria-label` that is not blank, alone; otherwise the text of
each external `<label>` in `labels` order, then the `label` text, each with whitespace collapsed and trimmed, joined by
one space; with none of them the control has no name, and one is required. When a visible label is drawn (`label` or
an external `<label>`), a host `aria-label` must contain the visible label text; any other combination is not
supported. A label that is associated later is picked up when the control next renders or takes focus; a changed text
of an associated label renames the control at once. The `description` is the control's accessible description,
followed by a host `aria-description` and the error. A host `aria-label` and `aria-description` also stay on the host's
node, so Chromium exposes the host as a generic with the same name and description beside the control. A host
`aria-labelledby` and a host `aria-describedby` are not supported: they would reference across the shadow root; use
`label`, `aria-label` or `description` instead. A host `aria-invalid`, `aria-required` or `aria-disabled` reaches the
inner control only with the value `"true"`, combined with the element's own `error`, `required` and `disabled`; write
only `"true"` or nothing: any other value is not supported. Prefer the element's own attributes. A host
`aria-required="true"` adds no constraint, and a host `aria-disabled="true"` leaves the control focusable.

**Events.** The native `input` event of the inner control reaches the host with `value` already updated; each
committed change dispatches `ocelle-form-input-change`, a `CustomEvent` with `detail: { value }`, `bubbles` and
`composed`; a change by script, by reset or by restore dispatches none. For htmx, trigger on
`hx-trigger="ocelle-form-input-change"` (or `input`): the native `change` event does not leave the shadow root, and
htmx's default trigger for an unknown element is `click`. A plain form submit or `hx-post` on the form needs nothing,
since the values are in the form's data.

**Size and look.** The host is `display: block` and the control fills its inline size; the element sets no width of
its own, so in a filter bar the page sets the element's width or places it as a flex or grid item. The label is drawn
above the control, the description under the label and the error under the control. The form controls are for the main
grounds; a control on a state ground, `--ocelle-color-accent-low`, an inset or a hover ground is not supported.

**Error.** A non-empty `error` is shown under the control in `--ocelle-color-danger`, with the control's boundary in
`--ocelle-color-danger` at `--ocelle-bar-width`, makes the control invalid for assistive technology, is added after the
description to its accessible description, and is announced politely once each time it changes to a new text. The
error does not block submission or change the form's validity: the host clears it. It is announced through a separate
live region in the control's shadow root, as `ocelle-notice` announces, with the same wait `W`, hold `H` and merging.
Setting `error` to empty resets the baseline, so the same text set again is announced again; a change of whitespace
only is no change; changes closer together than `W` merge. An `error` in the page as first loaded is not announced and
does not move focus: it is read with the control's description when the user reaches it, so put an error summary or a
notice at the top of the page and focus it. A control inserted after the build has loaded with an `error` announces it
politely once, each control its own; moving a control within the page in one task announces nothing. Load the build
before any swap or script inserts form controls with `error`: a control upgraded by the registration does not announce.
Only the host's own `hidden` attribute counts as a reveal for a form control: removing it announces the current error
once; a control shown through a hidden ancestor announces nothing.

**Implicit submission.** In a form with no submit button that holds a native text input and a form control, Enter in
the native input submits, since the browser does not count the custom element as a field that blocks implicit
submission; Enter in the form control does not.

**Before the definition loads.** Before the definition has loaded, a form control is not in its form's data and is
not validated; to hide undefined elements, add a rule such as `ocelle-form-input:not(:defined) { visibility: hidden; }`
to the page's own stylesheet. The base stylesheet ships no such rule.

**Limits.** Not measured: restore by autofill, where the browser draws the validation message, the `email` keyboard
hint and the masking of `password`. WebKit is not measured for form controls: its form association and
`ElementInternals` are an open limitation.

## `ocelle-form-input`

```html
<form method="post" action="/lanes">
  <ocelle-form-input name="title" label="Title" description="Shown on the lane card" required></ocelle-form-input>
  <ocelle-form-input name="email" label="Email" type="email" autocomplete="email" error="Email is taken"></ocelle-form-input>
  <button>Save</button>
</form>
```

`ocelle-form-input` is a labelled text field with an optional description and a host-set error, that takes part in its
form like a native input. It follows the form-control convention above.

- `type` (attribute and property, reflected): `text` (the default), `email`, `url`, `tel`, `search`, `password` or
  `number`; any other value behaves as `text` and the property reads `"text"`, while the attribute keeps the value as
  written.
- `placeholder`, `autocomplete`, `inputmode` (`inputMode`), `pattern`, `min`, `max` and `step` (strings), `minlength`
  (`minLength`) and `maxlength` (`maxLength`) (numbers) and `readonly` (`readOnly`, boolean), attributes and reflected
  properties, pass to the inner field unchanged; an absent one reads `undefined` (`readOnly` reads `false`).
- The input's `value` attribute is its default value, restored on reset; the `value` property is the current value.
  Changing the attribute changes the current value only while the user has not edited it and no script has set `value`
  since the last reset. There is no `defaultValue` property.

Pressing Enter in the field dispatches `ocelle-form-input-change` if the value changed, then submits the form as a
native input does. Event: `ocelle-form-input-change`, `detail: { value }`. CSS parts: `label`, `control`,
`description` and `error`. Slots: none. No CSS custom property of its own. `ocelle-form-input` reads the tokens
`--ocelle-color-sheet`, `--ocelle-color-control-border`, `--ocelle-color-ink`, `--ocelle-color-ink-muted`,
`--ocelle-color-danger`, `--ocelle-color-focus`, `--ocelle-color-disabled-bg`, `--ocelle-color-disabled-ink`,
`--ocelle-border-width`, `--ocelle-bar-width`, `--ocelle-radius-2`, `--ocelle-target-min`, `--ocelle-focus-width`,
`--ocelle-focus-offset`, `--ocelle-font-size-sm`, `--ocelle-font-weight-strong`, `--ocelle-line-height-normal`,
`--ocelle-space-1`, `--ocelle-space-2` and `--ocelle-space-3`. The label is in `--ocelle-font-size-sm`,
`--ocelle-font-weight-strong` and `--ocelle-line-height-normal` in `--ocelle-color-ink`; the field is on
`--ocelle-color-sheet` with a boundary of `--ocelle-border-width` in `--ocelle-color-control-border`, radius
`--ocelle-radius-2`, at least `--ocelle-target-min` high, with the token focus ring on `:focus-visible` and the
disabled colours when disabled; the description is in `--ocelle-color-ink-muted` and the error in
`--ocelle-color-danger`, both in `--ocelle-font-size-sm` and `--ocelle-line-height-normal`. The placeholder is in
`--ocelle-color-ink-muted`. The field inherits the host's font. In forced colours the boundary is `CanvasText`, the
focus ring `Highlight`, and the error keeps its boundary at `--ocelle-bar-width`. Long unbroken text in the label, the
description or the error wraps at any character.

## `ocelle-form-select`

```html
<form method="get" action="/board">
  <ocelle-form-select name="lane" label="Lane" description="Only cards in this lane are shown">
    <option value="">All lanes</option>
    <optgroup label="Active">
      <option value="todo">To do</option>
      <option value="doing" selected>Doing</option>
    </optgroup>
    <option value="done">Done</option>
  </ocelle-form-select>
  <button>Filter</button>
</form>
```

`ocelle-form-select` is a labelled native select for closed choices, with an optional description and a host-set
error, that takes part in its form like a native select. It follows the form-control convention above. Attributes and
reflected properties: `name`, `label`, `description`, `error`, `required` and `disabled`. Properties: `value`, `form`,
`labels`, `validity`, `validationMessage` and `willValidate`. Methods: `checkValidity()`, `reportValidity()` and
`focus()`.

- Its choices are its light-DOM `<option>` and `<optgroup>` children, written as for a native `<select>`: the native
  select inside mirrors their order, labels, values, `selected` (the default selection, restored on reset) and
  `disabled`, and follows every later change to them. The light-DOM children are not rendered and not exposed, so a
  server-rendered page needs no script to fill the select. One choice only: there is no `multiple` and no `size`.
- A host `value` attribute is ignored: the default selection is the last option marked `selected`, or the first
  enabled option without one. The `value` property is the current choice; setting it to a value no option has selects
  nothing and reads `""`, as on a native select. There is no `defaultValue` property. With nothing selected (no
  option, or such a value), the select submits nothing, as a native select.
- When the chosen option is removed, the choice falls back to the first enabled option, as on a native select, with
  no event.
- The native select's own keys are unchanged: ArrowDown and ArrowUp change the choice, and typing a letter selects the
  next option whose label starts with it. Each change the user makes dispatches `ocelle-form-select-change`.
- The open-list indicator is the `chevron-down` icon of the set, drawn in `currentColor` at `--ocelle-icon-size` at
  the inline end of the select, decorative and visible in forced colours; it takes no pointer events, so a click on it
  reaches the select. Importing `@ocelle/elements/ocelle-form-select.js` defines `ocelle-form-select` only: the select
  draws its indicator itself and does not define `ocelle-icon`.

Event: `ocelle-form-select-change`, `detail: { value }`. CSS parts: `label`, `control`, `description` and `error`.
Slots: none. No CSS custom property of its own. For htmx, trigger on `hx-trigger="ocelle-form-select-change"` (or
`input`). `ocelle-form-select` reads the tokens `--ocelle-color-sheet`, `--ocelle-color-control-border`,
`--ocelle-color-ink`, `--ocelle-color-ink-muted`, `--ocelle-color-danger`, `--ocelle-color-focus`,
`--ocelle-color-disabled-bg`, `--ocelle-color-disabled-ink`, `--ocelle-border-width`, `--ocelle-bar-width`,
`--ocelle-radius-2`, `--ocelle-target-min`, `--ocelle-focus-width`, `--ocelle-focus-offset`, `--ocelle-font-size-sm`,
`--ocelle-font-weight-strong`, `--ocelle-line-height-normal`, `--ocelle-space-1`, `--ocelle-space-2`,
`--ocelle-space-3` and `--ocelle-icon-size`, the last for its indicator. The label, the select, the description and the
error are drawn as for `ocelle-form-input`; the select leaves room for the indicator at its inline end.

Before the definition has loaded, a select's `<option>` children may show as text, as the browser draws an unknown
element's content; the rule above for undefined elements hides them. Not measured for `ocelle-form-select`: that
Alt+Down or Space opens the list, and how the browser draws the open list.

## `ocelle-form-textarea`

```html
<form action="/decisions" method="post">
  <ocelle-form-textarea name="answer" label="Decision"
    description="Explain the rationale" value="Approve.&#10;&#10;Confirm the deployment window." required
  ></ocelle-form-textarea>
  <button>Save</button>
</form>
```

The `value` attribute sets the default for reset and the `value` property holds the current answer. Like a native
textarea, the control uses LF in its value and in script-visible FormData. It participates before the first render once
it is connected to the form. An empty editable `required` field blocks submission. A `readonly` field can be focused,
selected and submitted. A `disabled` field is omitted from submission and cannot receive keyboard focus. A disabled
fieldset also disables the control.

Typing or pasting updates the current and submitted value before the native bubbling, composed `input` event reaches
the host. Committing a changed answer by leaving the field emits the bubbling, composed
`ocelle-form-textarea-change` event with `detail: { value }`. Enter inserts a newline. Script writes, reset and browser
restoration do not emit user events. The host owns saving and can set or clear `error` without losing the edited value.
The error is associated with the textarea and new errors are announced politely.

CSS parts are `label`, `control`, `description` and `error`. There are no slots or component-specific tokens.

## `ocelle-dialog`

```html
<button id="open-project">Open project</button>
<ocelle-dialog id="dialog" label="Open project" close-label="Close">
  <p>Choose a folder.</p>
  <div slot="footer"><button>Cancel</button><button>Open</button></div>
</ocelle-dialog>
```

`ocelle-dialog` shows its content modally over the page in a native `<dialog>`: the page behind is inert to pointer,
keyboard and the accessibility tree until it closes. It is centred in the viewport, on the sheet ground with the
raised shadow, over the overlay backdrop.

- `open` (attribute and property, reflected): whether the dialog is shown; setting it shows or closes the dialog, and
  the dialog sets it to false whenever it closes.
- `label` (attribute and property): the visible heading (level 2) and the dialog's accessible name. A label is
  required: without a `label` or a host `aria-label` the dialog has no accessible name, and it invents none.
- `close-label` (attribute; property `closeLabel`): the name of the close control, "Close" by default; set it in the
  host's language. The close control is a native button holding the `close` icon, at least `--ocelle-target-min` in
  both axes, with the focus ring.
- Slots: the default slot is the body; `footer` holds the actions, at the end of the panel, and is not rendered while
  empty.
- Parts: `panel` (the `<dialog>`), `heading`, `body`, `footer` and `close-button`.
- `--ocelle-dialog-inline-size`: the dialog's preferred inline size, `--ocelle-measure-reading` by default; the dialog
  is never wider than `--ocelle-dialog-max-inline` nor taller than `--ocelle-dialog-max-block`.
- Events: `ocelle-dialog-close-request` (cancelable; `detail.reason` is `"escape"` or `"close-button"`) when the user
  asks to close it, and `ocelle-dialog-close` (`detail.reason` is the request's reason, or `"host"` when the host set
  `open` to false or the platform closed it) once it has left the top layer and focus has returned; both bubble and
  are composed, and opening dispatches nothing. Cancelling `ocelle-dialog-close-request` keeps the dialog open, with
  focus inside, on every repetition. A click on the backdrop does nothing.

```js
opener.addEventListener("click", () => { dialog.open = true; });
dialog.addEventListener("ocelle-dialog-close-request", (e) => { if (hasUnsavedInput()) e.preventDefault(); });
dialog.addEventListener("ocelle-dialog-close", (e) => { /* e.detail.reason */ });
```

`ocelle-dialog` reads the tokens `--ocelle-color-sheet`, `--ocelle-color-ink`, `--ocelle-color-overlay`,
`--ocelle-elevation-raised`, `--ocelle-radius-2`, `--ocelle-border-width`, `--ocelle-dialog-max-inline`,
`--ocelle-dialog-max-block`, `--ocelle-measure-reading`, `--ocelle-font-sans`, `--ocelle-font-size-md`,
`--ocelle-font-size-lg`, `--ocelle-font-weight-strong`, `--ocelle-line-height-normal`, `--ocelle-line-height-tight`,
`--ocelle-space-2`, `--ocelle-space-3`, `--ocelle-space-4`, `--ocelle-space-6`, `--ocelle-target-min`,
`--ocelle-focus-width`, `--ocelle-focus-offset`, `--ocelle-color-focus`, `--ocelle-motion-base` and
`--ocelle-easing-standard`, and its close icon `--ocelle-icon-size`.

**Focus.** On open, focus moves to the first slotted element marked `autofocus` in the body, else to the body's first
focusable element, else to the close control. While the dialog is open, Tab and Shift+Tab move only among its
focusable elements (the close control, the body's content and the footer's) and wrap at the ends; elements that are
not rendered are skipped and a radio group is one stop. The content of a closed `<details>`, apart from its summary, is
not rendered, so it is no stop. Between the cycle's ends Tab moves as the engine does, so
content with a closed shadow root, an iframe or media controls keeps its inner focusable parts reachable by Tab and
Shift+Tab in both directions: Shift+Tab from the close control onto such content at the dialog's end enters it from
its end, with or without `delegatesFocus`. Leaving a slotted iframe past the cycle's end with Tab can cost one extra
press. Slotted content with a positive `tabindex` is visited in the engine's order, and the cycle wraps where that
order ends. An overflowing scroller in slotted content with nothing focusable inside (a wide prose table) is a Tab
stop where the engine focuses scrollers (Chromium 130 and later); elsewhere it is skipped.

On close, focus returns to the element that had it when the dialog opened, inside shadow roots too, as long as focus
is still inside the dialog or on the body; focus another dialog has taken is kept. Where focus lands when the opener
is gone: the opener while it is connected, not `disabled` and not inert; otherwise the initial focus target of the
overlay beneath, if one is open; otherwise the document body. To move focus elsewhere after a close, move it in the
`ocelle-dialog-close` listener, which runs after focus returned: the page stays inert until the exit ends, so a move
to page content between `open = false` and `ocelle-dialog-close` has no effect.

**Escape.** Escape asks the topmost dialog to close. A slotted widget that handles Escape calls `preventDefault()`,
not `stopPropagation()`: if it stops Escape's propagation, the dialog does not see the key, and the platform can close
a vetoed dialog on a repeated Escape, with reason `"host"`; the first vetoed sequence in a page may hold the veto on a
second press as well. Escape with focus inside a slotted iframe does nothing to
the dialog. An Escape that cancels an IME composition or clears a non-empty search field requests nothing.

While a slotted popover (`popover="auto"` or `"hint"`, a menu), a native `<dialog>` shown modally from slotted
content, or a non-modal `<dialog>` opened after the dialog (by `show()` or the `open` attribute) whose `closedby` is
`closerequest` or `any` is open, Escape closes it alone, as the platform does, and the dialog requests nothing; Tab
inside a nested native modal is left to the platform. A slotted non-modal `<dialog>` that was already open when the
dialog opened, whatever its `closedby`, or one opened after it with `closedby` absent, `auto` or `none`, is ordinary
content: Escape requests the dialog's close on every press and leaves it open, so close it yourself if needed. Such a
dialog reopened by removing and setting its `open` attribute stays ordinary content (the change fires no event the
dialog can see); reopen it with `close()` and then `show()` or the attribute to have Escape close it alone. An open
`<dialog>` moved into an already open dialog is outside what was measured: if the platform then closes the dialog on
Escape, the close comes with reason `"host"`.

**Closing.** During the exit, Escape, the close control and the backdrop request nothing; only `open = true` stops a
close. A slotted `<form method="dialog">` does nothing to the dialog: close it with `open = false` from the form's
submit handler. Removing an open dialog from the document (a move, a morph, a portal) closes it with no event and sets
`open` to false; set `open` again after re-inserting it.

**Layout.** The body is at least three times `--ocelle-target-min` tall (132 px by default) at every size, so a
one-line confirmation has space below its text; while the body overflows it is a Tab stop, so it scrolls by keyboard.
The heading and footer stay visible while the body scrolls; when the viewport is too short for them and the body's
minimum, the panel scrolls as a whole. The body has a definite inline size, so prose fills it.

**Motion and forced colours.** The dialog fades in and out over `--ocelle-motion-base` with
`--ocelle-easing-standard`, and not at all under `prefers-reduced-motion: reduce`, whatever an ancestor sets on those
tokens. In forced colours the panel has a `CanvasText` border on a `Canvas` ground, the backdrop is `Canvas`, and the
close control's focus ring is a `Highlight` outline.

## `ocelle-drawer`

```html
<ocelle-drawer id="filters" label="Filters" side="end">
  <form><!-- the filters --></form>
  <div slot="footer"><button>Reset</button><button>Apply</button></div>
</ocelle-drawer>
```

`ocelle-drawer` shows its content modally in a full-height panel against the inline start or end edge of the
viewport, in a native `<dialog>`: the page behind is inert to pointer, keyboard and the accessibility tree until it
closes. It has the focus, Escape, close control and event model of `ocelle-dialog`, with the `ocelle-drawer-` events,
and a click on the backdrop asks to close it. Everything the `ocelle-dialog` section states about focus, Escape,
closing and forced colours holds for the drawer as well.

- `open`, `label` and `close-label`, the slots and the parts are those of `ocelle-dialog`.
- `side` (attribute and property, reflected): `start` (the default) or `end`, the inline edge of the viewport in the
  drawer's direction, so `start` is the left edge under `dir="ltr"` and the right edge under `dir="rtl"`.
- `ground` (attribute and property, reflected): `sheet` (the default) or `chrome`, the chrome ground
  `--ocelle-color-chrome` with `--ocelle-color-chrome-ink` in both themes. Any other value of `side` or `ground` gives
  the default.
- `heading-hidden` (attribute; property `headingHidden`, reflected): the heading is not painted and takes no space,
  but stays in the accessibility tree as the drawer's level-2 heading, and the drawer's accessible name is unchanged;
  the close control stays visible, focusable and in its place at the panel's block start.
- Events: `ocelle-drawer-close-request` (cancelable; `detail.reason` is `"escape"`, `"close-button"` or `"backdrop"`)
  when the user asks to close it, and `ocelle-drawer-close` (`detail.reason` is the request's reason, or `"host"` when
  the host set `open` to false or the platform closed it) once it has left the top layer and focus has returned; both
  bubble and are composed, and opening dispatches nothing. Cancelling `ocelle-drawer-close-request` keeps the drawer
  open, with focus inside, on every repetition.

```js
opener.addEventListener("click", () => { drawer.open = true; });
drawer.addEventListener("ocelle-drawer-close-request", (e) => { if (hasUnsavedInput()) e.preventDefault(); });
drawer.addEventListener("ocelle-drawer-close", (e) => { /* e.detail.reason */ });
```

**Backdrop.** A primary-button click on the backdrop asks to close the drawer with reason `"backdrop"`; a press that
starts in the panel and ends on the backdrop, or starts on the backdrop and ends in the panel, a click inside the panel
and a secondary-button click do nothing. A click on the backdrop of an `ocelle-dialog` opened over the drawer closes
neither.

**Layout.** The drawer is as wide as `--ocelle-drawer-inline` (the sidebar width), never wider than
`--ocelle-dialog-max-inline`, and as tall as the viewport; it has no `--ocelle-dialog-inline-size`. The two corners on
the panel's inner edge, the edge facing the page, are rounded with `--ocelle-radius-2`; the two against the viewport's
edge are square. The body fills the panel between the header and the footer, so the footer sits at the panel's end;
it keeps the dialog's minimum of three times `--ocelle-target-min`, and when the viewport is too short the panel
scrolls as a whole.

**Motion.** The drawer slides in from its own edge and back out over `--ocelle-motion-base` with
`--ocelle-easing-standard`, mirrored under `dir="rtl"`, and not at all under `prefers-reduced-motion: reduce`, whatever
an ancestor sets on those tokens.

`ocelle-drawer` reads the tokens `--ocelle-color-sheet`, `--ocelle-color-ink`, `--ocelle-color-overlay`,
`--ocelle-color-chrome`, `--ocelle-color-chrome-ink`, `--ocelle-elevation-raised`, `--ocelle-radius-2`,
`--ocelle-border-width`, `--ocelle-drawer-inline`, `--ocelle-dialog-max-inline`, `--ocelle-font-sans`,
`--ocelle-font-size-md`, `--ocelle-font-size-lg`, `--ocelle-font-weight-strong`, `--ocelle-line-height-normal`,
`--ocelle-line-height-tight`, `--ocelle-space-2`, `--ocelle-space-3`, `--ocelle-space-4`, `--ocelle-space-6`,
`--ocelle-target-min`, `--ocelle-size-visually-hidden`, `--ocelle-focus-width`, `--ocelle-focus-offset`,
`--ocelle-color-focus`, `--ocelle-motion-base` and `--ocelle-easing-standard`, and its close icon
`--ocelle-icon-size`.

#12's personal drawer: the chrome ground, a heading kept for the accessibility tree only, and the personal rail as its
body.

```html
<ocelle-drawer label="Personal" ground="chrome" heading-hidden side="start">
  <ocelle-personal-rail><!-- the personal rail --></ocelle-personal-rail>
</ocelle-drawer>
```

## `ocelle-tooltip`

```html
<ocelle-tooltip text="Projects"><button aria-label="Projects"><ocelle-icon name="folder"></ocelle-icon></button></ocelle-tooltip>
<ocelle-tooltip text="Saves a draft you can reopen later" describes><button>Save</button></ocelle-tooltip>
<ocelle-tooltip text="Copies the current page address" describes>
  <ocelle-button label="Copy link"><ocelle-icon slot="icon" name="copy"></ocelle-icon></ocelle-button>
</ocelle-tooltip>
```

`ocelle-tooltip` shows a short text in a bubble beside its trigger, the first element in its default slot, when the
pointer rests on the trigger or the trigger receives keyboard focus.

- `text` (attribute and property): the bubble's plain text; an empty text shows no bubble.
- `placement` (attribute and property, reflected): `top` (the default), `bottom`, `start` or `end`, the side of the
  trigger the bubble is shown on, `start` and `end` in the tooltip's direction.
- `disabled` (attribute and property, reflected): no bubble is shown.
- `describes` (attribute and property, reflected) adds the text to the trigger's accessible description.
- Slots: the default slot holds the trigger; the `description` slot is the tooltip's own and is never rendered. Part:
  `bubble`. Events: none.

The host is `display: contents`, so wrapping a trigger leaves the trigger's box unchanged: a pill that ellipsises in a
narrow container still does, and an item keeps its place in a list.

**Show and hide.** The bubble shows after the pointer has rested on the trigger for `--ocelle-tooltip-delay`, and at
once when the trigger, or a control inside it, receives keyboard focus (it matches `:focus-visible`); focus from a
pointer click or a tap neither shows nor keeps it. It stays while the pointer is on the trigger or on the bubble, which
the pointer can reach across the gap between them, or the trigger has keyboard focus, with no timeout, and hides when
none of these holds. Escape hides it and goes no further: focus and pointer do not move, an open dialog or drawer
around it stays open and the next Escape asks to close that, and the bubble stays hidden until the pointer re-enters or
keyboard focus arrives again. At most one bubble is shown on the page; it hides when its trigger is removed or disabled
and when a dialog or drawer opens. The delay applies under `prefers-reduced-motion: reduce` too (a delay is not
motion), and the bubble never animates.

**Placement.** The bubble is shown in the top layer through the Popover API, above any open dialog or drawer, whole,
whatever the overflow, transform or stacking context around the trigger. It is placed on its `placement` side,
`--ocelle-space-2` away, and shown on the opposite side when it would overflow the viewport less `--ocelle-gutter`;
when it fits on neither side it stays on its `placement` side; across that axis it is kept inside the viewport less
`--ocelle-gutter`; it follows the trigger when anything scrolls or the viewport is resized. It is never wider than
`--ocelle-tooltip-max-inline`: longer text wraps, an unbreakable string included. Its position is written to a
stylesheet the tooltip adopts, never to a `style` attribute.

`ocelle-tooltip` reads the tokens `--ocelle-color-chrome`, `--ocelle-color-chrome-ink`, `--ocelle-radius-2`,
`--ocelle-border-width`, `--ocelle-font-sans`, `--ocelle-font-size-sm`, `--ocelle-line-height-normal`,
`--ocelle-space-1`, `--ocelle-space-2`, `--ocelle-gutter`, `--ocelle-tooltip-delay` and
`--ocelle-tooltip-max-inline`. In forced colours the bubble has the `Canvas` ground, `CanvasText` text and a
`CanvasText` border.

**Accessibility.** The trigger carries its own accessible name: the tooltip never names it. The bubble only repeats or
supplements what is available otherwise, so it never carries essential information; touch input shows no bubble,
except on a text-field trigger, which shows it on any focus. Without `describes`, the bubble is hidden from assistive
technology and the trigger gets no description from the tooltip: use it when the text repeats the trigger's name. Set
`describes` when the text adds to the trigger's name. The painted bubble stays hidden from assistive
technology in both modes.

For a trigger that takes focus itself (a native control or a custom element focusable as its host), `describes`
adds one hidden `span` with `slot="description"` and `role="tooltip"` to the tooltip's own children. The tooltip
sets the span's content as plain text and adds its ID to the trigger's `aria-describedby`, preserving the host's IDs.
It restores both the span and its ID if a host re-render removes them and moves the ID when the trigger changes.
No id reference crosses a shadow root.

For an icon-only `ocelle-button`, place the button directly inside the tooltip and give it a `label`. In button
mode, the inner native button keeps its name. It appends the tooltip text once after any existing description.
Turning off `describes` or clearing the tooltip text removes only that contribution. A disabled button retains the
description while its bubble stays hidden. A busy button remains keyboard-focusable and can still show the bubble.

**Limits.** Triggers are buttons and links. A text field matches `:focus-visible` on any focus, so around one the
bubble shows on focus however it arrives, by a click or a tap too.
In link mode, an enabled `ocelle-button` still shows the bubble on hover and keyboard focus, but the inner anchor
keeps only its own description. Other custom elements that focus an inner control do not support `describes`.

On touch there is no hover, and a tap on a button or link does not give keyboard focus, so a tap shows no bubble.
In an engine without the Popover API (below the engine floor) the tooltip shows nothing and throws nothing.

#12's icon-only nav item: the link carries its name, and the bubble repeats it on hover and keyboard focus. #7's pill
tag: the tooltip shows the full text only while the tag is ellipsised. Both render the tooltip inside their own shadow
root, around their own inner control:

```js
// inside ocelle-nav-item's shadow root (icon-only mode)
html`<ocelle-tooltip text="Projects" placement="end"><a href="/projects" aria-label="Projects">…</a></ocelle-tooltip>`;
// inside ocelle-pill-tag's shadow root
html`<ocelle-tooltip text="${this.text}" ?disabled=${!this.truncated}><button class="pill">${this.text}</button></ocelle-tooltip>`;
```

## `ocelle-anchored-popover`

Use `ocelle-anchored-popover` to put compact controls such as appearance settings or account actions in a nonmodal
surface. Import `@ocelle/elements/ocelle-anchored-popover.js` to register it on its own. The package root also
registers it and exports `OcelleAnchoredPopover`.

```html
<ocelle-anchored-popover label="Account actions" placement="above">
  <span slot="trigger">AN</span>
  <a href="/profile">Profile</a>
  <button type="button">Sign out</button>
</ocelle-anchored-popover>
```

- `label` names the native button. An absent or whitespace-only label disables it.
- `placement` prefers `below` by default or `above` for a trigger near the bottom of the screen.
- The `trigger` slot holds decorative content such as an icon or initials. The default slot holds controls in their
  ordinary tab order. The `trigger` and `surface` parts style the button and panel respectively.
- `close()` closes the panel. It safely does nothing before the first render or when already closed. If focus is
  still inside, it returns to the enabled trigger without scrolling. Focus elsewhere stays where it is.

Activating the button toggles the surface and updates its expanded state. Opening leaves focus in place. Tab and
Shift+Tab move through the controls in native order. When either key moves focus to a regular page control outside
the popover, the panel closes and that control keeps focus. Escape closes the panel from inside or from its trigger,
unless a foreground overlay or the native action of clearing an editable, populated search field takes precedence.
A pointer gesture that starts and ends outside dismisses the panel and lets the outside target receive its normal
interaction. The host handles actions such as applying a preference and can then call `close()`. The element adds
no custom events.

## `ocelle-section-header`

```html
<ocelle-section-header>
  <span slot="eyebrow">Mission</span>
  <h2 slot="heading">Runs</h2>
  <p slot="description">Every run of the mission, newest first.</p>
  <button slot="actions" type="button">New run</button>
</ocelle-section-header>

<ocelle-section-header variant="eyebrow"><h3 slot="heading">Recent</h3></ocelle-section-header>
<ul>…</ul>
```

`ocelle-section-header` styles a heading the page slots, with an optional eyebrow above it, an optional description
under it and optional actions at its inline end. It creates no heading of its own: slot one heading element (`h1` to
`h6`) in `heading`, and its level is the page's. The page's own rules for that heading win over the header's styles.
Place the header outside a `[data-ocelle-prose]` region: the prose rules of `@ocelle/styles` for `h1` to `h6` are page
rules, so they win over the header's heading style.

- `heading` (slot): the page's heading element, drawn in `--ocelle-font-display` at `--ocelle-font-weight-strong`,
  `--ocelle-line-height-tight` and `--ocelle-color-ink`, at `--ocelle-font-size-lg`, or at `--ocelle-font-size-subhead`
  at the compact size, with no margin.
- `eyebrow` (slot): a short label above the heading, on a line of its own, drawn with the eyebrow style:
  `--ocelle-font-sans` at `--ocelle-font-size-eyebrow`, `--ocelle-font-weight-eyebrow`, `--ocelle-tracking-eyebrow`
  and `--ocelle-line-height-normal`, in `--ocelle-color-eyebrow`, upper case, with `--ocelle-figures`.
- `description` (slot): supporting text under the heading, at `--ocelle-font-size-sm` in `--ocelle-color-ink-muted`.
- `actions` (slot): controls at the inline end of the heading's first line, their block start at the heading's. When
  the heading's longest word and the actions do not fit side by side, the actions move under the heading,
  `--ocelle-space-2` below it, at its inline start, and a word longer than the line wraps inside itself.

The gaps are `--ocelle-space-1` between eyebrow and heading and between heading and description, `--ocelle-space-4`
between the heading and the actions, and `--ocelle-space-2` between two actions; the header has no padding of its own.

- `size` (attribute and property, reflected): `regular` or `compact`. Not set, or any other value, draws the heading
  regular, at `--ocelle-font-size-lg`, or compact in a compact `ocelle-card`'s `header` slot. `compact` draws it at
  `--ocelle-font-size-subhead`; the gaps stay the same.
- `variant` (attribute and property, reflected): `default` or `eyebrow`. Not set, or any other value, draws as
  `default`. `eyebrow` draws the heading with the eyebrow style, for a heading used as a label above a list, and renders
  neither the `eyebrow` nor the `description` slot; `actions` stay. `size` and a compact card change nothing in the
  eyebrow variant.

The eyebrow variant draws the heading upper case while its DOM text stays as written; Chromium names the heading by its
drawn, upper-case text.

`ocelle-section-header` reads the tokens `--ocelle-font-display`, `--ocelle-font-sans`, `--ocelle-font-size-lg`,
`--ocelle-font-size-subhead`, `--ocelle-font-size-sm`, `--ocelle-font-weight-strong`, `--ocelle-line-height-tight`,
`--ocelle-line-height-normal`, `--ocelle-color-ink`, `--ocelle-color-ink-muted`, `--ocelle-space-1`,
`--ocelle-space-2`, `--ocelle-space-4`, `--ocelle-figures`, `--ocelle-font-size-eyebrow`,
`--ocelle-font-weight-eyebrow`, `--ocelle-tracking-eyebrow` and `--ocelle-color-eyebrow`.

The section header trims the block margins of its slotted eyebrow and description, so a `p` description sits
`--ocelle-space-1` under the heading; a page rule that sets those margins wins.

An empty slot of the section header takes no space: no box, gap or margin. A slot is empty when no element is assigned
to it and every text assigned to it is whitespace; an assigned element counts as content even when it is `hidden`, so
remove an element from the slot rather than hide it. The layout follows the slots' content as it changes.

The section header replaces the part-level padding and gap overrides Kitty Desktop sets on its section headers: an empty
part takes no padding or gap, and the gaps between filled parts are the header's own.

`ocelle-section-header` has no event, CSS part or CSS custom property, and adds no tab stop.

## `ocelle-card`

```html
<ocelle-card density="compact">
  <ocelle-section-header slot="header"><h2 slot="heading">Runs</h2></ocelle-section-header>
  <p>Twelve runs this week.</p>
</ocelle-card>

<ocelle-card inset><p>A card nested inside another surface.</p></ocelle-card>
```

`ocelle-card` draws a header above a body, with a `--ocelle-border-width` border in `--ocelle-color-rule`,
`--ocelle-radius-row` corners and the `--ocelle-color-sheet` ground.

- `header` (slot): the card's header, usually an `ocelle-section-header`.
- The default slot: the card's body.
- `density` (attribute and property, reflected): `regular` or `compact`. Not set, or any other value, draws regular:
  padding `--ocelle-space-7` and a `--ocelle-space-2` gap between header and body. `compact` has padding
  `--ocelle-space-5` and a `--ocelle-space-4` gap.
- `inset` (boolean attribute and property, reflected): present with any value, the empty string included, draws the card
  on `--ocelle-color-inset`, for a card nested inside another surface, and changes nothing else. Absent, the card is on
  `--ocelle-color-sheet`. In forced colours both grounds are the system background, so an inset card looks like a
  regular one.

A compact card draws an `ocelle-section-header` in its `header` slot at the compact size, unless the header has a valid
`size` of its own (`regular` or `compact`), which wins; a header with an empty or invalid `size` takes the card's
density. Only a header assigned to the card's own `header` slot is compacted: one in its body, inside another element in
the `header` slot, or in a card nested in it keeps its own size.

`@ocelle/elements/ocelle-card.js` does not define `ocelle-section-header`: a page that slots one imports both. The
compact size works whichever is defined first, and when the two come from two copies of the package; a header of a copy
that does not answer Lit's `requestUpdate()` learns of a density change only at its own next update.

The card has no role: it adds no region, article or group, and a page that needs a region or an article adds it, for
example by wrapping the card in a `section` with an accessible name.

`ocelle-card` reads the tokens `--ocelle-border-width`, `--ocelle-color-rule`, `--ocelle-radius-row`,
`--ocelle-color-sheet`, `--ocelle-color-inset`, `--ocelle-space-2`, `--ocelle-space-4`, `--ocelle-space-5` and
`--ocelle-space-7`.

The card trims the block-start margin of the first visible body element and the block-end margin of the last, skipping
a `hidden` element at either edge, so a `p` body starts at the header gap and ends at the padding edge. The margins
between body elements are the page's, and a page rule that sets the trimmed margins wins.

An empty slot of the card takes no space: a card with no header has no header gap. A slot is empty when no element is
assigned to it and every text assigned to it is whitespace; an assigned element counts as content even when it is
`hidden`, so remove an element from the slot rather than hide it.

In forced colours the card's border is drawn in a system colour, and a compact card keeps its padding, gap and compact
header. `ocelle-card` has no event, CSS part or CSS custom property, and adds no tab stop.

## `ocelle-page-header`

```html
<ocelle-page-header size="compact">
  <span slot="eyebrow">Workspace</span>
  <h1 slot="heading">Missions</h1>
  <p slot="description">Every mission of the workspace, newest first.</p>
  <button slot="actions" type="button">New mission</button>
</ocelle-page-header>
```

`ocelle-page-header` starts a screen: a band holding an optional eyebrow naming the area, the screen's title, an
optional subtitle and the screen's actions, ruled off below. The page header creates no heading of its own: slot one
heading element (`h1` to `h6`) in `heading`, usually the screen's `h1`, and its level is the page's. The page's own
rules for that heading win over the header's styles. Place the page header outside a `[data-ocelle-prose]` region: the
prose rules of `@ocelle/styles` for `h1` to `h6` are page rules, so they win over the header's heading style.

- `heading` (slot): the page's heading element, the screen's title, drawn in `--ocelle-font-display` at
  `--ocelle-font-weight-display`, `--ocelle-tracking-display`, `--ocelle-line-height-tight` and `--ocelle-color-ink`,
  at `--ocelle-font-size-2xl`, or at `--ocelle-font-size-xl` at the compact size, with no margin.
- `eyebrow` (slot): a short label above the heading naming the area, on a line of its own, drawn with the eyebrow style
  at both sizes: `--ocelle-font-sans` at `--ocelle-font-size-eyebrow`, `--ocelle-font-weight-eyebrow`,
  `--ocelle-tracking-eyebrow` and `--ocelle-line-height-normal`, in `--ocelle-color-eyebrow`, upper case, with
  `--ocelle-figures`.
- `description` (slot): a subtitle under the heading, at `--ocelle-font-size-md` in `--ocelle-color-ink-soft`,
  `--ocelle-space-1` below the heading.
- `actions` (slot): the screen's controls at the inline end of the heading's first line, their block start at the
  heading's, `--ocelle-space-4` from it. When the heading's longest word and the actions do not fit side by side, the
  actions move under the description, or under the heading when there is none, `--ocelle-space-2` below it, at its
  inline start, and a word longer than the line wraps inside itself.

The band has block padding `--ocelle-space-4`, inline padding `--ocelle-space-6` and a `--ocelle-border-width` rule in
`--ocelle-color-rule` along its block end. The gaps are `--ocelle-space-1` between eyebrow and heading and
`--ocelle-space-2` between two actions. The page header has no ground of its own: the band shows the surface it sits on,
the page canvas or a pane.

- `size` (attribute and property, reflected): `regular` or `compact`. Not set, or any other value, draws regular, the
  heading at `--ocelle-font-size-2xl`. `compact` draws the heading at `--ocelle-font-size-xl` (24 px), for dense
  screens; everything else stays the same.

`ocelle-page-header` reads the tokens `--ocelle-font-display`, `--ocelle-font-sans`, `--ocelle-font-size-2xl`,
`--ocelle-font-size-xl`, `--ocelle-font-size-md`, `--ocelle-font-weight-display`, `--ocelle-tracking-display`,
`--ocelle-line-height-tight`, `--ocelle-line-height-normal`, `--ocelle-color-ink`, `--ocelle-color-ink-soft`,
`--ocelle-color-rule`, `--ocelle-border-width`, `--ocelle-space-1`, `--ocelle-space-2`, `--ocelle-space-4`,
`--ocelle-space-6`, `--ocelle-figures`, `--ocelle-font-size-eyebrow`, `--ocelle-font-weight-eyebrow`,
`--ocelle-tracking-eyebrow` and `--ocelle-color-eyebrow`.

The page header trims the block margins of its slotted eyebrow and description, so a `p` description sits
`--ocelle-space-1` under the heading; a page rule that sets those margins wins.

An empty slot of the page header takes no space: no box, gap or margin. A slot is empty when no element is assigned to
it and every text assigned to it is whitespace; an assigned element counts as content even when it is `hidden`, so
remove an element from the slot rather than hide it. The layout follows the slots' content as it changes.

The page header replaces the pinned page-header font rules Kitty Desktop sets on its page headers: the title, eyebrow
and subtitle fonts and the band are the header's own, at either size.

In forced colours the rule under the band is drawn in a system colour, and a compact header keeps its compact title.
`ocelle-page-header` has no event, CSS part or CSS custom property, adds no tab stop, and exposes no heading, banner or
other landmark of its own.

## `ocelle-context-sidebar`

```html
<ocelle-context-sidebar label="Team navigation">
  <p slot="head">Kitty team</p>
  <ul>
    <li><a href="/missions">Missions</a></li>
    <li><a href="/runs">Runs</a></li>
  </ul>
  <ocelle-section-header><h2 slot="heading">Projects</h2></ocelle-section-header>
  <p slot="footer">3 of 5 missions done</p>
</ocelle-context-sidebar>
```

`ocelle-context-sidebar` is the column beside a screen's content: a head, sections of navigation and a footer, ruled
off from each other.

- `head` (slot): the sidebar's head, the team or project it belongs to, padded `--ocelle-space-4` on every side.
- The default slot: the sections, one element each (a `ul` of links, a `div`, an `ocelle-section-header`), each drawn
  as a block padded `--ocelle-space-4` on every side across the sidebar's whole inline size.
- `footer` (slot): the sidebar's footer, a progress summary for example, padded `--ocelle-space-4` on every side and
  kept at the sidebar's block end.

A `--ocelle-border-width` divider in `--ocelle-color-rule` lies between the head and the first section, between each
two sections and between the last section and the footer, across the sidebar's whole inline size; with no sections,
one divider lies between the head and the footer. The sidebar's ground is `--ocelle-color-rail`.

- `label` (attribute and property, not reflected): the name of the sidebar's navigation landmark, trimmed. Not set,
  empty or whitespace-only, the landmark has no name; the sidebar is drawn the same either way.

Set a distinct `label` on every sidebar: assistive technology lists the navigation landmarks of a page, and unnamed
ones give its user nothing to tell them apart. A host `aria-label` decides the landmark's name alone when present: a
non-empty one is the name even when `label` is set, and a blank one leaves the landmark unnamed even with a `label`.
`label` names the landmark only when the host has no `aria-label`, so removing the host `aria-label` falls back to
`label`. The sidebar never writes, changes or removes the host's `aria-label`.

`ocelle-context-sidebar` reads the tokens `--ocelle-color-rail`, `--ocelle-color-rule`, `--ocelle-border-width` and
`--ocelle-space-4`.

The sidebar trims the block margins of each section, and the block-start margin of the first visible element and the
block-end margin of the last visible element of its head and of its footer, skipping a `hidden` element at either
edge, so a `p` or a `ul` sits `--ocelle-space-4` inside its part. The margins between the elements of the head or of
the footer are the page's, and a page rule that sets the trimmed margins wins.

An empty slot of the sidebar takes no space: no padding and no divider. A slot is empty when no element is assigned to
it and every text assigned to it is whitespace; an assigned element counts as content even when it is `hidden`, so
remove an element from the slot rather than hide it. The layout follows the slots' content as it changes.

Wrap each section in an element: text in the default slot is drawn between the sections, with the sections' inline
padding and no block padding, but it is not a section and gets no divider of its own. A `hidden` section draws nothing
of its own, no box, padding or divider, but it still counts as content: a sidebar whose sections are all hidden keeps
the dividers around its empty default slot, so remove sections from the slot rather than hide them all.

A `template` or `script` element in the default slot, such as a `<template>` that Alpine.js keeps in the page for
`x-if` or `x-for`, is not a section: it is not drawn and gets no padding or divider. Like a hidden section, it still
counts as content.

A page rule does not change a section's padding, inline margins, divider or display: the sidebar sets them
`!important`, as the slot convention does, so a page reset such as `ul { margin: 0; padding: 0 }` leaves them in
place. A section's block margins are the page's to set.

The sidebar fills its container's block size when its content is shorter, with the footer at the block end and the
free space above the footer, and grows with its content when it is taller, the footer following the last section;
scrolling is the container's. This holds in a block, flex-row or grid container alike, because the host is
`align-self: start`. A page rule on the host's `align-self` wins, so a page that sets it to `stretch` in a flex row or
grid of definite block size keeps the sidebar at the container's size. In a flex row or a flex column the container
sets the sidebar's inline size (an `inline-size`, a `flex` value, a grid track): there `align-self: start` leaves it
at its content's inline size. In a flex column, `align-self: stretch` on the host also gives it the container's inline
size.

The sidebar replaces the part-level padding and gap overrides and the token-painted dividers Kitty Desktop sets on its
context sidebars: the parts' padding and the dividers are the sidebar's own, and an empty part takes none.

In forced colours the sidebar's dividers are drawn in a system colour. `ocelle-context-sidebar` has no event, CSS part
or CSS custom property and adds no tab stop. The host itself is its one navigation landmark, with no other landmark
inside it.

## `ocelle-personal-rail`

```html
<ocelle-personal-rail label="Personal">
  <a href="/inbox">Inbox</a>
  <a href="/runs">Runs</a>
  <a href="/docs">Docs</a>
  <a slot="bottom" href="/account">Account</a>
</ocelle-personal-rail>
```

`ocelle-personal-rail` is the narrow dark column of personal navigation: icon links from its start, and a bottom
group, an account link for example, at its end. It is drawn on `--ocelle-color-chrome` with `--ocelle-color-chrome-ink`
text in both themes.

- The default slot: the primary items, from the rail's block start (vertical) or inline start (horizontal).
- `bottom` (slot): the bottom group, kept at the rail's block end (vertical) or at the inline end of its first row
  (horizontal).

The items are `--ocelle-space-1` apart and centred across the rail. A `--ocelle-border-width` divider in
`--ocelle-color-chrome-muted` separates the groups when both are filled. In the default vertical layout, one item
gap follows the primary group and any spare height follows the divider. With `divider-at-end`, the spare height
precedes the divider and one item gap separates its lower edge from the bottom group. Both groups keep their positions.
In the horizontal layout the divider keeps its normal gap before the bottom group.

- `orientation` (attribute and property, reflected): `vertical` or `horizontal`. Not set, or any other value, draws
  vertical: a column `--ocelle-shell-rail-width` (52 px) wide, padded `--ocelle-space-2` in the block direction and
  `--ocelle-space-1` inline, which leaves a 44 px content box, with the divider across it. `horizontal` draws a row
  padded `--ocelle-space-2` that fills its container's inline size: the primary items wrap onto further rows from its
  inline start, the bottom group sits at the inline end of the first row, at most half the content box wide, and the
  divider runs over the rail's whole block size.
- `divider-at-end` (boolean attribute, reflected `dividerAtEnd` property): moves the divider beside the bottom group
  when both groups are filled in a vertical rail. It defaults to false and has no effect in a horizontal rail.
- `label` (attribute and property, not reflected): the name of the rail's navigation landmark, trimmed. Not set, empty
  or whitespace-only, the landmark has no name; the rail is drawn the same either way.

Set a distinct `label` on every rail: assistive technology lists the navigation landmarks of a page, and unnamed ones
give its user nothing to tell them apart. A host `aria-label` decides the landmark's name alone when present: a
non-empty one is the name even when `label` is set, and a blank one leaves the landmark unnamed even with a `label`.
`label` names the landmark only when the host has no `aria-label`, so removing the host `aria-label` falls back to
`label`. The rail never writes, changes or removes the host's `aria-label`.

The rail changes orientation only when `orientation` changes: it has no viewport or container query of its own, and
changing it keeps focus, the document and tab order and the landmark. The page sets it, from wherever its tier comes
from; this one sets it from a viewport media query whose bound is exclusive, `matchMedia("(width < Npx)")` (never
`max-width: N`, which also matches at N), vertical while the viewport is at least 720 px wide and horizontal below:

```js
const rail = document.querySelector("ocelle-personal-rail");
const narrow = matchMedia("(width < 720px)");
const orient = () => {
  rail.orientation = narrow.matches ? "horizontal" : "vertical";
};
orient();
narrow.addEventListener("change", orient);
```

Set the rail's `orientation` to `horizontal` or `vertical` when an application changes its layout.
The rail exposes a navigation landmark named with `label` and emits no event.

The rail leaves destination sizing to its items. It provides the gap, centers items and sets the chrome ink.
In a standalone rail, give plain links `color: inherit` and a target of at least 24 px. Inside an
`ocelle-app-shell` rail region, the shell applies chrome colors to `ocelle-nav-item`, which uses
`--ocelle-size-rail-item` (40 px).

`ocelle-personal-rail` reads the tokens `--ocelle-color-chrome`, `--ocelle-color-chrome-ink`,
`--ocelle-color-chrome-muted`, `--ocelle-border-width`, `--ocelle-shell-rail-width`, `--ocelle-space-1` and
`--ocelle-space-2`.

An empty slot of the rail takes no space: no gap and no divider, so a rail without bottom items has no divider, and
one with only bottom items has them at its block end (vertical) or inline end (horizontal). A slot is empty when no
element is assigned to it and every text assigned to it is whitespace; an assigned element counts as content even
when it is `hidden`, so remove an element from the slot rather than hide it. The layout follows the slots' content as
it changes.

A vertical rail fills its container's block size when its content is shorter and grows with its content when it is
taller, the bottom group following the primary items. The container scrolls. This holds in a block, flex-row or grid
container alike, because the host is `align-self: start`. A page rule on the host's `align-self` wins, so a page that
sets it to `stretch` in a flex row or grid of definite block size keeps the rail at the container's size.

The rail replaces the personal-rail `::part` overrides Kitty Desktop sets on its personal rail: the rail's width,
padding, gap, divider and orientation are its own, and the items are the page's.

In forced colours the rail's divider is drawn in a system colour, and a horizontal rail keeps its row.
`ocelle-personal-rail` has no event, CSS part or CSS custom property and adds no tab stop. The host itself is its one
navigation landmark, with no other landmark inside it.

## `ocelle-button`

Use `<ocelle-button flush ground="chrome" initials="WW" label="Account actions for WW"></ocelle-button>` for a named account trigger. The reflected optional `initials` string supplies decorative text on an ochre circle. The host supplies the button’s name independently and handles `ocelle-button-activate` to open its account actions. Including the displayed initials in that name also supports users who speak the visible label.

The button trims surrounding Unicode `White_Space` (including U+0085 NEXT LINE) and displays one or two extended grapheme clusters exactly as supplied. U+FEFF ZERO WIDTH NO-BREAK SPACE stays in the value for the cluster check. Internal whitespace, control characters or a cluster made entirely of default-ignorable characters or U+2800 BRAILLE PATTERN BLANK restore the ordinary presentation. Link mode, a slotted icon or visible default-slot label take precedence. Busy replaces the mark with the spinner. Disabled retains the mark in the disabled palette. In a personal rail place the trigger in `slot="bottom"` after Settings.

```html
<ocelle-button>Save</ocelle-button>
<ocelle-button variant="primary"><ocelle-icon slot="icon" name="folder"></ocelle-icon>Open project</ocelle-button>
<ocelle-button variant="quiet" size="compact" label="Close"><ocelle-icon slot="icon" name="close"></ocelle-icon></ocelle-button>
<ocelle-button flush size="compact" href="/projects">Projects</ocelle-button>
<ocelle-button busy>Saving</ocelle-button>
<ocelle-button aria-expanded="false" aria-controls="filters">Filters</ocelle-button>
<ocelle-button variant="quiet" ground="inset">Retry</ocelle-button>
<ocelle-button variant="quiet" ground="chrome" aria-haspopup="menu" aria-expanded="false">Menu</ocelle-button>
<ocelle-button variant="quiet" size="compact" title="Close dialog" label="Close"><ocelle-icon slot="icon" name="close"></ocelle-icon></ocelle-button>
```

`ocelle-button` is a native button in the Ocelle look, or, with an `href`, a link that looks like one. It follows the
control conventions below: one inner `<button type="button">` (or `<a>` in link mode), the part `control`, in its shadow
root; a keyboard user and a screen-reader user meet a normal button or a normal link.

- `variant` (attribute and property, reflected): `primary` (filled), `secondary` (the default; bordered on a surface)
  or `quiet` (bordered, no fill); any other value renders `secondary`.
- `size` (attribute and property, reflected): `default` (the default; at least `--ocelle-target-min`, 44 px, in both
  dimensions) or `compact` (the compact text scale, `--ocelle-font-size-sm` and `--ocelle-line-height-compact`, and at
  least 24 px in both dimensions); any other value renders `default`.
- `flush` (boolean attribute and property, reflected): no inline padding, no border and no fill, the label in
  `--ocelle-color-ink`, and the content at the box's inline start, so its label (or icon) lines up with the text around
  it; the minimum block and inline size of its `size` stay.
- `ground` (attribute and property, reflected): the ground the button sits on, since an element cannot see its
  ancestor's colour. `accent-low`, `inset`, `hover-bg` or `state` (any of the state grounds) gives a bordered variant an
  `--ocelle-color-accent-strong` border; absent or any other value means the main grounds `color-canvas`,
  `color-sheet`, `color-pane`, `color-panel`, `color-inspector` and `color-rail`, with an
  `--ocelle-color-control-border` border. `ground="chrome"` is for the chrome grounds (`color-chrome`,
  `color-chrome-hover`): the label is `--ocelle-color-chrome-ink`, a bordered variant has an
  `--ocelle-color-chrome-muted` border and no fill, so `secondary` looks like `quiet` there; hover fills with
  `--ocelle-color-chrome-hover`, pressed with `--ocelle-color-chrome-active`, and both turn the border
  `--ocelle-color-chrome-ink`; the primary looks as on every ground.
- `label` (attribute and property, not reflected): the accessible name, trimmed; empty or whitespace-only counts as
  none.
- `disabled` (boolean attribute and property, reflected): the disabled state of the control conventions.
- `busy` (boolean attribute and property, reflected): the button is unavailable (the control conventions) while a host
  waits for the result of an action, and its inner control reports `aria-busy="true"`; `disabled` wins over `busy`: a
  disabled busy button is disabled and shows no spinner.
- `href`, `target`, `rel` and `download` (attributes and properties, reflected): link mode (Link versus button) and the
  inner link's attributes, set while the link is available; in button mode and on a disabled link they have no effect.
  With `target="_blank"` and no `rel`, the inner link gets `rel="noopener"`.
- `ocelle-button` moves `aria-expanded`, `aria-controls`, `aria-current`, `aria-haspopup`, `aria-pressed`, `aria-label`,
  `aria-labelledby`, `aria-describedby` and `title` (Host ARIA is moved); `aria-pressed` is applied in button mode only,
  since a link cannot be pressed. Each has its mirror, `data-ocelle-moved-aria-expanded` and so on, and the moved states
  are the custom states `expanded`, `pressed` and `current`. A moved `title` is the inner control's native tooltip and
  its description, or its name when nothing else names it.
- The default slot is the label; the `icon` slot holds one icon before it (the slot convention). With no label in
  the default slot (no non-whitespace text in what it holds), the icon takes no gap and is centred in the button; a
  `flush` button still starts it at its inline start. Name such an icon-only button with `label`. A slotted icon is
  decorative and adds nothing to the button's name, which comes from the default slot's text when nothing on the host
  names it, in the button and the link mode. Known limitation: with a slotted icon and a one-character text label,
  axe reports `label-content-name-mismatch` as needing review (incomplete); the button's name is correct. The button
  follows text written into or removed from its own content; a label forwarded through another component's
  shadow-root `<slot>` is read when that slot's assignment changes, not when the forwarded text changes.

On a container whose surface changes (a list or table row that takes `color-hover-bg` on hover, or `color-accent-low`
when selected), set `ground` for the changed surface statically (`hover-bg` or `accent-low`):
`--ocelle-color-accent-strong` meets 3:1 on every main ground, so the border holds in both states.

**Activation.** Each activation that delivers a `click` (a pointer click, Enter or Space, the element's `click()`) also
dispatches `ocelle-button-activate` from the element: a `CustomEvent` with `bubbles: true`, `composed: true`,
`cancelable: true` and `detail` `{}`, dispatched before the `click` reaches any bubble-phase listener on the element or
its ancestors. Its target is the element, which identifies the button. Calling `preventDefault()` on it cancels the
`click`'s default action; a button has none, so the `click` is still delivered, with `defaultPrevented` `true`. A
disabled button dispatches neither event. The `click` reaches the host as an ordinary `click` event whose target is the
element. In link mode, calling `preventDefault()` on `ocelle-button-activate` cancels the navigation. A click with
Ctrl, Meta, Shift or Alt held dispatches no `ocelle-button-activate`: its `click` is delivered, the element prevents
nothing and the browser's own modifier handling applies (on Chromium on Linux, Ctrl, Shift and Alt give a new tab, a new
window or a download and leave the page as it is; Meta is not a link modifier there and navigates the current tab); a
middle click delivers no `click` and dispatches nothing.

**Busy.** A busy button dispatches neither `ocelle-button-activate` nor a `click`; once `busy` is removed, the next
activation delivers both. It stays in the tab order and keeps focus when `busy` is set or removed. A busy link has no
`href` (Unavailable). While busy, a spinner takes the place of the slotted icon, so the button keeps its size; without
an icon it sits before the label with the slot convention's gap. It never covers the label, is drawn in the control's
text colour (`currentColor`, the system colour in forced colours) and adds nothing to the accessibility tree. The
spinner turns six times in 4.8 s and then stays still on the same arc it shows under `prefers-reduced-motion: reduce`,
where it does not move at all, so it stops within 5 s. A host with long-running work that wants continuous motion
shows its own pausable indicator. A host that overrides `--ocelle-motion-spin` (one turn of the spinner, 800 ms) keeps
it at or below 833 ms, so the six turns end within 5 s. The library shows and announces no text while busy (no
"Loading" string): a host that wants an announcement makes it. A busy button keeps its variant's look.

**Looks.** Hover and pressed change the surface and the border: a bordered variant's border becomes
`--ocelle-color-hover-border`; the primary fills with `--ocelle-color-accent-hover` on hover and `--ocelle-color-accent`
when pressed; `secondary` and `quiet` fill with `--ocelle-color-hover-bg` on hover and `--ocelle-color-active-bg` when
pressed; a flush button changes its surface only. The primary always has an `--ocelle-color-accent-strong` border,
since the ochre fill alone is no boundary on the light grounds. A disabled button has `--ocelle-color-disabled-ink`
text and border, on `--ocelle-color-disabled-bg` where its variant has a fill.

A flush button's hover fill is `--ocelle-color-hover-bg`, so its hover shows no change where the ground has that
colour: on `color-hover-bg` in both themes, on `color-inset` in light, on `color-neutral-bg` in dark, and with `ground="chrome"` on
`color-chrome-hover` in both themes; hover carries no information there, and focus and pressed still show.

Keyboard focus shows the token focus ring on the inner control (`--ocelle-color-focus`, `--ocelle-focus-width`,
`--ocelle-focus-offset`); a pointer click does not. The focus ring is drawn outside the button: a container that clips
(`overflow` other than `visible`) and holds a flush button at its edge keeps at least `--ocelle-focus-offset` +
`--ocelle-focus-width` of unclipped space around it, for example `padding-inline` of that size with a matching negative
margin. In forced colours the label and border are `ButtonText`, hover and pressed borders and the focus ring
`Highlight`, a flush button's hover and pressed a dashed `Highlight` outline, and a disabled button `GrayText`. In
forced colours a link-mode button's text and border are `LinkText`.

A long label wraps between words inside the button, which grows in block size; it is never truncated. A single word
wider than the button breaks inside the word.

**Forms.** `ocelle-button` does not take part in forms: its inner control is always `type="button"`, so activating it
inside a `<form>` neither submits nor resets the form, and it has no `type`, `name`, `value` or `form` attribute. A host
that submits from it calls `form.requestSubmit()` in its click handler:

```js
button.addEventListener("click", () => form.requestSubmit());
```

**Consumer compositions.** Three controls of other components are built from this interface alone, with no style of
their own beyond token overrides: the breadcrumb item of `ocelle-breadcrumbs` (a compact flush link whose label lines up
with the page title, the current page marked with `aria-current`), the top bar's menu button (on the chrome, with
`aria-haspopup` and `aria-expanded`, bound to `"false"` when closed and styled from `:state(expanded)`) and the copy
control of `ocelle-copy-field` (a flush icon button named by `label`). A consumer listens for `ocelle-button-activate`
(or the native `click`) on each.

```html
<!-- the breadcrumb item -->
<ocelle-button flush size="compact" href="/projects" aria-current="page">Projects</ocelle-button>
<!-- the top bar's menu button, in a container on --ocelle-color-chrome -->
<ocelle-button variant="quiet" ground="chrome" aria-haspopup="menu" aria-expanded="false">Menu</ocelle-button>
<!-- the copy control -->
<ocelle-button flush label="Copy"><ocelle-icon slot="icon" name="copy"></ocelle-icon></ocelle-button>
```

`ocelle-button` reads the tokens `--ocelle-target-min`, `--ocelle-space-2`, `--ocelle-space-4`, `--ocelle-space-6`,
`--ocelle-border-width`, `--ocelle-radius-2`, `--ocelle-font-size-md`, `--ocelle-font-size-sm`,
`--ocelle-line-height-normal`, `--ocelle-line-height-compact`, `--ocelle-icon-size`, the focus tokens
`--ocelle-color-focus`, `--ocelle-focus-width` and `--ocelle-focus-offset`, and the colour tokens named above
(`--ocelle-color-sheet`, `--ocelle-color-ink`, `--ocelle-color-control-border`, `--ocelle-color-accent`,
`--ocelle-color-on-accent`, `--ocelle-color-accent-strong`, `--ocelle-color-accent-hover`,
`--ocelle-color-hover-bg`, `--ocelle-color-hover-border`, `--ocelle-color-active-bg`, `--ocelle-color-chrome-ink`,
`--ocelle-color-chrome-muted`, `--ocelle-color-chrome-hover`, `--ocelle-color-chrome-active`,
`--ocelle-color-disabled-bg`, `--ocelle-color-disabled-ink`). While busy it also reads the motion tokens
`--ocelle-motion-spin` and `--ocelle-motion-turn`. It has no CSS custom property of its own.

## `ocelle-action-row`

An activatable row: a leading icon, a title, a description, tags and a trailing icon, activated by pointer or keyboard
with one `ocelle-action-row-activate` event that carries the row's id, so a host listens once for a whole list.

```html
<ocelle-action-row row-id="m-42">
  <ocelle-icon slot="icon" name="folder"></ocelle-icon>
  Mission 42
  <span slot="description">Due Friday</span>
  <span slot="tags">Blocked</span><span slot="tags">Design</span>
  <ocelle-icon slot="trailing" name="arrow-end"></ocelle-icon>
</ocelle-action-row>
```

- `row-id` (property `rowId`, reflected): the row's id, which `ocelle-action-row-activate` carries as `detail.rowId`
  (`""` when absent).
- `label` (attribute and property, not reflected): the accessible name, trimmed; empty or whitespace-only counts as
  none.
- `layout` (attribute and property, reflected): `row` (the default) puts the icon, the title and the description on
  one line with the tags and the trailing icon, which move together to a second line when the line cannot hold them.
  `layout="card"`: the icon and the title on the first line with the trailing icon at its end, then the description,
  then the tags, each `--ocelle-space-1` below the line above; the title is the part `title`, so a host can adjust it.
  Tags wrap only between tags: a tag's text is not broken inside a word, except a tag wider than the row, which may
  break. `layout="record"` opts a valid link into the record layout below.
- `presentation` (attribute and property, reflected): `default` (a bordered row on `--ocelle-color-sheet`,
  `--ocelle-radius-row`) or `flush` (no border and no surface, the block padding `--ocelle-space-1` and the compact
  text scale); any other value renders `default`. Record links use a hairline separator in either density.
- `ground` (attribute and property, reflected): as on `ocelle-button`, it selects the default row's border:
  `--ocelle-color-control-border` on the main grounds, `--ocelle-color-accent-strong` with `accent-low`, `inset`,
  `hover-bg` or `state`; `ground="chrome"` gives no fill, a `--ocelle-color-chrome-muted` border, the title in
  `--ocelle-color-chrome-ink` and the description and tags in `--ocelle-color-chrome-muted`.
- `href` and `target`, `rel` (attributes and properties, reflected): link mode (Link versus button), with the
  `noopener` rule of `ocelle-button`; the row has no `download`.
- `current` (attribute and property, reflected): `page` or `true` marks the current item: the inner control reports
  `aria-current` with that value and the row shows a bar in `--ocelle-color-current`, `--ocelle-bar-width` wide,
  at the inline start. Other values omit the current mark. In the row and card layouts, the current surface is
  `--ocelle-color-accent-low` (`--ocelle-color-chrome-hover` with `ground="chrome"`). The bar is inset from the
  row's edge, separate from the focus ring, and stays visible on hover. In forced colours the bar is `Highlight`.
- `unread-label` (property `unreadLabel`, reflected): nonblank localized text adds an unread mark and appends the
  text to the record link's accessible description. An empty or whitespace-only value removes both.
- `unavailable` (boolean attribute and property, reflected): the row is unavailable (the control conventions): its
  inner control stays in the tab order with `aria-disabled="true"`, keeps its name and description and is not
  activated by any click or key; a link row has no `href`. Its title, description, tags, trailing icon and end text use
  `--ocelle-color-disabled-ink` (`GrayText` in forced colours), and hovering it changes nothing. An unavailable
  current row keeps its current surface and `aria-current`, with the bar in `--ocelle-color-disabled-ink`. While the
  row is unavailable its description, tags and trailing wrappers carry `aria-disabled="true"` too, so a checker reads
  their text as part of the inactive control.
- `busy` (boolean attribute and property, reflected): the row's content is updating; its inner control reports
  `aria-busy="true"`, and activation still dispatches the event: on a row, busy does not mean unavailable.
- Slots: the default slot (the title), `icon` and `trailing` (the slot convention), `description` and `tags`
  (elements), and `trailing-text` (plain text in a record link). CSS parts: `control`, `title`, `description`, `tags`.

Each activation (a pointer click, Enter, Space in button mode, or the element's `click()`) dispatches
`ocelle-action-row-activate` from the element. The `CustomEvent` has `bubbles: true`, `composed: true`,
`cancelable: true` and `detail` `{ rowId }`.
In link mode the event is dispatched before the navigation, and calling `preventDefault()` on it cancels the
navigation. A click with Ctrl, Meta, Shift or Alt held, or a middle click, dispatches no event and the element prevents
nothing: the browser's own modifier handling applies (on Chromium on Linux a Meta-click navigates the current tab).

The accessible name comes from resolved host `aria-labelledby` references, then `aria-label`, `label` and the
visible title in the default slot. Leading and trailing artwork is decorative. It contributes no name or accessible
image. The host can set `aria-describedby` to override the supporting description. Otherwise the description uses
the text of the `description` slot, then `tags`, then `trailing-text` in a record link. An empty or whitespace-only
supporting text element takes no space and contributes no description. Text added later is picked up.
`ocelle-action-row` moves `aria-label`, `aria-labelledby`, `aria-describedby` and `title` onto the inner control.
Set a moved attribute to an empty or whitespace-only value to clear its stored override. Omitting or removing it
preserves the stored value. A moved `title` remains the native tooltip and describes the row when it has no other
description and the title was not used for the accessible name.

The description, tags and trailing content are shown beside the row's control. Assistive technology reads the
supporting text as part of the row's accessible description. A layer of the control covers the whole row,
including the title, description, tags and trailing content. Keep links, buttons and inputs out of the
`description`, `tags`, `trailing` and `trailing-text` slots. They are hidden from assistive technology there,
and axe reports them as `aria-hidden-focus`. Slotted content that sets its own `pointer-events` takes
the clicks on it, which the row then ignores (they do not pass through its control). The part `control` is the row's
icon-and-title control, not its surface: `::part(control)` styles do not reach the row's surface or border.

The host is a grid container (`grid` for `ocelle-action-row`, with `min-inline-size: min-content`, so a
shrink-wrapping container never makes it 0 wide). Every row is at least `--ocelle-target-min` (44 px) tall.
The row and card layouts use `--ocelle-space-3` for inline padding. The title and the description wrap anywhere when
a word does not fit, so a long identifier never makes the row wider than its container. On hover the surface becomes
`--ocelle-color-hover-bg` (`--ocelle-color-chrome-hover` on chrome) and a default row's border
`--ocelle-color-hover-border` (`--ocelle-color-chrome-ink` on chrome). In row and card layouts, a flush row gets
no border and its hover shows no change where the ground has the hover colour, as a flush button's. The title is in
`--ocelle-color-ink`, the description and tags in `--ocelle-color-ink-soft`. The focus ring is drawn inside the row
(`--ocelle-focus-offset-inset`), so a scroll container's edge or the next row never clips or covers it. In forced
colours the text and the border are `ButtonText` (`LinkText` in link mode), the hover border and the focus ring
`Highlight`, and a flush row's hover a dashed `Highlight` outline. It has no CSS custom property of its own.

### Record links

```html
<ocelle-action-row layout="record" href="/inspection/pump-4" row-id="pump-4" current="page" unread-label="Unread">
  Pump inspection
  <span slot="description">Checked yesterday</span>
  <span slot="trailing-text">Bay 4</span>
</ocelle-action-row>
```

A record link puts the title first, uses muted text for supporting metadata and aligns plain `trailing-text` to
the inline end. Supply text without interactive controls in these slots. The text wraps in narrow containers, and
the hairline separator divides stacked records. The native link's hit area spans the row and meets
`--ocelle-target-min` in both dimensions. When `href` is missing or invalid the row uses the standard row layout
in button mode.

The current state bolds only the title and keeps the inline-start rule visible over the shared hover tint. The
unread mark works independently of `current`. Its localized text follows the effective accessible description,
including an eligible tooltip fallback. Changing or clearing unread preserves the link's name, tooltip and focus.
In forced colours a dashed `Highlight` hover cue remains separate from the solid keyboard focus outline, current
rule and unread mark.

## Control conventions

Every control of this library (`ocelle-button`, and the action row, navigation items, copy control and form controls
after it) follows these rules. An interactive `ocelle-pill-tag`, in button mode and in link mode, follows them as
`ocelle-button` does, with the moved attributes, custom states and limits its own section lists (see `ocelle-pill-tag`).

1. **One inner control.** Each control renders exactly one native `<button type="button">` (button mode) or `<a>`
   (link mode) in an open shadow root attached with `delegatesFocus`; the host has no role and no tabindex.
   `element.focus()` focuses the inner control, and `element.click()` clicks it, so a click started by `click()` gets
   the same guarantees as any other click. A click dispatched on the host with `dispatchEvent` is outside the
   guarantees: it does not pass through the inner control, so the element stops it. The host is a grid container
   (`inline-grid` for `ocelle-button`) and the inner control its single stretched item, so the inner control fills the
   host when a flex row or a grid stretches it; a stretched button grows to the row's height (set `align-self` on the
   element to avoid it). A host may restyle the element's `display` and size: the element also listens for `click` and
   `auxclick` on the host from its constructor and stops any that did not pass through the inner control, in every
   state, so host area outside the inner control never activates it. Capture-phase listeners, and listeners added to
   the element before it is upgraded, are outside that guarantee: they run before the element's own listener.
2. **Link versus button.** A control is in link mode exactly when its `href` is not empty or whitespace only, parses as
   a URL against the document's base URL and is not a `javascript:` URL as the URL parser reads it (so `JAVASCRIPT:`,
   `java\tscript:` and a leading space or control character count); otherwise it is in button mode, with no error for
   an `href` that does not parse. Link mode renders an `<a>` with the `href` as written and the native link behaviour:
   Enter activates, Space does not, and modifier clicks get the browser's own modifier handling (the element prevents
   nothing); button mode renders a `<button type="button">` (Enter and Space activate). Both modes look the same for
   the same variant. `data:` and `vbscript:` URLs are link mode and left to the host: Chromium blocks a top-level
   `data:` navigation and runs no `vbscript:`.
3. **Disabled.** `disabled` means the control cannot be used here at all: the inner control is out of the tab order,
   reported disabled and not activated. Not activated means: no `ocelle-*` event and no `click` reaching a
   bubble-phase listener on the element or its ancestors (up to `document` and `window`); capture-phase listeners are
   outside it. A disabled link has no `href`: it is an `<a role="link" aria-disabled="true">` out of the tab order, so
   neither a click, a modifier click, a middle click, the context menu nor a drag opens it. **Unavailable.**
   Unavailable means the control exists but cannot be used right now: the inner control stays in the tab order and
   keeps focus, reports `aria-disabled="true"`, keeps its name and description so a user can learn why, and is not
   activated. An unavailable link has no `href` either: it is an `<a role="link" tabindex="0" aria-disabled="true">`
   that stays focusable, so neither a click, a modifier click, a middle click, Enter, the context menu nor a drag opens
   it. A busy `ocelle-button` is unavailable; `disabled` wins over it.
4. **Host ARIA is moved.** The ARIA attributes a control lists, and `title`, are moved from the host onto the inner
   control: the element applies the value there and removes the attribute from the host, so the state appears once,
   on the inner control, and `getAttribute` on the host returns `null` afterwards. To clear a moved state, set an
   empty or whitespace-only value (`aria-controls=""`, `aria-label=""`, `title=""`) or the ARIA off value
   (`aria-expanded="false"`, `aria-pressed="false"`, `aria-current="false"`); any other value is applied as written.
   `removeAttribute` on a moved attribute changes nothing, and neither does a framework binding that becomes
   `undefined`, `null` or `nothing`, so bind the off value:

   | Stack | Bind | Never |
   |---|---|---|
   | React | `aria-current={active ? "page" : "false"}`, `aria-expanded={open ? "true" : "false"}`, `aria-controls={open ? "panel" : ""}` | `undefined` or `null` |
   | Lit | `aria-current=${active ? "page" : "false"}` (an attribute binding with a string) | `nothing`, `ifDefined(undefined)` |
   | Svelte | `aria-current={active ? "page" : "false"}` | `undefined`, `null` |
   | htmx, Thymeleaf | render the attribute with the off value (`th:attr="aria-current=${active} ? 'page' : 'false'"`) | omitting the attribute on an element that is updated in place; writing a `data-ocelle-moved-*` attribute |

   Each moved value is mirrored in a host attribute the element owns, `data-ocelle-moved-<attribute>` (for example
   `data-ocelle-moved-aria-label`), removed when the value is cleared; at upgrade the element reads a mirror back for
   an attribute the host does not set, and a host attribute set at upgrade wins over its mirror. So copies of the live
   DOM (`cloneNode(true)`, `innerHTML` and `outerHTML`, htmx's history snapshot) keep names and states. The element
   restores a mirror that is removed or changed while it holds the value, so a morphing swap (htmx's idiomorph `morph`
   swap, Turbo 8 page-refresh morphs), which removes every attribute the server markup lacks, keeps the mirrors. Hosts
   never write or remove a mirror: one written while the element holds no value for it is not read until the next
   upgrade. With htmx, a swap that replaces the element moves the new element's attributes at upgrade; a morphing swap
   sets the changed attributes on the live element, which moves them, and the element restores the mirrors the morph
   removes; htmx's history restore keeps the moved values through the mirrors.

   Since a host attribute selector no longer matches a moved state, `ocelle-button` exposes custom states:
   `:state(expanded)` while the moved `aria-expanded` is `"true"`, `:state(pressed)` while the moved `aria-pressed` is
   `"true"` in button mode, and `:state(current)` while the moved `aria-current` is anything but `"false"`, for example
   `ocelle-button:state(expanded) ocelle-icon`. ID references (`aria-controls`, `aria-labelledby`,
   `aria-describedby`) are resolved by id in the host's own tree (its document, or the shadow root it is in) when they
   are set and when the element is connected, and related to the inner control by element reference, never by copying
   the id into the shadow root; ids not found are skipped, an element in another shadow root is not resolved, and an
   element added later with the id is picked up only when the attribute is set again. Any other `aria-*` attribute on
   the host is not supported: it stays on the host and axe flags it. This is the controls' own rule: `ocelle-icon` and
   `ocelle-brand-mark` keep their host `aria-label` rule (Host ARIA), so the two families differ.
5. **Name order.** The inner control's name is, in this order: the host's `aria-labelledby`, the host's `aria-label`,
   the element's `label` (trimmed; empty or whitespace-only counts as none), and otherwise the element's content;
   slotted icons never contribute to the name of an `ocelle-button` that is named by its label (the default slot's
   text, which is its content), its `label` or the host. An icon-only `ocelle-button` with none of these is still named
   from its content, icon included: name it with `label`. When a
   control's content is visible, its `label` contains the visible text, ideally at its start, so a user who speaks a control's
   visible name reaches it (label in name); so does a host `aria-label`. A control with no text, no `label` and no icon has no accessible name: a host mistake that axe
   reports; the element adds no fallback text.
6. **Current.** On `ocelle-button`, `aria-current` is passed through to the inner control with any value and draws no
   visual mark; a host that wants a visible mark styles `:state(current)` or uses a row, whose `current` property draws
   the mark and sets `aria-current`.
7. **Primary action.** A primary action uses `size="default"` (44 × 44 px minimum); `variant="primary"` is a look, not
   what makes an action primary.

## `ocelle-facts`

```html
<ocelle-facts>
  <ocelle-fact label="Owner">Ada Lovelace</ocelle-fact>
  <ocelle-fact label="Status">Running</ocelle-fact>
  <ocelle-fact label="Mission id" wrap="anywhere">01JD8Y4K3QW7E5V0R2T9N6M1XC</ocelle-fact>
</ocelle-facts>
```

`ocelle-facts` shows label and value pairs as one description list: each pair is an `ocelle-fact` child, its label the
`label` attribute and its value the fact's content, which the sheet never copies or rewrites. A screen reader hears each
label with its value. A fact with no label keeps an empty label box and an empty term; a fact with no content keeps an
empty value box and an empty definition.

**Layout.** With `layout` unset the sheet is two columns while its own inline size, as laid out in two columns, is at
least `--ocelle-facts-stack-below`, and one column, each value below its label, below it. In two columns the label
column is as wide as the widest label, up to half the sheet, and longer labels wrap inside it; the value column takes
the rest and its content never widens it. `--ocelle-facts-stack-below` takes an absolute length; a percentage, 0 or an
invalid value falls back to the default, `calc(var(--ocelle-space-10) * 6)` (24rem). Set it on the sheet or an
ancestor. `layout="columns"` keeps two columns and `layout="stacked"` one column at any size; any other value acts as
unset. In a shrink-to-fit host (a dialog, a popover, a float, a flex item) the two-column size is the content's own, so
a sheet with short content stacks even where the host has room: set `layout` or give the sheet an inline size. The
sheet re-decides when it is resized, when the threshold changes, when its pairs or their content change (value text
included) and when the window is resized. After a resize the old layout can show for one frame. It does not observe
every change of the space it is offered: in a consumer's CSS grid `auto` track whose neighbour can be removed, the
layout may stay as it was; set `layout` or give the sheet an inline size there (for `layout="grid"`, an inline size).

**Grid.** `layout="grid"` shows each pair as a cell, its label above its value: four columns from twice
`--ocelle-facts-stack-below`, two from it, one below it, as one description list. The cells have equal widths and fill
each row from the inline start; a row may end with empty columns. In a shrink-to-fit host a grid sheet is four tracks
wide, each as wide as its widest cell: give it an inline size there. Set `wrap="anywhere"` on machine values in a grid
cell. The sheet paints no ground, divider or border; the surface is the container's.

**Children.** Only `ocelle-fact` children are pairs: other children, and facts with `hidden` or `aria-hidden="true"`,
are neither shown nor exposed; `lang` and `dir` on a fact apply to its label. A link or a button in a value keeps its
own tab stop and focus ring; the sheet adds none.

**Values.** `wrap="anywhere"` on a fact breaks a long identifier in its value anywhere; the label keeps word wrapping,
and copying gives the value unchanged. A value element with `data-ocelle-wrap="anywhere"` of `@ocelle/styles` does the
same. In every layout an unbroken value without `wrap="anywhere"` can overflow its value box or cell, so machine values
take `wrap="anywhere"`. The sheet never truncates a value: `break-word`, break-anywhere and an ellipsis all map to
`wrap="anywhere"`, with the full value shown. Digests are the consumer's text: the sheet does not group or rewrite
them.

**Density.** `density="compact"` tightens the row gap and changes no type; in a `data-ocelle-density="compact"` region
of `@ocelle/styles` the values take the region's size and line height through `--ocelle-facts-value-size` and
`--ocelle-facts-value-line-height`. A nested `regular` region returns them to the default.

**Restyling.** Do not set `grid-template-columns` through `ocelle-facts::part(list)`: it overrides every layout. In a
consumer's CSS grid, set `min-inline-size: 0` on the `ocelle-facts` host, so a long value cannot widen the track.
Labels are at weight 500 (`--ocelle-font-weight-medium`); `ocelle-facts::part(label)` sets another weight.

**Before upgrade.** Before the elements are defined, `@ocelle/styles` shows each value on its own line and a hidden
fact stays hidden; labels appear only after upgrade.

**Tokens.** `ocelle-facts` reads the tokens `--ocelle-font-sans`, `--ocelle-font-size-sm`, `--ocelle-font-size-fact`,
`--ocelle-font-weight-medium`, `--ocelle-font-weight-regular`, `--ocelle-color-ink`, `--ocelle-color-ink-muted`,
`--ocelle-figures`, `--ocelle-line-height-normal`, `--ocelle-space-1`, `--ocelle-space-3`, `--ocelle-space-4` and
`--ocelle-space-10`.

`ocelle-fact` outside `ocelle-facts` shows its label above its value as plain text, with no term or definition.

## `ocelle-empty-state`

```html
<ocelle-empty-state variant="panel">
  <ocelle-icon slot="visual" name="folder"></ocelle-icon>
  <h2 slot="heading">No missions yet</h2>
  <p>Missions you create appear here.</p>
  <button slot="actions" type="button">Create mission</button>
</ocelle-empty-state>
```

`ocelle-empty-state` shows an empty or loading panel: the consumer's own heading, body and actions in one centred
column. The heading level is the consumer's: slot your own heading element in `heading`; the element has no `level`
property and never adds a heading, landmark, live region or tab stop of its own. A slotted heading that is another
element (a `<p>` styled as a heading) keeps its own role. The element emits no event.

**Slots.** Slots: `visual` (an icon or an `ocelle-progress`, above the heading), `eyebrow` (a short line above the
heading), `heading` (the consumer's heading element), the default slot (the body) and `actions` (buttons or links,
which wrap when narrow); `part="body"` is the centred column, with its padding and every slot in it. The body's content
sits in an internal wrapper inside that column, which is not a part.

**Variants.** `variant="panel"` fills a list or inspector panel: block padding `--ocelle-space-10` instead of
`--ocelle-space-6`, larger gaps between parts, and the heading at weight 500 (`--ocelle-font-weight-medium`) instead of
600 (`--ocelle-font-weight-strong`); any other value acts as unset. The panel heading is at weight 500, lighter than
the default's 600, following the text of spec-kitty-design#510; a heading that was bold in a consumer's card becomes
500. The heading is at `--ocelle-font-size-lg` in `--ocelle-color-ink`, the body at `--ocelle-font-size-md` in
`--ocelle-color-ink-muted`, its measure capped at `--ocelle-measure-reading`.

**Gaps.** The first present part starts at the block padding and the last ends at it. Between two present parts the
gap is set by the upper one: after the visual `--ocelle-space-3` (panel `--ocelle-space-5`), after the heading
`--ocelle-space-2` (panel `--ocelle-space-3`), after the body `--ocelle-space-4` (panel `--ocelle-space-6`). A part is
present while something slotted in it renders: an empty slot, or one holding only elements with `hidden` or only
whitespace, takes no space and adds no gap. Hide slotted content with `hidden` or remove it: content hidden by a class
or a style rule is not observed. The actions are `--ocelle-space-2` apart and wrap onto more rows when narrow.

**Eyebrow.** The `eyebrow` slot holds a short line above the heading (a `<p>`, for example "Refused"), not a heading:
the element shows it in `--ocelle-font-sans` at `--ocelle-font-size-xs`, weight 500, `--ocelle-color-ink-muted`, in
upper case, and adds no role to it. The eyebrow sits `--ocelle-space-1` above a heading (panel `--ocelle-space-2`);
with no heading it is `--ocelle-space-2` above the body or the actions (panel `--ocelle-space-3`).

**Body.** The element sets the block margins of the body's elements to 0 and separates the body's children by
`--ocelle-space-2`, in both variants: each slotted element, and each run of slotted text, is a block of its own, so
text meant to flow as one paragraph with a link or an identifier inside it goes in one `<p>`. A page rule that sets
margins on the slotted body content wins over the reset. Give a long path or identifier in the body
`data-ocelle-wrap="anywhere"` of `@ocelle/styles`.

**Cascade.** The element styles slotted content through `::slotted()`, which beats the user-agent styles but not a
page's own rules: a page rule on the slotted heading, eyebrow or body content wins, by design, since the consumer owns
its content.

**Progress and loading.** An `ocelle-progress` in `visual` spans the column, up to `--ocelle-measure-reading`, in both
variants; an icon stays centred. The loading panel is `variant="panel"` with an indeterminate `ocelle-progress` in
`visual`. A screen that moves focus to a loading block slots its own `<h2 tabindex="-1">` in `heading`, with the bar in
`visual`, and focuses the heading; do not put a `role` or `tabindex` on the `ocelle-progress` host.

**Ground.** Neither variant paints a ground, a border or a busy look: the element sits on its container's ground. A
card around it (fill, radius, padding, a dashed or busy-keyed border) is the consumer's own; the dashed refusal card
belongs to the panel-paint family of spec-kitty-design#509, not to this element. In forced colours the heading and the
body take the system text colour.

**Tokens.** `ocelle-empty-state` reads the tokens `--ocelle-font-sans`, `--ocelle-font-size-xs`, `--ocelle-font-size-md`,
`--ocelle-font-size-lg`, `--ocelle-font-weight-medium`, `--ocelle-font-weight-strong`, `--ocelle-color-ink`,
`--ocelle-color-ink-muted`, `--ocelle-measure-reading`, `--ocelle-space-1`, `--ocelle-space-2`, `--ocelle-space-3`,
`--ocelle-space-4`, `--ocelle-space-5`, `--ocelle-space-6` and `--ocelle-space-10`.

## `ocelle-progress`

```html
<ocelle-progress value="7" max="12" label="Tasks done"></ocelle-progress>
<ocelle-progress label="Loading plan"></ocelle-progress>
```

`ocelle-progress` is a progress bar: with a `value` it is determinate, its fill growing from the inline start (the
right under `dir="rtl"`); without one it is indeterminate. The determinate bar is for work with a known amount, and
the indeterminate bar for loading a region, or running work, with no known end; for a state, such as a row that is
running, use `ocelle-status-indicator`. `ocelle-progress` emits no event and adds no tab stop.

**Naming.** Name every bar: set `label`, the accessible name, as text. A host `aria-label` also names it and overrides
`label`, but makes axe report a false `aria-prohibited-attr` in your own audit; prefer `label`. To name a bar after a
nearby heading, pass the heading's text as `label`; the element takes no ID reference. A bar with neither `label` nor
a host `aria-label` has no name: that is a consumer error, which the element does not correct. axe does not check the
bar's name, since it does not read the element's internals: check the name in your own tests. The label is text only:
there is no slot for a rich label.

**Host.** The host is the progressbar: a `role` on it replaces the progressbar and a `tabindex` makes it a tab stop, so
set neither. For a loading block that takes focus, put your own `<h2 tabindex="-1">` in an `ocelle-empty-state`'s
`heading` slot, with the bar in `visual`. The host is a block and fills its container's inline size. To place a bar
inside a line of text, set its `display` (for example `inline-block`) and an inline size from outside. The element has
no slot: text inside it (a "7/12" fallback) shows only before the element is defined, and after that it is neither
shown nor exposed; the bar keeps its own name and value.

**Values.** `max` defaults to 100; a `max` that is not a number above 0 counts as 100. A `value` below 0 is shown and
exposed as 0, and above `max` as `max`. An unset, empty or whitespace-only `value`, a `value` that is not a finite
number, and the property set to `null` or `undefined` make the bar indeterminate: no current value is exposed.
`value-text` gives the words for the current value (for example "7 of 12"): it is exposed while the bar is
determinate, kept as given when the value is clamped, and not used while the bar is indeterminate. Without it the
platform announces the value itself; the element formats no number. The library's tests do not verify the value
text's exposure to assistive technology: no read a test can make in Chromium reports it. They check the visible value
text, and the bar's name and value in the accessibility tree.

**Label.** `show-label` shows the label as text above the bar, or beside it with `size="compact"`, with the value text
when the bar is determinate; both use tabular figures and are hidden from assistive technology, which reads the name
and value from the bar itself. The value text sits at the inline end of the label row: at the default size the row is
above the bar, the label at its inline start; in compact the row holds the label, the bar and the value text, in that
order. A long label wraps between words, and the bar keeps at least `--ocelle-measure-cell`.

**Sizes.** The track is `--ocelle-space-2` high, and `--ocelle-space-1` with `size="compact"`; any other value acts as
unset.

**Motion.** The indeterminate bar's mark sweeps across the track three times, 4.2 s in all at the default tokens, and
then rests as the still mark, a partial fill in the middle of the track, with nothing running: the motion ends by
itself in less than 5 s (WCAG 2.2.2). The sweep lasts `--ocelle-motion-base` × 21 in all: overriding
`--ocelle-motion-base` above 238 ms takes it past 5 s. There is one sweep per loading episode: a bar inserted, replaced
in one task, re-shown or made indeterminate again while the episode lasts continues the episode's sweep, and after the
sweep has ended shows the still mark at once. The episode ends when no indeterminate bar is on the page at a frame; the
next indeterminate bar starts a new episode with its own sweep. Keep one bar, or swap it in one task, across one
continuous wait: a bar removed and inserted again a frame or more later starts a new sweep. Under
`prefers-reduced-motion: reduce` nothing runs on the bar and the still mark shows at once. The fill has no transition:
its inline size changes at once with each value.

**Colour.** The fill is `--ocelle-color-accent` with an `--ocelle-color-accent-strong` edge on every side, so the
filled part is never marked by ochre alone; the track is `--ocelle-color-inset` and clips the mark.
`ground="tinted"` draws the track's boundary in `--ocelle-color-accent-strong`: use it for a bar on `color-inset`,
`color-accent-low`, `color-hover-bg` or a state ground, and in a row that can be hovered or selected. Unset, the
boundary is `--ocelle-color-control-border`, for `color-canvas`, `color-sheet`, `color-pane`, `color-panel`,
`color-inspector` and `color-rail`. Any other value of `ground` acts as unset. In forced colours the track has a
system-colour outline and the fill is `Highlight`.

**Tokens.** `ocelle-progress` reads the tokens `--ocelle-color-accent`, `--ocelle-color-accent-strong`,
`--ocelle-color-inset`, `--ocelle-color-control-border`, `--ocelle-color-ink`, `--ocelle-color-ink-muted`,
`--ocelle-font-size-sm`, `--ocelle-figures`, `--ocelle-space-1`, `--ocelle-space-2`, `--ocelle-radius-1`,
`--ocelle-border-width`, `--ocelle-measure-cell`, `--ocelle-motion-base` and `--ocelle-easing-standard`.

## `ocelle-listbox`

`ocelle-listbox` is a single-select listbox of `ocelle-option` children: the host writes the options as its children,
in the page's own markup, and reads the selected value from the listbox. The options stay in the page's tree beside
each other, so the listbox needs no id reference and the host writes no ARIA attribute of its own.

```html
<ocelle-listbox label="Folders">
  <ocelle-option value="alpha"><ocelle-icon slot="icon" name="folder"></ocelle-icon>alpha</ocelle-option>
  <ocelle-option value="beta">beta</ocelle-option>
</ocelle-listbox>
```

`value` (attribute and property, not reflected): the selected option's value, `""` when none. Setting it to a value an
enabled option has selects the first such option; setting it to `""` or to a value no enabled option has clears the
selection. A host set never emits an event, and setting the current value changes nothing. A non-empty `value` that
no enabled option has is remembered until an option with that value appears or is enabled, which is then selected,
with no event; the next user selection or host set forgets it.

`label` (attribute and property, not reflected): the listbox's accessible name, trimmed; a host `aria-label` decides
over it. Without either the listbox is unnamed: a host must name it.

`ocelle-listbox-change` with `detail` `{ value }`: the user selected another option with Enter, Space or a click;
`value` already reads the new value when it is dispatched. `ocelle-listbox-activate` with `detail` `{ value }`: the
user confirmed an option, with Enter on the selected option or a double-click on an enabled option (whose first click
selects it, so its change event comes first); not cancelable. A host confirms the choice by listening to it, for
example to open a folder. Both events bubble and are composed.

Keys, on an option: ArrowDown and ArrowUp move focus to the next and previous enabled option without wrapping, Home and
End to the first and last; selection does not follow focus. Enter and Space select the focused option. The listbox
handles no other key: Escape, Tab, ArrowLeft, ArrowRight and letters (there is no typeahead) reach the page unhandled.
The listbox is one tab stop: the selected option when it is enabled, else the option that last had focus, else the
first enabled option. Disabled options are skipped by the keys and the tab stop but stay focusable, so a focused option
that becomes disabled keeps focus.

`ocelle-option`: `value` (attribute and property, reflected) and `disabled` (boolean, reflected). An option with no
`value`, or a blank one, has its index among the listbox's options as its value, as a string; the default is not
written to the attribute. An option's `icon` slot takes a leading icon by the slot convention; the icon adds nothing to
the option's name. An `ocelle-option` is only meaningful inside an `ocelle-listbox`: outside one it has no role and no
tab stop.

Options added, removed or reordered after render are followed; when the focused option is removed, focus moves to the
next enabled option after it, else the nearest one before it; when the selected option is removed, `value` becomes
`""` with no event. A moved option keeps its selection and its focus. The listbox writes `aria-selected`,
`aria-disabled` and `tabindex` on its options; a host's own values of these on an option are overwritten. Keep option
values unique: a host set selects the first option with the value. A listbox has no `disabled` of its own; disable
every option to disable it. A listbox whose every option is disabled, or with no option, has no tab stop.

The scroll container is the part `list`: a host that limits the listbox's height sets `max-block-size` on
`ocelle-listbox`, and the focused option is scrolled into view with its focus ring inside the list. Each option is at
least `--ocelle-target-min` high and its label wraps; a hovered enabled option is filled `--ocelle-color-hover-bg`.
The selected option shows a bar of `--ocelle-bar-width` in `--ocelle-color-accent-strong` on its inline-start edge, and
`Highlight` in forced colours; the listbox is for the main grounds. A keyboard-focused option shows the token focus
ring on all four sides, above its neighbours.

`ocelle-listbox` and `ocelle-option` read the tokens `--ocelle-color-ink`, `--ocelle-color-hover-bg`,
`--ocelle-color-accent-strong`, `--ocelle-color-disabled-ink`, `--ocelle-color-focus`, `--ocelle-focus-width`,
`--ocelle-focus-offset`, `--ocelle-bar-width`, `--ocelle-target-min`, `--ocelle-space-2`, `--ocelle-space-3` and
`--ocelle-icon-size`.

## `ocelle-tabs`

`ocelle-tabs` is a tablist of `ocelle-tab` children with their `ocelle-tab-panel` panels: the host writes the tabs and
the panels as its children, in the page's own markup, and the tabs pair with the panels by order (the first tab with the
first panel, and so on); tabs or panels without a partner are not rendered. The tabs write the association themselves:
an `id` on each tab and panel that has none (a child's own `id` is kept and used), `aria-controls` on every paired tab
and `aria-labelledby` on the shown panel. A host writes no `id`, `aria-*` or `slot` on the children.

```html
<ocelle-tabs label="Mission views">
  <ocelle-tab value="spec">Spec</ocelle-tab>
  <ocelle-tab value="plan"><ocelle-icon slot="icon" name="file"></ocelle-icon>Plan</ocelle-tab>
  <ocelle-tab-panel>…the spec…</ocelle-tab-panel>
  <ocelle-tab-panel>…the plan…</ocelle-tab-panel>
</ocelle-tabs>
```

`value` (attribute and property, not reflected): the selected tab's value. Exactly one tab is selected whenever a tab is
enabled: on first render the tab whose value `value` names, else the first enabled tab. Setting `value` to a value an
enabled tab has selects the first such tab; setting it to `""` or to a value no enabled tab has keeps the selection. A
host set never emits an event, and setting the current value changes nothing. A non-empty `value` that no enabled tab
has is remembered until a tab with that value appears or is enabled, which is then selected, with no event; the next
user selection or host set forgets it.

`label` (attribute and property, not reflected): the tablist's accessible name, trimmed. Name the tabs with `label`: a
host `aria-label` on `ocelle-tabs` does not name the tablist (the element does not forward it, and it would name the
host as a second node around the tablist).

`ocelle-tabs-change` with `detail` `{ value }`: the user selected another tab with an arrow key, Home, End, Enter, Space
or a click; `value` already reads the new value when it is dispatched. It bubbles and is composed.

Keys, on a tab: ArrowRight and ArrowLeft move focus and selection to the next and previous enabled tab in visual order
(swapped under right-to-left), wrapping at the ends; Home and End to the first and last enabled tab. Enter and Space
select a focused tab that is not selected. The tabs handle no other key: ArrowUp, ArrowDown, Escape and letters reach
the page unhandled, and keys pressed inside a panel are the panel content's. Only the selected tab is in the tab order.
Tab from it moves into the selected panel: to the panel's first focusable element, or to the panel itself, which then
shows the focus ring, when the panel holds nothing focusable (focusables inside shadow roots count, and the panel's
content is followed after render).

When the selected tab is removed or disabled, the next enabled tab after it is selected, else the nearest one before it,
with no event; focus moves with the selection when the tab had focus. With every tab disabled, or none, no tab is
selected, no panel is shown and `value` reads `""`.

`ocelle-tab`: `value` (attribute and property, reflected) and `disabled` (boolean, reflected). A tab with no `value`, or
a blank one, has its index among the tabs as its value, as a string; the default is not written to the attribute. A
tab's `icon` slot takes a leading icon by the slot convention; the icon adds nothing to the tab's name or its panel's.
An `ocelle-tab` or `ocelle-tab-panel` is only meaningful inside an `ocelle-tabs`: outside one it has no role and no tab
stop.

The tabs write `aria-selected`, `aria-disabled` and `tabindex` on their tabs and `tabindex` on the shown panel; a host's
own values of these are overwritten. Keep tab values unique: a host set selects the first tab with the value. The tabs
have no `disabled` of their own; disable every tab to disable them.

The tab row is the part `tablist`, and the shown panel sits in the part `panels`, beside the tablist; when the tabs are
wider than the row they wrap onto further rows, and the row never scrolls sideways. The selected tab shows a bar of
`--ocelle-bar-width` in `--ocelle-color-accent-strong` on its block-end edge, and `Highlight` in forced colours; the
tabs are for the main grounds. Each tab is at least `--ocelle-target-min` high and its label wraps; a hovered enabled
tab is filled `--ocelle-color-hover-bg`. A keyboard-focused tab shows the token focus ring on all four sides, above its
neighbours.

`ocelle-tabs`, `ocelle-tab` and `ocelle-tab-panel` read the tokens `--ocelle-color-ink`, `--ocelle-color-hover-bg`,
`--ocelle-color-accent-strong`, `--ocelle-color-disabled-ink`, `--ocelle-color-focus`, `--ocelle-focus-width`,
`--ocelle-focus-offset`, `--ocelle-bar-width`, `--ocelle-target-min`, `--ocelle-space-2`, `--ocelle-space-3` and
`--ocelle-icon-size`.

## `ocelle-segmented-choice`

`ocelle-segmented-choice` is a toolbar of `ocelle-segment` toggle buttons, exactly one of them pressed: the host writes
the segments as its children, in the page's own markup, and the group is one tab stop with arrow keys between the
segments. It is for a few mutually exclusive options, such as a filter or a view switch.

```html
<ocelle-segmented-choice label="Lane filter" value="all" joined>
  <ocelle-segment value="all">All</ocelle-segment>
  <ocelle-segment value="mine"><ocelle-icon slot="icon" name="folder"></ocelle-icon>Mine</ocelle-segment>
  <ocelle-segment value="blocked">Blocked</ocelle-segment>
  <ocelle-segment value="done">Done</ocelle-segment>
</ocelle-segmented-choice>
```

`value` (attribute and property, not reflected): the pressed segment's value. Exactly one segment is pressed whenever a
segment is enabled: on first render the segment whose value `value` names, else the first enabled segment. Setting
`value` to a value an enabled segment has presses the first such segment; setting it to `""` or to a value no enabled
segment has keeps the press. A host set never emits an event, and setting the current value changes nothing. A
non-empty `value` that no enabled segment has is remembered until a segment with that value appears or is enabled,
which is then pressed, with no event; the next user press or host set forgets it.

`label` (attribute and property, not reflected): the toolbar's accessible name, trimmed; a host `aria-label` names it
too and, when present, decides alone (see Host ARIA).

`joined` (boolean, reflected): the joined variant. The segments touch, one shared line of `--ocelle-border-width` lies
between neighbours and between rows, and only each row's first segment has rounded start corners and each row's last
segment rounded end corners. The group recomputes the rounding itself when it wraps or unwraps: no host script,
observer or `style` attribute is needed. It observes its own size and its segments' sizes while joined, and regroups
when its segments change.

`ocelle-segmented-choice-change` with `detail` `{ value }`: the user pressed another segment with Enter, Space or a
click; `value` already reads the new value when it is dispatched. It bubbles and is composed.

Keys, on a segment: ArrowRight and ArrowDown move focus to the next enabled segment, ArrowLeft and ArrowUp to the
previous one (ArrowLeft and ArrowRight swapped under right-to-left), wrapping at the ends; Home and End to the first and
last enabled segment. The arrows move focus only. Enter and Space press the focused segment. The group handles no
other key: Escape and letters reach the page unhandled, and Tab leaves the group. Only the pressed segment is in the
tab order. A pressed segment cannot be un-pressed by the user.

When the pressed segment is removed or disabled, the next enabled segment after it is pressed, else the nearest one
before it, with no event; focus moves with the press when the segment had focus. With every segment disabled, or none,
no segment is pressed and `value` reads `""`.

`ocelle-segment`: `value` (attribute and property, reflected) and `disabled` (boolean, reflected). A segment with no
`value`, or a blank one, has its index among the segments as its value, as a string; the default is not written to the
attribute. A segment's `icon` slot takes a leading icon by the slot convention; the icon adds nothing to the segment's
name. An `ocelle-segment` is only meaningful inside an `ocelle-segmented-choice`: outside one it has no role and no tab
stop.

The segmented choice writes `aria-pressed`, `aria-disabled` and `tabindex` on its segments; a host's own values of
these are overwritten. Keep segment values unique: a host set presses the first segment with the value. The segmented
choice has no `disabled` of its own; disable every segment to disable it.

In the default variant the segments stand `--ocelle-space-2` apart, each with a border of `--ocelle-border-width` in
`--ocelle-color-control-border` and the radius `--ocelle-radius-2`; the pressed segment is filled
`--ocelle-color-accent-low` with a border of `--ocelle-bar-width` in `--ocelle-color-accent-strong`. In the joined
variant the lines around the pressed segment, and around a hovered one, are `--ocelle-color-accent-strong` at the same
width, and the pressed segment is filled `--ocelle-color-accent-low` with a bar of `--ocelle-bar-width` in
`--ocelle-color-accent-strong` along its block-end edge inside its box; in forced colours the bar and the default
pressed border are `Highlight` and every line is `ButtonBorder`; the segmented choice is for the main grounds. Each
segment's box is at least `--ocelle-target-min` high and its label wraps; a hovered enabled segment is filled
`--ocelle-color-hover-bg` with `--ocelle-color-accent-strong` lines. A keyboard-focused segment shows the token focus
ring on all four sides, above its neighbours.

`ocelle-segmented-choice` and `ocelle-segment` read the tokens `--ocelle-color-ink`, `--ocelle-color-hover-bg`,
`--ocelle-color-accent-low`, `--ocelle-color-accent-strong`, `--ocelle-color-control-border`,
`--ocelle-color-disabled-ink`, `--ocelle-color-focus`, `--ocelle-focus-width`, `--ocelle-focus-offset`,
`--ocelle-border-width`, `--ocelle-bar-width`, `--ocelle-radius-2`, `--ocelle-target-min`, `--ocelle-space-2`,
`--ocelle-space-3` and `--ocelle-icon-size`.

## `ocelle-copy-field`

`ocelle-copy-field` shows a command or identifier the user may copy, with a Copy control flush at its inline end. It
never writes or reads the clipboard: activating the Copy control emits `ocelle-copy-field-request`, the host writes the
clipboard (through a desktop bridge or the page's clipboard API) and reports the outcome in its own words by setting
`status`. Importing `ocelle-copy-field` defines `ocelle-icon` too, for its copy icon.

```html
<ocelle-copy-field aria-label="Manifest command" value="pnpm --filter @ocelle/elements run manifest"></ocelle-copy-field>
<script type="module">
  const field = document.querySelector("ocelle-copy-field");
  field.addEventListener("ocelle-copy-field-request", async (event) => {
    try {
      await bridge.copy(event.detail.text);
      field.status = "Copied to clipboard";
    } catch {
      field.status = "Could not copy: the bridge is unavailable";
    }
  });
</script>
```

With `grouped` off, the field uses its default plain presentation.

`value` (attribute and property, not reflected): the text shown and requested, as written. It wraps at any point when
it does not fit, never scrolls sideways, keeps its whitespace runs, is drawn in the sans with tabular figures on
`--ocelle-color-inset` and stays selectable. With an empty or missing `value` the Copy control is disabled and emits
nothing. The text is plain text; a host that shows a digest in groups of four formats `value` itself.

`grouped` and `compact` are Boolean properties with same-name HTML attributes. Both default to `false`. Enable
`grouped` for identifiers and enable both options for a compact preview.

```html
<ocelle-copy-field aria-label="Record ID" grouped value="record:AB12CD34EF56"></ocelle-copy-field>
<ocelle-copy-field aria-label="Digest" grouped compact value="ni:sha-256:aB😀cDeF123"></ocelle-copy-field>
```

Grouping trims outer whitespace for display. A value with internal whitespace uses plain presentation. An
identifier keeps its prefix through the last colon, then displays the remaining Unicode code points in groups of
four, with any short final group intact. The identifier reads left to right and wraps between groups.

Compact presentation applies when grouping produces at least three body groups. It shows the prefix, if any, and
the first and last groups with an ellipsis between them. The same focused disclosure switches between **Show full
identifier** and **Show less**, and assistive technology can read the complete identifier in either state. Changing
the value to a different eligible identifier restores the preview.

Copying selected text with the browser yields the full trimmed identifier in grouped and revealed views. In the
compact preview it yields the visible prefix and end groups with the ellipsis. The named Copy action sends the
exact raw `value` captured at activation, including outer whitespace, to the host in `ocelle-copy-field-request`.

`copy-label` (attribute and property `copyLabel`, not reflected): the Copy control's accessible name, trimmed; without
it, or blank, the control is named "Copy".

`status` (attribute and property, not reflected): the host's outcome text, shown as the content of the field's one
polite live region (`role="status"`) after the Copy control. The region is present and empty from first render; a
blank `status` shows nothing. Setting the text the region already holds changes nothing. The field draws no colour or
icon of its own for success or failure: the words are the host's.

The field clears `status` (the property reads `""` and the region is emptied) when a new request starts and when
`value` changes after first render; it changes `status` in no other way and emits nothing on its own. A `status`
attribute the host wrote stays as written and is read again only when it changes.

`ocelle-copy-field-request` with `detail` `{ text }`: the user activated the Copy control with a click, Enter or Space;
`text` is `value` at the activation. It bubbles and is composed, and is not cancelable.

The request is not dispatched in the activation's task: the field clears `status` at once, then dispatches the request
after the next rendering update, once the emptied live region has reached the accessibility tree, so a screen reader
hears the host's new text even when it is the same as before. Each activation emits one request; a field removed from
the page before the dispatch emits none.

A host that writes the clipboard from the page (`navigator.clipboard.writeText(event.detail.text)`) receives the
request outside the click's task, a frame later, and must check its engines' user-activation rules for clipboard
writes: Chromium still counts the click's activation then, and WebKit is not measured. A host that writes the
clipboard through a desktop bridge is not affected.

Name the field with a host `aria-label`: it is exposed as a group holding the text and the Copy control, unnamed
without one. A host `aria-label` names the group, not the control. The compact disclosure, when present, belongs to
the same group.

Keys: the Copy control is one tab stop, and Enter and Space activate it, as on any button. The field handles no other
key: Escape and letters reach the page unhandled. The compact disclosure comes immediately before Copy in the tab
order and also responds to Enter and Space.

CSS parts: `value` (the text) and `copy-control` (the Copy control). `copy-control` guarantees its box (its position,
its size and the rules a host sets on it), its accessible name and the events its activation leads to, not which
element carries it: a native `<button>` today. Rules a host writes against `:disabled`, `:focus-visible` or the inner
border of the native button are outside that surface. The Copy control will become `ocelle-button` (#7) in a later
change once that element has merged. The `value` and `copy-control` parts, the control's accessible name and its
events stay, so the swap is a PATCH under the surface stated here.

The field's outer border is `--ocelle-border-width` in `--ocelle-color-control-border` with the radius
`--ocelle-radius-2`. The Copy control sits flush at the field's inline end, inside that border, filled
`--ocelle-color-sheet`, with one line of `--ocelle-border-width` in `--ocelle-color-accent-strong` between it and the
text: no gap and no double line. The control is at least `--ocelle-target-min` in both dimensions and shows the token
focus ring when focused by keyboard. In forced colours the boundaries are `ButtonBorder`, the icon is `ButtonText` and
the ring `Highlight`. The copy field is for the main grounds.

`ocelle-copy-field` reads the tokens `--ocelle-font-sans`, `--ocelle-figures`, `--ocelle-color-ink`,
`--ocelle-color-inset`, `--ocelle-color-sheet`, `--ocelle-color-control-border`, `--ocelle-color-accent-strong`,
`--ocelle-color-disabled-ink`, `--ocelle-color-focus`, `--ocelle-focus-width`, `--ocelle-focus-offset`,
`--ocelle-border-width`, `--ocelle-radius-2`, `--ocelle-target-min`, `--ocelle-space-1`, `--ocelle-space-2`,
`--ocelle-space-3` and `--ocelle-icon-size`.

## `ocelle-link`

`ocelle-link` is a link inside running text: it is drawn inline in `--ocelle-color-link` with an underline, in
`--ocelle-color-link-hover` under the pointer, and shows the token focus ring around each line it wraps onto. It always
tells the host it was activated, with `ocelle-link-activate`; without `href` it never navigates, and with `href` it
navigates unless the host cancels the event.

```html
<p>See <ocelle-link href="missions/014.html">the mission log</ocelle-link> for details.</p>
<p>Open <ocelle-link label="the task board, opens in the viewer">the task board</ocelle-link> beside the log.</p>
<script type="module">
  document.addEventListener("ocelle-link-activate", (event) => {
    if (event.detail.href === null) {
      event.preventDefault();
      viewer.open("task-board");
    }
  });
</script>
```

`href` (attribute and property, reflected): the link's target, as written. Without it the link is still a link in the
tab order and only emits its event.

`label` (attribute and property, not reflected): the link's accessible name instead of its text, trimmed; blank counts
as none. Name the link with `label`: a host `aria-label` on `ocelle-link` does not name the link (the element does not
forward it, and it would name the host as a second node around the link). A `label` must contain the link's visible
text, best starting with it (text "the mission log", label "the mission log, opens in the viewer"): a name without the
visible text fails WCAG 2.5.3, Label in Name, and the `axe` gate's `label-content-name-mismatch`.

`ocelle-link-activate` with `detail` `{ href }`: the user activated the link with Enter or a primary-button click;
`href` is the `href` attribute as written, or `null` without one. It bubbles, is composed and is cancelable: a host
that routes the activation itself calls `preventDefault()`. `detail.href` is the attribute as written and is not
validated: it may be a `javascript:` or `data:` URL. The element refuses those, and any scheme other than `http:`,
`https:` and the document's own, only for its own navigation.

With `href`, after the event and unless a listener cancelled it, the link resolves `href` against the document's base
URL at that moment and navigates to it only when the resolved protocol is `http:`, `https:` or the document's own
protocol. The check is on the resolved URL, so spaces before the scheme or a tab inside it do not bypass it. An empty
`href` is an `href`, and a fragment navigates within the document. A host that navigates itself from the event applies
the same check: resolve `detail.href` against `document.baseURI` and navigate only when the resolved protocol is
`http:`, `https:` or the document's own. A host that needs another scheme (an app's own scheme on a page served over
`http:`, say) handles the event: it cancels it and navigates or acts itself.

Only plain activations emit: Enter, or a primary-button click, with no modifier or with Alt alone. A user's modified
activation (Ctrl, Meta or Shift held on a click or on Enter, or a middle-button click) emits nothing, and the element
leaves its default to the browser: a new tab or window for Ctrl, Shift and the middle click, and the platform's
convention for Meta (on macOS Meta is Cmd, which opens a new tab; Chromium on Linux follows the link in place). A
modified activation of a link without `href` does nothing: it emits no event and the page does not navigate. The link
has no `target`, `download` or `rel`. A host that wants to open a new window itself handles the event: it cancels it and
opens the window.

Keys: the link is one tab stop. Enter activates it; Space does not, and scrolls the page as on any link. It handles no
other key. The link's focusable anchor is in its shadow root (`delegatesFocus`); a parent that counts its focusable
content, such as a tab panel, counts the link.

CSS part: `anchor`, the link's anchor. In forced colours the link is `LinkText`, underlined, and its focus ring
`Highlight`. The link is for the main grounds.

axe-core 4.14.0 reports a serious `color-contrast` incomplete (`bgOverlap`) on a link whose text wraps onto exactly two
lines: the link's text is slotted, so axe measures the union box of that text, whose centre lies on the surrounding
paragraph, and cannot find the background. It is not a contrast failure: the link's colours are checked pairs of the
tokens, and on one line or on three lines axe reports nothing.

`ocelle-link` reads the tokens `--ocelle-color-link`, `--ocelle-color-link-hover`, `--ocelle-color-focus`,
`--ocelle-focus-width` and `--ocelle-focus-offset`.

## App frame and navigation

Use `ocelle-app-shell` with `layout="mission"` for an optional rail and a sidebar, `layout="project"` for a project
sidebar or `layout="personal"` for personal destinations. Supply primary content in its default slot, a skip
control in `skip-link`, and application actions in `actions`. Put a short status badge such as
`<span slot="brand-accessory">Beta</span>` in the shell to display it beside the product name in its top bar.
The shell owns its top bar and narrow navigation.
The `main` part marks its content region, and `navigation` marks each rendered navigation wrapper. Set
`flush-block-end` and `flush-inline-end` independently to remove the corresponding main padding.

The top bar has no lower divider. Use host CSS to add any pane separator the app needs, for example
by styling the shell's `main` part.

### Named regions and keyboard navigation

A region with its own navigation landmark, such as a labelled `ocelle-personal-rail` or `ocelle-context-sidebar`,
keeps that landmark and its name. The shell names bare navigation lists with `rail-label` or `sidebar-label`.
Give the regions distinct names. Empty regions expose no landmark.

```html
<ocelle-app-shell id="project-shell" layout="mission" product-name="Projects"
  sidebar-label="Project sections" menu-label="Show navigation"
  drawer-label="Project navigation" close-label="Close navigation">
  <ocelle-skip-link id="project-skip" slot="skip-link">Skip to project content</ocelle-skip-link>
  <ocelle-personal-rail slot="rail" label="Workspace destinations">
    <ocelle-nav-item href="/inbox" label="Inbox">
      <ocelle-icon slot="icon" name="folder"></ocelle-icon>
    </ocelle-nav-item>
  </ocelle-personal-rail>
  <ocelle-nav-item slot="sidebar" href="/projects/plan" label="Plan" current="page">
    <ocelle-icon slot="icon" name="folder"></ocelle-icon>
  </ocelle-nav-item>
  <button slot="actions" type="button">Create project</button>
  <h1>Project plan</h1>
  <button type="button">Review plan</button>
</ocelle-app-shell>
<script type="module" src="/project-frame.js"></script>
```

Wire the skip control to the shell's internal main from the external module after registering the elements.
This bundled example imports the package root. A page using the browser build loads that module before wiring
the reference. `contentTarget` is available after the shell renders.

```js
import "@ocelle/elements";

const shell = document.querySelector("#project-shell");
const skip = document.querySelector("#project-skip");
await shell.updateComplete;
skip.target = shell.contentTarget;
```

At narrow widths, the shell presents the same destinations in a modal drawer with the supplied dialog and close
labels. Opening moves focus to the first sequential destination when there is one. Escape closes the drawer and
restores focus to the menu control. If a compact label bubble owns the first Escape, the next Escape closes the
drawer. When no destinations are present, the shell omits the menu control.

### Frame thresholds

The shell measures its own border-box inline size. The default narrow and collapse thresholds are 45rem and
68.75rem. Sizes below the narrow threshold select `narrow`; sizes from there up to the collapse threshold select
`collapsed`; sizes at or above the collapse threshold select `expanded`. Equal thresholds skip the collapsed tier.

Set `narrow-below` and `collapse-below` or use the corresponding camel-case properties. Bounds accept nonnegative
`px`, `rem` or `em` values, including unitless `0`. Set threshold tokens in an external CSS file when the surrounding
layout owns the breakpoints.

```css
#project-shell {
  --ocelle-app-shell-narrow-below: 42rem;
  --ocelle-app-shell-collapse-below: 65rem;
}
```

Each threshold resolves independently in this order: a valid explicit setting, a valid token override, then the
published default. If the resulting narrow threshold exceeds the collapse threshold, the shell uses both
defaults. Call `shell.remeasure()` after changing only the threshold styles without resizing the shell.
Read `shell.tier` for the current tier. After a transition, the bubbling, composed
`ocelle-app-shell-tier-change` event supplies `{ tier, previousTier }` after navigation settles.

### Navigation controls

- `ocelle-top-bar` shows a rosette and `product-name`, an optional `brand-accessory` immediately after the name,
  and host-owned controls such as Settings in `actions`. An empty accessory reserves no space. At narrow widths,
  the product name can visibly ellipsize while its full text remains available to assistive technology. With `show-menu`, its
  native button uses `menu-label` and reports `menu-expanded`. In standalone use, set `menuExpanded` from
  the bubbling, composed `ocelle-top-bar-menu-request` event's `detail.expanded` when handling the request.
  The shell handles this request from its own top bar.
- `ocelle-nav-item` takes `href`, `label`, `current` and `compact`, with a decorative `icon` slot.
  `current="page"` or `current="true"` marks the native link as current. Compact mode keeps the link's accessible
  name and shows its label on hover or keyboard focus. The shell controls compact presentation for its
  mission and project sidebar items and restores their full labels in the drawer.
- `ocelle-nav-pill` takes a localized `label` and a readonly `items` property of `{ label, href, current? }`.
  Its native links wrap in input order, and the first destination with `current: true` marks the current page.
  Set actions separately in the top bar's `actions` slot.
- `ocelle-breadcrumbs` takes a localized `label` and a readonly `items` property of `{ label, href? }`.
  It links ancestors with URLs and presents the last item as current text. Place it alongside the page title at
  the logical inline start. An empty pill or breadcrumb trail exposes no navigation landmark.
- `ocelle-skip-link` uses a native button that becomes visible on keyboard focus. Its default slot supplies a
  localized label, with “Skip to main content” as the fallback. Set its property-only `target` for direct focus
  or use `target-selector` for the first match in the same document or shadow root. A direct reference takes
  precedence even when it cannot receive focus. An unsuccessful activation leaves focus on the skip control,
  where Tab can continue normally.

## `ocelle-disclosure`

```html
<ocelle-disclosure>
  <span slot="summary">Advanced settings</span>
  <p>Artifacts are kept for thirty days after a mission ends.</p>
</ocelle-disclosure>
<ocelle-disclosure open>
  <ocelle-icon slot="icon" name="folder"></ocelle-icon>
  <span slot="summary">Mission artifacts</span>
  <p>…</p>
</ocelle-disclosure>
```

`ocelle-disclosure` is a disclosure: a summary that opens and closes a panel inline, on native `details` and `summary`
semantics. The summary is the one control: Tab reaches it, Enter, Space and a click toggle it, and assistive technology
reads it with its expanded state. The panel is laid out directly below the summary, in the element's own box, and
pushes the content after it down. The chevron points to the inline end while closed (`chevron-end`, mirrored under
`dir="rtl"`) and down while open (`chevron-down`); an icon slotted into `icon` replaces it in both states.

**State.** The open state is the `open` attribute: render it from the server. A morph that keeps it keeps the
disclosure open; a morph that drops it closes the disclosure and fires `ocelle-disclosure-toggle`. A user toggle, find
in page and a script set the attribute alike. The browser's find in page opens a closed disclosure whose panel holds
the text it finds (Chromium), as a user toggle does. The element exposes `:state(open)` while open, so a page can style
an open disclosure without a selector on the attribute.

**Event.** Listen to `ocelle-disclosure-toggle` (its `detail.open` is the new state), not to `toggle`: the inner
`details`' native `toggle` does not leave the element. The event is dispatched after the change, in a later task, once
the attribute is reflected; it bubbles, is composed and cannot be cancelled. Do not count events to count changes:
changes made before the inner `details`' native `toggle` runs are coalesced into one event with the final state, and
none fires when the state ends where the last event left it. The initial state at upgrade fires no event. Nested
disclosures work independently: an inner disclosure's event bubbles through the outer one, so tell them apart by
`event.target`.

**Host ARIA.** The host's `aria-label`, `aria-labelledby`, `aria-describedby` and `title` are moved onto the summary,
as the control conventions' rule 4 says (with their `data-ocelle-moved-*` mirrors). A host `aria-expanded` is mapped
onto `open` and removed from the host: `"true"` opens, `"false"` closes, any other value changes nothing. Prefer
`open`. At upgrade the mapped attribute is read after `open`, so `<ocelle-disclosure open aria-expanded="false">`
upgrades closed. With no host `aria-labelledby` or `aria-label`, the `summary` slot's text alone names the summary: a
slotted icon adds nothing to the name. An empty summary has no name, which is the host's mistake: give every
disclosure a summary. Put no interactive content in the summary: a link or a button there is a control inside a
control.

**Focus and clicks.** Two departures from the control conventions' rule 1, both because the host holds the panel's
content: no host click guard, so clicks on the panel's content reach the page's listeners; and no `delegatesFocus`, so
a click on the panel's content moves no focus. `focus()` is overridden to focus the summary, and `click()` clicks it,
so it toggles once; a `click` dispatched on the host itself toggles nothing. When a script or a morph closes the
disclosure while focus is in its panel, also inside the shadow root of a control in the panel, focus moves to the
summary.

**Look.** The summary takes the library's focus ring, a hover ground and a pointer cursor, and is at least 24 × 24 CSS
px. In forced colours the summary is `CanvasText` on `Canvas`, the chevron follows it and the focus ring is
`Highlight`. The disclosure does not animate: it opens and closes at once, with or without reduced motion. Before the
element is defined, the summary and the panel show as plain content.

**Tokens.** `ocelle-disclosure` reads the tokens `--ocelle-font-size-md`, `--ocelle-font-weight-medium`,
`--ocelle-line-height-normal`, `--ocelle-color-ink`, `--ocelle-color-hover-bg`, `--ocelle-space-1`, `--ocelle-space-2`,
`--ocelle-radius-2`, `--ocelle-icon-size`, `--ocelle-color-focus`, `--ocelle-focus-width` and `--ocelle-focus-offset`.

## `ocelle-code-block`

```html
<ocelle-code-block>git push origin main</ocelle-code-block>
<ocelle-code-block overflow="scroll" label="Build log">2026-11-21T09:14:03Z build 17 started</ocelle-code-block>
<ocelle-code-block digest>sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08</ocelle-code-block>
```

`ocelle-code-block` is a preformatted block for code, commands, logs and digests, in the library's sans with tabular
figures, never monospace. It sits on the inset ground (`--ocelle-color-inset`) at the relaxed line height, with the
prose `pre`'s padding and radius, and is never wider than the reading measure (`--ocelle-measure-reading`).

- `overflow` (attribute and property, reflected): `scroll` (trimmed, any ASCII case) keeps long lines on one line and
  scrolls the block sideways; anything else, or none, wraps lines inside the block (`pre-wrap` and
  `overflow-wrap: anywhere`), so a wrap block never scrolls sideways at 320 px and is never a tab stop.
- `label` (attribute and property, not reflected): the scroll box's name while it overflows, trimmed; empty or
  whitespace-only counts as none, and a non-blank host `aria-label` wins. No effect in wrap mode.
- `digest` (boolean attribute and property, reflected): shows the text as a digest, by the digest rule of the element
  conventions below.
- Parts `block` (the inset box) and `code` (the `pre` that holds the text). No slot, no event, no CSS custom property.

**Content.** The code is the element's light-DOM text content, read as a copy: start the text on the opening tag's
line, because a newline directly after the tag is shown as an empty first line. Markup inside the element is not
rendered: child elements add no markup or style, their text is shown, and markup-like text stays text. A change of the
text (a swap of the content, `textContent` set by a script, a text node's data) is followed. Before the element is
defined its text shows as an inline run.

**Direction.** Each line of code is shown left to right, also in an `rtl` page, while the block keeps the page
direction, so the fade of a scroll block is on the side where text is hidden. An `rtl` scroll block opens at the line
starts: the element scrolls it there, instantly, when it first appears and when its text changes, so the start of
every line is in view and the fade is at the right, where the line ends are hidden. That holds once the block has laid
out in its font: the one write uses the widths of the first layout, and a font swap does not repeat it. On a page where
the sans face (`--ocelle-font-sans`) arrives after the first layout, the lines widen after the write and their starts
can end up out of view (the content stays reachable with the arrow keys), so preload the sans face for `rtl` scroll
blocks. A block that only starts to overflow after a resize keeps the platform's scroll position.

**Scroll mode.** While it overflows, a scroll block is a tab stop and, with a name, a `group` named by its `label`;
while its text fits it is neither. In scroll mode the `ocelle-scroller` statements on keyboard, focus, fades,
scrollbar, motion and sizing hold for the code block (see `ocelle-scroller`): the arrow keys scroll it 40 px with no
animation, and when it stops overflowing while focused, focus moves to the block's frame and stays in the element. A
switch from `scroll` to wrap while focus is in the scroll block moves focus to the block, which shows the library's
focus ring.

**Naming.** Always give a scroll block a `label`: without one, an overflowing scroll block is a tab stop with no role
and no name. Do not set a host `aria-label` in wrap mode: the host has no role, so the label names nothing; use
`label`.

**Sizing.** In a shrink-to-fit host (a default flex item, a dialog, a table cell) a scroll block takes its content's
size and does not overflow: give it a definite or maximum inline size there.

**Print.** Print shows what is laid out: a wrap block prints wrapped, and a scroll block's text off-screen is not
printed, as for `ocelle-scroller`.

**Scope.** The element has no copy control and no syntax highlighting: a copy is the browser's own, and the block reads
and writes no clipboard. In forced colours the text is `CanvasText` and the block shows a `CanvasText` edge; a scroll
block keeps the overflow region's edge lines.

**Tokens.** `ocelle-code-block` reads the tokens `--ocelle-color-inset`, `--ocelle-font-sans`, `--ocelle-figures`,
`--ocelle-font-size-md`, `--ocelle-line-height-relaxed`, `--ocelle-measure-reading`, `--ocelle-space-1`,
`--ocelle-space-3`, `--ocelle-radius-2`, `--ocelle-border-width`, `--ocelle-focus-width`, `--ocelle-focus-offset` and
`--ocelle-color-focus`, and through the overflow-region module the same focus tokens, `--ocelle-scroller-fade-size`
and `--ocelle-color-ink` (mask only).

## Examples

Each example below is one screen of a host with a bundler, such as kitty-mission-ui, built from the elements'
attributes, properties and events alone. The host writes no ARIA attribute, `id` or `tabindex`, observes no size and
calls no clipboard API: the elements write their roles, states and associations themselves, wrap by themselves, and
leave the clipboard to the host's bridge.

### The Open project folder picker

The folders are a listbox; a selection enables the Open project button, and Enter on the selected folder or a
double-click opens it at once. A long list scrolls inside the listbox when the host's stylesheet sets its
`max-block-size`.

```html
<ocelle-listbox label="Project folders">
  <ocelle-option value="/home/ana/kitty-desktop"><ocelle-icon slot="icon" name="folder"></ocelle-icon>kitty-desktop</ocelle-option>
  <ocelle-option value="/home/ana/ocelle-console"><ocelle-icon slot="icon" name="folder"></ocelle-icon>ocelle-console</ocelle-option>
  <ocelle-option value="/home/ana/archive" disabled><ocelle-icon slot="icon" name="folder"></ocelle-icon>archive</ocelle-option>
</ocelle-listbox>
<button type="button" class="open-project" disabled>Open project</button>
<script type="module">
  import "@ocelle/elements/ocelle-listbox.js";

  const folders = document.querySelector("ocelle-listbox");
  const open = document.querySelector(".open-project");
  folders.addEventListener("ocelle-listbox-change", () => {
    open.disabled = folders.value === "";
  });
  folders.addEventListener("ocelle-listbox-activate", (event) => projects.open(event.detail.value));
  open.addEventListener("click", () => projects.open(folders.value));
</script>
```

### Tabbed screens

A mission's screens are tabs paired with their panels by order; the selected screen is kept in the URL's fragment
and restored by setting `value`, which emits no event. The tab row wraps onto rows when it does not fit.

```html
<ocelle-tabs label="Mission views">
  <ocelle-tab value="spec"><ocelle-icon slot="icon" name="file"></ocelle-icon>Spec</ocelle-tab>
  <ocelle-tab value="plan">Plan</ocelle-tab>
  <ocelle-tab value="tasks">Tasks</ocelle-tab>
  <ocelle-tab-panel>…the spec…</ocelle-tab-panel>
  <ocelle-tab-panel>…the plan…</ocelle-tab-panel>
  <ocelle-tab-panel>…the tasks…</ocelle-tab-panel>
</ocelle-tabs>
<script type="module">
  import "@ocelle/elements/ocelle-tabs.js";

  const views = document.querySelector("ocelle-tabs");
  views.value = location.hash.slice(1);
  views.addEventListener("ocelle-tabs-change", (event) => {
    history.replaceState(null, "", `#${event.detail.value}`);
  });
</script>
```

### Segmented choices

A filter is a segmented choice with exactly one segment pressed; the joined variant draws the segments as one bar and
rounds each row's ends itself when it wraps.

```html
<ocelle-segmented-choice label="Lane filter" value="all" joined>
  <ocelle-segment value="all">All</ocelle-segment>
  <ocelle-segment value="mine">Mine</ocelle-segment>
  <ocelle-segment value="blocked">Blocked</ocelle-segment>
  <ocelle-segment value="done">Done</ocelle-segment>
</ocelle-segmented-choice>
<script type="module">
  import "@ocelle/elements/ocelle-segmented-choice.js";

  document.querySelector("ocelle-segmented-choice").addEventListener("ocelle-segmented-choice-change", (event) => {
    board.filter(event.detail.value);
  });
</script>
```

### In-text links

Links in running text tell the host they were activated; this host routes every plain activation itself, with the
same scheme check the link applies, and opens a link without `href` in its side panel. A modified activation is left
to the browser and emits nothing.

```html
<p>The run stopped at <ocelle-link href="/missions/014/log">the mission log</ocelle-link>; open
<ocelle-link label="the task board, in the side panel">the task board</ocelle-link> beside it.</p>
<script type="module">
  import "@ocelle/elements/ocelle-link.js";

  document.addEventListener("ocelle-link-activate", (event) => {
    event.preventDefault();
    if (event.detail.href === null) {
      sidePanel.open("task-board");
      return;
    }
    const url = new URL(event.detail.href, document.baseURI);
    if (["http:", "https:", location.protocol].includes(url.protocol)) router.go(url);
  });
</script>
```

### Copy fields

A command the user may copy: the field asks, the host's desktop bridge writes the clipboard, and the host reports the
outcome in `status`, which the field announces. The field is named with a host `aria-label`, its documented name: it
has no `label` property.

```html
<ocelle-copy-field aria-label="Install command" value="pnpm add @ocelle/elements"></ocelle-copy-field>
<script type="module">
  import "@ocelle/elements/ocelle-copy-field.js";

  const field = document.querySelector("ocelle-copy-field");
  field.addEventListener("ocelle-copy-field-request", async (event) => {
    try {
      await bridge.copy(event.detail.text);
      field.status = "Copied to clipboard";
    } catch {
      field.status = "Could not copy: the bridge is unavailable";
    }
  });
</script>
```

## `ocelle-data-table`

`ocelle-data-table` holds one native `<table>` as its first child and shows it unchanged in a scroll region: `<ocelle-data-table label="Work packages"><table>…</table></ocelle-data-table>`. The table keeps its own rows, cells, headers and caption; the element writes nothing on it and emits no event. Its other children are not shown.

The region's name is the host `aria-label` when it is not blank, else `label`, else the caption's text; give an overflowing table a caption or a `label`. Give an overflowing table a `label` that differs from its caption's text: a region named by its caption is announced with the table's own name. The `hidden` attribute, not CSS, hides part of a caption from the name. While the table fits, the region has no tab stop, role or name, and the table is exposed as it is; while it overflows, the region is a tab stop and a named `group` holding the same table, scrolled by ArrowLeft and ArrowRight, with fades at the edges that have content beyond them.

Sizing: a wrapper that is itself the flex or grid item, around the element, needs `min-inline-size: 0` too. In a shrink-to-fit host (a dialog, an inline-block, a start-aligned flex) the data table takes its table's width and overflows only when its own inline size is bounded.

The caption scrolls with the table until the overflow-region module's pinned-start option lands. The caption's longest word widens the table; in a bounded host a caption word wider than the box overflows it and the region scrolls. Otherwise the caption wraps inside the box's unmasked width. A caption that grows after load (its text edited, a style changed or a web font loaded late) widens the table as it would on a fresh load.

The look comes from `@ocelle/styles`: link its `base.css` on the page, or adopt it in a consumer's shadow root. Inside a `data-ocelle-prose` container a consumer rule on the table needs a specificity above (0,1,0), or (0,1,0) placed after `@ocelle/styles`. Before upgrade the table is styled by `@ocelle/styles` with no scroll region. Chromium names each column header by its drawn upper-case text, so the accessible names of column headers follow the upper case, as for the eyebrow heading of `ocelle-section-header`.

Base-style hook: the element writes `--data-table-box-size` (the box's measured inline size) and `--data-table-end-fade` (the end fade's depth while it shows) for `@ocelle/styles`' caption cap. Both are public surface of `@ocelle/elements` and `@ocelle/styles`, and a consumer does not set them.

`sticky-header` pins the `<thead>` while the body scrolls in a block size the page bounds on the host with its own `block-size` or `max-block-size`; with no bound nothing scrolls in the block axis. The caption scrolls away in the block axis. ArrowUp and ArrowDown scroll the region, and PageUp, PageDown, Home, End, Space and Shift+Space scroll it as the browser does. A focused link in the body is kept below the pinned header. The block end fades while rows are below, never under the header, with a line in forced colours. A bounded table prints its box only.

`striped` gives each `<tbody>`'s even rows the `--ocelle-color-inset` ground, hidden rows counted. A hovered body row takes the `--ocelle-color-hover-bg` ground: a look only, with no event, no tab stop and no cursor; always on where the device can hover, nothing on a touch screen. In the light theme a hovered striped row shows no change, because `hover-bg` equals `inset` there. For an end-aligned numeric column, put `@ocelle/styles`' `data-ocelle-align="end"` on the column's cells.

Printed, content past the box is clipped; a consumer who prints sets a print rule of its own. No change the data table makes to its region leaves it in a state a fresh load would not give, and nor does a change to its table or caption after load.

## `ocelle-event-timeline`

`ocelle-event-timeline` shows an event history as one ordered list of its `ocelle-timeline-event` children, in source order: `<ocelle-event-timeline label="Mission history"><ocelle-timeline-event time="14:02">Mission created</ocelle-timeline-event></ocelle-event-timeline>`. Each event is one list item: a dot on a line that joins the events, its time above its content, and its content. The dots and the line are drawn and hidden from assistive technology; a screen reader hears the list's name, then each item's time and content.

The list is named by a non-blank host `aria-label`, trimmed, else by `label`; a blank host `aria-label` counts as absent. With neither the list is unnamed. `ocelle-event-timeline` names its list with the overflow-region module's `resolveName`, as `ocelle-workflow-lane` does, and uses nothing else of that module. Only `ocelle-timeline-event` children are shown and exposed; an event with `hidden` or `aria-hidden="true"` is neither, and no line joins it. With no visible event the timeline renders no list. The element neither sorts nor formats times: events show in source order with the time as written.

The `time` attribute is the event's time as plain text. For a machine-readable time, write it in the `time` slot instead: `<time slot="time" datetime="2026-11-15T14:41">14:41</time>`. The `time` slot takes precedence over the `time` attribute while one of its nodes is visible (neither `hidden` nor `aria-hidden="true"`) and has text that is not blank; an empty, blank or hidden slotted time counts as none, and a `time` attribute then applies. A slotted time keeps the consumer's `datetime`, `title`, `lang`, `dir` or htmx target, which the attribute cannot carry. Write one time element per event. A slotted time takes the attribute time's type through `::slotted()`, wherever it is written in the event; a consumer rule on the slotted node beats that type. An event's item text is its time, a space and its content: the time is read first even when the slotted time is written after the content.

`wrap="anywhere"` on an event breaks a long identifier in its content anywhere; the time keeps its own line. Outside a timeline an event shows its time above its content as plain text, with no dot, line or list role. Before upgrade: `@ocelle/styles`' `base.css` shows each visible event on its own line; an event's `time` attribute shows only once the elements are defined, and a slotted time shows inline where it is written.

The timeline has no live region, landmark, heading or tab stop; a link in an event keeps its own tab stop. Announce new events with the consumer's own live region. In forced colours the dots and the line are drawn in `CanvasText` and the text in the system text colour.

**Parts.** `ocelle-event-timeline` exposes the list as `::part(list)`; `ocelle-timeline-event` its time and content as `::part(time)` and `::part(content)`.

**Tokens.** The timeline reads `--ocelle-size-dot`, `--ocelle-space-1`, `--ocelle-space-3`, `--ocelle-font-size-xs`, `--ocelle-font-size-sm`, `--ocelle-line-height-normal`, `--ocelle-border-width`, `--ocelle-color-ink-muted` and `--ocelle-color-rule-strong`; the event reads `--ocelle-font-sans`, `--ocelle-font-size-xs`, `--ocelle-font-size-sm`, `--ocelle-font-weight-medium`, `--ocelle-font-weight-regular`, `--ocelle-figures`, `--ocelle-line-height-normal`, `--ocelle-color-ink-muted` and `--ocelle-color-ink`.

## `ocelle-evidence-chain`

`ocelle-evidence-chain` shows an evidence chain as one ordered list of its `ocelle-evidence-step` children, in source
order: `<ocelle-evidence-chain label="Evidence"><ocelle-evidence-step>Spec</ocelle-evidence-step><ocelle-evidence-step variant="chip">3 checks</ocelle-evidence-step></ocelle-evidence-chain>`.
Each default step shows a round marker with its ordinal before its content. The markers, ordinals and connectors are
drawn and hidden from assistive technology: a screen reader hears the list's name, then each step's content, and the
list's order conveys the position. A default step's ordinal is its position among the visible steps, chip steps
counted, so the numbers shown skip a chip.

`variant="chip"` draws a step as a compact chip: an outline with the `--ocelle-radius-2` corner and no fill, no marker
and no ordinal, its text one size smaller than a default step's; any other value acts as unset. The chip is the
chain's own and draws nothing of the pill tag.

The steps sit in rows from the inline start and wrap onto further lines when the chain is too narrow for them; a
connector joins consecutive steps on one line, never across lines or past the chain's edges. The chain follows its
container's width, not the viewport's. Long content wraps between words inside the step; `wrap="anywhere"` on a step
breaks a long identifier anywhere.

The list is named by a non-blank host `aria-label`, trimmed, else by `label`; a blank host `aria-label` counts as
absent. With neither the list is unnamed. `ocelle-evidence-chain` names its list with the overflow-region module's
`resolveName`, as `ocelle-event-timeline` does, and uses nothing else of that module. Only `ocelle-evidence-step`
children are shown and exposed; a step with `hidden` or `aria-hidden="true"` is neither and takes no ordinal. With no
visible step the chain renders no list: place 013's `ocelle-empty-state` in its place.

Outside a chain a step shows its content as plain text, with no marker, ordinal, connector or chip box. Before upgrade:
`@ocelle/styles`' `base.css` shows each visible step on its own line, with no marker or ordinal.

The chain has no live region, landmark, heading or tab stop; a link in a step keeps its own tab stop. In forced
colours the markers, connectors and chip outlines are drawn in `CanvasText` and the text in the system text colour.

**Parts.** `ocelle-evidence-chain` exposes the list as `::part(list)`; `ocelle-evidence-step` its content as
`::part(content)`.

**Tokens.** The chain reads `--ocelle-size-step`, `--ocelle-ring-step`, `--ocelle-radius-2`, `--ocelle-space-1`,
`--ocelle-space-2`, `--ocelle-space-3`, `--ocelle-space-5`, `--ocelle-border-width`, `--ocelle-font-sans`,
`--ocelle-font-size-xs`, `--ocelle-font-size-sm`, `--ocelle-font-weight-medium`, `--ocelle-figures`,
`--ocelle-line-height-tight`, `--ocelle-line-height-normal`, `--ocelle-color-ink`, `--ocelle-color-ink-muted` and
`--ocelle-color-rule-strong`; the step reads none.

## `ocelle-status-indicator`

```html
<ocelle-status-indicator tone="success" label="Running" pulse></ocelle-status-indicator>
<ocelle-status-indicator tone="warning"></ocelle-status-indicator> Blocked
```

`ocelle-status-indicator` is a status dot: a solid circle in the colour of its `tone`, `info`, `success`, `warning`,
`danger` or `neutral` (the default). The dot is `--ocelle-size-indicator` (8 px) square, round with the pill radius,
and never transparent, empty or only outlined. An absent, empty or unknown `tone` shows `neutral`; the attribute keeps
the value as written and the `tone` property reads `"neutral"`. Setting the property writes the attribute as given.
The five tones are the status vocabulary that `ocelle-pill-tag`'s `status` shares; to show a state as text, in a pill
or a count badge, use `ocelle-pill-tag` (see `ocelle-pill-tag`). `ocelle-status-indicator` emits no event and adds no
tab stop.

**Naming.** Without a `label` the indicator is hidden from the accessibility tree: place text naming the state next to
it, since a state is never shown by colour alone. `label` is the one way to name the indicator: with a non-empty
`label` it is one image with that name. A host `aria-label` is not supported, and the indicator does not read it. The
label is trimmed, and an empty or whitespace-only label counts as none. The indicator is not a busy or progress
signal: it sets no `aria-busy` and no live region. For progress, use `ocelle-progress`.

**Pulse.** With `pulse`, a ring around the dot grows and fades three times, each `--ocelle-motion-pulse` long (4.8 s by
default), and then only the solid dot is shown; the dot itself never fades, moves or changes size. The pulse ends by
itself within 5 s (WCAG 2.2.2) and does not come back while `pulse` stays set. A host that overrides
`--ocelle-motion-pulse` keeps the token's value times three, the fixed iteration count, at or below 5 s: at most
`1666ms`. Under `prefers-reduced-motion: reduce` no animation runs, with or without `pulse`, and the dot is shown solid;
a change to `reduce` stops a run at once, and the change back starts one.

**When a run starts.** A run starts when `pulse` is set on a rendered indicator, when the indicator is connected with
`pulse` set, when it is shown again with `pulse` set, and when reduced motion ends; nothing else starts or restarts
it, not a change of `tone`, `label`, the theme, its size or position, `visibility` or opacity, nor scrolling it out of
view and back. Each connection, and each time the indicator is shown again after `display: none` or `hidden`, starts a
run, so a host that re-inserts, moves, re-renders or re-shows an indicator more often than every 5 s keeps it pulsing:
keep `pulse` off between changes, or keep the element in place. Removing `pulse` and setting it again within one task
starts no run; set it again in a later task. A state-preserving move (`moveBefore()`) and a reveal from
`hidden="until-found"` start no run. Opening a `<details>` around a pulsing indicator starts no run: a run under way
when it closed goes on while it is closed and may end unseen.

**Forced colours.** In forced colours the dot is drawn in `CanvasText`, and so is the ring, so it stays visible on the
system background.

**Tokens.** `ocelle-status-indicator` reads the tokens `--ocelle-color-info`, `--ocelle-color-success`,
`--ocelle-color-warning`, `--ocelle-color-danger`, `--ocelle-color-neutral`, `--ocelle-size-indicator`,
`--ocelle-radius-pill`, `--ocelle-border-width`, `--ocelle-motion-pulse` and `--ocelle-easing-standard`.

## `ocelle-metric`

```html
<ocelle-metric label="Open missions" display-value="12"></ocelle-metric>
<ocelle-metric label="Merged this week" display-value="1,204" layout="row"></ocelle-metric>
```

`ocelle-metric` shows a label and its value: `<ocelle-metric label="Open missions" display-value="12"></ocelle-metric>`.
The label is set in the eyebrow style, `--ocelle-font-size-eyebrow`, `--ocelle-font-weight-eyebrow`,
`--ocelle-tracking-eyebrow` and `--ocelle-color-eyebrow`, and shown uppercase by style only, so assistive technology
reads it as written. The value is shown in tabular figures (`--ocelle-figures`) in Schibsted Grotesk
(`--ocelle-font-sans`). The element formats nothing: `display-value` is a pre-formatted string, shown as given, with no
number formatting and no unit added. `label` and `display-value` are text, never parsed as markup; both reflect.
`ocelle-metric` emits no event and adds no tab stop.

**Layout.** With `layout="row"` the label and the value share one line, label first, `--ocelle-space-2` apart, and wrap
onto two lines rather than overflow; with no `layout`, or any other value, they are stacked, the label above the value.
An unknown `layout` stays in the attribute as written and the `layout` property reads `"stack"`. An empty or absent
`display-value` adds no placeholder, and the metric keeps the height it has with a one-line value. A long unbroken
word breaks inside the metric rather than overflow it.

**Accessibility.** The metric is one term and its definition: assistive technology reads the label, then the value, in
both layouts. The browser's find in page matches a metric's label twice: the visible uppercase label and an invisible
copy of the label as written, which names the term. The second match's highlight cannot be seen; this is a known
limitation. In forced colours the label and the value are drawn in the system text colour.

**In a flex row.** In a flex row a metric is not shrunk below its longest word, so a one-word label or value stays on
one line; a host that wants it to shrink further sets `min-inline-size: 0` on it, and its words then break inside it.

**Parts.** The parts `label` (the term) and `value` (the definition) can be styled with `::part()`.

**Beside a state.** A metric shows a value, not a state: show a state beside it with `ocelle-status-indicator` and the
text that names it, or with `ocelle-pill-tag` (see those sections).

## `ocelle-pill-tag`

```html
<ocelle-pill-tag status="warning">Blocked</ocelle-pill-tag>
<ocelle-pill-tag variant="badge" density="compact">3</ocelle-pill-tag>
<ocelle-pill-tag interactive status="info" aria-pressed="true">Mine</ocelle-pill-tag>
<ocelle-pill-tag href="/missions?state=blocked" status="warning">Blocked</ocelle-pill-tag>
```

`ocelle-pill-tag` is a state pill or a count badge: `<ocelle-pill-tag status="warning">Blocked</ocelle-pill-tag>`,
`<ocelle-pill-tag variant="badge">3</ocelle-pill-tag>`. `status` is one of `info`, `success`, `warning`, `danger` and
`neutral` (the default); an absent, empty or unknown `status` shows `neutral`, the attribute keeps the value as written
and the `status` property reads `"neutral"`. The vocabulary and its colour pairs are those of the notice's tone; the
default is the pill's own. `ocelle-status-indicator`'s `tone` takes the same five values, for a state shown as a dot
(see `ocelle-status-indicator`).

**Looks.** `variant="pill"`, the default, fills the pill with `--ocelle-color-<status>-bg` and sets its text in
`--ocelle-color-<status>`; `variant="badge"` has no fill, a `--ocelle-border-width` border in `--ocelle-color-<status>`
and its text in tabular figures (`--ocelle-figures`); both are set in Schibsted Grotesk (`--ocelle-font-sans`), never in
a monospace family. Every `ocelle-pill-tag`, in either variant and in every mode, a count badge and a filter toggle
included, is a state pill, so its corners take `--ocelle-radius-pill`. In forced colours the pill and the badge keep a
visible border. The status colours are checked for contrast on the main grounds; a badge placed on a state ground
(inside a notice, say) is outside that check.

**Densities.** `density="compact"` sets the text in `--ocelle-font-size-xs` at `--ocelle-line-height-snug` (1.2), with a
block padding of exactly `--ocelle-space-1` and an inline padding of `--ocelle-space-2`; the default density sets it in
`--ocelle-font-size-sm` at `--ocelle-line-height-tight`, padded `--ocelle-space-1` and `--ocelle-space-3`. An unknown
`variant` or `density` shows the default and stays in the attribute as written.

**Content.** The default slot holds the text; the `icon` slot takes one decorative icon before the text, one line tall,
following the slot convention, so a pill has the same height with and without an icon. A pill with no text renders an
empty pill. The part `pill` (the visual box) can be styled with `::part()`.

**A static pill.** A static pill, one with neither `interactive` nor a link `href`, is not focusable, has no role of its
own and exposes its text as plain text; a click on it reaches the elements around it as a click on its text would (an
enclosing link follows, a focusable ancestor takes focus). A static pill wraps a text that does not fit onto further
lines; it never truncates it. `label` and `disabled` have no effect on a static pill. `title` and ARIA attributes on a
static pill stay on the element as written; the element does not move or change them, and `title` keeps the browser's
own tooltip. ARIA states and names on a static pill (`aria-pressed`, `aria-label`, `aria-labelledby` and the others)
stay on an element with no role, where axe may report them: remove them (`removeAttribute`) once a pill is static, or
clear them before making it static. An `href` that is empty, whitespace only, does not parse as a URL or is a
`javascript:` URL is no link: the pill stays static. The interactive pill, with `interactive` or a link `href`, is
described below.

**Layout.** In a flex row a static pill is not shrunk below its longest word, so a one-word pill such as "Blocked" stays
on one line beside a long name; a host that wants it to shrink further sets `min-inline-size: 0` on it, and its words
then break inside the pill. A static pill's longest word is capped at its container's whole inline size, beyond which
it breaks inside the pill; beside a sibling in a flex row such a word can make the row overflow by the sibling's
width, unless the host sets `min-inline-size: 0` on the pill. In a grid track or a flex column that stretches its items
a short static pill keeps the width of its text; only its host is stretched. A one-line pill sits on the baseline of
the text around it, inline in text and in a flex row aligned by baseline, with and without an icon; a pill that wraps
fills its line, its first line on that line's baseline.

`ocelle-pill-tag` reads the tokens `--ocelle-color-<status>` and `--ocelle-color-<status>-bg` of the five statuses,
`--ocelle-border-width`, `--ocelle-radius-pill`, `--ocelle-font-sans`, `--ocelle-figures`, `--ocelle-font-size-sm`,
`--ocelle-font-size-xs`, `--ocelle-line-height-tight`, `--ocelle-line-height-snug`, `--ocelle-space-1`,
`--ocelle-space-2` and `--ocelle-space-3`. A static pill emits no event of its own.

**An interactive pill.** With `interactive` the pill is a toggle or filter button, one native `<button type="button">`
in its shadow root: `<ocelle-pill-tag interactive status="info" aria-pressed="true">Mine</ocelle-pill-tag>`. With an
`href` that is a link (not empty, not whitespace only, parsed as a URL and not a `javascript:` URL) the pill is one
native `<a>` with that `href`, whether or not `interactive` is set: `<ocelle-pill-tag href="/missions?state=blocked"
status="warning">Blocked</ocelle-pill-tag>`. The element itself is never focusable and has no role; the inner control is
its one tab stop, and the element's `focus()` and `click()` reach it. The part `control` is the inner `<button>` or `<a>`
of an interactive pill, which is also its `pill` part. The control conventions it follows are those of `ocelle-button`
(see Control conventions).

**Passthrough and names.** `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-controls`, `aria-current`,
`aria-pressed` and `title` set on an interactive pill are moved to the inner control, each with an element-owned
`data-ocelle-moved-*` mirror, as on `ocelle-button`; `aria-labelledby`, `aria-describedby` and `aria-controls` name
elements by id in the element's own tree. The inner control is named by `aria-labelledby`, then `aria-label`, then
`label` (trimmed; empty or whitespace only counts as none), then the pill's text. An interactive pill with no text (an
icon only, or nothing) has no accessible name of its own: name it with `aria-label`, `aria-labelledby` or `label`; the
element does not invent a name, and axe reports an unnamed one. Do not set `title` on an interactive pill: it is moved
to the inner control as the browser's own tooltip and description.

**Activation.** Each activation of an enabled interactive pill (a pointer click, Enter, Space in button mode, the
element's `click()`) dispatches `ocelle-pill-tag-activate` from the element (`bubbles`, `composed`, `cancelable`,
`detail` `{}`) before its `click` reaches any bubble-phase listener on the element or its ancestors. Calling
`preventDefault()` on `ocelle-pill-tag-activate` cancels the click's default action: a link does not navigate, and a
button still delivers its `click`, with `defaultPrevented` true. A link-mode click with Ctrl, Meta, Shift or Alt held
delivers its `click` and no `ocelle-pill-tag-activate`, and the browser's own handling of the modifier applies; a middle
click dispatches neither; a disabled or static pill dispatches no `ocelle-pill-tag-activate`. `disabled` takes an
interactive pill out of the tab order, reports it disabled and stops every activation; a disabled link has no `href`.

**States.** `:state(pressed)` matches a button-mode pill whose moved `aria-pressed` is `"true"`, which also gives the
pressed look; `"false"`, `"mixed"` and any other value reach the button as written with neither. `aria-pressed` has no
effect on a link: on a link-mode pill it is moved and mirrored but not applied, and gives no `:state(pressed)`; it
applies again if the pill returns to button mode. `:state(current)` matches an interactive pill whose moved
`aria-current` is set to anything but `"false"`; it draws no mark of its own.

**Interactive looks.** An interactive pill has a `--ocelle-color-accent-strong` border on its status ground (a badge
keeps its status-colour border); hover takes the status colour on a pill's border and the status ground as a badge's
fill; pressing and the pressed state add an inset `--ocelle-bar-width` cue in the status colour; no state changes the
pill's box. A disabled interactive pill is set in `--ocelle-color-disabled-ink` on `--ocelle-color-disabled-bg`, border
included, whatever its status and variant. In forced colours a pressed pill fills with `Highlight` and sets its text in
`HighlightText`, so it stays distinct from an unpressed one, and a disabled pill is `GrayText`. Keyboard focus shows the
token focus ring on the inner control (`--ocelle-focus-width`, `--ocelle-focus-offset`, `--ocelle-color-focus`). An
interactive pill is at least `--ocelle-target-small` (24 px) in block size and in inline size in either density,
whatever its text and its font size; in `compact` density its block padding is then at least `--ocelle-space-1`. An
interactive pill keeps one focus-ring extent (`--ocelle-focus-offset` plus `--ocelle-focus-width`, 5 px) of inline margin
on each side and caps its inline size at its container's less two such extents, so its ring stays inside a container
that clips; a container that clips in the block direction keeps that much unclipped space above and below it.

**Changing the mode.** The mode follows `interactive` and `href` whenever either changes: when a pill becomes static
each moved attribute is written back to the element with the value it last had (an off value such as
`aria-pressed="false"` included) and its mirror removed; when it becomes interactive they are moved again; a switch
between button and link mode keeps them moved. A static pill that carries `data-ocelle-moved-*` mirrors when it upgrades
(copied markup) writes each back as its attribute, unless the element already sets that attribute, and removes the
mirror. If the inner control has focus when a pill switches between button and link mode, the new inner control has
focus afterwards, with the focus ring only if it showed before; a pill made static while its inner control has focus
loses focus as a removed element does, so move focus yourself before making a focused pill static; a pill that becomes
interactive does not take focus. ARIA states written back to a pill made static (such as `aria-pressed`) stay on an
element with no role: clear them (`removeAttribute`) once the pill is static, or before making it static.

**Truncation and the full text.** An enabled interactive pill shows its text on one line; a text that does not fit is
truncated with an ellipsis at the inline end, and `ocelle-tooltip` shows the full text (the default slot's text, trimmed
and with its whitespace collapsed) on hover and on keyboard focus, with the tooltip's own delay, persistence and
Escape. The inner control's accessible name stays the full text, or the name `aria-labelledby`, `aria-label` or `label`
gives it, and the tooltip adds nothing to the accessibility tree. A pill whose text fits shows no tooltip; truncation
follows the pill's inline size, its text and `disabled` whenever they change. A disabled interactive pill is never
truncated: it wraps its text onto further lines inside the pill, breaking a long word anywhere, and shows no tooltip.
Truncation needs a definite inline size: a flex or grid parent, a fixed table layout, or a cell or column width; in an
auto-layout table cell the pill grows to its text instead. In a flex row a truncating pill shares the shrink with its
siblings by their flex bases, so a sibling such as a mission name shrinks too, down to its longest word: give the
sibling `flex: none` (or `flex-shrink: 0`) to keep its size. `flex: 1 1 0` on the pill also keeps the sibling's size,
but it stretches the pill's visible box to the whole room left, a fitting pill included, since the inner control fills
its host. On a touch screen a truncated pill shows no tooltip, as `ocelle-tooltip` shows none for touch; its full text
stays its accessible name. A pill that becomes truncated while its inner control has keyboard focus shows its tooltip
only once focus leaves it and comes back, or when the pointer rests on it. A late font load that turns an exactly
fitting text into an overflowing one is seen at the next change of the pill's inline size or text. A truncated pill
with a `title` shows the browser's own tooltip beside its own, which already shows its full text. In button and link
mode, where `ocelle-tooltip` wraps the inner control, a `slotchange` of the pill's slots stops at the pill, a forwarded
slot's included: a host that forwards its own `<slot>` into an interactive pill hears that `slotchange` on the forwarded
`<slot>` itself, not on an element or shadow root above the pill. A static pill lets it bubble on.

An interactive pill also reads `--ocelle-color-accent-strong`, `--ocelle-color-disabled-ink`,
`--ocelle-color-disabled-bg`, `--ocelle-color-focus`, `--ocelle-focus-width`, `--ocelle-focus-offset`,
`--ocelle-bar-width` and `--ocelle-target-small`.

## Mapping from kitty-mission-ui

Each `.sk-facts`, `.sk-empty-state` and `.sk-progress` modifier and state that kitty-mission-ui uses, and each
modifier, state and structure role of the design library's `.sk-data-table` and `.sk-event-timeline` (which have no
part), and each property, stage field, behaviour state and part of its `sk-evidence-chain` element, by role, with the element and variant that replaces it, or the consumer's own remedy. No data-table row of the
mapping reads "pending inventory".

| Class family | Role | Element and variant |
|---|---|---|
| `.sk-facts` | facts stacked | `ocelle-facts` with `layout` unset (it stacks below the threshold) or `layout="stacked"`; in a consumer's CSS grid, `min-inline-size: 0` on the host |
| `.sk-facts` | facts two-col | `ocelle-facts` with `layout="columns"`, or unset at or above the threshold; drop the track override and do not restyle the columns through `::part(list)` |
| `.sk-facts` | facts compact | `ocelle-facts density="compact"` |
| `.sk-facts` | facts term | `ocelle-fact`'s `label`, rendered as the sheet's term (`part="label"`) |
| `.sk-facts` | facts term regular | consumer's: `ocelle-facts::part(label)` with `font-weight: var(--ocelle-font-weight-regular)` |
| `.sk-facts` | facts value mono | not supported: no monospace; values are sans with tabular figures, the small size through `--ocelle-facts-value-size` or a compact region |
| `.sk-facts` | facts value wrap | `ocelle-fact wrap="anywhere"` |
| `.sk-facts` | facts value ellipsis | `ocelle-fact wrap="anywhere"`, with the full value shown (no truncation) |
| `.sk-facts` | facts value identifier | `ocelle-fact wrap="anywhere"`, or a value element with `data-ocelle-wrap="anywhere"` |
| `.sk-facts` | facts value tooltip | consumer's: a `title` on its own value content, optional with the full value shown |
| `.sk-facts` | facts value pill | consumer's: pills are inline content in the fact's value |
| `.sk-facts` | facts value action | consumer's: a button in the value keeps its own tab stop |
| `.sk-facts` | facts row optional | consumer's: leave the `ocelle-fact` out or set `hidden` on it |
| `.sk-facts` | facts group heading | consumer's: the heading stays outside the sheet |
| `.sk-facts` | facts group omitted | consumer's: leave the sheet out or render an `ocelle-empty-state`; a sheet with no pairs renders nothing |
| `.sk-facts` | facts workspace marker | consumer's: a `data-*` attribute on the `ocelle-facts` host |
| `.sk-empty-state` | empty-state panel | `ocelle-empty-state variant="panel"`, the heading at 500 and the larger rhythm, with no chrome of its own; the state wrapper and its `aria-busy` stay the consumer's |
| `.sk-empty-state` | empty-state regional | `ocelle-empty-state`, default variant, with only the default slot |
| `.sk-empty-state` | empty-state refusal | `ocelle-empty-state` with the eyebrow in the `eyebrow` slot, an `<h1>` in `heading`, the sentence and the path (with `data-ocelle-wrap="anywhere"`) in the body, and an action; the dashed card is not this element's |
| `.sk-empty-state` | empty-state heading h1 | the consumer's `<h1>` in the `heading` slot |
| `.sk-empty-state` | empty-state heading h2 | the consumer's `<h2>` in the `heading` slot |
| `.sk-empty-state` | empty-state heading paragraph | the consumer's `<p>` in the `heading` slot; a bar named by it takes its text as `label` |
| `.sk-empty-state` | empty-state no heading | the `heading` slot left empty: a loading panel with `ocelle-progress` in `visual`, or a body-only notice |
| `.sk-empty-state` | empty-state body multiple | both paragraphs in the default slot: their margins are reset and they are `--ocelle-space-2` apart |
| `.sk-empty-state` | empty-state body optional | the default slot filled or left empty |
| `.sk-empty-state` | empty-state action | the `actions` slot; the element gives the gap above it, so drop the consumer's own top margin |
| `.sk-empty-state` | empty-state action wrapper | the `actions` slot |
| `.sk-empty-state` | empty-state inline | not this mission: no left-aligned inline variant |
| `.sk-empty-state` | empty-state busy | an indeterminate `ocelle-progress size="compact"` in `visual`; `aria-busy` stays on the consumer's wrapper, and a busy look is the consumer's card |
| `.sk-empty-state` | empty-state message | consumer's: its own dashed card around an `ocelle-empty-state` (default variant) |
| `.sk-empty-state` | empty-state card | consumer's: its own card (fill, radius, inline padding, busy-keyed border) around `ocelle-empty-state variant="panel"`, whose heading is at 500 |
| `.sk-empty-state` | empty-state card dashed | not this mission: panel and card paint, spec-kitty-design#509 |
| `.sk-empty-state` | empty-state ops card | consumer's: as the card, its own card around the element, the heading at the element's weight |
| `.sk-empty-state` | empty-state identifier | consumer's: the value in the body with `data-ocelle-wrap="anywhere"` and its own `title`; no monospace |
| `.sk-empty-state` | empty-state focus target | consumer's: `tabindex="-1"` on its slotted heading; for a loading block, its `<h2 tabindex="-1">` in `heading` with the bar in `visual` |
| `.sk-progress` | progress default | `ocelle-progress` with `value`, `max`, `label` and `show-label` |
| `.sk-progress` | progress narrow | `ocelle-progress`; the track fills the host's inline size |
| `.sk-progress` | progress compact | `ocelle-progress size="compact"` |
| `.sk-progress` | progress indeterminate | `ocelle-progress` with no `value` |
| `.sk-progress` | progress determinate | `ocelle-progress` with `value` and `max` |
| `.sk-progress` | progress meta | `value-text` with `show-label`, the consumer passing the formatted percentage (the element formats no number), at the inline end of the label row |
| `.sk-progress` | progress external text | `value-text` with `show-label`, or the consumer's own text beside the element |
| `.sk-progress` | progress label | `ocelle-progress` with `label` and `show-label`; the label is text only, with no slot |
| `.sk-progress` | progress labelled by heading | consumer's: the heading's text passed as `label`, with no ID reference |
| `.sk-progress` | progress aria-label | `label` without `show-label`, or a host `aria-label` |
| `.sk-progress` | progress fallback text | consumer's: the element draws the bar itself; text inside it shows only before upgrade and is neither shown nor exposed after it |
| `.sk-progress` | progress heading | consumer's: its own `<h2 tabindex="-1">` in an `ocelle-empty-state`'s `heading` slot with the bar in `visual`; no `role` or `tabindex` on the host |
| `.sk-progress` | progress inline | `ocelle-progress`, a block host given `display: inline-block` and an inline size by the consumer |
| `.sk-progress` | progress in empty-state | `ocelle-empty-state`'s `visual` slot |
| `.sk-progress` | progress in busy region | `ocelle-progress` placed directly; `aria-busy` stays on the consumer's region |
| `.sk-progress` | progress slotted | `ocelle-progress` in another element's slot; nothing is needed from the element |
| `.sk-progress` | progress grid layout | `ocelle-progress` with `show-label` at the default size: the label at the inline start and the value text at the inline end of the row above the bar, which spans the full width below; the consumer no longer places the parts |
| `.sk-progress` | progress centred | `ocelle-empty-state`'s `visual` slot, which centres the bar and spans it up to the reading measure |
| `.sk-data-table` | data table scroller | `ocelle-data-table`'s region: a named `group` tab stop only while the table overflows, with the overflow-region focus ring; give an overflowing table a `label` that differs from its caption |
| `.sk-data-table` | data table class | the consumer's own `<table>` inside `ocelle-data-table`, with no class |
| `.sk-data-table` | data table caption | the table's `<caption>`, styled by `@ocelle/styles` |
| `.sk-data-table` | data table header cells | the eyebrow column headers of `@ocelle/styles`; for sentence case, the consumer's own rule on the header cells, which wins over the (0,0,0) rules. The prototype's mono headers map to the sans face with tabular figures, its 0.06em tracking to `--ocelle-tracking-eyebrow`, and its larger header padding to the cells' padding, so each header's text starts on its column's text line |
| `.sk-data-table` | data table body cells | the compact body cells of `@ocelle/styles`. The prototype's mono cells map to the sans face with tabular figures |
| `.sk-data-table` | data table numeric cell | `data-ocelle-align="end"` on the column's cells, `@ocelle/styles`' hook |
| `.sk-data-table` | data table sticky header | `ocelle-data-table sticky-header`, with the page's block bound on the host (`block-size` or `max-block-size`) |
| `.sk-data-table` | data table zebra rows | `ocelle-data-table striped` |
| `.sk-data-table` | data table row hover | built in: the hover ground of `@ocelle/styles` on a device that can hover |
| `.sk-data-table` | data table forced colours | built in: system colours for text and rules, and the row band for the stripe and the hover |
| `.sk-data-table` | data table overflowing | built in: the region's tab stop, role and name while the table overflows |
| `.sk-data-table` | data table tone | none: the data table carries no tone |
| `.sk-data-table` | data table light mode | built in: the light and dark themes |
| `.sk-event-timeline` | event timeline class | `ocelle-event-timeline`: an ordered list of its `ocelle-timeline-event` children in source order, named by `label` or a non-blank host `aria-label`; the measure cap maps to the container: for a cap, `max-inline-size` on the host |
| `.sk-event-timeline` | event timeline item | each `ocelle-timeline-event`: one list item with a drawn dot and a gapped line to the next visible event; long identifiers break with `wrap="anywhere"` |
| `.sk-event-timeline` | event timeline summary | the consumer's markup in the event's content, for example a `<strong>` title and text |
| `.sk-event-timeline` | event timeline metadata time | the event's `time` attribute or `time` slot, on its own line above the content; the time after the title maps to that order, and the item text stays time first |
| `.sk-event-timeline` | event timeline metadata actor and facts | the consumer's markup in the event's content; a later issue covers a metadata slot |
| `.sk-event-timeline` | event timeline content | the consumer's markup in the event's content |
| `.sk-event-timeline` | event timeline marker | the consumer's text in the event's content, the verification worded in text; a later issue covers a trust slot |
| `.sk-event-timeline` | event timeline leading marker | the default dot; a later issue covers a marker slot |
| `.sk-event-timeline` | event timeline compact | the default timeline, already at the compact type sizes; for more density, the consumer's rules on `::part(time)` and `::part(content)`; a later issue covers a density property |
| `.sk-event-timeline` | event timeline narrow | the container: the timeline follows its column's width; for a cap, `max-inline-size` on the host |
| `.sk-event-timeline` | event timeline one event | built in: a list of one item, with no line |
| `.sk-event-timeline` | event timeline two events | built in: the events in source order, the supporting content the consumer's markup in the content |
| `.sk-event-timeline` | event timeline twenty events | built in: the events in the supplied order; the element neither sorts nor formats times |
| `.sk-event-timeline` | event timeline long transition | built in: content wraps between words inside the event; `wrap="anywhere"` for identifiers |
| `.sk-event-timeline` | event timeline linked | a link in the event's content keeps its own tab stop; an `id` on `ocelle-timeline-event` is the consumer's fragment target |
| `.sk-event-timeline` | event timeline degraded | a rule in the consumer's own stylesheet (no inline style), with the degraded state stated in text beside the timeline, never by muting alone |
| `.sk-event-timeline` | event timeline unavailable retention | 013's `ocelle-empty-state` in place of the timeline; an announcement is the consumer's own notice or live region |
| `.sk-event-timeline` | event timeline forced colours | built in: the dot and the line in `CanvasText`, the text in the system text colour |
| `.sk-event-timeline` | event timeline light mode | built in: the light and dark themes |
| `sk-evidence-chain` | evidence chain stages | `ocelle-evidence-chain` with one `ocelle-evidence-step` child per stage, in source order; the chain takes no property, and the consumer changes the children in place of assigning a new array, which the chain observes |
| `sk-evidence-chain` | evidence chain stage id | an `id` the consumer sets on the step, if it needs one; the element neither reads nor writes an `id` |
| `sk-evidence-chain` | evidence chain stage label, value and annotation | the consumer's markup in the step's content; the step draws no pill tag of its own; a later issue covers a valued stage |
| `sk-evidence-chain` | evidence chain stage tone | none: the state worded in the step's text, with no state colour on any mark; a later issue covers a tone |
| `sk-evidence-chain` | evidence chain compact step | the default step: a round `--ocelle-size-step` marker ringed by `--ocelle-ring-step`, showing the step's ordinal, before its content. #517's pill-shaped chip maps to `variant="chip"` with `--ocelle-radius-2`, never the pill radius |
| `sk-evidence-chain` | evidence chain list part | the chain's `list` part, its shadow ordered list, named by `label` or a non-blank host `aria-label` |
| `sk-evidence-chain` | evidence chain stage part | the `ocelle-evidence-step` host, a light-DOM element the consumer styles directly, and its `content` part |
| `sk-evidence-chain` | evidence chain connector part | none: the connector is decorative and hidden from assistive technology, not a styling hook |
| `sk-evidence-chain` | evidence chain connector arrow | the plain connector line, with no arrowhead; the ordered list and the ordinals convey the direction; a later issue covers an arrowhead |
| `sk-evidence-chain` | evidence chain empty-state part | none |
| `sk-evidence-chain` | evidence chain empty state | 013's `ocelle-empty-state`, placed by the consumer in place of the chain; an empty chain renders nothing and writes no text of its own |
| `sk-evidence-chain` | evidence chain invalid input | none: with slotted steps there is no invalid whole input; children other than steps are neither shown nor exposed |
| `sk-evidence-chain` | evidence chain wide layout | built in: the steps in one row while they fit, with a connector between consecutive steps on the row |
| `sk-evidence-chain` | evidence chain narrow layout | the wrapping chain, which follows its container, not the viewport: the steps wrap onto further lines, with connectors only within a line; no stacked layout |
| `sk-evidence-chain` | evidence chain forced colours | built in: markers, connectors and chip outlines as `CanvasText` borders, the text in the system text colour |
| `sk-evidence-chain` | evidence chain light mode | built in: the light and dark themes |
| `sk-evidence-chain` | evidence chain two and six stages | built in: one list item per visible step in source order, ordinals 1 to N, a connector between steps on a line |
| `sk-evidence-chain` | evidence chain long content | built in: content wraps between words inside the step; `wrap="anywhere"` for identifiers |
| `sk-evidence-chain` | evidence chain static form | none needed: the chain is markup, and before upgrade `@ocelle/styles` shows the visible steps one per line |
| `sk-evidence-chain` | evidence chain composition | the consumer's layout: the chain follows its container wherever the consumer places it |

## Slot convention

A control that shows icons follows one slot convention: an `icon` slot before its label and, where it has an end icon
such as the action row's arrow, a `trailing` slot after it. The control renders, in its shadow root, a row with the
class `icon-row` holding `<span class="icon-slot"><slot name="icon"></slot></span>`, its label wrapper
`<span class="label"><slot></slot></span>` around the default slot, and
`<span class="icon-slot trailing"><slot name="trailing"></slot></span>`, and adds `iconSlotStyles`
(`src/icon-slot.ts`, internal) to its `static styles`. A control with no label, such as an icon-only control, puts the
class `bare` on its row: the `bare` modifier is part of the convention.

```ts
static override styles = [css`…the control's own rules…`, iconSlotStyles];

protected override render(): unknown {
  return html`<button class="icon-row"><span class="icon-slot"><slot name="icon"></slot></span><span class="label"><slot></slot></span><span class="icon-slot trailing"><slot name="trailing"></slot></span></button>`;
}
```

A host then slots its icons with no size of its own (here into `ocelle-button`, which #7 will add):

```html
<ocelle-button><ocelle-icon slot="icon" name="folder"></ocelle-icon>Open project</ocelle-button>
```

- **Size.** A slotted icon, an `ocelle-icon` or a bare `<svg>`, is `--ocelle-icon-size` square and does not shrink,
  whatever a normal page rule, `base.css` or its `width` and `height` attributes set. A slotted SVG needs a `viewBox`
  to scale: with one, the drawing is scaled into the box, centred, aspect kept; without one it gets the box only.
- **Alignment.** The row sets the type (font size and line height) that the wrappers and the label inherit; each
  wrapper is one line box tall (`1lh`) with the icon centred in it, so the icon is centred on the label's first line
  at any type size and leading, overflowing the line box evenly when it is taller. Set the type on the row, not on the
  label alone. The label wrapper takes part in baseline alignment, so the control's baseline is its label's first line
  and a one-line control in a line of text sits on the text's baseline; nothing inside the control moves for it. The
  label's baseline alignment applies to labelled rows only: a `bare` row is not changed, so an icon-only control's icon
  sits where a native `<button>` with an svg puts it in a line of text.
- **Row padding.** The row's block padding, `calc((var(--ocelle-icon-size) - 1lh) / 2)` from `iconSlotStyles` (0 when
  the line box is at least the icon size), keeps that overflow inside the control's box. A control never sets block
  padding on the row; it puts any further block padding on an element around the row.
- **Gap.** A slotted icon is separated from the label by `--ocelle-space-2`; an empty slot takes no space and adds no
  gap. The `icon` slot is on the label's left in left-to-right text and on its right under `dir="rtl"`; the `trailing`
  slot the other way round.
- **Colour.** A slotted icon takes the control's text colour: `ocelle-icon` draws in `currentColor`, and a bare
  `<svg>` does so when its drawing uses `currentColor`. In forced colours it takes the control's system colour.
- **Base stylesheet.** `base.css` gives every light-DOM `svg` `max-inline-size: 100%` and `block-size: auto`, and page
  rules beat a shadow root's normal rules; the convention's size rules on slotted elements are `!important`, so
  neither `base.css` nor a host rule changes a slotted icon's box.
- **Resizing.** Resize slotted icons only by overriding `--ocelle-icon-size` on the control or an ancestor: the
  convention pins the token on every slotted element to the control's value, so `--ocelle-icon-size` set on a slotted
  icon itself has no effect.
- **Naming.** An icon-only control names its own inner control (for example with `aria-label` on its inner
  `<button>`), never its icon: a slotted icon stays decorative and is never given a `label`. The convention adds no
  generated content, so a control named by its visible label keeps exactly that name when the control keeps a
  slotted icon out of it, as `ocelle-button` does.
- **Lint.** The `style-lint` gate allows the unit `lh` only as `1lh`, alone or once as an operand of `+` or `-` beside
  an `--ocelle-*` token inside `calc()`; a factor on a parenthesised `calc()` group that holds `1lh`, such as
  `calc((var(--ocelle-space-1) + 1lh) * 2)`, passes the gate and is checked in review.

The convention is proven on a test-only host, `ocelle-test-host` (`test/fixtures/test-host.ts`), which ships in no
package; the controls of later features follow it.

## `ocelle-scroller`

`ocelle-scroller` lays out its slotted content in one box that scrolls in the inline direction only; it is a tab stop
and a named group only while its content overflows. It has one default slot, the strip's content.

- `label` (attribute and property, not reflected): the name of the scroller's group while it overflows, trimmed; empty
  or whitespace-only counts as none.
- **Tokens.** `ocelle-scroller` reads the tokens `--ocelle-focus-offset`, `--ocelle-focus-width`,
  `--ocelle-color-focus`, `--ocelle-scroller-fade-size`, `--ocelle-color-ink` (as a mask colour only) and
  `--ocelle-border-width` (the forced-colours edge line).
- **Tree.** While it overflows and has a name, the scroller is one `group` node with that name, holding its content; it
  is not a landmark. While it overflows without a name it is a tab stop with no role and no name. While its content
  fits it adds no tab stop and no role, beyond the `generic` node the host gets from an `id` or a host `aria-label`.
- **Keyboard.** While it overflows, the scroller is a tab stop before its content. `ArrowLeft` and `ArrowRight` on the
  focused scroller, without a modifier, scroll it 40 px with no animation; `Home`, `End`, arrows with Alt, Ctrl, Meta
  or Shift, and every key pressed while a slotted control has focus get the browser's default.
- **Focus.** When the content stops overflowing while the scroller has focus, focus moves to its first focusable
  slotted element, also inside a slotted element's open shadow root, and otherwise to the scroller itself, which shows
  the focus ring inside its box. A slotted control focused with a focus ring is scrolled into view with its ring, at
  least the fade depth from each edge that fades; a control too wide for that keeps the fade off the side it would
  cover until focus leaves it or the box is scrolled.
- **Fades.** Each inline edge with content off-screen fades the content toward transparency over
  `--ocelle-scroller-fade-size`; in forced colours it shows a 1 px `CanvasText` line instead. The fades follow the
  inline direction and are correct on every main ground in both themes.
- **Scrollbar.** The platform's horizontal scrollbar is kept: where it takes space it adds its thickness to the
  scroller's block size, and it is never faded. The box keeps the ring room of its slotted controls on every side.
- **Motion.** Under reduced motion nothing the scroller does animates. The browser's own scrolling of the strip on a
  key pressed while a slotted control has focus is not the scroller's and may animate, also under reduced motion; the
  element does not control it.
- **Naming.** Always give a scroller a `label`. A scroller repeated per item takes a name that identifies the item, such
  as "Tags of WP-12", not the same name on every card.
- **Sizing.** In a shrink-to-fit host (a default flex item, a dialog, a table cell) the scroller takes its content's
  size and does not overflow, so the page may scroll sideways instead: give the scroller a definite or maximum inline
  size there so that it scrolls.
- `ocelle-scroller` has no event, CSS part or CSS custom property.

## `ocelle-workflow-board`

`ocelle-workflow-board` lays its children out in one row in the inline direction, `--ocelle-space-3` apart: each child
takes at least `--ocelle-lane-min-width` and the children share any extra space equally; when their minimum widths
exceed its size, the board scrolls inside itself. It has one default slot, the lanes.

- `label` (attribute and property, not reflected): the name of the board's region while it overflows, trimmed; empty
  or whitespace-only counts as none.
- **Tokens.** `ocelle-workflow-board` reads the tokens `--ocelle-lane-min-width`, `--ocelle-space-3`,
  `--ocelle-focus-offset`, `--ocelle-focus-width`, `--ocelle-color-focus`, `--ocelle-scroller-fade-size`,
  `--ocelle-color-ink` (as a mask colour only) and `--ocelle-border-width` (the forced-colours edge line).
- **Tree, keyboard and focus.** While it overflows and has a name, the board is one `region` landmark with that name,
  holding its lanes. Otherwise its tree, keyboard, focus, fades and scrollbar are those of `ocelle-scroller`, through
  the same overflow-region module.
- **Lanes.** A board holds lanes. Any other child is laid out as a lane: it takes the same minimum and the same equal
  share.
- **Content.** No content widens a lane past its share: text wraps, and a word wider than the lane breaks inside it.
  Content that cannot shrink, such as an element of fixed inline size, is not clipped: it overflows its lane over the
  next one, and when it reaches past the board's end the board scrolls. Put wide content, such as a row of chips, in
  an `ocelle-scroller`. `base.css` caps images nested in a card at the lane's width; a host without it caps them
  itself.
- **Ground.** The board paints no ground of its own: put it, and its flat lanes, on a main ground.
- **Sizing.** In a shrink-to-fit host (a default flex item, a dialog, a table cell) the board takes its lanes' minimum
  widths and gaps and does not overflow, so the page may scroll sideways instead: give the board a definite or maximum
  inline size there so that it scrolls.
- **Updates.** The board follows changes of its own size, of a lane's size and of its children. A change inside a
  lane that changes only the inline size of a descendant, and neither the board's size nor a lane's, is picked up at
  the board's next size, slot or scroll event.
- `ocelle-workflow-board` has no event, CSS part or CSS custom property.

## `ocelle-workflow-lane`

`ocelle-workflow-lane` is a column of a board with an optional title, an optional count and a variant. It has one
default slot, the lane's content, such as cards.

- `label` (attribute and property, not reflected): the lane's title, shown and used as its name, trimmed; empty or
  whitespace-only counts as absent, and no title is shown.
- `count` (attribute and property, not reflected): a whole number of 0 or more, shown after the title with tabular
  figures as plain digits (`03` shows 3). The attribute counts only when, after trimming, it is decimal digits alone,
  at most `Number.MAX_SAFE_INTEGER`; the property, when it is a safe integer of 0 or more; anything else counts as
  absent.
- `count-label` (attribute, and property `countLabel`, not reflected): the count's text in the name, trimmed, such as
  "3 work packages"; the visible count still shows the number.
- `variant` (attribute and property, reflected): `flat` drops the lane's ground, corners and padding and sets the title
  and count in small uppercase; any other value gives the default.
- **Tree.** The lane is one `group` named by its title, then ", " and the `count-label` or the count when a count is
  shown ("Ready, 3"); without a title, by the count's text alone; without a shown count, by the title alone. With
  neither it adds no role and no name. A non-blank host `aria-label` names the group alone. No word is added to the
  name in any language: a host that wants words passes them in `count-label`. The visible title and count are hidden
  from the accessibility tree, so the name is not read twice. The lane is not a live region: a change of `count` or
  `count-label` updates the visible count and the name, and is not announced.
- **Default.** The default lane's ground is `--ocelle-color-sheet`, which differs from `--ocelle-color-canvas`,
  `--ocelle-color-panel`, `--ocelle-color-inspector` and `--ocelle-color-pane` in both themes, with
  `--ocelle-radius-row` corners and `--ocelle-space-3` padding; its title is `--ocelle-font-size-sm` at
  `--ocelle-font-weight-strong` in `--ocelle-color-ink`, and its count follows in `--ocelle-color-ink-muted`. In forced
  colours it draws a 1 px `CanvasText` border.
- **Flat.** The flat lane has no ground, corners or padding of its own: its cards sit on the board's ground. Its title
  and count are `--ocelle-font-size-xs` at `--ocelle-font-weight-strong` in `--ocelle-color-ink-soft`, uppercase,
  spaced by `--ocelle-tracking-eyebrow`, in `--ocelle-font-sans` with tabular figures. In forced colours it draws no
  border.
- **Tokens.** `ocelle-workflow-lane` reads the tokens `--ocelle-color-sheet`, `--ocelle-radius-row`,
  `--ocelle-space-3`, `--ocelle-font-size-sm`, `--ocelle-font-size-xs`, `--ocelle-font-weight-strong`,
  `--ocelle-color-ink`, `--ocelle-color-ink-soft`, `--ocelle-color-ink-muted`, `--ocelle-tracking-eyebrow`,
  `--ocelle-font-sans`, `--ocelle-figures` and `--ocelle-border-width`; the board gives it `--ocelle-lane-min-width`.
- **Title.** A long title wraps between words, and a word wider than the lane breaks inside it; the lane does not
  widen for it, and the count stays visible.
- `ocelle-workflow-lane` has no event, CSS part or CSS custom property.

## `ocelle-workflow-canvas`

Set the canvas's `graph`, `layout`, `viewport`, `selectedNodeId` and `mode` JavaScript properties independently.
The defaults are an empty graph and layout, `{ x: 0, y: 0, scale: 1 }`, no selection and `"read-only"`.
Use unique nonempty step IDs and outcome IDs unique within each source step. Provide graph-space locations as
`{ nodeId, x, y }` entries. Connections identify the source, its outcome and the destination by ID.

Set a step's `compact` object to display a compact card. Its optional `typeLabel`, `icon` and `iconTint` follow
[the node's display inputs](#ocelle-workflow-node). Use `{}` to opt in with defaults. Omitting `compact` renders
the detailed card and clears any prior compact metadata on that step. Both presentations keep the step's role,
ordered outcomes, status and selection available to assistive technology through the same native action.

Tab enters the visible map actions at the eligible selected step or the first eligible step. Arrow keys, Home
and End navigate the visible steps in graph order. The named step picker includes clipped and unpositioned steps.
Reveal is unavailable for steps without a layout position.

Both modes show the supplied source, outcome and destination in the Outcome connections list. Follow moves to the
destination through the same reveal operation. A valid destination without a layout position remains named in the
list with Follow unavailable, and its edge appears when the host supplies the endpoint positions. Follow leaves
selection to the native step action. An empty graph announces No workflow steps through the Step control, which
remains the named focus destination.

Use rectangular overflow or paint containment to clip the canvas. An unfragmented, axis-aligned HTML host also
supports rounded `inset()`, `circle()`, `ellipse()` and simple straight-edge `polygon()` with pixel or percentage
coordinates, curved or nonconvex `path()` with `nonzero` or `evenodd` fill, and `url(#id)` pointing to a local SVG
`clipPath` with one supported shape. Use translation and positive scaling through `transform`. The clipped pane
resolves the SVG fragment in its own document or shadow root. [Host clipping contract](https://github.com/Ocelle-HQ/ocelle-components/blob/main/specs/029-workflow-canvas/contracts/workflow-canvas.md#host-clipping)

When the browser leaves a reference unapplied, the other clipping and overlap rules still apply. An applied clip
requires proof that the entire native action and focus outline fit through the effective clip. Clipped or unverified
actions stay out of native focus, activation and the accessibility tree. Their names remain available in the navigator.
Supported host class, style and local SVG definition changes refresh eligibility at rest. Current clipping governs
native input, including clip changes during input capture.

Listen on the canvas for the existing `ocelle-workflow-node-select` request with `{ nodeId }` to apply a selection.
Listen for `ocelle-workflow-canvas-viewport-request` with `{ viewport: { x, y, scale } }` to apply a view. Drag the map
background to pan or open Canvas controls to pan in each direction. The Zoom and fit group at the lower start of
the canvas zooms around the map center or fits the positioned graph. Fit is disabled until the measured graph fits
the usable map. Zoom changes the spacing between steps while cards and controls retain their screen sizes.

Reveal and Follow focus an already eligible destination without a viewport request. A positioned destination that
needs exposing can produce one proposal while the verified initiating control keeps focus. A proposal can be
provisional. Withholding the update or leaving the target clipped keeps the handoff pending with no extra request.
After verified exposure the canvas focuses the original native action if the initiating control still owns the
handoff. If the initiating outline becomes clipped or unverified, the canvas cancels the handoff and uses a verified
named fallback when one is available. Canvas-managed focus leaves the host's scroll and unrelated focus intact.

In author mode, drag from the move mark or its full surrounding target beside a visible step. To enter an absolute
position, choose a step and fill in its X and Y coordinates in Canvas controls. Press Move step to send
`ocelle-workflow-canvas-position-request` with
`{ nodeId, position: { x, y } }`. A host inspector can provide the same absolute-coordinate operation and replace the
matching `layout` entry on acceptance. The request events bubble across shadow roots. A declined request leaves the
supplied layout or view in place. Escape or a changed enclosing frame clears a captured preview. If the live clip
invalidates a captured move's source action or its handle, the canvas clears the preview, releases capture and
emits zero position requests on release. Read-only mode keeps selection, navigation and viewport controls available.

To edit an outcome in author mode, drag its arrow-shaped handle onto a visible step, or open Edit connection in
Canvas controls. Choose a named source, outcome and destination, then press Apply connection. Use Disconnect
connection to remove the supplied connection. The named controls work by keyboard, mouse and separate taps, and
their destination choices include off-map steps. The editor identifies duplicate labels with their context and IDs.

Listen for `ocelle-workflow-canvas-connection-request` with `{ operation, sourceId, outcomeId, destinationId }`.
A connect or reassign proposes the new target ID. A disconnect names the supplied target ID. A host inspector can
offer the same named choices and use that tuple for its own policy. To accept an edit, replace the corresponding
relation in `graph.connections` and supply the new graph. Keeping the graph retains the supplied route. Escape,
invalidated inputs and leaving author mode cancel edits and clear previews. A canceled or unchanged edit emits no
request.

## `ocelle-step-indicator`

Use the indicator to present progress beside the pane’s actions. The host owns the actions and navigation.
Supply steps via the `steps` property in display order. Replace the array to update the indicator.

```html
<ocelle-step-indicator id="approval-progress"></ocelle-step-indicator>
<script type="module" src="/scripts/approval-progress.js"></script>
```

```js
import "@ocelle/elements/ocelle-step-indicator.js";

document.querySelector("#approval-progress").steps = [
  { label: "Review", state: "completed" },
  { label: "Choose", state: "current" },
  { label: "Confirm", state: "upcoming" },
];
```

The current step has an ochre fill, an outline and `aria-current="step"`. The first step requested as current wins
when multiple steps have that state. A completed step has a check and the accessible text “Completed”; the numbers
on the other markers reflect their original positions. An empty array renders no list.

Leave enough inline space for the indicator in its host layout. At 30rem or less of allocated width, only the
current step's label is shown. All labels remain in the accessibility tree. The indicator adds no tab stops
and emits no action events.

## `ocelle-workflow-node`

The workflow node shows the supplied step title (`label`), `kind`, `accountable-role` (property
`accountableRole`) and ordered labels in the `outcomes` array property. Set `node-id`
(`nodeId`) to the step's stable identifier. The host owns the step data and `selected` state.

Set `presentation="compact"` for a single card-sized button with the title and an uppercase type line.
The detailed presentation is the default. `type-label` (`typeLabel`) supplies the compact type or provider
label. A blank or omitted label uses a nonblank `kind`. If both are blank or absent, the type line is omitted.
`icon` accepts an exact name from the [icon registry](#ocelle-icon). A supported icon draws a decorative
glyph inside a tinted square. An absent or unsupported icon omits the square. `icon-tint` (`iconTint`)
accepts `neutral`, `accent`, `info`, `success` and `warning` and uses `neutral` for blank, omitted or
unsupported values. Directional icons follow the card's writing direction.

All four inputs accept strings or `null` and default to `null`. Setting a property to `null` clears the
input. Property writes for `presentation` reflect to the attribute. Type, icon and tint property writes
apply locally. Switching presentation or changing the compact inputs keeps the same native button, focus
and host-managed tab order.

The native button has one Tab stop and supports pointer, Enter and Space activation. Its `control` part has a
token focus ring. Calling `focus(options)` on the host focuses that same button after render. A host that
coordinates Tab navigation sets the `selectionTabIndex` property to `-1` to skip the button and `0` to restore it.
The button can still receive direct focus and keyboard activation at `-1`. The property has no corresponding
markup attribute.

The Boolean attributes and properties `selected`, `waiting` and `invalid` default to false and can coexist.
Their text cues remain readable when forced colors change the palette. The button exposes selection with
`aria-pressed`, and its description contains the step metadata and active state text. Titles, roles and
outcomes wrap in a narrow layout, with their full text available to assistive technology.

The full visible title comes first in the button's accessible name. Resolved `aria-labelledby` references in
the host's document or shadow root append naming context in reference order. A nonblank `aria-label` adds
context when no naming references resolve. Host `aria-describedby` references add to the built-in description,
and `aria-current` reaches the button independently of selection. Updates to these host attributes refresh
the button's associations.

Edits to a referenced element's text are read from that same element. To replace an element under an existing
ID, insert the replacement, remove the corresponding reference attribute from the workflow node, and await
`node.updateComplete`. Then reapply the reference attribute using the desired ID. The button retains its
title and built-in description throughout the refresh.

For read-only run inspection, pass readable, noninteractive content as a child with `slot="status"`. In detailed
presentation it appears outside the selection button and adds its text to the button's accessible description.
Compact presentation includes eligible status in the description, after the kind, distinct type or provider,
role, ordered outcomes and active states. Host description references follow the status in both presentations.
Host edits and replacements update the description. Compact presentation excludes hidden and accessibility-hidden
status and omits blank text. The reviewer uses the same button and selection request to inspect the step.
Outcome labels remain descriptive, and the host retains ownership of the step data.

An activation dispatches one `ocelle-workflow-node-select` request from the element with detail
`{ nodeId: string }`. The request bubbles, crosses shadow boundaries and is noncancelable. It reaches ancestor
listeners before the native click bubbles to them. The host handles the request and applies selection as needed.
A node with an empty ID still has its native button and emits no selection request.

Keep one mounted node per step ID. For example, use the ID as the key in a rendered collection. Renaming a step
updates the same node, and displaying a different ID mounts a distinct node. A pointer press interrupted by
replacement cannot request selection for the new step.

## `ocelle-list-detail`

`ocelle-list-detail` lays out a list beside the selected record's detail, with an optional inspector: three columns
when there is room for them, two with the inspector stacked under the detail, and one pane at a time below its
threshold or when the host sets `narrow`. It follows the container-tier convention (Element conventions).

- `collapse-below` (attribute, and property `collapseBelow`, not reflected): one column below this length; the default
  is `--ocelle-list-detail-collapse` (40rem) as computed on the element.
- `inspector-below` (attribute, and property `inspectorBelow`, not reflected): the inspector stacks under the detail
  below this length; the default is `--ocelle-list-detail-inspector-collapse` (60rem) as computed on the element.
- `narrow` (attribute and property, reflected): forces the one-column layout whatever the element's size.
- `detail-open` (attribute, and property `detailOpen`, reflected): in one column, shows the detail pane, with the
  inspector stacked under it, instead of the list; in two or three columns it has no effect.
- `remeasure()`: requests a measurement of the element's intrinsic sizes for the next animation frame, for a change
  the element cannot see (the container-tier convention lists them), and in that frame re-chooses the tier from a fresh
  measurement of the element's border box. On an element that is not in a document, never connected or removed, it
  does nothing: a never-connected element measures itself at its first render anyway, and after changing a removed
  element, call `remeasure()` once it is inserted again. On an element in a document that is not rendered, with no box
  (in a closed `<dialog>`, under a `display: none` ancestor or with `hidden`), a pass or a call of `remeasure()` writes
  nothing and leaves the figures and the tier as they were; once the element is rendered (the dialog opened, the
  ancestor or the host shown) it measures itself afresh, with no call of `remeasure()` needed.
- **Slots.** It has three slots: `list`, the list pane; the default slot, the detail pane; and `inspector`, the optional
  inspector pane. An empty `inspector` slot adds no track, no border and no space.
- **Tokens.** `ocelle-list-detail` reads the tokens `--ocelle-list-track-width`, `--ocelle-shell-inspector-width`,
  `--ocelle-list-detail-collapse`, `--ocelle-list-detail-inspector-collapse`, `--ocelle-color-rule`,
  `--ocelle-border-width`, `--ocelle-focus-width` and `--ocelle-color-focus`.
- **Widths.** The list pane is `--ocelle-list-track-width` wide, the inspector `--ocelle-shell-inspector-width`, its
  border included, and the detail takes the rest; a 1 px `--ocelle-color-rule` border, decorative only, runs between
  adjacent panes, in `CanvasText` in forced colours. Long content in a pane wraps or scrolls inside it (the base
  styles of `@ocelle/styles`); no pane widens for its content.
- **Focus.** When a layout or `detail-open` change hides the pane that holds focus, the element moves focus to the
  start of the pane that is shown: that pane takes focus by script only, never as a tab stop, and shows the focus ring
  inset, in `Highlight` in forced colours. Focus outside the hidden pane is not moved. The way back to the list is the
  host's own control; the element emits no event. The next Tab reaches the shown pane's first focusable element. At
  upgrade, focus is moved only when it is inside a pane that the first layout hides.
- **Tree.** The element adds no role, landmark or name of its own: the host names its own landmarks or headings in the
  panes. The panes' slotted content is in the tree in pane order, list, detail and inspector; a hidden pane adds no
  node.
- `ocelle-list-detail` has no event, CSS part or CSS custom property.
## Forwarded slots

A shell that forwards a slot of its own into an element of this package, such as
`<slot name="footer" slot="footer"></slot>` in its shadow root, assigns that `<slot>` element to the element's slot.
The element counts it as content even when nothing is assigned to the forwarded slot, so the part takes its wrapper,
gap, padding or divider with nothing in it. Forward a slot only when it has content, or remove the forwarding
`<slot>` when it has none.

## Host ARIA

A host `aria-label` names the element as `label` does. For `ocelle-icon` and `ocelle-brand-mark`, when present it
decides alone: a blank host `aria-label` leaves the element unlabelled even with a `label`. On a form control a host
`aria-label` that is not blank names the control alone; a blank one, empty or whitespace only, is skipped, and the
labels and `label` name the control. For `ocelle-scroller`, `ocelle-workflow-board`, `ocelle-workflow-lane`, `ocelle-data-table`, `ocelle-event-timeline` and `ocelle-evidence-chain` a blank
host `aria-label` counts as absent, so `label` still names the element: Chromium names a host from a present
`aria-label` and does not fall back from a blank one, so these elements put their role and name on a node in their
shadow root, named by the host's non-blank `aria-label`, trimmed, or else by `label`. `ocelle-list-detail` takes no
name: a host `aria-label` is not used. On `ocelle-icon` and `ocelle-brand-mark`, when both are set, the host
`aria-label` is the name; removing it falls back to `label`. On `ocelle-icon` and `ocelle-brand-mark`, Chromium uses a
host `aria-label` as written, surrounding spaces included, so pass it trimmed; the element never rewrites it. On a
form control the control's name is a host `aria-label` with whitespace collapsed and trimmed, while the host's node
keeps it as written, surrounding spaces included, so pass it trimmed with single spaces. An unknown icon name exposes
nothing, named or not.

The exceptions are `ocelle-tabs`, whose tablist is a part inside its shadow root rather than the host: it is named by
`label` only, and a host `aria-label` on it does not name the tablist (see `ocelle-tabs`); and `ocelle-link`, whose
link is the anchor inside its shadow root: it is named by its text or by `label`, and a host `aria-label` on it does
not name the link (see `ocelle-link`).

`ocelle-button` and `ocelle-action-row` follow none of these `aria-label` rules: they move their host ARIA onto their
inner control instead (Control conventions, Host ARIA is moved).

On `ocelle-icon` and `ocelle-brand-mark`, a host `aria-hidden="true"` hides the element, labelled or not. On
`ocelle-icon` and `ocelle-brand-mark`, a host `hidden` attribute removes the element: no box and no node, labelled or
not. On `ocelle-notice` a host `aria-hidden="true"` is not supported: hide the notice with a host `hidden` attribute,
which gives it no box and announces nothing while it is set. On a form control a host `aria-hidden="true"` is not
supported, since the control stays focusable: hide the control with a host `hidden` attribute instead. On `ocelle-icon`
and `ocelle-brand-mark`, a host `role` or `aria-hidden="false"` is not supported: name the element with `label` or
`aria-label` instead. On a form control a host `role` or `aria-hidden="false"` is not supported: name the control with
`label`, a `<label>` or `aria-label` instead. `ocelle-notice` takes a
host `role` as its section says: `alert` and `status` make it announce, a role that gives its node no live politeness
leaves it as without a role, and `log`, other live roles and a host `aria-live`, `aria-atomic`, `aria-relevant` or
`aria-hidden="false"` are not supported. On the other elements, a host `aria-hidden="true"` hides the element, a host
`hidden` attribute removes it, and a host `role` or `aria-hidden="false"` is not supported.

With a host `aria-label`, an open `ocelle-dialog` exposes one named node, its modal dialog, named by the host
`aria-label`; while it is closed, Chromium exposes the host itself as a named generic node. With a host `aria-label`,
an open `ocelle-drawer` exposes one named node, its modal dialog, named by the host `aria-label`; while it is closed,
Chromium exposes the host itself as a named generic node.

## Two copies on a page

Two copies of the package on one page, two versions or the browser build beside a bundle of the module build, cannot
both define an element: the first definition wins and the second import throws nothing. The elements on the page are
then the first copy's.

## Engines

Engine floor: Chromium 135+ and WebKit 17.4+, with no `window.ShadyCSS` polyfill on the page. Each figure is the
newest feature the elements use:

- ARIA element reflection (`ariaControlsElements`, `ariaLabelledByElements`, `ariaDescribedByElements`): Chromium 135,
  WebKit 16.4 (the controls' ID references);
- Custom states (`ElementInternals.states` and `:state()`): Chromium 125, WebKit 17.4 (`ocelle-button`'s moved
  states) and the joined segmented choice's rows (014);
- The Popover API: Chromium 114, WebKit 17 (the tooltip's bubble in the top layer; it raised the floor from WebKit 16.4);
- `:dir()`: Chromium 120, WebKit 16.4 (the inline-direction icons' mirroring);
- `@media not (forced-colors: active)` (Media Queries 4's `not (…)` without a media type): Chromium 104, WebKit 16.4
  (the brand mark's variants);
- The `lh` unit: Chromium 109 (the slot convention);
- The `scale` property: Chromium 104 (the mirroring);
- Constructable stylesheets (`adoptedStyleSheets`): Chromium 73, WebKit 16.4 (every element's styles; below it Lit
  falls back to `<style>` elements, which the strict CSP blocks);
- `mask-image`, and `mask-size`, `mask-position`, `mask-origin`, `mask-clip`, `mask-repeat` and `mask-composite`,
  unprefixed: Chromium 120, WebKit 15.4 (the scroller's fades).
- Manual slot assignment (`slotAssignment: "manual"`, `HTMLSlotElement.assign()`): Chromium 86, WebKit 16.4
  (`ocelle-facts`). The floor does not change.

An element that uses a feature newer than the floor raises the floor in this section, the one list of the floor
features, and records the feature in its own feature's research.

Only Chromium is measured. WebKit (Kitty Desktop on macOS and Linux) is not: its accessibility tree, forced colours and
mirroring are an open limitation.
WebKit is not measured for the layout elements either: the tab stop of `ocelle-scroller` and `ocelle-workflow-board`
while they overflow, their arrow keys, their focus handover when overflow ends and `ocelle-list-detail`'s focus moves
are untested there. Nor is `ocelle-code-block`'s scroll mode, on the same module: its tab stop while it overflows, its
arrow keys, its focus handover when overflow ends, the focus move on a switch to wrap and the `rtl` opening write are
untested in WebKit.

## Layout elements: screens, print and states

The layout elements are tested in four frames that stand for screens, each a block box of a stated inline size on a
page whose viewport is wider than the frame, so the element's own measurement is tested, not the viewport's; the
figures assume a 16 px root font size:

- Frame W, 876 px: the 1280 px window beside a context sidebar, 1280 px less the rail (52 px), the sidebar (320 px)
  and two gutters (32 px).
- Frame R, 1196 px: the 1280 px window with the rail only.
- Frame N, 636 px: the narrow tier, at a 720 px viewport (`--ocelle-shell-collapse-sidebar`, 45rem), where the
  sidebar has collapsed.
- Frame S, 288 px: the 320 px reflow width.

These elements are screen layouts. In print, a board shows its lanes as the browser lays them out, and content
off-screen in a scroller is not printed.

Loading, error and disabled states do not apply to `ocelle-scroller`, `ocelle-workflow-board`, `ocelle-workflow-lane`
and `ocelle-list-detail`: they are layout elements, with no such state and no story for one.

## Element conventions

Every element of this library is written the same way, so a later element follows these rules without a design
question.

**Module and registration.** Each element lives in its own module, `src/<tag>.ts`, which ends with one
`define("<tag>", <Class>)` call: importing the module defines that element and the elements it renders or owns as children, and importing the package root
defines every element. `define` (`src/define.ts`, internal) defines a tag only while it is free: a second definition of
the same tag does nothing and throws nothing. The module exports the class and declares it in
`HTMLElementTagNameMap`; `src/index.ts` re-exports it.

**Properties.** Elements declare their reactive properties with `static override properties = { … }` and `declare`
fields, not decorators. Every element class carries the JSDoc tag `@tagname <tag>`, every public property a
description, and every public property that can be set a `@default` tag with the value the property reads before
anything sets it, `@default undefined` for an optional one: the manifest takes the tag name and the defaults from them.
An element that
observes a standard attribute such as `aria-label` adds it to `observedAttributes` without declaring a property, so
the manifest does not list it. An attribute that is the element's own and has no property of its own, such as
`ocelle-form-input`'s `value` (its default value), is declared in the manifest with the class's JSDoc tag `@attribute`,
with its type, default and description. An element that moves a standard attribute declares it with `@attr` and a
description, with its mirror, so the manifest lists both.

**Styles.** An element's styles are its shared `static styles`, one or more `css` tagged templates built only from
`--ocelle-*` tokens and the values the `style-lint` gate allows, which every instance adopts, plus at most one
per-instance constructed stylesheet of its own that holds only px figures the element measured from layout, and, in an
element that uses the overflow-region module, the module's per-instance sheet beside it. A per-instance sheet never
holds a value from an attribute, a property, a token's text or slotted text, and it is written through
`CSSStyleRule.style`, never through an element's `style`: the overflow-region module's mask size,
`ocelle-list-detail`'s intrinsic sizes and `ocelle-data-table`'s caption cap (its box size and end fade depth) are its
uses. No template has a
`style` attribute or a `<style>` element. Every element's styles hold `:host([hidden]) { display: none; }` beside its
`:host` display rule, which would otherwise beat the user-agent `[hidden]` rule. Variant rules that set colours or
grounds go inside `@media not (forced-colors: active)`, so a forced-colours rule never has to outrank a variant
selector. Variant rules that set layout only (size, padding, gap, direction, wrapping) stay outside it, so a compact or
horizontal variant keeps its layout in forced colours.

**Manifest.** `custom-elements.json` is generated from the element source by
`pnpm --filter @ocelle/elements run manifest` and committed; the `manifest` gate fails when it differs from a
regeneration or when a public member has no description. It declares, for every element, its tag name, its class,
every public property and attribute with type, default and description, and its events, slots, CSS parts and CSS custom
properties, each list stated even when empty. An `--ocelle-*` token of `@ocelle/tokens` that an element reads by
inheritance is not one of the element's CSS custom properties and is not in its manifest entry. This README names the
tokens each element reads, and overriding a token is the way to change what the element takes from it. An element's
own hook is a CSS custom property named `--ocelle-<element>-<property>`, which matches no token name.
The module paths of the manifest are the shipped `dist/` files, such as `dist/ocelle-icon.js`, not the `src/` files, and
each element has a `custom-element-definition` export for its tag; a `dist/<name>.js` element module is imported as
`@ocelle/elements/<name>.js`.

**One native element.** A container whose content is one native element is styled by `@ocelle/styles` rules scoped to
it and assigns that element by manual slot assignment; other children are not shown. `ocelle-data-table` is the first.

**Slotted items.** A container element renders its items' structure in its own shadow root and assigns each item
there by manual slot assignment; its items are its direct children of one item element, and its module imports that
item element. Other children are not shown. `ocelle-facts` and `ocelle-fact` are the first container and item.

**Identifier wrap.** An element whose values can hold machine identifiers takes a `wrap` property with the one value
`anywhere`, which sets `overflow-wrap: anywhere` on the value only, never on a label.

**Digests.** An element that shows a digest (a hash, with or without an algorithm prefix) groups it the same way: the
prefix is everything up to and including the last colon and is shown as written; the rest is split into groups of
four code points from the start, the last group holding the remainder. Units are inline boxes separated by a
`<wbr>`, with a `--ocelle-space-1` gap after every unit but the last, so a line never starts with a gap; no character
is added, so a copy and the screen-reader reading give the digest as written. Groups do not wrap inside
(`white-space: nowrap`, as `-` and `/` in base64 and base64url are break opportunities), so lines break only between
units; a prefix that with its gap is wider than the line breaks inside (WCAG 1.4.10). Text holding whitespace is not a
digest and is shown ungrouped. `ocelle-code-block`'s `digest` is the first use; `ocelle-facts` values are the
consumer's text and are not grouped.

**Stories.** Every element has a story per variant and per state in `storybook/stories/<element>.stories.ts`, in light
and dark, and its stories pass the `csp` and `prefix` gates' Storybook checks.

**Files and tests.** Files: `src/<tag>.ts` per element, internal modules beside them in `src/` (not entry points),
`src/index.ts` (the package root) and `src/browser.ts` (the browser build's entry). Tests: the browser scenarios are
written once in `test/scenarios/` against a driver and run twice, in process on the element source by `test/*.test.ts`
(the `elements` project, which Stryker mutates) and on the built browser build on strict-CSP fixture pages by
`test/browser/*.test.ts` (the `elements-browser` project). Node tests of the generator, the configuration and this
README are in `test/node/`; tests that run the build or `pnpm pack` are in `test/build/`.

**Overflow region.** The overflow-region module (`src/overflow-region.ts`, internal) gives an element a scroll box that
is a tab stop and a named group, or region, only while it overflows: `ocelle-scroller` uses it, and so does any later
element with a scroll region. `ocelle-data-table` uses the overflow-region module, as `ocelle-scroller`,
`ocelle-workflow-board` and `ocelle-workflow-lane` do. Its interface:

- Inputs: the host element (`new OverflowRegion(host, { box, role, step, blockAxis, blockStartBox })`), `box`, a
  function that returns the scroll box in the host's shadow root, `role`, `"group"` by default or `"region"`, `step`,
  40 px by default, the block-axis option `blockAxis`, a function that returns whether the box also scrolls in the
  block axis, and `blockStartBox`, a function that returns the box the host pins at the block start or `null`, and the
  label through `setLabel(label)`; the host lists `aria-label` in `observedAttributes` and re-renders on its change.
- `ocelle-data-table` with `sticky-header` is the only user that sets the block-axis option. While it is on and the box
  overflows in the block axis, the module sets `data-axis="both"` on the box, handles ArrowUp and ArrowDown, leaves
  PageUp, PageDown, Home, End, Space and Shift+Space to the browser, keeps a focused element clear of the pinned box,
  and fades the block end while content is below (`data-block-fade="end"`, drawn by `.region-edge.block-end` as a line
  in forced colours). The host renders that third edge after the two others. `ocelle-scroller`,
  `ocelle-workflow-board` and `ocelle-workflow-lane` do not set it, and nothing changes for them.
- Outputs, read by the host's render: `overflowing`, `offStart`, `offEnd`, `fadeStart`, `fadeEnd`, `fadeAttribute`
  (`"start"`, `"end"`, `"both"` or undefined) and `name`; the module requests an update when one changes.
- Effects, on the scroll box and the module's own shadow nodes only, never on the host: the box's `tabindex`, `role`
  and `aria-label`, the arrow keys on the box, the focus clearance of slotted controls and the focus handover when
  overflow ends.
- Lifecycle: when the host connects, it adds its `keydown`, `focusin` and `focusout` listeners on the host and its
  `ResizeObserver`; after each update it follows the box, and on a new box, or none, it first lets go of the old one
  (unobserved, its `scroll` and `slotchange` listeners and its frame's `focusout` listener taken off, its `tabindex`,
  `role` and `aria-label` removed), so the new box takes them over; when the host disconnects, it disconnects the
  observer and takes its three listeners off the host, and the box keeps its attributes as last set; it emits no event.
- Structure. The host renders `.region-frame` holding `.region-box` (with `data-fade` bound through `ifDefined`), whose
  `.region-track` holds the content, then `.region-ring` and two `.region-edge` elements (`start`, `end`), all but the
  box `aria-hidden`, and adds `overflowRegionStyles` to its `static styles`. The host may put its own content model
  inside `.region-track`, and add rules for the track and its slotted children in its own styles.
- An element that uses the module does not set `tabindex`, `role` or `aria-label` on the box, handle the arrow keys on
  it, add a second fade or edge cue, scroll it smoothly, bind `data-fade` without `ifDefined`, or set the mask's size or
  a ring on `.region-frame` itself.

The module is proven on a test-only host, `ocelle-test-overflow-host` (`test/fixtures/overflow-host.ts`), which ships
in no package.

**Container tiers.** The container-tier convention: a tier is chosen from the element's own border-box inline size,
measured by a `ResizeObserver`, never from the viewport. `ocelle-list-detail` follows it, and so does any later
element with tiers. An element with no tiers of its own, such as `ocelle-personal-rail`, measures nothing: the page
sets its layout attribute (the rail's `orientation`) from the page's own tier, with an exclusive bound as below, and
the element does not care where the value comes from. The tier an element renders is internal, never an attribute
of its host.

- A threshold is a `*-below` attribute. After trimming ASCII whitespace it accepts exactly
  `^(?:0|[0-9]+(?:\.[0-9]+)?(?:px|rem|em))$`, units in any ASCII letter case: `rem` resolves at the root's computed
  font size and `em` at the host's, and every other value counts as absent.
- Without the attribute, the threshold is its token as computed on the element, parsed with the same grammar, so a
  host that sets the token on the element or an ancestor moves it; a token value that is not an accepted form gives
  the token's published value.
- Bounds are exclusive: the narrower tier applies only below the threshold, and at exactly the threshold the wider
  tier applies.
- A boolean attribute set by the host, such as `narrow`, forces the narrowest tier.
- No `container-type` is set on a host that may shrink to fit, such as a flex item, a dialog or a table cell: it would
  collapse to 0 px there.
- The element's intrinsic inline sizes do not depend on the tier it shows: its max-content size is that of its widest
  tier and its min-content size that of its narrowest, so a shrink-to-fit host cannot make the tier alternate. The
  element's own inline padding and borders are added to each and are no floor of either.
- The intrinsic sizes are measured in one pass, at most once per animation frame and never inside a
  `ResizeObserver` callback, after a slot change or a light-DOM node or text change in any pane, shown or hidden,
  after a call of `remeasure()`, and, synchronously, before a tier change the host sets through an attribute or a
  property. The figures go into the element's one per-instance sheet (Styles).
- Becoming rendered is a re-measure trigger too: an element first rendered or changed while it had no box, in a
  closed `<dialog>`, under a `display: none` ancestor or with `hidden`, measures its intrinsic sizes afresh in the next
  animation frame once it is rendered (the dialog opened, the ancestor or the host shown), never inside the
  `ResizeObserver` callback that sees it, and then has the size and the tier it has when rendered from the start; the
  host need not call `remeasure()`. A dialog is therefore a shrink-to-fit host whether it starts open or closed.
- While the element is not rendered, a pass or a call of `remeasure()` writes nothing: the figures, the measured size
  and the tier stay as they were, and no figure becomes `NaN` or the 0 px of the missing box.
- Changes with no light-DOM node or text change are not seen and wait for the next of these: an image or a font
  loading, content a slotted element renders in its own shadow root, and an attribute-only change such as a class
  swap; the host calls `remeasure()` after one.
- A change of the element's own inline padding or borders alone re-chooses the tier. Two cases are known limitations,
  and the host calls `remeasure()` after a change in either; it re-chooses the tier from a fresh measurement of the
  element's border box in the next animation frame:
  - a percentage inline padding that changes with the host's container while the element's content box keeps its
    size, such as a content-box host with a fixed or capped inline size and percentage gutters: the change may go
    unseen, unless, for example, the host's container is positioned and the host is not; otherwise the tier stays
    stale until `remeasure()` or the next change the element sees;
  - a host whose content box is narrower than its own inline padding and borders: a change of a px or em padding or of
    a border alone is seen there too, and only a percentage padding may go unseen, as above.
- One pass renders every pane in the measurement grid twice and restores it: about 10 ms (7 to 19 ms) with a 1000-row
  list. Attribute changes, such as a selection's `class` or `aria-selected`, run none; light-DOM swaps and text
  changes run at most one per frame.
- Content a consumer mutates inside its own `ResizeObserver` callback can still make the browser report
  "ResizeObserver loop completed with undelivered notifications." through layout alone, when the shown layout grows a
  shrink-to-fit host; the element does not cause it and cannot prevent it.
- Hosts set `narrow`, `detail-open` and the `*-below` thresholds from a task, not from a `ResizeObserver` callback.

## Licence

Apache-2.0, see `LICENSE`. Every icon is the project's own drawing, under Apache-2.0; no third-party icon set is used,
so `THIRD_PARTY_NOTICES` lists none. The mark is the project's own drawing of the Ocelle rosette, redrawn from the
geometry of Ocelle's app icon, under Apache-2.0. The browser build bundles Lit (BSD-3-Clause), listed in
`THIRD_PARTY_NOTICES`.

"Ocelle" and the rosette mark are trademarks of their owner. The Apache-2.0 licence grants no right to use them
(section 6 of the licence); they may be used only to refer to Ocelle. The package carries the same note in `NOTICE`,
beside `LICENSE` and `THIRD_PARTY_NOTICES`.
