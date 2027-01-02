# The final checks (T070)

Run on 2027-01-02 in a fresh clone of `63dca02c02d83e2d8f98a3c684ce0b4680200973`, the last commit that is not only evidence. 4 cores,
Node 22.24.0 (CI has 22.22.2), a local Chromium (CI installs the revision that Playwright 1.62.1 pins).

| Check | Result | Time |
|---|---|---|
| `tdd-check.sh 6`, in the repository | passed (`tdd-check.json`) | |
| studio-rules `check`: types, 830 logic, 12 layout, 851 other browser tests | passed, 0 skipped | 123 s |
| `lint` | passed | 23 s |
| `lint:styles` | passed | 7 s |
| `lint:no-io`, `lint:data-driven`, `manifest:check` | passed | 3 s each |
| `hygiene` | passed | 18 s |
| `test:terminology` | passed | 1 s |
| `test:no-io` | passed | 13 s |
| `test:data-driven` | passed | 6 s |
| `test:scripts`, 1658 tests | passed, 0 skipped | 123 s |
| `contract:check` | passed | 3 s |
| `test:contract`, 315 tests | passed, 0 skipped | 153 s |
| `vendor:check` | passed | 13 s |
| mission-shell `typecheck` and `test:logic` | passed | 5 s and 3 s |
| `supply-chain/check.mjs --online` | passed | under 1 s |
| Proof legs `studio-rules`, `manifest`, `stylelint` | passed | 154 s, 28 s, 112 s |
| `gate-proof.mjs coverage` | passed | under 1 s |
| Gate `rust` | not run: no crate and no Cargo file changed | |
| Proof legs `hygiene`, `rust`, `contract`, `mission-shell`, `eslint`, `no-io`, `data-driven`, `vendor`, `supply-chain` | not run: their plants and commands did not change | |
| `test:story-flow` | not run: no gate; the two suites of worktrees | |
| `typecheck`, `storybook-build`, `unit-tests`, `visual` | not run: dormant. They count as nothing | |
| Comparison of pixels, other browser engines, a screen reader | not run | |
| CI: the installation of the browser, all times, the goals of 6 minutes for the leg and 8 minutes for `all` | not measured: no CI run yet | |

Main is merged after this phase, in the landing pass. The checks are repeated there.

## What must not have changed (SC-009, FR-033)

The command of quickstart.md, at `63dca02c02d83e2d8f98a3c684ce0b4680200973` against `origin/main` at
`191b6a2610657dbdb1d24c3ff4567c9b8d81a4c5`, prints nothing (exit 0). `gates/dormant.json` is unchanged.

## The four exceptions, for the text of the pull request

| Exception | Scope | Reason | End |
|---|---|---|---|
| Style exception E-47 (V) | Two properties with exact values, only in `exact-text.ts` | Spaces, line breaks and long words of a rule must be visible | The library has a style for literal text |
| No pixel baselines (IV) | The stories of `packages/studio-rules` | They cannot be made here in the pinned image | The gate `visual` returns; that pull request adds these stories |
| Two packages in the story flow (VIII) | Only the suite `studio-rules`, for two importers | Without it no failing browser test is usable as red | Playwright and Vite no longer try these packages |
| Unchecked bytes of the CI browser (supply chain) | The gate `studio-rules` and its proof leg | Playwright pins only the revision; the operator accepted the risk on 2026-12-30 | Playwright offers a checksum, or another way is chosen |
