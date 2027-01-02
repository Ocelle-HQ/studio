---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: approved
base: 968c5ca18a36e7debc5f27280c7dbb9427cc1749
head: 1391cb185ef5bf50a7d833b0bb7f26863c4d3447
tdd_check: pass
lenses: [contract, ci-perf, docs-hygiene, lit, svelte]
---

# Phase 1 review, round 2

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | other | ci-perf | scripts/spec-kit-contract/generate.mjs:39 | The orchestrator relayed SonarCloud `javascript:S2871` at `generate.mjs:39`. At HEAD, line 39 is the first line of the `byCodeUnit` doc comment. Every `.sort` in the file now has a comparator (lines 44, 51, 63, 216 and 220), and `generate.test.mjs` fails on any bare `.sort()`. The relayed finding points at the `sortedKeys` line from before `087cf98`, so it is stale. I could not see a SonarCloud analysis of HEAD. SonarCloud is not in the constitution's active gate set. | None. The next SonarCloud analysis of the PR should close the issue. If it does not, treat it as a false positive, as round 1 R1-03 did. |
| R2-02 | note | other | ci-perf | packages/mission-ui/src/contract/spec-kit.types.generated.ts | R1-04 still applies. The 5.8% new duplicated lines are all openapi-typescript output, which the gate regenerates and byte-compares. This round does not change that file. Excluding `**/*.generated.ts` from copy-paste detection (`.sonarcloud.properties:7` already excludes one path) would change a quality setting. Under constitution IX the operator decides that, and the decision is still pending. | No code change. The operator decides on the exclusion. |
| R2-03 | note | other | ci-perf | reviews/phase-1/measurements.md ("T016: the branch figures") | The T016 CI figures, and the one relayed green CI run (53061263108), are from `12a4ccd`. Since then the code changed in `087cf98`: a comparator on four sorts and one extra `enum` check. No CI run for the current candidate has been relayed. These changes cannot move the gate-step or proof-leg time by anything near the budgets (+20 s and +70 s). Locally, `pnpm contract:check && pnpm test:contract` took 156 s and the contract proof leg 331 s at HEAD. | None for the phase. The branch CI on the pushed head must be green before the operator merges. |

No blocking findings. Round 1 notes R1-05 to R1-09 were deferred in the fix note. They are still notes, and I do not repeat them here.

## Contract fidelity

- **R9 null rule (FR-005, R1-02).** `rust-safe.mjs:22` adds rule `null-enum`: an `enum` array that holds `null` is
  rejected, with its pointer. The header comment (lines 1-6) now lists it, which matches `contracts/spec-kit/README.md`
  ("no `null`"). I probed the rule outside the repository (scratch module, nothing committed):
  `{enum:['x',null]}` with no type, the same with `type:'string'`, `{enum:[null]}`, an enum under `$defs` and one
  under `prefixItems` are all rejected as `null-enum` at the correct pointer. `{type:'string', enum:['x','y']}` and
  `{type:'string', enum:['null']}` (the string `"null"`) pass, as they should. The bundle still passes
  (`rust-safe: 0 problem(s)`), so no contract schema was using the construct.
- **Generation order (R1-03).** `byCodeUnit` (`generate.mjs:43`) compares with `<` and `>` on strings, which means
  UTF-16 code units. That is the default `Array.prototype.sort` order for strings. `pnpm contract:generate` leaves
  `contracts`, `packages` and `scripts` unchanged, so every generated file is byte-identical. The numeric sort at
  line 216 already had a comparator.
- **T016 (R1-01).** `measurements.md` records run 53061263108 at `12a4ccd`: contract step 177 s (+4 s, budget +20 s)
  and proof leg 401 s (-49 s, budget +70 s). It says no budget is exceeded. T016 is ticked (`tasks.md:256`). Every
  task under `## Phase 1:` is now ticked. The first unticked task is T017, in Phase 2.
- **Scope of the round.** Outside the review directory, `git diff 0027485..HEAD` changes only
  `scripts/spec-kit-contract/{generate,rust-safe}.mjs`, their two test files and the T016 tick in `tasks.md`.
  Nothing outside phase 1 changed. The generated files, the contract sources and the plants did not change, so the
  round-1 findings on those still hold.
- **Lit and Svelte lenses.** Nothing under `packages/` changed this round. svelte-check is clean at HEAD.
- **Architect Andy.** `tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}`. No receipt
  is bound.

## Test quality

- **Red for the fixes.** `3c85795` changes only tests (`generate.test.mjs` is new, and `rust-safe.test.mjs` gains
  two cases). `red-commits` has the `fix-1` entry with exit 1. In `red-fix-1.log`, and again in my rerun's
  `check-red-fix-1.log`, the four new cases fail on assertions, not on setup: `generate.mjs exports byCodeUnit`
  (`'undefined'` vs `'function'`), the bare-sort list naming `generate.mjs:39` and the others, and
  `null-enum must be rejected` twice. No load error.
- **No weakening.** `git diff 3c85795..HEAD -- 'scripts/**/*.test.mjs'` is empty. `git diff 742c3cf..HEAD` over the
  same files shows only the additions above.
- **Assertions.** The enum cases check the named rule at the exact pointer, with and without `type`, inside an array
  item and inside a union branch. The comparator test checks the order against the default sort on a set that
  includes case, accents, an astral character, `\uFFFF` and numeric strings, plus one fixed expected order, so it is
  not only an equivalence check. The source scan can fail, and it did fail at red. There is no `skip`, `only`,
  `todo` or conditional assertion.

## Checks run

All checks below ran on candidate `1391cb185ef5bf50a7d833b0bb7f26863c4d3447` in this environment (the same 4 vCPU
Linux container as round 1), unless a line says otherwise.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun, because the committed `tdd-check.json` named head `008cd04`) | `pass`, head `1391cb1`, `problems: []`. Red `phase` and `fix-1` exit 1, final tests on base counted red (missing modules), on scaffold exit 1, HEAD exit 0. Logs and json are committed with this round. |
| `node scripts/spec-kit-contract/check.mjs` | exit 0, `spec-kit-contract: validated 54 documents` |
| `node scripts/spec-kit-contract/rust-safe.mjs` | exit 0, `rust-safe: 0 problem(s)` |
| `node --test scripts/spec-kit-contract/*.test.mjs` | 84 pass, 0 fail, 0 skipped |
| `pnpm contract:generate`, then `git status --porcelain -- contracts packages scripts` | exit 0, clean |
| `pnpm contract:check` | exit 0 |
| `pnpm test:contract` | exit 0, 399 pass, 0 fail (156 s together with `contract:check`) |
| `pnpm contract:drift` | in sync (204 files), 0 lines naming `contracts/spec-kit/` |
| `npm run -s hygiene` | sync-check in sync, `hygiene: 0 finding(s)` |
| `pnpm test:scripts` | exit 0, 1624 pass, 0 fail |
| `pnpm test:terminology` | `terminology: 304 file(s) scanned, 0 finding(s)`, 15 pass |
| `pnpm lint`, `pnpm lint:no-io`, `pnpm lint:data-driven` | exit 0 each |
| `pnpm --filter ./packages/mission-shell typecheck` (svelte-check) | 0 errors, 0 warnings |
| `node scripts/gate-proof.mjs local --only contract --ref 1391cb1` | `contract ok (planted exit 1, 331344 ms)`, exit 0 |
| CI on `1391cb1` (or on any commit after `12a4ccd`) | not run / not observed: no run relayed. The relayed run 53061263108 at `12a4ccd` (all 24 jobs green, relayed by the orchestrator, not observed by me) is older than the code fix `087cf98` and does not count for this candidate. See R2-03. |
| SonarCloud PR gate on #126 (relayed by the orchestrator, not observed by me) | S2871 at `generate.mjs:39` and 5.8% duplication. Judged in R2-01 and R2-02. It is not in the constitution's active gate set. |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` | not run: phase 1 changes no file under `crates/` |

My probes of `rustSafeProblems` ran from the scratch directory against the repository module. Nothing from them is
committed.

## Earlier findings

- **R1-01 (blocking): resolved.** `measurements.md` § "T016: the branch figures" records run 53061263108 at
  `12a4ccd`, both times, their growth against the budgets, and says that no budget is exceeded. The closing note
  replaces "Still open (T016)". T016 is ticked in `tasks.md`. This is a docs change, so it needs no red test.
- **R1-02 (blocking): resolved.** `rust-safe.mjs:22` rejects `null` in `enum` as `null-enum`, with the pointer,
  with or without `type`. The red test came first: `3c85795` (`fix-1` in `red-commits`) failed on assertions in
  `red-fix-1.log`, and it passes at HEAD. My boundary probes are above.
- R1-03 (note) was done on request (see Contract fidelity). R1-04 is carried as R2-02. R1-05 to R1-09 are deferred
  notes, as the fix note says.
