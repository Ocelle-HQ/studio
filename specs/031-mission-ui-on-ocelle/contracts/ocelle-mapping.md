# Mapping record: Spec Kitty library → Ocelle at `ca11119` (FR-021)

Seeded by the plan from the vendored manifest (`vendor/ocelle/elements/custom-elements.json`) and mission-ui's use of
each tag (research § R6), corrected at plan squad round 1. Implementation completes it: every difference found is
added in the commit that handles it, with its decision. Decisions: **mapped**, **re-dispatched**, **stopped**,
**kept** (non-paint part rule), **dropped** (with reason and visible effect), **gap** (with issue, operator-approved
exception and sunset). Schemas: `data-model.md`.

Common to all entries:
- Tone values go through D5 (`attention` → `warning`, `recovery` → `info`).
- Every `::part()` override on a swapped element is **dropped** (SPEC-1-03, D8) unless its row gives a keep decision.
- Every `ocelle-*` event follows § Events.

## Elements (12)

| Spec Kitty | Ocelle | Differences → decision |
|---|---|---|
| `sk-button` | `ocelle-button` | `variant` ghost → `quiet` (mapped); `size` sm → `compact` (mapped); `size="icon"` → `compact` + glyph in `icon` slot + `label` (mapped; accessible name, § Icon-only inventory); `aria-busy` → `busy` (mapped); event: native `click` still fires (no change), `ocelle-button-activate` (stopped, § Events); `::part(button)` overrides in projects header-parts, open-project-dialog, WP chain-parts (E-21) and header-parts (dropped; padding and 44px target of E-34 (d) revert to Ocelle defaults). |
| `sk-notice` | `ocelle-notice` | `announce` off/polite/assertive (string) → host role: polite → `role="status"`, assertive → `role="alert"`, off → no live role (mapped, D5; politeness unchanged, Ocelle `politeness()` lets a host role override tone); `message` attribute → default slot text (mapped); `role="note"` on a notice that does not announce: kept; `::part(body)` in pipeline-parts:223 (dropped unless layout-only). `ConnectionBanner`'s table line stays byte-identical (visual plant P-6); `kitty-specs/mission-shell-01M50D2J/contracts/connection-presentation.md:8` still names `sk-notice` from `@spec-kitty/elements`: a stale description in a prior feature's record, not edited by this mission (outside its paths); its table values hold. |
| `sk-section-header` | `ocelle-section-header` | slot `title` → `heading`; `action`, `metadata` → `actions`; eyebrow-only → `variant="eyebrow"` (mapped); parts `header`, `eyebrow`, `metadata`, `title`, `description` (dropped: Ocelle documents none; E-37 panel-parts eyebrow paint dropped). |
| `sk-action-row` | `ocelle-action-row` | event `sk-action-row-activate` → `ocelle-action-row-activate` `{rowId}` (listeners re-pointed; stopped, § Events); `selectable` (dropped: button mode default); `?selected` → `current="page"`; `aria-busy` → `busy`; slots per use in § Action-row slots (`icon` is aria-hidden and decorative: glyphs only; `trailing-text` renders only for `layout="record"` links: not used); `controls` slot has no counterpart → retry button moved beside the row (D7); static rows → **gap #202** (§ Gaps); parts `trigger` → `control`, `supporting` → `description`, `row`, `marker`, `metadata`, `controls`, `reference` (dropped; E-31 (a) hover paint dropped). |
| `sk-page-header` | `ocelle-page-header` | slot `title` → `heading`, `supporting` → `description`; parts `header`, `meta`, `text`, `eyebrow` (dropped; E-34 typography and band revert to Ocelle defaults). |
| `sk-card` | `ocelle-card` | `inset` kept; section header moves to `header` slot; `::part(card)` in WP panel/review parts and drift panel-parts (dropped; E-18 and its Drift extension). Ocelle paints the card from `--ocelle-color-sheet` and sets no `color`: Studio text in it is checked by the D9 contrast test. |
| `sk-context-sidebar` | `ocelle-context-sidebar` | slot `header` → `head`; `sidebar-section` → default; `::part(sidebar)` (dropped). Role: the host is a `navigation` landmark (Spec Kitty: complementary). Decision (fork PLAN-A11Y-1-005 a): the host's landmark replaces the inner 'Section navigation' nav (no nested navigation); `label="Section navigation"`; effect: the expanded shell has no complementary landmark, the navigation landmarks keep their names (listed change, § Listed changes). |
| `sk-personal-rail` | `ocelle-personal-rail` | slot `primary` → default, `account` → `bottom`. |
| `sk-form-input` | `ocelle-form-input` | attributes and parts `label`, `control` match; live search keeps native `input` (composed), `ocelle-form-input-change` is commit-only (D7, pinned by test; stopped, § Events). Part rules: `sk-missions-screen.ts:93-95` `::part(label)` visually hidden → **kept** as `ocelle-form-input::part(label)` (non-paint, FR-012; G1 test: the label names the field and takes no layout space); `sk-open-project-dialog.ts:121` `::part(label)` weight and margin, `:162` `::part(control)` mono font, size and min-height → dropped (visible: Ocelle's label weight and field size). |
| `sk-pill-tag` (+ class family, E-29) | `ocelle-pill-tag` | `status` via D5 (`recovery` → `info`, visible: review lanes lose their own colour; label unchanged); `::part(tag)` → no paint override (dropped; E-21 shared-parts ellipsis, E-31 (b)-(d) nowrap, outline, mono, E-37 authority pill, E-40 page badge, Ops G-7); raw `button.sk-pill-tag` → `<ocelle-pill-tag interactive ?disabled=…>${text}</ocelle-pill-tag>`, text slotted, no `label` and no `title` (Ocelle's tooltip shows the full text when truncated) (E-29 retired); inert state: a disabled pill wraps onto further lines instead of ellipsizing (difference recorded; D9 long-text fixture covers the inert state); `ocelle-pill-tag-activate` re-dispatched where Studio listened, then stopped (§ Events). |
| `sk-status-indicator` | `ocelle-status-indicator` | `pulsing` → `pulse`; tone via D5; Ocelle's indicator has **no slot** (a dot named by `label` alone): the glyph, phase label and status text (`sk-phase-bar.ts:84-88`) and "Loading mission" (`sk-mission-sample.ts:85`) move beside the dot in Studio markup; the dot is decorative or named by `label` where it is not (mapped; test by accessible name and non-zero box, not `textContent`). |
| `sk-metric` | `ocelle-metric` | `label`, `display-value` match; `::part(metric)` row layout (E-12 clause) → `layout="row"` (mapped); `::part(value)`, `::part(label)` paint in pipeline-parts:182-190 (dropped; visible: Ocelle's eyebrow label and value type). |

## Class families (9)

| Spec Kitty family | Ocelle | Differences → decision |
|---|---|---|
| `sk-facts` (`--two-col`, `__term`, `__value`) | `ocelle-facts` / `ocelle-fact` | `--two-col` → `layout="columns"`; term → `label` attribute; value → default slot; long values `wrap="anywhere"`. |
| `sk-empty-state` (`__heading`, `__body`) | `ocelle-empty-state` | heading → `heading` slot (own heading level kept); body → default; #11 roles "not this mission" (inline empty state, dashed card paint of Ops G-4): decision per role recorded in phase 2. |
| `sk-progress` (`--compact`, `--indeterminate`, `--narrow`, `__bar`, `__label`, `__meta`) | `ocelle-progress` | `--compact` → `size="compact"`; indeterminate → no `value`; `--narrow` no counterpart (dropped, visible: full-width bar); label/meta → `label`, `value-text`; `progress-sheet.ts` deleted (G6). On the board card, the progress text stays in the row's accessible name (§ Action-row slots). |
| `sk-data-table` (`__scroller`) | `ocelle-data-table` | native `<table>` child kept; scroller → element's own overflow (tab stop only while overflowing). |
| `sk-event-timeline` (`--compact`, `__item`, …) | `ocelle-event-timeline` / `ocelle-timeline-event` | `--compact` no counterpart (dropped); metadata slot role (#11 "not this mission"): decision recorded in phase 2. |
| `sk-breadcrumbs` (`__list`, `__item`, `__link`) | none rendered: **gap #201** | `ocelle-breadcrumbs` renders an ancestor without `href` as inert text and one with `href` as a native link, with no event and no disabled state (`ocelle-breadcrumbs.js:89-97`). Both Studio trails raise intents: the WP Mission crumb is a button that goes inert (`header-parts.ts:66-77`), the pipeline Missions crumb is a link whose click is intercepted (`pipeline-parts.ts:256-263`). Decision (fork PLAN-A11Y-1-004 a): both trails keep their current markup and intercepts under an operator-approved exception (sunset #201, a design-library activatable and inert crumb); the WP crumb's `sk-button` becomes `ocelle-button` like every button; the trails lose the library sheet (`breadcrumbsSheet`, G7; visible: library crumb paint gone, project layout rules kept). Pinned unchanged: `sk-work-package-screen.a11y.test.ts:424`, `:507`, `sk-work-package-screen.events-4.test.ts:98`, `sk-pipeline-screen.test.ts:201`. |
| `sk-segmented-choice` (`__item`, E-01, E-14) | `ocelle-segmented-choice` / `ocelle-segment` | `joined` replaces hand-computed row rounding (E-14 retired); raw segmented buttons gone (E-01 retired); `ocelle-segmented-choice-change` → re-dispatched as `sk-filter-change`, then stopped; keyboard and ARIA (fork PLAN-A11Y-1-001 a): `toolbar` named by `label`, one roving tab stop (the pressed segment), arrows and Home/End move focus, Enter/Space/click press; exactly one segment pressed, so `value` with an id that matches no option keeps the press (FR-015 record: the manifest's `value` description changes from "leaves none pressed"). Listed changes in § Listed changes. |
| `sk-workflow-board` (`__scroller`) | `ocelle-workflow-board` | replaces hand-made `role=region`; region named from the board's `label` (the board heading's text; an id reference from Studio's shadow root cannot reach Ocelle's inner box), a tab stop only while overflowing (fork PLAN-A11Y-1-001 a; listed change). |
| `sk-workflow-lane` (`__header`, `__title`, `__count`, `__list`) | `ocelle-workflow-lane` | `label`, `count`, `count-label`; each lane is a group named by label and count, its visible header hidden from the tree, no heading (fork PLAN-A11Y-1-001 a; effect: lane headings leave heading navigation; listed change). |

## Action-row slots, per use (PLAN-LIT-1-002, PLAN-A11Y-1-002)

Rule: `icon` takes pure glyphs only; text never goes to `icon` or `trailing-text`. Text that an existing test asserts in
the row's accessible name goes to the default slot; other text goes to `description` or `tags` (the accessible
description). A red test per row kind (G5) asserts that the former marker, reference, supporting and metadata text is
rendered and present in the row's accessible name or description.

| Use | Old slot → new slot |
|---|---|
| Shell tree leaf, routable (`sk-shell-tree.ts:198-206`) | marker glyph → `icon`; title → default; `metadata` (meta) → `tags` |
| Shell tree folder (`:214-219`) and non-routable leaf | static row, **gap #202** (§ Gaps) |
| Nav item (`sk-shell-nav-item.ts:301`) | marker glyph → `icon`; title → default |
| Projects openable row (`row-parts.ts:141-178`) | `reference` (version) → `description`; `supporting` (location) → `description`; `metadata` side → `tags`; `controls` retry → sibling cell (D7) |
| Projects not-openable, loading, unavailable rows (`row-parts.ts:149`, `:166-169`) | static row, **gap #202** |
| Missions row (`mission-row-parts.ts:16-24`) | `reference` (slug) → `description`; `supporting` (summary) → `description`; `metadata` side → `tags` |
| Board card (`card-parts.ts:168-189`) | marker (WP id and state pill) → default, with the title; `reference` (subtask progress and its spoken text) → default (name keeps it: `sk-work-package-board.test.ts:315-318`); `tags` (dependencies) → `tags`; `metadata` (actor) → `tags` |
| WP files row (`files-parts.ts:67-69`) | static row, **gap #202** |

## Gaps (operator-approved exceptions)

| Gap | Role Ocelle lacks at `ca11119` | Studio rendering | Sunset | Tests kept |
|---|---|---|---|---|
| #201 | activatable or inert non-link breadcrumb | the two trails keep their markup (`sk-breadcrumbs*` classes in `sk-work-package-screen/header-parts.ts` and `sk-pipeline-screen/pipeline-parts.ts`), E-03 and E-17 breadcrumb parts re-worded | #201 | WP-49 (`a11y.test.ts:424`, `:507`), `events-4.test.ts:98`, `sk-pipeline-screen.test.ts:201` |
| #202 | static (non-activatable) action row | Studio's own non-interactive markup (elements with `data-*` attributes, layout-only CSS, no new control); the tree folder's `<summary>` stays its only control | #202 | `sk-projects-screen.a11y.test.ts:114-131`, `sk-projects-screen.edge.test.ts:191-199`, the shell-tree summary tests |

Both are excluded by name from the retired-selector guards (plan D2) only where listed here.

## Events (D6, PLAN-ARCHITECTURE-1-003)

| Event (bubbles, composed) | Dispatched by | Studio use | Decision |
|---|---|---|---|
| `ocelle-button-activate` | `ocelle-button` | none (Studio listens to native `click`) | stopped at the Studio element's shadow root; `sk-mission-shell` stops it at its boundary |
| `ocelle-action-row-activate` | `ocelle-action-row` | re-dispatched as the existing `sk-*` row events | stopped at the Studio element's shadow root and at `sk-mission-shell` (where `sk-action-row-activate` is stopped today) |
| `ocelle-segmented-choice-change` | `ocelle-segmented-choice` | re-dispatched as `sk-filter-change` | stopped at `sk-filter-toggle-group`'s shadow root |
| `ocelle-pill-tag-activate` | `ocelle-pill-tag` | re-dispatched where Studio listened (E-29 pill) | stopped at the Studio element's shadow root |
| `click` (pill, button) | native | listened to as today | allowed: native UI event, crosses as before |
| `ocelle-form-input-change` | `ocelle-form-input` | none (live search listens to native `input`) | stopped at the Studio element's shadow root |
| `input` | native, from the form input | listened to as today | allowed: native UI event, crosses as before |

The other in-scope elements dispatch no event at `ca11119`. The audits record every composed `CustomEvent` leaving a
Studio element host or the shell and assert each is a manifest event; their positive control stays.

## Listed changes (plan D13; FR-019, SC-006 as amended)

| Test | Old behaviour | New behaviour (observable) | Effect | New red test | Fork |
|---|---|---|---|---|---|
| `sk-filter-toggle-group.test.ts:176-188` | six options, each a tab stop in DOM order | one tab stop (the pressed segment); arrows and Home/End move focus (focused host `localName` and value) | keyboard users reach the group in one Tab and move within it by arrows | set by T045 (G7 red, T043) | PLAN-A11Y-1-001 a |
| `sk-filter-toggle-group.test.ts:53`, `:82`, `:150`, `:222` | `[role="group"]` with the aria-label in the shadow root | the host's role `toolbar` and its name, read through the accessibility tree | announced as a toolbar instead of a group | set by T045 (G7 red, T043) | PLAN-A11Y-1-001 a |
| `sk-filter-toggle-group.test.ts:73-78` | a value that matches no option presses nothing | the press is kept | the group always shows one pressed filter (FR-015 record) | set by T045 (G7 red, T043) | PLAN-A11Y-1-001 a |
| `sk-filter-toggle-group.test.ts:401-413` | the ring is on an `HTMLButtonElement`, outline colour equals `--sk-border-focus` | the focused `ocelle-segment` host shows a ring: `::after` outline style not `none`, non-zero width; no `--sk-*` value compared | ring drawn by Ocelle | set by T045 (G7 red, T043) | PLAN-A11Y-1-001 a |
| `sk-work-package-board.test.ts:98-117`, `:120-128` | each lane a section labelled by its `h3`; count hidden with a spoken sibling | each lane a group named by label and count; no heading | lane headings leave heading navigation; the group name carries the count | set by T045 (G7 red, T043) | PLAN-A11Y-1-001 a |
| `sk-work-package-board.test.ts:399-458` | `.sk-workflow-board__scroller` has `role="region"`, `tabindex="0"`, `aria-labelledby` the heading | `ocelle-workflow-board` is a region named from its `label` (the heading text), a tab stop only while overflowing, read through the accessibility tree | same name, Ocelle's region | set by T045 (G7 red, T043) | PLAN-A11Y-1-001 a |
| `sk-mission-shell.test.ts:266-275` | one complementary landmark at 1280 px; navs ['Global navigation', 'Section navigation'] | no complementary landmark; navs unchanged (the sidebar host is 'Section navigation') | landmark navigation loses the complementary stop | set by T036 (G4 red, T034) | PLAN-A11Y-1-005 a |

New red tests pin each new behaviour (G7; G4 for the landmark). No other keyboard or accessibility assertion changes.

## Rewrite table (PLAN-TESTABILITY-1-004)

Existing keyboard or accessibility assertions that read a Spec Kitty internal and keep their behaviour, observed
through Ocelle's documented surface. Phase 2 completes the table; each group adds its rows in its red commit.

| Test | Old observable | New observable |
|---|---|---|
| Tab-stop walks over swapped controls (projects, shell, WP screen) | the focused element's class or `HTMLButtonElement` | the focused host's `localName` and row id or label, resolved through shadow roots |
| Region and landmark checks on swapped elements | a role attribute on an inner element | the accessibility tree's role and name (`getByRole(role, { name })`) |
| Focus-ring checks on swapped controls | outline compared with a `--sk-*` value | ring present: outline or box-shadow style not `none`, non-zero width, not clipped |
| Announcement checks on notices | `announce` attribute value | host role `status`/`alert` (or none) per D5 |

## Icon-only and compact buttons (PLAN-A11Y-1-010)

| Use | Name |
|---|---|
| `sk-mission-shell/shell-parts.ts:74` hamburger | "Open navigation" |
| `sk-mission-shell/shell-overlays.ts:338` drawer close | "Close navigation" |
| `sk-open-project-dialog/sk-open-project-dialog.ts:359` dialog close | `CLOSE_LABEL` |
| `story-support/shell-frame.ts:78`, `sk-projects-screen.stories.ts:36`, `sk-projects-screen.tiers.stories.ts:19`, `sk-mission-shell.stories.ts:172` settings | "Settings" |
| `packages/mission-shell/src/ui/RefreshButton.svelte:13` (`size="sm"`) | its `label` |
| other `size="sm"` buttons | completed in G2 from the code |

The G2 red test enumerates every `ocelle-button` with an empty default slot across all view states and asserts a
non-empty accessible name.

## Hand-offs

- **#17**: `apps/storybook/tests/visual/stories.visual.spec.ts:93-96` asserts that an Inter face loaded before every
  screenshot; `@ocelle/tokens` at `ca11119` provides only Schibsted Grotesk, so the `visual` harness fails there for
  every story once preview loads Ocelle tokens. Handed to #17 with the baseline regeneration (fork PLAN-VISUAL-1-003 a).
- **#9**: the listed tests and blocking token gaps in `token-gaps.md`.
- **#201, #202**: the two gaps above.

## Exceptions

Completed in phase 4 from research § R7 after re-reading `eslint.config.mjs` and `stylelint.config.mjs`. Each kept
entry states why and names a selector that still exists in its file.
