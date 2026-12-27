# Quickstart: validate the pnpmfile age-override refusals

Prerequisites: repository root, `pnpm install --frozen-lockfile` done (the hygiene tests need `yaml`).

1. Unit and fixture tests (red first, then green):
   `node --test scripts/supply-chain/workspace.test.mjs scripts/hygiene/security-age-exception.test.mjs`
   Expect every hook-route case (SC-001: 12 of 12 routes), the `--ignore-pnpmfile` and comment cases, and the nested
   workspace cases to pass.
2. Today's tree: `pnpm hygiene` → exit 0, no `security-age-exception` finding (FR-011, SC-003).
3. L1-01 reproduction (SC-002), in a scratch clone only: add a root `.pnpmfile.cjs` with
   `module.exports = { hooks: { updateConfig: (c) => ({ ...c, minimumReleaseAge: 0 }) } }`, run
   `node scripts/check-hygiene.mjs` (not through pnpm, so the hook is not loaded) → exit 1 with
   `[security-age-exception] .pnpmfile.cjs: age override: a pnpmfile hook`. Delete the file.
4. Proof leg for the hygiene gate (as CI runs it; see `docs/ci.md` § proof leg and `scripts/gate-proof`): the clean
   tree passes and each of P1–P4 fails with its pattern from `contracts/hygiene-findings.md`. Wall time stays within
   the 10-minute leg timeout (expected ≈ +20 s).
5. Docs: `specs/003-security-age-exceptions/spec.md` FR-017 carries the dated amendment note pointing here, and
   `docs/ci.md`'s "age override" paragraph lists the hook routes and says no allowance exists (FR-010).
