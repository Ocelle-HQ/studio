# Quickstart: verify the mission-shell follow-ups

Prerequisites: Node and pnpm as pinned (`.nvmrc`, `packageManager`), `pnpm install --frozen-lockfile`.

```bash
# The CI mission-shell gate, exactly
pnpm --filter @moes-media/mission-shell typecheck && pnpm --filter @moes-media/mission-shell test:logic
pnpm lint            # eslint
pnpm lint:styles     # stylelint
```

Per phase:

1. **Typed surface**: rename `query` in `SkSearchDetail` locally → `typecheck` fails in `intent-types.test.ts` and in
   `binding.test.ts`; undo.
2. **Snapshot rules**: `test:logic` runs `chrome.test.ts` (8 rows) and `banner-latch.test.ts`. Delete the rule from
   `chromeOf` → fails.
3. **routeChanged**: `test:logic` runs `route-changed.test.ts`; flip any call site's `replace` → fails.
4. **Tests, plant, docs**: apply each mutation in research R6–R8 and see its test fail (recorded in
   `reviews/phase-4/tdd-exempt.md`); run the gate proof for stylelint (`docs/ci.md`, "Gate proof") and see the
   plant matched by `#ff0000 is a literal`.
