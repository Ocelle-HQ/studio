---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: f014e6f3edb4c44a88daa0fafc4a35857afd70cb
head: 6cba6628fb6e2ccbcb85dfaf4cd4a29864f704f0
tdd_check: pass
lenses: [security]
architecture_receipt: architecture-1.json
architecture_digest: sha256:25ca6aba0e3c72cf5552894feb0057964cb234d1facb95898323d2998d6af830
---

# Phase 4 review, round 1

Scope: `git diff f014e6f3..6cba6628` (phase 4, #194 workspace-package deep imports on base; US7, FR-017, SC-006,
plan D8). Lenses from `review-plan.mjs phase 4`: `security` (class governance-security; `ci-perf` and `docs-hygiene`
dropped by their area paths; no stack lens). Architect Andy: `architecture-check.sh phase-status 4` exit 0, receipt
`architecture-1.json`, `blocking: 0`, `overruled: []`, `remediate: []`; Andy's two notes are copied below.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | red-first | security | tooling/speckit/test/story-test-exit.test.mjs:485; tooling/speckit/bin/story-test.sh:637, :782, :1294 | The runner's workspace-deep classification for vitest and svelte-check (`workspaceCandidates`, the bare `Cannot find package` / `Failed to resolve import` parse, TS2307 of a member's deep path giving `module-not-found` with candidates instead of `missing-package`) is a behaviour change that decides whether FR-017 sources 2 and 3 can ever count as red, i.e. it changes what may merge. Its only test was added in the green commit `07646200` together with the implementation (the commit message says so: "Added test (green commit, red against the previous runner)"); the red commit `7078245c` holds only `tdd-check.test.mjs`, `story-test-fixtures.test.mjs` and the fixtures, and `red-phase.log` does not run this test red. Constitution VIII requires the failing test committed on its own first; the review procedure requires each added test to have failed in the red step. `check-final-tests-on-base.log` (this round's rerun, and the earlier run) shows the test fails on base for the right reason (`missing-package` instead of `module-not-found` with the member's candidates), so the behaviour is evidenced, but the order is not, and no operator acceptance of this departure exists in writing. | Either (a) the operator accepts in writing this test-after departure for the story-test.sh vitest/svelte-check workspace-deep classification, citing the base-run failure as the red evidence; or (b) a fix round re-lands it red-first: a commit removing that classification, a red commit holding `story-test-exit.test.mjs`'s FR-017 case alone with `red.sh` recording exit 1 (`red-commits` entry `fix-1`), then the implementation again. Which option is the operator's decision. |
| R1-02 | note | boundary-io | security | tooling/speckit/bin/story-suites.mjs:432 | `insideWhy` checks only that every runner-supplied candidate lies inside the member directory; it does not derive the candidates from the specifier's subpath. My disposable probe: specifier `@fx/lib/src/a` with candidates `[packages/lib/src/b.ts]` (b added by the phase) is accepted. This is the same trust in the runner's candidates that spec 014's FR-018 `candidatesWhy` has (story-suites.mjs:524), and the runner computes them from the subpath (story-test.sh:637), so it is not weaker than the existing rule. | None required. If the judge is ever meant to stand without trusting the runner, recompute the TypeScript candidates of `<dir>/<subpath>` in `deepWhy`. |
| R1-03 | note | test-quality | security | tooling/speckit/bin/story-test.sh:486, :782 | Runner paths with no test of their own: the node branch `deepMissing` with a file that exits 0 (signal `other`), and the vite-output (`own`) branch of `vitestTool` for a workspace member's deep path, which the three browser tools use. Both fail closed (2) or mirror the tested logic path. | None required; add cases when the browser tools first rely on them. |
| ARCH-001 | note | scope | architecture | tooling/speckit/bin/missing-deps.mjs; .specify/extensions/story/scripts/tdd-check.sh; tooling/speckit/extensions/story/scripts/tdd-check.sh; tooling/speckit/test/story-test-exit.test.mjs | (Andy) Phase 4 modifies files the plan's phase-4 path list does not name. I checked each: `missing-deps.mjs` must stop skipping a member's deep path so the hook can record it, `tdd-check.sh` (both copies, identical, sync-check in sync) must pass `workspaceAt(HEAD)` to `moduleRed`; all stay in `tooling/speckit`, the reasons are in the green commit message. | (Andy) No architectural change; the landing docs should name these files with phase 4. |
| ARCH-002 | note | contract-fidelity | architecture | tooling/speckit/bin/missing-deps.mjs:18; tooling/speckit/bin/story-missing-hook.mjs:88; tooling/speckit/bin/story-test.sh:637 | (Andy) The runner classifies a member's deep-path miss by an installed-link heuristic in every run, not only final-tests-on-base, and `ERR_PACKAGE_PATH_NOT_EXPORTED` is not covered. Exits stay 2, so FR-017 scenario 4 holds for exits; the exports case fails closed. | (Andy) None now; record the heuristic and the exports limit in the story-test.sh header if a later phase relies on them. |

## Contract fidelity

- **FR-017 condition 1 (workspace member by HEAD, deep path, overlaid test file, own import).** `deepWhy`
  (story-suites.mjs:417) takes membership only from the `workspace` argument, which `tdd-check.sh` fills with
  `workspaceAt(headSha)` (git `ls-tree`/`cat-file` on the HEAD commit, never a worktree); `null` when unreadable
  refuses every bare specifier. Package-root imports, empty/`.`/`..` segments and path forms are refused. The
  importer/own-process checks are each tool's existing FR-018 check (Node: overlaid importer and `own_process`;
  vitest: importer equals the file after D7 normalisation; svelte-check: importer equals the file under `test/`).
  `node.gates` has `deep: false`, matching FR-017's source list. The stub `tdd-check` cases prove HEAD's
  `pnpm-workspace.yaml` decides, not base's, in both directions.
- **Condition 2 (target inside the package, absent at base, present at HEAD).** Node: `resolved` must start with
  `<dir>/`, then absent at base and present at HEAD. vitest/svelte-check: `insideWhy` plus `candidatesWhy`. See R1-02.
- **Condition 3 (package present at base).** `<dir>/package.json` at base, with `dir` from HEAD's members.
- **Condition 4.** The existing scaffold and per-suite combination (`judgeModuleFiles`, `countBase`) is unchanged and
  applies to deep errors the same way; a file mixing a relative and a deep miss records both reasons.
- **Scenario 4 (red, scaffold, HEAD unaffected).** `moduleRed` is called only for the final-tests-on-base run in
  `tdd-check.sh`; the runner-side reclassification keeps exit 2 (ARCH-002).
- **Boundary probes** (disposable script in a scratch directory, importing HEAD's `story-suites.mjs`; nothing
  committed): `__proto__/x`, member directory absolute or `..`, root (`""`) member, empty candidates all refused;
  `workspaceMembers` honours `!` exclusions, ignores `node_modules` and the root manifest, handles CRLF, matches `**`
  below the prefix only, and selects nothing for flow-style `packages: [...]` (fails closed). Encoded or backslash
  subpaths were accepted only because my probe supplied in-package candidates (R1-02); the real runner would not.
- **Security lens.** No secrets, workflow, pin or CSP change; the gate is widened only under FR-017's conditions, and
  every refusal path fails closed to 2. Evidence logs and `tdd-check.json` contain no absolute path (grep for home,
  temp and root prefixes: none).

## Test quality

- Red commit `7078245c` holds only tests and fixtures (`.in` files, so no manifest or lockfile of this repository);
  `red.sh 4 phase` recorded exit 1 with the 24 new tests failing for missing behaviour (`moduleRed` has no
  workspace-deep kind; the flow fixture's base run stays 2). `git diff 7078245c..HEAD -- tooling/speckit/test`
  touches only `story-test-exit.test.mjs` (an addition, R1-01); no red test was weakened, skipped or removed.
- T039: one accepted case per source (node, contract, mission-shell logic, mission-ui unit, mission-ui perf,
  mission-shell unit, svelte-check TS2307), each asserting `accepted`, the `workspace-deep` reason naming file and
  specifier, and `countBase` giving 1; nine SC-006 refused cases plus three extra (target outside the package, a
  subpath leaving the package, `null` members), each asserting the reason and that it names its source; a test
  asserts the refused cases together use every source. No conditional assertions, skips or mocks of the unit.
- T040: one whole `tdd-check` run of the Node accepted case with a real pnpm workspace fixture (base counted 1,
  reason naming the import, scaffold 1, HEAD 0, no fixture path in `tdd-check.json`).
- No scaffold for this phase (`scaffold.sha` absent); the flow fixture has its own scaffold stage.

## Checks run

All on candidate `6cba6628fb6e2ccbcb85dfaf4cd4a29864f704f0` (code identical to `3bbeed4b`; the later commits add
review evidence only), Node v22, clean tree apart from the regenerated evidence below.

| Command | Candidate | Result |
|---------|-----------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 4` (rerun: the committed `tdd-check.json` judged `3bbeed4b`, not HEAD) | `6cba6628` | `pass`; red `7078245c` exit 1; final tests on base exit 1, counted 1; HEAD exit 0; no problems; 41 min. Regenerated `tdd-check.json` and `check-*.log` committed with this round |
| `pnpm -s hygiene` (sync-check and `check-hygiene.mjs`) | `6cba6628` | exit 0, 0 findings |
| `pnpm -s test:scripts` | `6cba6628` | exit 0; 1843 tests, 1843 pass, 0 fail, 0 skipped |
| `pnpm -s test:story-flow` | `6cba6628` | exit 0; 83 tests, 83 pass, 0 fail, 0 skipped |
| `architecture-check.sh phase-status 4` | `6cba6628` | exit 0, ready, blocking 0 |
| Real mission-ui / mission-shell browser tools on the real tree | - | not run: this phase changes no browser tool path except the shared classification, and the real tree is 2 until #203 / 031 (spec notes SPEC-4-05) |

## Earlier findings

None: this is round 1.
