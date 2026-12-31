---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: bf0c817e836e801e258a00767e36134a848f8aaf
head: f7dfb248c599be360a05145aa2d35fa48616b19b
tdd_check: fail
lenses: [security, rust-host, ci-perf, docs-hygiene, frontend]
---

# Landing review, round 1

Change under review: the integrated diff `origin/main...HEAD`. `origin/main` is bf0c817e (#182), and the merge base is
fd58bb47. The brief named HEAD 6c9e288f (which records `reviews/landing/start.sha`). While this review ran, the
orchestrator added f7dfb248, which adds one row to `approvals.md` (`fold-landing | skip`) and nothing else. So the
code under review is the same at both commits, and every check below ran on f7dfb248, the candidate this round
records. `git merge-tree --write-tree origin/main HEAD` exits 0 (tree 5fe103cf). Class `governance-security`, areas and
lenses security, rust-host, ci-perf, docs-hygiene and frontend (`review-plan.mjs current`, `landing_review: true`).
`architecture-check.sh required` prints `{"applicable":false}`, so no architecture receipt is bound.

The substantive change has three parts:
- The mechanical rename of the two crates, the two host packages, the two binaries, the variable, the headers, the
  default directory and the prefixes (FR-001 to FR-006a).
- The new hygiene rule `old-crate-name` (`scripts/hygiene/crate-names.mjs`, wired at `scripts/check-hygiene.mjs:317-324`
  and `:376-378`) with its plant leg (FR-008, FR-012, FR-013).
- Four new Rust tests, one per changed name (FR-004 to FR-006).

The rest is renamed paths in plants, hygiene lists, tooling fixtures and comments, documentation, and the feature's own
records.

About `tdd_check: fail`. This is the committed per-phase result: phases 2 and 3 `pass`; phases 1 and 4 `fail`. Both
failures are the check-2 blind spots that tasks.md planned before any code was written (TDD layout table, rows 1 and 4,
`tasks.md:75` and `:78`). The operator approved those tasks, and each phase then had a written acceptance
(`reviews/phase-1/operator-accepted.md`, 2026-12-28; `reviews/phase-4/operator-accepted.md`, 2026-12-29). Phase 1: on
base, the moved test files are not in workspace members, so cargo does not run them. Phase 4: every file the phase
changes is under `test_pathspec`, so the overlay on base equals HEAD. Check 1 (a real assertion red) holds in both
phases (phase reviews R1-01). `units.sh --require-all` at f7dfb248 gives `{"ok":true,"phases":[1,2,3,4]}`, and
`units.sh` gives `[]`. This approval rests on those written acceptances and on the evidence below, not on a passing
`tdd-check.sh` for phases 1 and 4.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | scope | security | `specs/005-rust-crate-rename/approvals.md` (last row); `tasks.md:75` | The operator skipped the landing fold (`fold-landing skip`, against 6c9e288f; the row gives the main merges 4019ae0, 5877839 and 0dad700 as the reason). That departs from tasks.md:75, which says "the landing pass folds phase 1 citing that acceptance". This is an operator decision, not a defect. Consequences for the rest of landing: there is no `fold-history.sh` and no fold proof with `tdd-check.sh N`. The phase evidence stays on the unfolded history. The phase-1 and phase-4 `tdd-check.json` (`fail`) are what the landing record will cite. | None for this PR. Orchestrator: note the skip and its reason in the landing record and the PR hand-off, so the departure from tasks.md is visible. |
| L1-02 | note | test-quality | security | `scripts/hygiene/crate-names.mjs:15`; `scripts/check-hygiene.mjs:66-68` | Two inputs are outside the rule and get through. (1) A checked name split by a lone CR (`<word>\rcore`) is not matched. The separator only knows LF and CRLF line breaks. (2) Files are decoded as latin1. So a UTF-16 file that holds a checked name gives 0 findings (my probe: `Buffer.from('<word>-core', 'utf16le')` gives 0). Neither is a separator or encoding that FR-012 names (it says spaces, tabs and "one line break"). The repository's text files are UTF-8 with LF, and SC-001 holds on the real tree. So no requirement is broken. | Optional follow-up: treat a lone `\r` as a line break in `SEP`/`WS`, and report a file with a UTF-16 BOM or embedded NULs in text, or decode it. Not for this PR. |
| L1-03 | note | contract-fidelity | security | `scripts/hygiene/crate-names.mjs:54` | Form (a) masks the record path plus any path segments below it, and does not check that those segments exist. So `<record path>/X-<Word>-Stub-Example` passes. That is what FR-013 (a) says ("the record path ... or a path below it"), so it is not a defect. But the form is wider than "a citation of that record". Phase 4 R1-03 makes the same kind of observation about the plant-leg exclusion. | None required. If the operator wants it tighter, a spec amendment could require the cited path to exist in `kitty-specs/`. |
| L1-04 | note | test-quality | rust-host | `crates/studio-core/tests/discovery.rs:419` | `discovery_process_for_the_service_variable_test` is a `#[test]` that returns at once, with no assertion, unless `STUDIO_DISCOVERY_TEST_CHILD` is set. It is the child process for `the_studio_service_variable_is_read_and_the_old_one_is_ignored` (`:479`), which makes the assertions, and its doc comment says so. In a normal run it counts as one passing test that checks nothing. | None. The pattern is documented, and the parent test fails if the child prints no result line or exits non-zero. |
| L1-05 | note | docs-hygiene | docs-hygiene | `specs/005-rust-crate-rename/reviews/phase-2/operator-accepted.md`, `reviews/phase-3/operator-accepted.md` | Both say "with the review of round 1 not approved", but round 1 of phases 2 and 3 is `approved` with `tdd_check: pass`. The text is fixed in `accept.sh:17`, so the record is wrong about these two phases. This does not affect `units.sh` or any verdict. | Optional follow-up for `accept.sh`: word the record by the round's actual verdict. Do not edit these files (bound records). |

There are no blocking findings.

## Contract fidelity

- **FR-001 to FR-003, crates, packages and binaries.** The workspace members (`Cargo.toml:3`), the four package names,
  the `[[bin]]` names `studio-stub` and `studio-fake-service`, and every `use` were renamed. The rename is by `git mv`:
  all `crates/*/src` files keep 86-100 % similarity, and 13 source files are 100 %. `Cargo.lock` differs from
  merge base only by the four package names: I applied the four renames to the base lock, sorted the stanzas, and
  diffed against HEAD. The diff is empty.
- **FR-004, the variable.** `SERVICE_VAR` is `STUDIO_MISSION_STATUS_SERVICE` (`crates/studio-core/src/discovery.rs:29`),
  and nothing reads the old name. With only the old variable set, the core searches `PATH` for the default binary
  name, as the discovery docs and the README now say. The test proves this in a real child process with a cleared
  environment.
- **FR-005, the headers.** `FIXTURE_HEADER` and `EXAMPLE_HEADER` (`crates/studio-stub/src/lib.rs:45-46`) are the only
  places the names are defined. The match stays case-insensitive, because hyper lowercases header names. The
  selection semantics did not change: only the name constants changed.
- **FR-006, the default directory.** `crates/studio-stub/src/main.rs:114`. The old directory is not looked for at all.
- **FR-006a, prefixes.** The spawner thread name, the claim directory and the per-test temporary directories all use
  the new prefixes. The FR-012 tree test would report any that were missed.
- **FR-007, no other behaviour change.** Every Rust source hunk is a name, a doc comment or a message string. No test
  was removed: the 243 test functions of merge base are all present at HEAD, and 4 were added. The only `#[ignore]` is
  the NFR-003 latency measurement, which is the same on main.
- **FR-008, plants.** The rust plants and the hygiene caret-pin plant point at `crates/studio-core`. The new hygiene
  leg writes an untracked root file whose content is assembled at run time. CI `Gate: proof (rust)` and
  `Gate: proof (hygiene)` passed on f7dfb248, and I proved the new leg by hand (Checks run).
- **FR-010, the exclusions.** `EXCLUDED` has exactly the seven items, and each is scoped as the spec says:
  - whole-file prefixes for items 1 and 2;
  - the `LEGACY` line span for item 3, which excludes nothing if the closing line is missing;
  - the exact lowercase value on two anchored lines per file for item 4;
  - group C only, under `packages/mission-ui/`, for item 5;
  - the two exact lowercase strings in the three named files for item 6;
  - the check's two files and the one plant leg for item 7.

  I probed every item with in-scope and out-of-scope cases (scratch script, not committed). All behaved as
  specified: for example, the item-6 value in another mission-shell file is reported; `Kitty Desktop` in `copy.ts` is
  reported; the same name after `LEGACY`'s closing line is reported; `a/specs/x` and `specsx/x` are reported.
  `git diff --name-only fd58bb47 HEAD -- specs ops triage` lists only this feature's records and its triage file, so
  no record of another unit was rewritten. `packages/mission-ui/`, `copy.ts`, the banners test and
  `scripts/hygiene/rules.mjs` are unchanged.
- **FR-012, the check.** The whole text is scanned, so a match that wraps across one line break is found, and the
  finding gives the line where the match starts. Groups A and C are case-insensitive. The lookbehind rejects a
  preceding letter or digit; `_` still counts as a boundary, so `_<word>_core` is reported. Group B is case-sensitive.
  The `spec` exception walks back exactly one separator: across two line breaks the name is reported. The message is
  fixed, and the value never appears in output.

  The check fails closed:
  - a read error other than ENOENT/EISDIR is thrown, and `main` exits 2;
  - an unterminated `LEGACY` span or a missing anchor excludes nothing;
  - a path that leaves the record via `..` is not masked, and both names on it are reported.

  The file list is `git ls-files -co --exclude-standard`. That covers every tracked file, and also untracked files,
  which is what lets the plant work. The rule runs in the default scan only, not on `--scan-dir` or `--record`
  (research R5); the runner tests cover both.
- **FR-013, allowed forms.** Form (b) is case-sensitive, with nothing alphanumeric on either side, so `The <word>-core
  mission` at the start of a sentence is reported (strict, fail closed). Masking replaces the form with NULs, which
  are neither word nor separator characters. So masking cannot join two fragments into a match, or hide a name that
  follows the phrase (`the <word>-core mission-<word>-stub` is reported). On form (a), see L1-03.
- **FR-009 and FR-011, documentation.** The README states the new variable, headers and directory, and says the old
  names were removed without an alias (`README.md:357-361` at HEAD). The prose names "Studio core" and "Ocelle Studio
  (desktop)/(dashboard)" are applied in the README, `docs/ci.md`, the research note, the mission-shell README, the
  fixture adapter comment, the design prototype and the tooling comments.
- **SC-004.** `git diff --quiet fd58bb47 HEAD -- kitty-specs .kittify vendor` and the same against bf0c817e both exit 0.
- **Contract compatibility.** By design (FR-004 to FR-006, "no alias"), this is a breaking rename for anyone who sets
  the old variable, sends the old headers or keeps fixtures in the old directory. The README tells host authors and
  stub users what to rename. No OpenAPI, `contracts/` or fixture data file changed. CI runs the workspace as a whole
  and names no crate paths (`.github/workflows/ci.yml:93`), so no workflow needed a change.
- **Integration with main.** Since the merge base, main added #72 (008 contract remote hardening: `scripts/contract/*`,
  `PIN.json` metadata, README and `docs/ci.md`). None of it touches the crates. I ran the hygiene gate on the merged
  tree, in a disposable worktree on an unreferenced probe commit: sync-check in sync, `hygiene: 0 finding(s)`. So main
  brings in no old name that would turn the new rule red after the merge.

## Test quality

- **The four new Rust tests assert observable behaviour, and each has a positive control:**
  - `an_old_selection_header_alone_has_no_effect` (`select.rs:400`): with an old header, the status, content type and
    body are byte-identical to no header; with the new header, the body differs.
  - `the_default_fixtures_directory_is_the_studio_one_and_the_old_one_is_not_read` (`binary.rs:508`): a copy in the
    old directory serves the workspace project; a copy in the new directory serves `copied-project`.
  - `the_studio_service_variable_is_read_and_the_old_one_is_ignored` (`discovery.rs:479`): a real process
    environment; the new variable gives `found <path>`, and the old one gives `NotFound` from `PATH`.

  Old names are assembled from parts, so the tests hold no checked name. The waits are bounded (5 s and 10 s).
- **Renamed tests and events.rs.** `events.rs` gained a 5 s timeout around a selected-stream refusal. That makes the
  test stricter: if the header were not honoured, the default stream would hang the test. Every other test change
  only updates names in inputs and expectations.
- **`crate-names.test.mjs`.** There are 30 cases, covering:
  - each group, separator and boundary;
  - the `spec` exception;
  - both allowed forms with their edge cases (glued suffix, `..`, full stop, CRLF);
  - every exclusion item, in and out of scope;
  - the finding shape and the withheld value;
  - the runner modes;
  - the tree test over the real repository (`:398`).

  The phase-3 red was `ERR_MODULE_NOT_FOUND` on base and an assertion red on the scaffold (phase-3 `tdd-check.json`
  `pass`).
- **Not covered:** the lone CR and UTF-16 inputs (L1-02). The `scripts/hygiene/hygiene.test.mjs` descriptor test pins
  the plant's leg list.

## Checks run

All on candidate f7dfb248c599be360a05145aa2d35fa48616b19b (same code as 6c9e288f), Rust with a fresh `CARGO_TARGET_DIR`
outside the repository.

| Check | Result |
|---|---|
| `cargo fmt --all --check` | pass (exit 0) |
| `cargo clippy --workspace --all-targets --locked -- -D warnings` | pass (exit 0) |
| `cargo test --workspace --locked` | pass (exit 0; every `test result: ok`; 1 ignored, the NFR-003 latency measurement, as on main) |
| `npm run hygiene` (sync-check and `check-hygiene.mjs`) | pass, `hygiene: 0 finding(s)` |
| `node tooling/speckit/bin/sync-check.mjs` | pass, in sync |
| `npm run test:scripts` | pass, 1537 tests, 0 fail, 0 skipped |
| `npm run test:terminology` | pass, 13 tests, 0 fail |
| `units.sh --require-all` and `units.sh` | `{"ok":true,"phases":[1,2,3,4],"problems":[]}`, `[]` |
| `git merge-tree --write-tree origin/main HEAD` | exit 0, tree 5fe103cf |
| hygiene (sync-check and `check-hygiene.mjs`) on the merged tree 5fe103cf (disposable worktree) | pass, 0 findings |
| The new plant leg, by hand in a disposable worktree: clean `check-hygiene.mjs`, then the leg's generator, then `check-hygiene.mjs` | clean exit 0; planted exit 1 with `FINDING [old-crate-name] plant-hygiene-crate-name.txt:1: old crate-owned name (value withheld)` |
| `node scripts/gate-proof.mjs leg --gate hygiene` (full local leg run) | **not run** to a result: in the disposable worktree, the clean run stopped at `pnpm install` (`ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`, linked `node_modules`), before any leg ran. This is an environment limit here; CI `Gate: proof (hygiene)` below is the full proof |
| `tdd-check.sh N` | not re-run. I used the committed per-phase results, which `units.sh --require-all` binds to the reviewed heads. No fold happened (L1-01), so no fold proof is due |
| Rust gate on the merged tree | not run. Main's change since the merge base touches no Rust file and no file the crates read (`PIN.json` only gains metadata fields). CI runs it again after the real merge (T062) |
| Scan cost of `old-crate-name` | about 0.23 s over 3426 listed files (112 MB), out of about 15 s for `check-hygiene.mjs` in total. Fine for ci-perf |

CI, read with `gh api repos/ocelle-hq/studio/commits/<sha>/check-runs`:
- **f7dfb248** (run 52435530574): all 26 check runs `success`. That includes `Gate: all`, `Gate: proof`, `Gate: rust`,
  `Gate: hygiene`, `Gate: contract`, `Gate: eslint`, `Gate: mission-shell`, `Gate: vendor`, each `Gate: proof (<gate>)`
  and SonarCloud.
- **239bee4b** (run 52435302172) and **6c9e288f** (run 52435397092): the jobs still running when the next commit was
  pushed show `cancelled`, and `Gate: all` shows `failure` because of those cancellations. Every job that finished,
  passed. I read these as superseded runs, not PR defects, because the same code is all green on f7dfb248.

## Earlier findings

This is the first landing round, so there are no earlier landing findings. The open phase blockers are both the
planned check-2 blind spot. Phase 1 R1-01 and phase 4 R1-01 are resolved by the operator's written acceptance (see
above), not by a code change. The phase notes I re-checked: phase 1 R1-03 (the latency doc comment's package name)
is fixed at HEAD (`crates/studio-core/tests/latency.rs:3` names `studio-core`, and the tree test covers it). Phase 1
R1-04 (re-proving the plants) is covered by CI `Gate: proof` on f7dfb248. Phase 4 R1-02 (SC-004 against the old base)
is confirmed against the merge base and against `origin/main`.
