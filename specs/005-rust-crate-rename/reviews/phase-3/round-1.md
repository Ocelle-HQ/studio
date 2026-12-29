---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: approved
base: 8bc265ac8b3f25d1265e8517487cf62aa98ee947
head: 425dd64f20d6d8e12dadac3d442d7c6dcd9bb3c1
tdd_check: pass
lenses: [security, rust-host, docs-hygiene, svelte, ci-perf, frontend]
---

# Phase 3 review, round 1

Tested candidate: `0d65313613be04f22602a82d241faffb53d1c0a1` (the `head` of `tdd-check.json`). HEAD `425dd64f`
differs from it only in `specs/005-rust-crate-rename/` (`evidence/phase-3.txt`, the T051/T052 ticks in `tasks.md`,
and `reviews/phase-3/` check outputs). `git diff --quiet 0d653136 425dd64f -- . ':!specs'` exits 0.

Lenses: `review-plan.mjs phase 3` gives `security, rust-host, docs-hygiene, svelte`. The orchestrator added
`ci-perf` and `frontend`, and they are applied too. Architect Andy does not apply (`architecture-check.sh required`
prints `{"applicable":false}`).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | scope | docs-hygiene | docs/design/settings/Ocelle-Studio-Settings.html, docs/development-workflow.md, docs/research/025-phase-4-upstream-status.md, knowledge/speckit-flows/log.md, scripts/hygiene/licence.test.mjs, tooling/speckit/architecture-review.md, tooling/speckit/bin/story-test.sh, tooling/speckit/extensions/story/scripts/tdd-check.sh (+ .specify mirror), tooling/speckit/test/{phase-paths,review-plan-phase,route-implementer,story-suites}.test.mjs | The sweep also changed files that tasks.md does not list. The tree test (T041) found them, and none is under an FR-010 exclusion, so FR-009 ("every file tracked ... outside the exclusions") requires the change, and the tree test enforces it. Every one of these edits is a name or comment rename. Fixture paths in the tooling tests are changed on both sides of each assertion, and no assertion is loosened. T045/T048 line numbers had drifted after main merges, and the implementer followed the content. README line 3 and `crates/studio-stub/src/main.rs` held no checked name at base, so they did not need to change. This is in scope. | None. |
| R1-02 | note | contract-fidelity | security | scripts/hygiene/crate-names.mjs:33-46 | The `spec` exception does not check what comes before `spec`: `inspec kitty-core` (assembled) is skipped. That follows FR-012 and R4 to the letter ("immediately preceded by `spec` and one separator"). It is a small evasion surface that a reviewer could miss, and a left word boundary would close it. This needs a spec decision. It is not a phase-3 defect. | None for this phase. The operator may decide whether FR-012 should require a word boundary before `spec`. |
| R1-03 | note | test-quality | security | scripts/hygiene/crate-names.test.mjs:203 (8e9848c5) | The test was changed after its red commit. The item-1 path went from a misspelt `.<word>fy/` to `.kittify/`, together with the same fix in the module. The commit message explains it: the red test had used the same wrong prefix, so it passed while the bug was there. The new input is the real FR-010 path, and the assertions are unchanged, so the test is now stricter, not weaker. | None. |
| R1-04 | note | other | svelte | packages/mission-shell (vitest) | Locally, `pnpm test` in `packages/mission-shell` exits 1. All 421/421 tests pass, but there is an unhandled vite resolution error: `Missing "./internal/init-operations" specifier in "svelte" package`. The phase base `8bc265ac` gives the identical result with the same lockfile and config. The story-test mission-shell suite inside tdd-check exits 0. CI `Gate: mission-shell` succeeded on `425dd64f` (run 52394340587), whose code is identical to the candidate. This phase changes only one doc comment in `src/client/fixture.ts` and the README. The failure is environmental and existed before the phase. | None for this phase. |
| R1-05 | note | other | security | .specify/extensions/story/scripts/tdd-check.sh:31, tooling/speckit/extensions/story/scripts/tdd-check.sh:31, tooling/speckit/bin/story-test.sh:34 | The sweep touches the governance tooling that judges phases. Each edit is a one-word change inside a comment, with no change in behaviour. The installed `.specify/` copy stays in sync with `tooling/speckit` (`sync-check` passes inside `pnpm hygiene`). | None. |

No blocking finding.

Not counted against this phase, as the operator directed: `gates/plants/hygiene/plant.json` now has 29 legs, so
phase 4's "index 18" in T054/T055 is out of date. The operator chose a tasks-only fix after this phase.

## Contract fidelity

- **FR-012 groups (R4 `CHECKED`)**: `crate-names.mjs:15,23-28`. The separator `-|_|[ \t]*\r?\n[ \t]*|[ \t]+`
  matches R4's `[ \t]*(?:\r?\n)?[ \t]*` with at least one character. There is a `(?<![A-Za-z0-9])` guard before
  the word. A and C are matched case-insensitively and B case-sensitively. The whole text is scanned, and the line
  reported is the line of the word. I probed it with a disposable script that I did not commit:
  - CRLF+CRLF, CR alone and space-CR-space are not matched. That is correct, because R4 allows only one `\r?\n`.
  - The Kelvin sign `K` does not match. That is fine.
  - Group B glued to a prefix letter is still reported. That is stricter than FR-012 and allowed.
- **`spec` exception**: it applies to A and C only and walks back over exactly one separator.
  `Spec  \n\n Kitty core` and `Specs Kitty core` are reported, and both are tested. `spec--` and `spec-\n` are
  reported. The missing left boundary is noted in R1-02.
- **FR-013 masks (R4 `ALLOWED`)**: they run before matching and replace the masked text with NUL, keeping line
  breaks.
  - Mask (a) is bounded on both sides. A `..` segment, a glued `-`/`_`/`.`/letter, a leading path character and a
    trailing full stop are all reported (`%2e%2e` and a trailing `/` too, in my probes).
  - `...x` counts as an ordinary segment, which is correct because only `..` is excluded.
  - Mask (b) is case-sensitive and has no alphanumeric character on either side. A checked name next to either
    mask is still reported, and both cases are tested.
- **FR-010 exclusions (R4 `EXCLUDED`)**: the list is closed, with seven items, and each is scoped as R4 says.
  - Item 3 covers the lines from the `LEGACY` opener to the next line that is exactly `});`. With no closing line,
    nothing is excluded (my probe).
  - Item 4 covers two anchored lines per file, and only the exact lowercase value.
  - Item 5 covers group C under `packages/mission-ui/`.
  - Item 6 covers the exact strings in the three named files.
  - Item 7 covers the two module files as whole files. In `plant.json` it covers only the first top-level array
    object whose `expectFailPattern` is the FR-012 pattern. In my probes, a second leg with the same pattern is
    still checked, and a brace inside a string does not move the range. `plant.json` is a top-level array, so the
    depth-2 scan reads its real shape.
  - Prefix entries match at the start of the path only (tested: `docs/specs/`, `specsx/`, `src/vendor/`).
- **R5 / contracts/names.md §2**: `scripts/check-hygiene.mjs:317-324,376-379`. It is called only in the default
  branch over `listFiles(root)`, reading each file with the same `readText` (latin1) as the tree test. It is not
  called in `scanFiles`/`scanText`, `DEFAULT_STATIC`, `--storybook-static`, `--scan-dir` or `--record`. The
  findings go through the existing `print`, and their message is fixed and never carries the value (tested
  end-to-end in the runner cases).
- **FR-011 / contracts §1**: the README holds the exact removed-names note (`README.md:357-361`). The host line of
  "Run the stub as the service" is now prose outside the code block. The README stub build and start lines run as
  written on the candidate: the stub listened on loopback, answered `GET /api/v1/openapi.yaml` with 200, and exited
  0 on SIGTERM.
- **FR-009 / US4-3**: `README.md:236,265-266`, the host doc comments, and `packages/mission-shell/README.md:3` now
  read Ocelle Studio (desktop) and Ocelle Studio (dashboard). `packages/mission-shell/README.md` line 85, `copy.ts`,
  `banners.test.ts` and `packages/mission-ui/**` are unchanged.
- **T050 confirmations**: I ran them myself at the candidate.
  - `git diff --quiet 8bc265ac HEAD -- kitty-specs .kittify vendor ops triage <copy.ts> <banners.test.ts>` exits 0.
  - No `specs/` change outside this feature.
  - `legacy-refs.mjs`, `rules.mjs`, `hygiene.test.mjs` and `packages/mission-ui` are untouched.
- **Rust (rust-host)**: every changed Rust line is a `//`, `///` or `//!` comment (checked by grepping the diff for
  non-comment lines). There is no change in behaviour, binding or supervision.
- **docs-hygiene**: `docs/hygiene.md:55-59` documents the rule: groups, whole-text scan, `spec` exception, both
  FR-013 forms, a pointer to `EXCLUDED`, default scan only, and a withheld value. `docs/ci.md:18` names the check.
  `git grep -i` on `docs/ci.md` shows no checked name. A grep of the evidence and review logs finds no absolute
  home, user or temporary paths.
- **ci-perf**: the check adds about 0.2 s of in-process scanning over the 3400 listed files, measured on the
  candidate, and needs no new job or dependency. The module imports Node built-ins only.
- **frontend / svelte**: the only change in this area is one doc comment in `packages/mission-shell/src/client/fixture.ts:48`
  (`X-Studio-Stub-Example`). There is no I/O, event or component change. `svelte-check` is clean.
- **Constitution**:
  - VI (Naming, ADR-0089): the host names follow it.
  - VII (public hygiene): the value is never printed, and nothing in the evidence needs redaction.
  - VIII (test-first): a red commit precedes the green, see below.
  - X: every commit since base is signed off and conventional.

## Test quality

- `scripts/hygiene/crate-names.test.mjs` covers T036–T041 case by case:
  - groups and separators, including CRLF and two breaks;
  - the `spec` exception;
  - mask (a), including the full-stop case, and mask (b);
  - the exact README note in LF and CRLF;
  - each of the seven FR-010 items with its scope and a negative control (the item 4 detached `for` line, the
    item 7 caret-pin leg and a pattern changed to a non-matching one);
  - the finding shape and the withheld value;
  - the runner in `--scan-dir`, `--scan-dir --record` and default `--root` modes;
  - the tree test.
- Every test makes exact `deepEqual`/`equal` assertions, and every "not reported" case has a positive control. I
  found no skip, `only`, conditional assertion or swallowed error. The tree test re-throws every read error except
  ENOENT and EISDIR.
- Red evidence: `red-commits` records `85ed1066` with exit 1. On the red commit and on the scaffold, 26 crate-names
  tests fail with `ERR_ASSERTION`: the matcher, allowed-form, exclusion and finding cases and the default-mode
  runner case. The two `--scan-dir` runner cases and the tree test pass against the no-behaviour scaffold, as T042
  expects. The final tests on base exit 2 with `ERR_MODULE_NOT_FOUND`, which counts as red (`tdd-check.json`).
- Scaffold `3c094378` adds only the frozen empty exports, `crateNameFindings` returning `[]`, and the `index.js`
  import. It adds no test file.
- One test changed after red: see R1-03. It is stricter and the commit gives the reason.

## Checks run

I ran every check in a disposable worktree at candidate `0d65313613be04f22602a82d241faffb53d1c0a1` with a fresh
`CARGO_TARGET_DIR` in the session scratchpad, unless the line says otherwise. Node dependencies came from
`node .github/scripts/locked-fetch.mjs yaml ajv`, and then `pnpm` installed the workspace.

| Command | SHA | Result |
|---|---|---|
| `cargo fmt --all --check` | 0d653136 | pass (exit 0) |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | 0d653136 | pass (exit 0) |
| `cargo test --workspace --frozen` | 0d653136 | pass (exit 0). The one ignored test is the existing `change_relay_latency` NFR-003 measurement. |
| `pnpm hygiene` (sync-check + `check-hygiene.mjs`) | 0d653136 | pass: `hygiene: 0 finding(s)`, no `[old-crate-name]` line |
| `pnpm test:scripts` | 0d653136 | pass: 1537/1537. All 28 `crate-names:` tests pass. |
| `pnpm test:scripts` | 425dd64f | pass: 1537/1537 |
| `pnpm test:terminology` | 0d653136 | pass (13/13, exit 0) |
| `svelte-check` (`packages/mission-shell` `pnpm typecheck`) | 0d653136 | pass: 0 errors, 0 warnings |
| `vitest run` (`packages/mission-shell` `pnpm test`) | 0d653136 and base 8bc265ac | 421/421 pass, exit 1 on both from an unhandled vite resolution error that existed before the phase (R1-04). CI `Gate: mission-shell` on 425dd64f: success. |
| README stub smoke: `cargo build -p studio-stub`, `target/debug/studio-stub --mission-status.project-root=<dir> --mission-status.port=0`, GET openapi, SIGTERM | 0d653136 | pass: 200, exit 0 |
| T050 `git diff` confirmations | 0d653136 | pass |
| `.specify/extensions/story/scripts/tdd-check.sh 3` (committed result) | 0d653136 | `pass`, `problems: []` (`tdd-check.json`) |
| `tdd-check.sh 3` rerun at HEAD, disposable worktree | 425dd64f | not counted. Run 1 had `SPECIFY_FEATURE_DIRECTORY` exported, which leaked into the tooling fixture tests ("feature directory ... is not specs/NNN-x"), so its head result is invalid. Its red, base and scaffold results match the committed ones. Run 2 used the ignored `.specify/feature.json`. Its red (26 fail), base and scaffold results matched again, but it was stopped by my 3000 s timeout during the head run. The head suites were then confirmed directly by `pnpm test:scripts` at 425dd64f (above). |
| CI run 52394340587 on 425dd64f (read only) | 425dd64f | `Gate: hygiene`, `Gate: rust`, `Gate: mission-shell` and the other gates: success at the time read. `Gate: proof (hygiene)` and `Gate: proof (eslint)` were still in progress. |
| `.specify/extensions/story/scripts/verdict.sh 3` | — | not run: the orchestrator asked for this review not to be committed, and `verdict.sh` judges committed files only |

## Earlier findings

None: this is round 1.
