# Quickstart: verify the community files and licence check

```bash
node .github/scripts/locked-fetch.mjs yaml ajv   # what CI does instead of an install, or pnpm install
pnpm hygiene && pnpm test:scripts                # the hygiene gate
```

- Phase 1: set `"license": "MIT"` in `packages/mission-shell/package.json` → `pnpm hygiene` prints
  `FINDING [licence-field] packages/mission-shell/package.json…`; undo.
- Phase 2: add an address at a non-reserved domain to `SECURITY.md` → `[email-address] SECURITY.md`; undo.
- Phase 3: `node --test scripts/hygiene/community-templates.test.mjs`.
- Gate proof for the two new hygiene plants: `docs/ci.md` ("Gate proof").
- After merge (operator): enable private vulnerability reporting; check the community profile page.
