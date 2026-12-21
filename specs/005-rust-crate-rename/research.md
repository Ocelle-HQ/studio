# Research: Rust crate rename to the studio- prefix

All entries resolve design questions the spec leaves to the plan. No NEEDS CLARIFICATION remains.

## R1 — Inventory of checked names on the base commit

**Decision**: Treat the FR-012 check's tree test (phase 3) as the authoritative inventory and use the list below only
for planning. On e070e8a, outside the FR-010 exclusions, checked names occur in:

- `crates/kitty-core/**` and `crates/kitty-stub/**`: package and bin names, `kitty_core`/`kitty_stub` imports,
  `CARGO_BIN_EXE_kitty-*`, `SERVICE_VAR`, `HOST_ROOT_VAR`, the header constants in `kitty-stub/src/lib.rs:45-46`,
  `.kitty-stub` in `kitty-stub/src/main.rs:114` and tests, the spawner thread `kitty-core-spawner`, the claim dir
  `kitty-core-test-ports`, temp prefixes `kitty-core-{label}-…` and `kitty-stub-…`, doc comments citing
  `contracts/kitty-core-api.md`.
- Root: `Cargo.toml`, `Cargo.lock`, `README.md` (≈30 lines, including the "Kitty core" heading and its `#kitty-core`
  anchor, and "the mission-shell and kitty-core missions" at line 226), `.gitattributes:29`, `docs/ci.md:199-203`
  (the flake paragraph op 004 removes).
- Hosts: `apps/desktop/src-tauri/{Cargo.toml,src/main.rs}`, `apps/dashboard/server/{Cargo.toml,src/main.rs}`.
- Gates and hygiene: `gates/plants/rust/plant.json` (3 targets), `gates/plants/hygiene/plant.json:48`,
  `scripts/hygiene/legacy-refs.mjs:56-59` (`CODE_FILES`), and the excluded items 3 and 4 of FR-010.
- Scripts and shell: `scripts/contract/generate.mjs:78`, `packages/mission-shell/src/client/fixture.ts:48`,
  `packages/mission-shell/README.md:3,186,228` (plus the excluded brand line 85).
- `packages/mission-ui/**`: group C only (excluded, FR-010 item 5). `scripts/contract/common.mjs:33` and
  `verify-remote.mjs:75` say "Spec Kitty core" (the `spec` exception).

**Rationale**: A hand list goes stale with every merge of `main`; the check does not.

**Alternatives considered**: A committed inventory file — rejected, it would itself contain checked names and need an
exclusion.

## R2 — Git history across the move under squash merges

**Decision**: Move the directories with `git mv` in phase 1 and keep each moved file's edits small in that phase.
Accept the history requirement as: on the diff from the base commit to the branch head, `git diff --find-renames
--name-status <base> HEAD` lists every file under `crates/kitty-*` as `R` (rename) to its `crates/studio-*` path, none
as `D`+`A`. That diff is what a squash merge records, so `git log --follow` on `main` reads through the move.

**Rationale**: `docs/ci.md` requires linear history with squash or rebase merges, and the landing pass squashes
after its history fold, so separate move and edit commits do not survive to `main`. Git's default rename threshold
(50% similarity) holds for every file here: the largest relative edit is in short manifests (`Cargo.toml`, one or two
lines of ≈25).

**Alternatives considered**: A pure-move commit plus an edit commit — kept as the branch layout where it is cheap, but
not relied on, because a squash collapses it.

## R3 — `Cargo.lock` under `--frozen`

**Decision**: Regenerate the lock file with `cargo update --workspace --offline` after the renames, and commit it with
phase 1. Accept when `git diff Cargo.lock` changes only the four workspace package entries and the dependency lists
that name them, and `cargo build --workspace --frozen` succeeds.

**Rationale**: `--workspace` touches only workspace members; no registry access or version change.

**Alternatives considered**: Hand-editing `Cargo.lock` — rejected, error-prone.

## R4 — The FR-012 matcher, exclusions and allowed forms

**Decision**: One module, `scripts/hygiene/crate-names.mjs`, imports Node built-ins only (no workspace package and no
`yaml`/`ajv`), so it runs in the hygiene job as CI runs it, with no `node_modules`. It exports:

- `CHECKED`: three patterns built from parts (so the module's source holds no checked name). A line break is `\r?\n`
  everywhere below (a CRLF file is matched like an LF file):
  - group A: `kitty` (not preceded by `[A-Za-z0-9]`), separator `-` | `_` | `[ \t]*(?:\r?\n)?[ \t]*` with at least
    one character, then `core|stub|fake`, case-insensitive;
  - group B: `KITTY_MISSION_STATUS_SERVICE` | `KITTY_SUPERVISION_TEST_HOST_ROOT`, case-sensitive;
  - group C: as A with `desktop|dashboard`.
  Matching runs over the whole file text (not line by line) so the one-line-break separator works; a match's line is
  the line of its `kitty`.
- The `spec` exception: a group A or C match whose `kitty` is immediately preceded (case-insensitively) by `spec` and
  one separator is skipped.
- `ALLOWED` (FR-013), masked before matching, case-sensitive as written:
  - (a) the record path `kitty-specs/kitty-core-01M50D10`, either alone or followed by `/` and one or more path
    segments separated by `/`, where no segment is `..`; the form ends at a character that is not a path character
    (`[A-Za-z0-9._/-]`) or at the end of the text. The path is not preceded by a path character. A suffix glued to
    the record path (`-`, `_`, `.` or a letter after `01M50D10`) or a `..` segment below it is not the allowed form,
    so the whole token is matched as usual.
  - (b) `the` + ws + `kitty-core` + ws + `mission`, where ws is `[ \t]+` or `[ \t]*\r?\n[ \t]*`, with no letter or
    digit immediately before `the` and none immediately after `mission` (so "the kitty-core missions" and
    "bathe kitty-core mission" are not the allowed form).
- `EXCLUDED` (FR-010), closed, each entry scoped exactly as the spec item says:
  1. path prefixes `kitty-specs/`, `.kittify/`, `vendor/`;
  2. path prefixes `specs/`, `ops/`, `triage/`;
  3. `scripts/hygiene/legacy-refs.mjs`: the lines from `export const LEGACY = Object.freeze({` to its closing `});`;
  4. `kitty-desktop` (exact lowercase) only on the lines of the hygiene allow-list entry for the vendored listbox
     example and of its test, each located by a fixed anchor: in `scripts/hygiene/rules.mjs`, the entry's comment
     line (holding `the listbox example names three folders (`) and its `linePattern` line (holding
     `ana/(kitty-desktop|ocelle-console|archive)`); in `scripts/hygiene/hygiene.test.mjs`, the comment line holding
     `only the three folders of the upstream example` and the `for (const folder of [` line that follows it. A checked
     name anywhere else in either file, or any other checked name on those lines, is reported;
  5. `packages/mission-ui/`: group C matches only;
  6. `packages/mission-shell/src/ui/copy.ts`, `packages/mission-shell/test/shell/banners.test.ts`,
     `packages/mission-shell/README.md`: the exact lowercase `kitty desktop` and `kitty dashboard` only;
  7. the FR-012 files: `scripts/hygiene/crate-names.mjs` and `scripts/hygiene/crate-names.test.mjs` entirely, and in
     `gates/plants/hygiene/plant.json` only the FR-012 leg's own object (the `{ … }` that holds `expectFailPattern`
     `[old-crate-name] plant-hygiene-crate-name.txt`), not the rest of that file: the other 18 legs, including the
     caret-pin leg whose target this mission edits, are checked. (Both script files assemble names from parts and the
     leg generates its file at run time, so they are expected to hold no checked name; the exclusion only makes that
     not load-bearing.)
- `crateNameFindings(file, text)` → `[{ rule: 'old-crate-name', file, line, message }]`, the shape of `finding(rule,
  file, line, message)` in `scripts/hygiene/rules.mjs`. `message` is the fixed text `old crate-owned name (value
  withheld)`: like every other rule (docs/hygiene.md, "A finding prints the rule, the file and the line, never the
  matched value"), the matched text is not printed, so a gate-proof excerpt never carries the old name into a re-scan.

Matcher cases the tests MUST include (names assembled from parts):

- each group and separator, a CRLF break (`kitty\r\ncore`, `kitty \r\n core`) matched, and two line breaks not;
- the `spec` exception;
- mask (a): the record path alone and with a path below it pass; the record path followed by `-`, `_` or `.` and a
  name, and the record path followed by a `..` segment that leads to a checked name, are reported;
- mask (b): the phrase with spaces, tabs, an LF and a CRLF break passes; "the kitty-core missions" and "bathe
  kitty-core mission" are reported;
- every `EXCLUDED` item; for items 4 and 7, a checked name planted in the same file outside the scoped lines or leg
  is reported;
- the README note on removed names (contracts/names.md §1, exact text) yields no finding.

**Rationale**: A whole-text scan is the only way to honour the line-break separator. A closed, path-named exclusion
list, scoped no wider than each FR-010 item, matches FR-010's "exactly the following, and nothing else". Masking
allowed forms before matching keeps the matcher simple and makes FR-013 testable in isolation; bounding the masks
keeps them from hiding a checked name next to an allowed form.

**Alternatives considered**: Adding the patterns to `rules.mjs`'s line rules — rejected, line rules cannot see a
wrapped "Kitty\n core"; a `git grep` shell step in CI — rejected, the spec requires it in an existing gate with a
plant leg, and `pnpm hygiene` already lists and reads every file. Printing the matched text — rejected, it
contradicts the documented gate behaviour and would put the old name into the proof excerpts.

## R5 — Where the check runs

**Decision**: `scripts/check-hygiene.mjs` calls `crateNameFindings` only in its default branch, over the `listFiles(root)`
set (`git ls-files -co --exclude-standard`, so untracked non-ignored files are included, as for the other rules),
beside `configFindings` and the other whole-repository checks. The default branch is any run without `--scan-dir`.
The check is not called inside `scanFiles`/`scanText`, not over `DEFAULT_STATIC` (the built Storybook, which carries
the mission-ui brand copy outside FR-010's paths), not for `--storybook-static`, not in `--scan-dir` mode, and never
over the `--record` files: a default-mode run that also passes `--record` runs the check over `listFiles(root)` and
applies the record scan as before, but the check does not read the record files (gate-proof `assemble` re-scans its
proof excerpts with `--scan-dir <dir> --record <file>`, `scripts/gate-proof/lib.mjs`). Findings go through the
runner's existing `print`, one line each:
`FINDING [old-crate-name] <path>:<line>: old crate-owned name (value withheld)`.

The tests live in `scripts/hygiene/crate-names.test.mjs` (Node built-ins and the module only), imported from
`scripts/hygiene/index.js` by the phase 3 scaffold commit (beside the no-behaviour `crate-names.mjs`), so
`pnpm test:scripts` runs them red on the red commit and green on the green (the suite runs only the files `index.js`
imports). The import cannot go in the red commit: `index.js` is not a test file, and a red commit may change test
files only; `pnpm test:scripts` then reports the missing test file on the scaffold commit alone, an intermediate commit
under the squash merge. The runner tests start `check-hygiene.mjs` in a temporary git repository holding an assembled
checked name: with `--scan-dir <dir>` and with gate-proof's `--scan-dir <dir> --record <file>`, each expecting no
`[old-crate-name]` finding; and in the default mode with `--root <that repository>`, expecting an `[old-crate-name]`
line (red until the green wires the check into the default branch). The default-mode case imports `yaml` through the
runner, which resolves in the story worktree once mission 014 installs the locked dependencies there (plan
precondition 4) and in the hygiene job through the locked fetch.

**Rationale**: Same gate, same file list, same output; scanning untracked files too is stricter than FR-012 requires
and is what lets the plant leg use a generated file. Keeping the check out of the per-file scanners keeps it to the
files FR-012 names.

**Alternatives considered**: The rust gate — rejected, it cannot see docs and scripts without a new harness. A
repository-wide guard that every `*.test.mjs` is imported — outside this mission (it would have to decide
`gitattributes.test.mjs`, which no gate runs today).

## R6 — Tests that need an old name

**Decision**: Tests that must send or set an old name (the old header, the old variable, the old directory) build it
from parts at run time (`concat!("x-", "kitty", "-stub-example")`, `concat!("KITTY", "_MISSION_STATUS_SERVICE")`,
`format!(".{}-stub", "kitty")`), and the JS tests do the same. They then hold no checked name, and FR-010 needs no
entry for them.

- US2-2: in `crates/studio-stub/tests/select.rs`, a read with only the old example header, and one with only the old
  fixture header, each answer byte-identically to the same read with no selection header. Each old-header value MUST
  select a response that differs from the route's default: for `getProject`, whose default is `Project.example`, a
  non-default vendored example of `Project` for the example header and a fixture such as `projectEmpty` for the
  fixture header. In the same test, a positive control sends the new header with the same value and asserts that the
  body differs from the default, so the test cannot pass on a value the default already gives.
- US2-3: in `crates/studio-stub/tests/binary.rs`, a project root holding only `<root>/.kitty-stub/fixtures` (with a
  distinguishable fixture) starts the stub on the default fixtures, and one holding `.studio-stub/fixtures` serves
  them.
- US2-4: in `crates/studio-core/tests/discovery.rs`, a child-process test, because the variable name is read only in
  `EnvSnapshot::from_process`, which a snapshot built in the test never reaches. It uses the re-exec pattern
  `crates/studio-core/tests/supervision.rs` already uses for `HOST_ROOT_VAR`: the test re-runs its own binary
  (`std::env::current_exe()`) filtered to a helper test, with `env_clear()`, an absolute `PATH` that holds no
  `mission-status-api`, and an explicit environment; the helper calls `DefaultDiscovery::from_process(None,
  DEFAULT_BINARY_NAME.into()).locate()` and reports the result. Two cases: (1) only `STUDIO_MISSION_STATUS_SERVICE`
  set to an executable file, expecting that path (red on the base tree); (2) only the old variable (name assembled
  from parts) set to an executable file, expecting `NotFound` from the `PATH` step. The test process's own environment
  is never changed, so `discovery.rs`'s "tests never change the process environment" holds. A pin of `SERVICE_VAR`
  may be added but does not replace this test.

**Rationale**: Follows the hygiene plants' practice of assembling flagged strings at run time; each old-name test is
red on the base tree or has a positive control that is, so none passes vacuously (constitution VIII).

## R7 — The hygiene plant leg for FR-012

**Decision**: One new leg appended at the end of `gates/plants/hygiene/plant.json` (index 18, so the indices
`scripts/hygiene/hygiene.test.mjs` uses for the existing legs do not shift): target `plant-hygiene-crate-name.txt`,
generated (a new untracked file at the repo root) by `node -e` calling `writeFileSync('plant-hygiene-crate-name.txt',
'uses '+'kitty'+'-core'+'\n')`; `expectFailPattern` `[old-crate-name] plant-hygiene-crate-name.txt` (a substring of
the printed `FINDING [old-crate-name] plant-hygiene-crate-name.txt:1: …`). Existing legs keep their patterns; the
caret-pin leg's target moves to `crates/studio-core/Cargo.toml` (phase 1).

The descriptor test in `scripts/hygiene/hygiene.test.mjs` pins the list of `expectFailPattern`s and the generated-leg
indices, so phase 4 opens red there: the expected list gains `[old-crate-name] plant-hygiene-crate-name.txt` at the
end, and the "every generated plant writes exactly its target" loop covers index 18. The green appends the leg.

**Rationale**: Same shape as the other generated legs; no checked name is committed; appending keeps the existing
index assertions valid.

## R8 — Preconditions, the op 004 paragraph and triage 011

**Decision**: Before phase 1, confirm on `main` that `ops/004-supervisor-exit-race` is present and `docs/ci.md` no
longer holds the "Known flake" paragraph (`git grep -n 'Known flake' docs/ci.md` returns nothing). If the paragraph is
still there, stop and return to the operator (spec Assumptions); this mission does not edit it.

Triage 011 (the operator-id hygiene change) is not a precondition of implementation (operator decision,
PLAN-CORRECTNESS-1-003 option b). Before phase 1, record the hygiene gate's findings on the base commit (rule, file,
line); until 011 is on `main` those are the operator-id findings. Each phase head must report no finding beyond those
on its base (the base commit, or the `main` last merged), and no `[old-crate-name]` finding. Landing is unchanged:
005 lands only after op 004 and triage 011 are on `main`, with the hygiene gate fully green on the branch head before
merge (SC-006).

Mission 014 (story-tooling test suites and tdd-check exit-code rules) is a precondition of phase 1 (plan precondition
4), with the scope the operator amended for this mission at the cross-artifact analysis (Q1, Q4 (a)):
`gates/plants/**` counts as run by the Node suite; an exit 2 on base (a cargo build failure or a Node
`ERR_MODULE_NOT_FOUND`) counts as red in tdd-check's check 2 when the scaffold check gives an assertion red; and
amendment 4 counts the uncoded rustc error from `env!("CARGO_BIN_EXE_<bin>")` (environment variable not defined; no
error code) as compile-red in check 2 when the phase adds that binary, under the same scaffold condition. The
operator's acceptances of phase 1's and phase 4's check 2 (Q2, Q3) are recorded at gates "phase 1" and "phase 4"
through `accept.sh N` after the first review round (Q5 (a)), and the landing pass folds those phases citing them.

**Rationale**: Keeps 005 off op 004's files, so the two never collide, and gives each phase a hygiene criterion that
can be met and still detects a new finding while 011 is pending.
