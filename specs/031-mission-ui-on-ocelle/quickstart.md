# Quickstart: checking mission 031

All commands from the repository root after `pnpm install --frozen-lockfile`.

## 1. No `@spec-kitty` import remains (US1, SC-001)

```sh
grep -rnE "(from|import)\s*\(?\s*['\"]@spec-kitty/" packages/mission-ui/src packages/mission-ui/test \
  packages/mission-shell/src apps/storybook/.storybook
```

Expected: no output. `grep -rn spec-kitty pnpm-lock.yaml` and a search for any `@spec-kitty` alias or package also
give nothing (FR-004).

## 2. Tests

- mission-ui: `pnpm --filter @moes-media/mission-ui test` (both projects). With F1 (a) the flow runs this through the
  `mission-ui` story suite; the browser comes from the shared cache.
- mission-shell: its `unit` and `logic` projects and svelte-check.
- Expected: every test passes except the tests listed in `token-gaps.md` § Listed tests, each with every field filled
  (data-model.md).

## 3. Registration (US4, SC-005)

`test/ocelle-registration.test.ts` in both packages passes; the state tests call the runtime guard.

## 4. Public surface (US3, SC-004)

`pnpm --filter @moes-media/mission-ui manifest:generate`, then the surface test compares the manifest with
`test/fixtures/public-surface.base.json`: no removal or rename.

## 5. Bundle (FR-005, D10)

```sh
pnpm --filter @moes-media/storybook-app build
pnpm --filter @moes-media/mission-ui typecheck
```

Expected: both exit 0; results recorded on the phase 4 head.

## 6. Records

`contracts/ocelle-mapping.md` has 12 element and 9 family entries, every difference decided; `token-gaps.md` lists the
55 names; exceptions in `eslint.config.mjs` and `stylelint.config.mjs` match research § R7's outcome; eslint,
stylelint and hygiene pass.
