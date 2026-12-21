# Quickstart: verify the mission-shell follow-ups

Prerequisites: Node and pnpm as pinned (`.nvmrc`, `packageManager`), `pnpm install --frozen-lockfile`.

```bash
# The CI mission-shell gate, exactly
pnpm --filter @moes-media/mission-shell typecheck && pnpm --filter @moes-media/mission-shell test:logic
pnpm lint            # eslint
pnpm lint:styles     # stylelint
```

Per phase:

1. **Typed surface**: rename `query` in `SkSearchDetail` locally → `typecheck` fails in
   `src/controller/shell-controller.ts` (the typed read of the field, research R1) as well as in
   `intent-types.test.ts` and `binding.test.ts`; undo. Repeat with `filter` in `SkFilterChangeDetail` (a second
   detail type); undo. A failure in the test files alone does not count. The exact-keys
   and mutual-equality checks in `entry.test.ts` are regression guards (green before the change); that `ShellOptions`
   is declared, not derived by `Omit`, is checked by review of `src/ui/options.ts`.
2. **Snapshot rules**: `test:logic` runs `chrome.test.ts` (8 rows, degraded rows on a project-layout and a
   mission-layout destination) and `banner-latch.test.ts` (whole `connection.copy` compared). Delete the rule from the
   `case 'project'` branch of `chromeOf` only → fails; restore; delete it from the `case 'mission'` branch only →
   fails. Compute the banner body from `dataLoaded(input)` every time → the navigation case fails; keep the episode
   open in `detach()` → the `setClient` case fails; keep it open when the condition leaves the degraded set → the
   recovery case fails. The `setClient` and recovery cases are green before the change (regression guards); these
   mutations are their proof.
3. **routeChanged**: `test:logic` runs `route-changed.test.ts`; flip any call site's `replace` (including the
   `navigate` re-selection, which passes `true`) → fails.
4. **Tests, plant, docs**: apply each mutation in research R6–R8 and see its test fail (recorded in
   `reviews/phase-4/tdd-exempt.md`; the two epoch guards at `shell-controller.ts:363` and `:378` are mutated and
   recorded one at a time); run the gate proof for stylelint (`docs/ci.md`, "Gate proof") and see both
   `PlantStylelint.svelte.plant` entries matched: the existing one by `property-allowed-list`, the new one by
   `#ff0000 is a literal`. Before each docs commit run `node scripts/check-hygiene.mjs`.
