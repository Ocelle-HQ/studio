---
phase: 3
round: 2
reviewer: reviewer-renata
verdict: approved
base: d573c95b9fac67888771c78d1c8c070a41a79608
head: 8f27a371ae79bebbffe5e0848e57f4519da7f694
tdd_check: pass
lenses: [contract, frontend, rust-host, ci-perf, docs-hygiene]
---

# Phase 3 review, round 2

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | contract-fidelity | contract | scripts/spec-kit-contract/no-copy.mjs:34-51; specs/018-spec-kit-read-model/contracts/no-copy.md:20-28 | no-copy now unticks every list checkbox (`- [x]`, `- [X]`, `*`/`+` items) on every side before it normalizes. contracts/no-copy.md § Normalization still lists only three steps (CRLF, whitespace runs, trim). So the documented normalization and the built one differ. This is what operator answer A asked for (relayed: the check normalizes checkbox state, and the contract and R12 stay unchanged). The change makes the contract's § Tests claim true (the stock checklist is never a finding), and my probes show it hides no real copy (Contract fidelity). | None for this phase. The next contract revision can add the checkbox step to § Normalization. |
| R2-02 | note | other | ci-perf | specs/018-spec-kit-read-model/reviews/phase-3/measurements.md:17-35 | measurements.md gives only the `contract` job time (207 s against 198 s) and says the relay had no step figure. The orchestrator has since relayed the step: 174 s against the base's 173 s, so +1 s of the +20 s budget. The proof leg was 357 s against 450 s (-93 s; budget +70 s). These figures are for 749ae47, which has the pre-fix code. No CI run of the fix-round commits (7b22550, 8f27a37) has been relayed, so CI for this candidate is not observed. I measured the fix round's cost locally in disposable worktrees, three runs each: no-copy went from 2.00-2.05 s to 2.39-2.49 s, and no-parse from 0.57-0.59 s to 0.91-0.95 s. Part of that is the new import of `generate.mjs`. The total is about 0.8 s per `contract:check` run. Even at twice that on CI, the fix uses a small part of the 19 s left in the step budget and of the 163 s left in the leg budget. Plant 4 is the only planted run that reaches no-copy. T038's CI record (the branch's run) exists, and phase 4 records the final figures in `docs/ci.md`. | None required. Whoever edits measurements.md next can add the relayed step figure (174 s, +1 s) and the fix round's first CI figures. |
| R2-03 | note | red-first | ci-perf | specs/018-spec-kit-read-model/reviews/phase-3/tdd-check.json | `tdd-check.json` records head 7b22550, and HEAD is 8f27a37. `git diff --name-only 7b22550 8f27a37` lists only files under `reviews/phase-3/`, so it judged the same code. I did not rerun `tdd-check.sh 3`. I read its result and logs instead (Test quality). | None. |

Round 1's notes R1-04 to R1-07 are still open as notes. The fix note defers them with reasons, and none was blocking.

## Contract fidelity

- **R1-02 fix (operator answer A).** `uncheck` (no-copy.mjs:45-47) replaces a line-start ticked checkbox with `[ ]`
  and keeps the length, so run lengths do not change. It is applied the same way on every side:
  - the corpus texts and the character-by-character confirmation, through `normalize` (line 50) in `read` (line 146);
  - the Studio windows (line 169);
  - the stock-set windows (line 172).

  No side compares a ticked form with an unticked one. `^` with the `m` flag also matches after a lone CR, and the
  new test covers an `[X]` and CRLF on the Studio side. I challenged the boundary in disposable worktrees outside
  the repository (no commits):
  - *Valid, the round-1 probe.* I took the per-item notes out of `raw/spec-only/.../checklists/requirements.md`.
    Before the fix (ba9a15b) that gave 3 findings (485, 512 and 252 chars). After it (8f27a37) it gives one finding
    of 235 chars against `specs/005-rust-crate-rename`. I then put the stock header line back (`**Feature**: [Link to spec.md]`), and
    no-copy gave 0 findings. So the only run left is the filled-in header gap the fix note describes. The operator
    accepted that gap (answer A), and PROVENANCE.md § Generation (lines 75-82) now records the per-item results as
    required replay output, as the answer says.
  - *Invalid.* I appended 455 bytes of this feature's `tasks.md` (ticked in Studio) to a raw `spec.md` with every
    checkbox flipped. no-copy exits 1 with a 454-char `text copied from specs/018-spec-kit-read-model/tasks.md`. The
    checkbox state hides no copy.
- **Sonar S4036.** `trackedFiles` (no-parse.mjs:51-64) runs the first existing path of the frozen `GIT_LOCATIONS`
  and never `git` from PATH. No git found throws, and both CLIs turn that into exit 2 (no-copy.mjs `main`, fail
  closed). no-copy drops its own copy of the function and imports no-parse's. The `GIT_*` environment filter is kept.
- **Sonar S2871.** The five bare sorts in check.mjs (121, 181, 200, 209) and no-parse.mjs (the entry sort and the tree
  sort) now use `byCodeUnit`, which is the default order. `pnpm contract:generate` leaves the tree clean and
  `contract:check` prints the same counts, so the outputs did not change.
- **Tasks.** Every task of `## Phase 3:` is ticked, T024 to T038. T038's CI record is in measurements.md (R2-02).
- **Scope.** The fix round touches check.mjs, no-copy.mjs, no-parse.mjs, their tests, generate.test.mjs,
  PROVENANCE.md, tasks.md (the T038 tick) and files under `reviews/phase-3/`. All are in the phase's path list.
- **Lenses.**
  - *contract*: as above.
  - *rust-host*: the fix round changes no Rust.
  - *frontend*: nothing under `packages/` changed, so this lens had nothing to judge.
  - *ci-perf*: R2-02. No gate was skipped or weakened, and both checks still fail closed.
  - *docs-hygiene*: PROVENANCE.md's new paragraph holds no absolute or home path, and hygiene is 0. The fixed git
    paths in no-parse.mjs are system locations, not user or temporary paths.

## Test quality

- **Red (368cc29, `red-commits` line `fix-1`, red-fix-1.log exit 1).** Exactly five cases failed, each on an
  assertion and none on a load error:
  - the S2871 source scan found the bare sorts;
  - the ticked-stock-checklist case got exit 1 where it expected 0;
  - the flipped-checkbox copy case got exit 0 where it expected 1, because before the fix no 200-char window
    survived the different marks;
  - the no-copy PATH case got exit 2 where it expected 0;
  - the no-parse PATH case failed because `GIT_LOCATIONS` was not exported.

  All five failed because the behaviour was missing.
- **After red.** `git diff 368cc29..HEAD` on the test files is empty, so no test was changed after red.
- **Assertions.**
  - The ticked-checklist case has a flagged control: without the stock prompt, the same ticked text is a body copy
    naming both files.
  - The flipped-checkbox case asserts the exact corpus and Studio pair.
  - The PATH cases assert exit 0, the exact summary line and that the PATH git never ran. The no-parse case also
    asserts that a missing git fails closed with the locations named.
  - The S2871 case asserts that `check.mjs` and `no-parse.mjs` are in its scan, so it cannot pass on an empty list.

  No case uses skip or only, and none has a conditional assertion.

## Checks run

All ran on candidate 8f27a37 (clean tree; the same code as 7b22550), Node v22.24.0 (the repository pins 22.22.2).

| Command | Result |
|---|---|
| `pnpm contract:generate`, then `git status --porcelain` | exit 0; clean |
| `pnpm contract:check` (twice, timed) | exit 0; `validated 138 documents`; `no-copy: 0 findings (294 corpus files, 1739 Studio files, 189 stock-set files)`; `no-parse: 0 findings (4473 files searched, 6 raw trees)`; 6.0 s each |
| `pnpm test:contract` | exit 0; 462 tests, 462 pass |
| `pnpm hygiene` | exit 0; in sync; `hygiene: 0 finding(s)` |
| `pnpm test:scripts` | exit 0; 1624 tests, 1624 pass |
| `pnpm test:terminology` | exit 0; 15 tests, 15 pass |
| `pnpm lint` | exit 0 |
| `cargo fmt --all --check` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | exit 0 |
| `cargo test -p studio-core --test spec_kit_wire --frozen` | exit 0; 8 passed |
| `node scripts/gate-proof.mjs local --only contract` | exit 0; `contract ok (planted exit 1, 250628 ms)`, 253 s wall |
| no-copy and no-parse timings, ba9a15b against 8f27a37 (disposable worktrees) | see R2-02 |
| boundary probes of the R1-02 fix (disposable worktrees, no commits) | see Contract fidelity |
| `cargo test --workspace` | not run: the fix round changes no Rust, and `check-head.log` at 7b22550 (same code) records every suite green |
| `tdd-check.sh 3` | not rerun (R2-03); the recorded result is `pass` at 7b22550 |
| CI for the fix-round commits (7b22550, 8f27a37) | not observed; none relayed (R2-02) |

## Earlier findings

- **R1-01 (blocking, ci-perf): resolved.** CI run 53108260502 at 749ae47 ran the same code as round 1's candidate
  ba9a15b, 24/24 green (relayed). The contract step took 174 s against the base's 173 s (+1 s; budget +20 s), the
  contract proof leg 357 s against 450 s (-93 s; budget +70 s), and the rust leg 148 s. No budget is exceeded, so
  nothing goes to the operator. measurements.md records the run and T038 is ticked (tasks.md:430). The residual
  observation gap for the fix-round code is R2-02, a note.
- **R1-02 (blocking, contract-fidelity): resolved** under operator answer A, as the fix note says. A red test came
  with it (`red-commits` `fix-1`, 368cc29). The ticked stock checklist is now stock text on every side, and a
  flipped-checkbox copy is still found. The operator accepted the remaining header-line gap in writing (answer A,
  relayed), and PROVENANCE.md now records the per-item results as required replay output. Contract and R12 are
  unchanged, as the answer says (R2-01).
