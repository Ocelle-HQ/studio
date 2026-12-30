# Quickstart: checking mission 031

All commands from the repository root after `pnpm install --frozen-lockfile`.

## 1. No `@spec-kitty` import remains (US1, SC-001)

```sh
grep -rnE "(from|import)\s*\(?\s*['\"]@spec-kitty/" packages/mission-ui/src packages/mission-ui/test \
  packages/mission-shell/src apps/storybook/.storybook
```

Expected: no output. `grep -rn spec-kitty pnpm-lock.yaml` and a search for any `@spec-kitty` alias or package also
give nothing (FR-004). The retired-selector guards (§ 3) cover library tags and classes left in source and tests.

## 2. Tests

- mission-ui: `pnpm --filter @moes-media/mission-ui test` (both projects). With F1 (a) the flow runs this through the
  `mission-ui` story suite (plan § Phases step 0); the browser comes from the shared cache named by
  `STORY_BROWSER_CACHE` (default `PLAYWRIGHT_BROWSERS_PATH`).
- mission-shell: its `unit` and `logic` projects and svelte-check.
- Expected: every test passes except the tests listed in `token-gaps.md` § Listed tests, each with every field filled
  (data-model.md). No keyboard or accessibility test is listed, and `token-gaps.md` § Blocking is empty.

## 3. Registration and retired selectors (US2, US4, SC-005)

`test/ocelle-registration.test.ts` and `test/retired-selectors.test.ts` in mission-ui, and
`test/logic/ocelle-registration.test.ts` and `test/logic/retired-selectors.test.ts` in mission-shell, pass and reject
their planted defects. The retired names appear only in each package's `test/support/retired-names.ts` and the
planted fixtures the guard excludes by name (`contracts/registration.md` § Guards):

```sh
grep -rlE "sk-(button|notice)\b" packages/mission-ui/test packages/mission-shell/test
```

lists only the two `retired-names.ts` modules and the planted fixtures (a spot check for two of the 12 tags). The
state tests call the runtime helper with non-empty expected tag sets, and at the phase-2 head every helper call and
both guards check all retired names (`retiredThrough('G7')`; the helper allows `sk-breadcrumbs*` only on the two kept
trails, #201);
`packages/mission-shell/test/shell/standalone-registration.test.ts` passes with `sk-mission-shell` undefined.

The import boundaries (plan D2, ARCH-002):

```sh
node --test scripts/import-boundaries.test.mjs
pnpm lint
```

Expected: both pass. The test lints planted imports with the repository config: `import '@ocelle/elements';` and
`import '@ocelle/elements/browser.js';` are refused in an element file, a shell `ui` file, a shell `core/` file and a
plain `src` file; an element importing `story-support` and a shell file importing the fixture adapter are still
refused, so the new rule dropped no existing boundary; a per-element entry is allowed in an element file and a shell
`ui` file, and (from phase 3) refused in the shell's `core/`, `controller/` and `intents/`.

## 4. Public surface (US3, SC-004)

```sh
pnpm manifest:generate
pnpm manifest:check
```

The root command regenerates the mission-ui manifest and `packages/mission-shell/src/generated/elements.d.ts`;
`manifest:check` passes at every phase head. The surface test compares the manifest with
`test/fixtures/public-surface.base.json`, extracted from the manifest at the mission's base commit
(`reviews/phase-1/base.sha`): no member removed, renamed, added or changed in type or recorded payload type. The only
allowed difference is `sk-filter-toggle-group`'s `value` description (FR-015, mapping record).

## 5. Bundle and dormant gates (FR-005, D10)

```sh
pnpm build-storybook
pnpm typecheck
pnpm test
node --test scripts/stylelint-exceptions.test.mjs
```

Expected: each exits 0 apart from the listed tests; results recorded on the phase 4 head. In Storybook, the toolbar's
theme switch shows each story in light and dark on a canvas painted from Ocelle tokens.

## 6. Records and exceptions

`contracts/ocelle-mapping.md` has 12 element and 9 family entries, every difference decided, the events table, the
listed changes of plan D13 and nothing else, the rewrite table, the icon-only inventory, and the gaps #201 and #202;
`token-gaps.md` lists the 55 names; exceptions in `eslint.config.mjs` and `stylelint.config.mjs` match research § R7's
outcome, and no remaining entry names a swapped tag or family class unless it states why and names a selector that
still exists in its file; eslint, stylelint, `pnpm lint:no-io && pnpm test:no-io` and hygiene pass.

```sh
grep -rnE "outline:[^;]*var\(" packages/mission-ui/src packages/mission-shell/src
```

Expected: no output. An `outline` shorthand with an unresolved custom property is invalid as a whole, so its style is
lost; focus rules use longhands with a literal `outline-style` (plan D9).

Boundaries (FR-024, SC-007), with `<base>` the SHA in `specs/031-mission-ui-on-ocelle/reviews/phase-1/base.sha`:

```sh
git diff --name-only <base>..HEAD -- .github/workflows/ci.yml gates/dormant.json contracts/ crates/ \
  vendor/ocelle/ scripts/hygiene/ .github/scripts/locked-fetch.mjs
git diff -U0 <base>..HEAD -- packages apps | grep -E '^\+.*--sk-[a-z0-9-]+\s*:'
git diff --name-only --diff-filter=AR <base>..HEAD -- packages/mission-ui/src packages/mission-shell/src
```

Expected: the first two give no output (no change to the FR-024 paths, `contracts/` being the repository root's; no
`--sk-*` property defined or re-defined); the third lists only `packages/mission-ui/src/logic/ocelle-tone.ts` and the
shell's tone mapping module, if new (no new local stand-in). The #202 static-row markup and the moved projects retry
cell live in the elements' existing source files (plan D7, tasks T039), so they add nothing to this list.
