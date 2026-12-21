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

**Decision**: One module, `scripts/hygiene/crate-names.mjs`, exports:

- `CHECKED`: three patterns built from parts (so the module's source holds no checked name):
  - group A: `kitty` (not preceded by `[A-Za-z0-9]`), separator `-` | `_` | `[ \t]*\n?[ \t]*` with at least one
    character, then `core|stub|fake`, case-insensitive;
  - group B: `KITTY_MISSION_STATUS_SERVICE` | `KITTY_SUPERVISION_TEST_HOST_ROOT`, case-sensitive;
  - group C: as A with `desktop|dashboard`.
  Matching runs over the whole file text (not line by line) so the one-line-break separator works; a match's line is
  the line of its `kitty`.
- The `spec` exception: a group A or C match whose `kitty` is immediately preceded (case-insensitively) by `spec` and
  one separator is skipped.
- `ALLOWED` (FR-013), masked before matching: (a) `kitty-specs/kitty-core-01M50D10` followed by
  `[A-Za-z0-9._/-]*`; (b) `the` + ws + `kitty-core` + ws + `mission`, where ws is `[ \t]+` or one line break with
  surrounding spaces and tabs, case-sensitive as written.
- `EXCLUDED` (FR-010), closed:
  1. path prefixes `kitty-specs/`, `.kittify/`, `vendor/`;
  2. path prefixes `specs/`, `ops/`, `triage/`;
  3. `scripts/hygiene/legacy-refs.mjs`: the lines from `export const LEGACY = Object.freeze({` to its closing `});`;
  4. `scripts/hygiene/rules.mjs` and `scripts/hygiene/hygiene.test.mjs`: the exact lowercase `kitty-desktop` only;
  5. `packages/mission-ui/`: group C matches only;
  6. `packages/mission-shell/src/ui/copy.ts`, `packages/mission-shell/test/shell/banners.test.ts`,
     `packages/mission-shell/README.md`: the exact lowercase `kitty desktop` and `kitty dashboard` only;
  7. the FR-012 files: `scripts/hygiene/crate-names.mjs`, `scripts/hygiene/crate-names.test.mjs`,
     `gates/plants/hygiene/plant.json`. (Both script files assemble names from parts and the plant generates its file at
     run time, so they are expected to hold no checked name; the exclusion only makes that not load-bearing.)
- `crateNameFindings(file, text)` → `[{ file, line, rule: 'old-crate-name', match }]`.

**Rationale**: A whole-text scan is the only way to honour the line-break separator. A closed, path-named exclusion
list matches FR-010 item 7's "no other file". Masking allowed forms before matching keeps the matcher simple and
makes FR-013 testable in isolation.

**Alternatives considered**: Adding the patterns to `rules.mjs`'s line rules — rejected, line rules cannot see a
wrapped "Kitty\n core"; a `git grep` shell step in CI — rejected, the spec requires it in an existing gate with a
plant leg, and `pnpm hygiene` already lists and reads every file.

## R5 — Where the check runs

**Decision**: `scripts/check-hygiene.mjs` calls `crateNameFindings` for every text file in the list it already builds
(`git ls-files -co --exclude-standard`, so untracked non-ignored files are included, as for the other rules), and
prints findings in its existing format (`[old-crate-name] <file>:<line> …`). The tests live in
`scripts/hygiene/crate-names.test.mjs`, imported from `scripts/hygiene/index.js`, so `pnpm test:scripts` runs them.

**Rationale**: Same gate, same file list, same output; scanning untracked files too is stricter than FR-012 requires
and is what lets the plant leg use a generated file.

**Alternatives considered**: The rust gate — rejected, it cannot see docs and scripts without a new harness.

## R6 — Tests that need an old name

**Decision**: Tests that must send or set an old name (the old header, the old variable, the old directory) build it
from parts at run time (`concat!("x-", "kitty", "-stub-example")`, `concat!("KITTY", "_MISSION_STATUS_SERVICE")`,
`format!(".{}-stub", "kitty")`), and the JS tests do the same. They then hold no checked name, and FR-010 needs no
entry for them.

- US2-2: in `crates/studio-stub/tests/select.rs`, a read with only the old example header, and one with only the old
  fixture header, each answer byte-identically to the same read with no selection header.
- US2-3: in `crates/studio-stub/tests/binary.rs`, a project root holding only `<root>/.kitty-stub/fixtures` (with a
  distinguishable fixture) starts the stub on the default fixtures, and one holding `.studio-stub/fixtures` serves
  them.
- US2-4: in `crates/studio-core/tests/discovery.rs`, through the same environment seam the existing discovery tests
  use, only the old variable set resolves as if no variable were set.

**Rationale**: Follows the hygiene plants' practice of assembling flagged strings at run time.

## R7 — The hygiene plant leg for FR-012

**Decision**: One new leg in `gates/plants/hygiene/plant.json`: target `plant-hygiene-crate-name.txt`, generated (a
new untracked file at the repo root) by `node -e` writing `'uses '+'kitty'+'-core'+'\n'`; `expectFailPattern`
`[old-crate-name] plant-hygiene-crate-name.txt`. Existing legs keep their patterns; the caret-pin leg's target moves to
`crates/studio-core/Cargo.toml`.

**Rationale**: Same shape as the other generated legs; no checked name is committed.

## R8 — Preconditions and the op 004 paragraph

**Decision**: Before phase 1, confirm on `main` that `ops/004-supervisor-exit-race` is present and `docs/ci.md` no
longer holds the "Known flake" paragraph (`git grep -n 'Known flake' docs/ci.md` returns nothing). If the paragraph is
still there, stop and return to the operator (spec Assumptions); this mission does not edit it.

**Rationale**: Keeps 005 off op 004's files, so the two never collide.
