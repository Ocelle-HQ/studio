---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 9110418f0377dd2ed07076e3d5c346c4054d3a90
head: b526853b83ca32e92dad9464caa22c2accf2a636
tdd_check: pass
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 2 review, round 1

Candidate: `41e6eb6` (T026 measurements, on top of the green commit `7458a42`). HEAD `b526853` adds only the
red/green evidence under `reviews/phase-2/`. The trees of `tooling`, `scripts`, `packages`, `.specify` and
`package.json` are identical at `41e6eb6` and `b526853`, so every check below ran on the candidate's code. Class
governance-security; lenses security, ci-perf, docs-hygiene (`review-plan.mjs current`).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | tooling/speckit/bin/story-test.sh:349, :370; contracts/exit-mapping.md:13; plan.md D5 | The vitest `logic` mapping counts a failed test as red (1) when the failure is an unresolved package or module. FR-003 says a vitest run MUST map to 1 only when a test failed on an expectation, and an import of a package or relative module that does not resolve MUST map to 2. FR-001 and US2 say a missing package never reads as red. I reproduced this with the real tools in a disposable worktree of `41e6eb6` (after `story-setup.sh`). (a) A `logic` test whose body does `await import('<absent package>' as string)` gives suite exit 1, and the file is recorded `{exit:1, signals:[]}` with the failure "Cannot find package ...". (b) The same with a relative `../../src/core/<absent>` also gives 1. (c) A file whose `beforeAll` does that import is reported by vitest as `status: failed`, with a message and one `skipped` assertion and `numFailedTests` 0. When it is alone, the fallback makes the run 2. When it sits next to any real assertion failure, it is recorded as exit 0 and the run is 1. svelte-check does not cover this: TS2307 catches only a literal specifier that the type checker sees, so a computed, cast or `@ts-expect-error` specifier gets through. The implementation follows plan D5 and the contract row ("`numFailedTests` > 0, no file-level error" gives 1; file-level error means "no assertions"). So this is a conflict between the spec and the design, not an implementer deviation. | Operator decision, then the matching change. Either (a) tighten the mapping, and amend contract and plan D5 to match. A failed assertion whose `failureMessages`, or a failed file whose `message`, carries a module or package resolution error ("Cannot find package", "Cannot find module", `ERR_MODULE_NOT_FOUND`, vite's "Failed to resolve import"/"Failed to load url") makes the file 2 with the D14 signal. A `failed` file with a message and no passed or failed assertion (only skipped or todo) is a file-level error. Each comes with a red test. Or (b) the operator accepts the residual in writing, as R1-02 of phase 1 was accepted. |
| R1-02 | blocking | tooling/speckit/bin/story-test.sh:271-272; header :23-27; contracts/exit-mapping.md:12; tooling/speckit/test/story-test-exit.test.mjs | Two svelte-check rules go beyond the contract table and plan D5: "tool exit 1 with no diagnostic" gives 2, and "COMPLETED count differs from the diagnostics parsed" gives 2. Neither is in the contract, in the runner's header (which lists only "no COMPLETED line or a tool exit other than 0 and 1"), or in any test. The same goes for the "diagnostic lines could not be parsed" rule (:270). The behaviour itself is sound. In svelte-check 4.7.6 (the locked version), the exit is 1 exactly when errors plus warnings are above 0 under `--fail-on-warnings`, and with the default threshold `warning` the COMPLETED counts equal the machine-verbose lines. So these checks only fire on a broken or changed tool, and they fail closed (constitution VIII). Still, the documented semantics differ from the actual ones, and three error paths of the mapping can be removed without a test failing. | Add stub-tool tests to `story-test-exit.test.mjs` for all three rules: exit 1 with a COMPLETED line of 0 and no diagnostics, a count mismatch, and an unparseable diagnostic line, each 2 with its log line. Name the rules in the runner header. Propose the contract row text for the svelte-check 2 column to the operator, since the contract is an approved design document. |
| R1-03 | blocking | specs/014-story-test-ts-suites/reviews/phase-1/operator-accepted.md:5 | `npm run hygiene` exits 1 with 13 `private-repo-ref` findings. Phase 2 adds none of them: every one is present at base `9110418`. Twelve are the gate-record lines that the operator deferred to `/ocelle-land` in writing (operator-accepted.md:13). The 13th is line 5 of the acceptance record itself, which `9110418` added, and the written deferral names only "the 12 ... (approvals.md, triage/014)". A failing check is blocking unless the operator has accepted the gap in writing. | No code change. The operator extends the written deferral to cover `reviews/phase-1/operator-accepted.md:5` (or fixes the rule or the record), and `npm run hygiene` exits 0 before landing. |
| R1-04 | note | tooling/speckit/bin/story-test.sh:246, :327, :359; data-model.md:23 | Implementer choice 1: the per-tool `outside` array of `{file: null, exit, signals}`. **Acceptable.** data-model.md says a path outside the worktree "is recorded as `null`", but `files` is keyed by path and JSON has no null key, so the design is silent on where such an entry goes. A separate array keeps the entry and its exit instead of dropping it, and the tool exit already includes it (svelte-check: any outside diagnostic is 2). It is a schema addition that data-model.md does not name. | Name `outside` in data-model.md's "Run result file" when phase 5 touches it. Phase 5's `moduleRed`/`countBase` must refuse any `outside` entry with exit 2 rather than iterate `files` only, or that 2 is silently dropped. |
| R1-05 | note | tooling/speckit/bin/story-test.sh:285, :318-324 | Implementer choice 2: D14 signal names are filled in already, and a bare TS2307 is `missing-package`. **Acceptable.** The names are the plan's D14 list. A bare TS2307 is "a bare package specifier, or a missing package" in the contract's refused rows, and FR-018 condition 1 accepts only `module-not-found`, so `missing-package` is refused like `other` would be. A relative TS2307 outside `test/**` is overwritten to `other` (:290-293), as D14 requires. `module_errors` and `candidates` are left for phase 5, as planned. | None. |
| R1-06 | note | specs/014-story-test-ts-suites/reviews/phase-2/measurements.md | Implementer choice 4: until phase 3 wires the selection, every flow worktree also runs mission-shell. **Acceptable as an interim state (ci-perf).** It is the documented hand-run default ("every suite present"), measured at 8.7 s per worktree (setup 2.8 s, focused total 11.5 s, under SC-004's 60 s), so about 35 s more per four-worktree `tdd-check` in this repository. It also means a phase that does not touch mission-shell gets 2 if mission-shell is broken at its base. mission-shell is green at HEAD (`check-head.log`). | Phase 3 must remove this. Its review should confirm that a non-mission-shell phase no longer runs the suite. |
| R1-07 | note | tooling/speckit/bin/story-test.sh:371-376 | A lone `beforeAll`/`afterAll` hook error (file `failed`, message, assertions all skipped, `numFailedTests` 0) reaches 2 only through the fallback and is recorded as `unhandled`. D14 gives `unhandled` the narrower meaning of an unhandled error from a second source (phase 5). The exit is right; the label will mislead phase 5's reasons. Resolved by R1-01 (a) if chosen. | Keep in mind for phase 5's `unhandled` source. |

## Contract fidelity

- **Suite root and run set** (exit-mapping "Before any suite"): `packages/mission-shell` present joins the hand-run set
  (:85). If `STORY_TEST_SUITES` or the required set names mission-shell and the root is absent, the result is 2, with a
  log line and a result entry (:401-402). Tested.
- **svelte-check** (D5, FR-004): the flags are the `typecheck` script's apart from `--output`, held by a test that reads
  the package script. The command runs in the package directory, and the tool is resolved only inside the worktree
  (`ms_tool`, `$PWD`-relative), never from the main checkout. Mapping: the unresolved set is 2 anywhere; a diagnostic
  outside `packages/mission-shell/test/` (with the trailing slash, so `test-x/` does not match) is 2 with `other`;
  no COMPLETED line or an exit other than 0 and 1 is 2; otherwise a test-located diagnostic is 1. Filenames are
  resolved against the package directory, which matches svelte-check 4.7.6's `path.relative(workspace, file)`.
  The extra rules are R1-02.
- **vitest `logic`** (D5, FR-003): a missing or unreadable report is 2; `numTotalTests` 0 is 2 with "no tests ran"
  (US1-4); a file-level error (failed, message, zero assertions) is 2; a non-zero exit with no failed test and no
  file-level error is 2, recorded under `unhandled`; otherwise a failed test is 1. This matches the contract row.
  The contract row itself is weaker than FR-003 (R1-01).
- **Result file** (data-model.md): `{suites:{<id>:{exit}}}` for every suite in run order. mission-shell has
  `tools.svelte_check {exit, files, outside}` and `tools.logic {exit, unhandled, files, outside}`. The suite exit is
  the worse of the two (tested for six combinations). Paths are worktree-relative after real-path normalisation, an
  outside path becomes `file: null` (R1-04), and log lines print `<outside the worktree>` in its place. A result file
  that cannot be written gives 2.
- **Scaffold** `8b2a702`: only the `test_pathspec` entry in both copies of `story-config.yml` plus `base.sha` (T019a).
  No behaviour, no test file. `tdd-check.json` shows the final tests fail on it (exit 1).

## Test quality

- The red commit `6025f4f` holds the tests only. `red-phase.log` fails for the right reason: every new mission-shell
  test hits "empty run set" or "unknown suite" because the runner had no mission-shell suite. The one other failure,
  `tdd-check.test.mjs` "the runner's own tests pass ... in the parent", is a consequence of that, since it re-runs
  `story-test-exit.test.mjs`.
- `git diff 6025f4f..41e6eb6 -- tooling/speckit/test/` is empty, so no test was weakened after the red commit.
- The tests assert exits, per-tool result entries (deepEqual on the record shape) and log lines. There are no
  conditional assertions and no skip/only. Output is defanged so that it cannot trip the outer runner's own
  missing-package scan.
- Coverage of US1: scenario 1 (logic expectation) and 2 (type test, TS2305) through real `red.sh` and `tdd-check`
  (SC-001 a and b); 3 (source type and syntax error) real; 4 (zero tests) stubbed; 5 (green) real; 6 (`unit` file,
  runtime-only failure, 0 plus the log line) real; 7 (unresolved relative import, 2 in both tools, module named)
  real; 8 (helper under `test/` with a TS2305, tests-only, exit 1) through real `red.sh`. Package import missing
  gives 2 in both tools (real). The gaps are R1-02's three error paths, and the dynamic-import case of R1-01.

## Lenses

- **security:** the mapping fails closed on every tool anomaly I could build, except R1-01. The runner never takes
  a tool binary from outside the worktree, and `node -e` gets its inputs as argv with no interpolation. No absolute
  path leaves the temporary result file: tested for the worktree root and a path outside it, and confirmed by my
  outside-path probe. The vitest config and svelte-check run the commit's code, which is inherent to the suite and
  limited by D2's `--ignore-scripts` setup.
- **ci-perf:** R1-06. A focused mission-shell worktree takes 11.5 s including setup. A mission-shell-only `tdd-check`
  on a fixture took 20.0 s (measurements.md). `test:story-flow` now takes 1 min 44 s on the candidate (27 tests).
- **docs-hygiene:** no file changed since base contains a home, root, temporary or user path (I scanned every file
  in `git diff 9110418..HEAD --name-only`). The committed logs are redacted (`<tmp>`). The runner header describes
  the suite, but it lacks the R1-02 rules and documents `outside`, which data-model.md does not (R1-04). The hygiene
  gate fails on base-only findings (R1-03).

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `node --test tooling/speckit/test/story-test-exit.test.mjs story-test-lists.test.mjs tdd-check.test.mjs sync-check.test.mjs` | 41e6eb6 (tree-identical HEAD b526853) | pass, 90/90 |
| `npm run test:scripts` | 41e6eb6 (same) | pass, 362/362, exit 0 |
| `npm run test:story-flow` (real pnpm, svelte-check 4.7.6, vitest, red.sh, tdd-check fixtures) | 41e6eb6 (same) | pass, 27/27, exit 0, 1 min 44 s |
| `npm run hygiene` | 41e6eb6 (same) | **fail**, sync-check ok, 13 `private-repo-ref` findings, all present at base (R1-03) |
| `tdd-check.json` (automatic) | head 41e6eb6 | pass: red `6025f4f` exit 1, final tests on base 1, on scaffold 1, head 0 |
| Boundary probes, real tools in a disposable worktree of 41e6eb6 after `story-setup.sh` (not committed, removed) | 41e6eb6 | setup 3.9 s exit 0. A hook error next to an assertion failure gives 1 with the hook file recorded 0; a dynamic import of an absent package or relative module in a test body gives 1 (R1-01) |
| `cargo fmt/clippy/test` | not run | Phase 2 changes no Rust |

## Earlier findings

None: this is round 1 of phase 2.
