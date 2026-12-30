# Mapping record: Spec Kitty library → Ocelle at `ca11119` (FR-021)

Seeded by the plan from the vendored manifest (`vendor/ocelle/elements/custom-elements.json`) and mission-ui's use of
each tag (research § R6). Implementation completes it: every difference found is added in the commit that handles it,
with its decision. Decisions: **mapped**, **re-dispatched**, **dropped** (with reason and visible effect),
**gap** (with issue).

Common to all entries:
- Tone values go through D5 (`attention` → `warning`, `recovery` → `info`).
- Every `::part()` override on a swapped element is **dropped** (SPEC-1-03, D8); the per-entry rows list them.

## Elements (12)

| Spec Kitty | Ocelle | Differences → decision |
|---|---|---|
| `sk-button` | `ocelle-button` | `variant` ghost → `quiet` (mapped); `size` sm → `compact` (mapped); `size="icon"` → `compact` + glyph in `icon` slot + `label` (mapped; adds accessible name); `aria-busy` → `busy` (mapped); event: native `click` still fires (no change); `::part(button)` overrides in projects header-parts, open-project-dialog, WP chain-parts and header-parts (dropped; padding and 44px target of E-34 (d) revert to Ocelle defaults). |
| `sk-notice` | `ocelle-notice` | `announce` off/assertive (string) → boolean, politeness by tone (mapped, D5); `message` attribute → default slot text (mapped); `role="note"` (to check: kept only if Ocelle does not set a role); `::part(body)` in pipeline-parts:223 (dropped unless layout-only). |
| `sk-section-header` | `ocelle-section-header` | slot `title` → `heading`; `action`, `metadata` → `actions`; eyebrow-only → `variant="eyebrow"` (mapped); parts `header`, `eyebrow`, `metadata`, `title`, `description` (dropped: Ocelle documents none). |
| `sk-action-row` | `ocelle-action-row` | event `sk-action-row-activate` → `ocelle-action-row-activate` `{rowId}` (listeners re-pointed; stops kept where they were, D6); `selectable` (dropped: button mode default); `?selected` → `current="page"`; `aria-busy` → `busy`; slots marker → `icon`, title → default, supporting → `description`, metadata → `trailing-text` or `tags`; `controls` slot has no counterpart → retry button moved beside the row (D7); parts `trigger` → `control`, `supporting` → `description`, `row`, `marker`, `metadata`, `controls`, `reference` (dropped; E-31 (a) hover paint dropped). |
| `sk-page-header` | `ocelle-page-header` | slot `title` → `heading`, `supporting` → `description`; parts `header`, `meta`, `text`, `eyebrow` (dropped; E-34 typography and band revert to Ocelle defaults). |
| `sk-card` | `ocelle-card` | `inset` kept; section header moves to `header` slot; `::part(card)` in WP panel/review parts and drift panel-parts (dropped; E-18). |
| `sk-context-sidebar` | `ocelle-context-sidebar` | slot `header` → `head`; `sidebar-section` → default; `::part(sidebar)` (dropped). |
| `sk-personal-rail` | `ocelle-personal-rail` | slot `primary` → default, `account` → `bottom`. |
| `sk-form-input` | `ocelle-form-input` | attributes and parts `label`, `control` match; live search keeps native `input` (composed), `ocelle-form-input-change` is commit-only (D7, pinned by test). |
| `sk-pill-tag` (+ class family, E-29) | `ocelle-pill-tag` | `status` via D5 (`recovery` → `info`, visible: review lanes lose their own colour; label unchanged); `::part(tag)` → no paint override (dropped; E-31 (b)-(d) nowrap, outline, mono); raw `button.sk-pill-tag` → `interactive` with `label` and `title` (E-29 retired). |
| `sk-status-indicator` | `ocelle-status-indicator` | `pulsing` → `pulse`; tone via D5; `label` added where the indicator is not decorative. |
| `sk-metric` | `ocelle-metric` | `label`, `display-value` match; `::part(metric)` (dropped); parts `value`, `label` kept. |

## Class families (9)

| Spec Kitty family | Ocelle | Differences → decision |
|---|---|---|
| `sk-facts` (`--two-col`, `__term`, `__value`) | `ocelle-facts` / `ocelle-fact` | `--two-col` → `layout="columns"`; term → `label` attribute; value → default slot; long values `wrap="anywhere"`. |
| `sk-empty-state` (`__heading`, `__body`) | `ocelle-empty-state` | heading → `heading` slot (own heading level kept); body → default; #11 roles "not this mission" (inline empty state, dashed card paint): decision per role recorded in phase 2. |
| `sk-progress` (`--compact`, `--indeterminate`, `--narrow`, `__bar`, `__label`, `__meta`) | `ocelle-progress` | `--compact` → `size="compact"`; indeterminate → no `value`; `--narrow` no counterpart (dropped, visible: full-width bar); label/meta → `label`, `value-text`; `progress-sheet.ts` deleted. |
| `sk-data-table` (`__scroller`) | `ocelle-data-table` | native `<table>` child kept; scroller → element's own overflow (tab stop only while overflowing). |
| `sk-event-timeline` (`--compact`, `__item`, …) | `ocelle-event-timeline` / `ocelle-timeline-event` | `--compact` no counterpart (dropped); metadata slot role (#11 "not this mission"): decision recorded in phase 2. |
| `sk-breadcrumbs` (`__list`, `__item`, `__link`) | `ocelle-breadcrumbs` | trail through `items` property (`{label, href?}[]`); last item is current page. |
| `sk-segmented-choice` (`__item`, E-01) | `ocelle-segmented-choice` / `ocelle-segment` | `joined` replaces hand-computed row rounding; `ocelle-segmented-choice-change` → re-dispatched as `sk-filter-change`; keyboard: one tab stop, arrows, Home/End (pinned by existing tests). |
| `sk-workflow-board` (`__scroller`) | `ocelle-workflow-board` | replaces hand-made `role=region`; region and tab stop only while overflowing (keyboard tests decide; difference recorded). |
| `sk-workflow-lane` (`__header`, `__title`, `__count`, `__list`) | `ocelle-workflow-lane` | `label`, `count`, `count-label`; group named by label and count. |

## Exceptions

Completed in phase 4 from research § R7 after re-reading `eslint.config.mjs` and `stylelint.config.mjs`.
