---
phase: 4
round: 2
reviewer: reviewer-renata
verdict: approved
base: f014e6f3edb4c44a88daa0fafc4a35857afd70cb
head: 8a33e928ba49ca053ec5451e4873eca9386bf4cb
tdd_check: pass
lenses: [security]
architecture_receipt: architecture-1.json
architecture_digest: sha256:25ca6aba0e3c72cf5552894feb0057964cb234d1facb95898323d2998d6af830
---

# Phase 4 review, round 2

Scope: `git diff f014e6f3..8a33e928` (phase 4, US7, FR-017, SC-006, plan D8), after fix round 1
(`3413bfc9`, `336a60f1`, `a8b15d72`, `2a305b83`, `8a33e928`). Lenses from `review-plan.mjs phase 4`: `security`
(class governance-security; `ci-perf` and `docs-hygiene` dropped by their area paths; no stack lens). Architect
Andy: `architecture-check.sh phase-status 4` exit 0 on HEAD `8a33e928`, receipt `architecture-1.json`, ready,
`blocking: 0`, `overruled: []`, `remediate: []`; Andy's two notes are copied below.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-001 | note | scope | architecture | tooling/speckit/bin/missing-deps.mjs; .specify/extensions/story/scripts/tdd-check.sh; tooling/speckit/extensions/story/scripts/tdd-check.sh; tooling/speckit/test/story-test-exit.test.mjs | (Andy) Phase 4 modifies files the plan's phase-4 path list does not name; each is justified and stays in `tooling/speckit`. | (Andy) No architectural change; the landing docs should name these files with phase 4. |
| ARCH-002 | note | contract-fidelity | architecture | tooling/speckit/bin/missing-deps.mjs:18; tooling/speckit/bin/story-missing-hook.mjs:88; tooling/speckit/bin/story-test.sh:637 | (Andy) The runner classifies a member's deep-path miss by an installed-link heuristic in every run; `ERR_PACKAGE_PATH_NOT_EXPORTED` is not covered. Exits stay 2, the exports case fails closed. | (Andy) None now; record the heuristic and the exports limit in the story-test.sh header if a later phase relies on them. |

No new findings. R1-02 and R1-03 (notes) stay as recorded in round 1; the code they point to is unchanged.

## Contract fidelity

The fix round changes no tooling relative to the round-1 candidate: `git diff 087a4370 8a33e928 -- tooling .specify`
is empty. `story-test.sh` at `a8b15d72` is byte-identical to `07646200` (`git diff 07646200 a8b15d72 --
tooling/speckit/bin/story-test.sh` empty), and `story-test-exit.test.mjs` at the red commit `336a60f1` is
byte-identical to `07646200`. The round-1 contract analysis (FR-017 conditions 1-4, scenario 4, boundary probes,
security lens) therefore holds unchanged for HEAD. The revert `3413bfc9` removed exactly the vitest/svelte-check
workspace-deep classification and its test; the node-suite handling tested red in `7078245c` stayed throughout.

Security lens: no secret, workflow, pin or CSP change in the fix round; only review evidence and the runner
round-trip. Regenerated evidence logs and `tdd-check.json` contain no home, temp or root path (grep: none).

## Test quality

- Red `336a60f1` holds only `tooling/speckit/test/story-test-exit.test.mjs` (the FR-017 case, +31/-1 with the
  `symlinkSync` import), committed on top of the revert. `red-fix-1.log` fails exactly that case
  (`not ok 33`, AssertionError: actual `signals: ['missing-package']` with no module error, expected
  `module-not-found` with the member's four candidates), i.e. missing behaviour, not a setup error; the only other
  failure (`not ok 12`, the suite that re-runs the runner's own tests under a flow environment) reports the same
  single case. `red-commits` has `fix-1 336a60f1` with `red.sh` exit 1.
- `git diff 7078245c..8a33e928 -- tooling/speckit/test` is only the addition of this case; `git diff
  336a60f1..8a33e928 -- tooling/speckit/test` is empty. No red test was weakened, skipped or removed.
- The case asserts exact per-file results for both tools (svelte-check TS2307 and logic import error) and a
  non-member deep path staying `missing-package`: observable behaviour, no conditional assertion, no mock of the
  unit.

## Checks run

All on candidate `8a33e928ba49ca053ec5451e4873eca9386bf4cb`, Node v22, clean tree apart from the regenerated
evidence below.

| Command | Candidate | Result |
|---------|-----------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 4` (rerun: the committed `tdd-check.json` judged `2a305b83`, not HEAD) | `8a33e928` | `pass`; red `phase` `7078245c` exit 1, red `fix-1` `336a60f1` exit 1; final tests on base exit 1, counted 1; HEAD exit 0; no problems. Regenerated `tdd-check.json` and `check-*.log` committed with this round |
| `pnpm -s hygiene` (sync-check and `check-hygiene.mjs`) | `8a33e928` | exit 0, 0 findings, sync-check in sync |
| `pnpm -s test:scripts` | `8a33e928` | exit 0; 1843 tests, 1843 pass, 0 fail, 0 skipped |
| `pnpm -s test:story-flow` | `8a33e928` | exit 0; 83 tests, 83 pass, 0 fail, 0 skipped |
| `architecture-check.sh phase-status 4` | `8a33e928` | exit 0, ready, blocking 0 |
| Real mission-ui / mission-shell browser tools on the real tree | - | not run: no browser tool path changed beyond the shared classification, and the real tree is 2 until #203 / 031 (spec notes SPEC-4-05); same gap as round 1, not a check of this phase's contract |

## Earlier findings

- **R1-01 (blocking, red-first): resolved.** Option (b) taken: revert `3413bfc9` removes the classification and its
  test; red `336a60f1` adds the test alone, recorded by `red.sh 4 fix-1` with exit 1 and failing for the right
  reason (see Test quality); green `a8b15d72` restores `story-test.sh` byte for byte. The rerun `tdd-check` on HEAD
  validates both red entries.
- R1-02, R1-03, ARCH-001, ARCH-002 were notes; unchanged, no action required.
