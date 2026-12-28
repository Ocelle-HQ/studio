# Implementation Plan: Gate rows in approvals.md keep an approved review fresh

**Branch**: `claude/op-026-approvals-staleness` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/026-gate-row-review-freshness/spec.md` (triage 026, #149)

## Summary

The freshness comparison (`story_same_code` in the story extension's `common.sh`, two identical install copies, and
its node port `sameArchitectureContent` in `tooling/speckit/bin/architecture-evidence.mjs`) gets one narrow extra
rule. Two commits keep the same content when, outside the existing review-only paths, the only difference is that
`<feature>/approvals.md` grew by complete gate rows appended at its end. Both implementations do it in two steps.
First, the existing diff, with `<feature>/approvals.md` added to its exclusions, must be empty. Second, the
approvals file is either unchanged, or B's file is A's file followed by gate rows only (D2). The work is test-first:
the red commit holds the #149 reproduction and every staleness guard, in both implementations and end to end. One
phase.

## Technical Context

**Language/Version**: Bash 5 (story scripts, `set -u` style as in `common.sh`), Node.js 24 ESM (`node --test`)

**Primary Dependencies**: git (plumbing only: `diff`, `ls-tree`, `cat-file`), coreutils (`cmp`, `wc`, `tail`,
`mktemp`, `tr`, `od`). No new package.

**Storage**: git objects of the two commits; no files are written to the repository.

**Testing**: `node --test` suites already in `test:scripts` (`architecture-evidence.test.mjs`,
`architecture-gates.test.mjs`) and one new suite `tooling/speckit/test/same-content.test.mjs`, added to
`test:scripts` in `package.json`.

**Target Platform**: Linux CI and developer machines (the existing story script platform).

**Project Type**: flow tooling (governance), not product code.

**Performance Goals**: the common case (no approvals change) costs exactly what it costs today, one `git diff
--quiet`, plus one more `git diff --quiet` on a single path. The gate-row path adds two `ls-tree` and two
`cat-file` calls on files of a few KB.

**Constraints**: fail closed on every error (FR-007); byte-exact comparison; bash and node agree on every input
(FR-005); the two story copies byte-identical (`sync-check.mjs`, FR-008); no change to `record-gate.sh` or the row
format (spec Assumptions).

**Scale/Scope**: 3 source files (2 identical), 3 test files, `package.json` (test list), comments. One phase.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I to VI (screens, boundaries, contracts, a11y, design system, naming) | Flow tooling only. No screen, host, core or `contracts/` change. No FR-018 impact (triage 026). | Pass, not applicable |
| VII Public-repository hygiene | Fixtures use `example.invalid` identities and a fixture operator id. No machine paths, no real operator data in tests. | Pass |
| VIII Test-first, evidence-based acceptance | One phase. The red commit holds every test of D7, red on today's code for the US1 cases (they report stale today), and the US2 guards (green today, kept green). `tdd-check.sh` judges it. | Pass |
| IX Independent review; the operator decides | The rule that decides staleness narrows. Operator approval: triage 026 decision plus the Q1 and Q2 answers (spec decision table), spec gate recorded. The squad's security and ci-perf lenses and the phase review's security and ci-perf lenses judge the guard. | Pass |
| X Signed-off, conventional commits | DCO and conventional commits, as every flow step. | Pass |
| Quality gates | `sync-check.mjs` (copies identical), hygiene, `test:scripts`. CI cost: one small new suite, fixtures reuse one repo per suite where possible (D8). | Pass |

Re-check after Phase 1 design: unchanged. Pass.

## Design decisions

**D1 One rule, applied inside the comparison.** The rule lives in the two comparison functions only, so
`units.sh` (review freshness and the `tdd-check.json` head check), `verdict.sh` (base and `fresh`) and every
`architecture-evidence.mjs` mode (receipt `current`) inherit it with no consumer change (FR-006). No consumer gets
its own exception.

**D2 Algorithm (both implementations, same steps).** Inputs: commits A and B, the feature path F (already validated
by the callers as `specs|ops/NNN-slug`). P = `F/approvals.md`.

1. Both commits exist (unchanged first check). Otherwise: different.
2. `git diff --quiet A B -- . :(exclude)F/reviews :(exclude)<knowledge>/runs :(exclude)P`. Non-empty: different.
   The bash side uses `git diff --quiet` and the node side `git diff --name-only --no-renames`, as today.
3. `git diff --quiet A B -- P` is empty: same (the common case ends here).
4. P is a regular, non-executable file in both: `git ls-tree A -- P` and `git ls-tree B -- P` both start with
   `100644 blob `. Otherwise (missing on one side, symlink, executable, submodule, mode change): different. This
   settles spec check note SPEC-1-03.
5. Read both blobs as bytes (`git cat-file blob A:P`, `B:P`; node with no text decoding, D4). Let a = A's length and
   b = B's length. Need b > a and B's first a bytes equal to A's bytes. Otherwise: different.
6. The suffix S is B's bytes after the first a. S must end in LF (0x0a) and contain no NUL. Otherwise: different.
7. Split S on LF (dropping the empty string after the final LF). Every line must be a gate row (D3). Otherwise:
   different. All lines are gate rows: same.

Any git error, read error or exception at any step: different (FR-007).

**D3 Gate-row grammar, byte-wise.** Both sides match lines as bytes: bash with `LC_ALL=C`, node on the suffix
decoded as `latin1` (one char per byte), so `.`-like classes see the same units. A line is a gate row when it
matches, in full:

```text
^\| ([0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z) \| ([a-z0-9]+(-[a-z0-9]+)*) \| ([a-z]+(-[a-z]+)*) \| human:([A-Za-z0-9._-]{1,64}) \| ([0-9a-f]{40}|[0-9a-f]{64}) \| ([^|]+) \|$
```

with these length limits: gate at most 40 bytes, choice at most 24, note at most 800. These are `record-gate.sh`'s
own checks (`record-gate.sh:34-39`). Note on two of them:

- **HEAD, 40 or 64 hex** (SPEC-1-02). `record-gate.sh` writes `git rev-parse HEAD`, which is 64 hex in a SHA-256
  repository. FR-004 says every row `record-gate.sh` can write must be accepted. That takes precedence over the 40
  in the spec's Terms, which describes this SHA-1 repository. It is the same set as `SHA_RE` in
  `architecture-evidence.mjs`. Recorded as research R-2. If the squad prefers an exact 40, the spec's Terms decide
  and this narrows.
- **Note, any bytes but `|`, LF and NUL, 1 to 800 bytes** (SPEC-1-01). `record-gate.sh` refuses `|` and LF and
  limits the note to 200 characters as bash counts them in the operator's locale, so 200 to 800 bytes in UTF-8. It
  writes `-` for an empty note. It does not refuse CR or other control bytes inside the note, so FR-004 makes the
  comparison accept them too. A CR at the end of a line is still refused, because the line must end in ` |`, and
  that is the spec's Windows-line-endings case. 800 bytes is the largest note `record-gate.sh` can write
  (200 x 4-byte UTF-8), counted the same way on both sides. NUL never reaches a row (bash arguments cannot hold
  NUL), so refusing it narrows nothing `record-gate.sh` writes. Recorded as research R-3.

The cells are separated by ` | `, and no cell may contain `|`, so the split is unambiguous.

**D4 Node reads bytes.** `gitIn` returns decoded text, so `sameArchitectureContent` gets a byte reader next to it.
Either add a `gitBytes(root)` helper beside `gitIn` (the same `execFileSync` with no `encoding`, giving a Buffer)
and pass it as an optional fifth argument, or have the injected `git` take an options flag. The implementer picks
whichever keeps every existing call site unchanged. Comparison: `Buffer.compare(bBuf.subarray(0, a.length), aBuf)
=== 0`. Text decoding for the prefix check is ruled out: invalid UTF-8 decodes to U+FFFD, so two different files
could compare equal.

**D5 Bash helper in `common.sh`.** Add `story_gate_rows_only A B P` (returns 0 only on the D2 steps 4 to 7) and call
it from `story_same_code` after the widened diff. Temporary files go in one `mktemp -d`, removed on every return
path (a `trap … RETURN` local to the function, or explicit cleanup before each return). Byte comparison:
`cmp -s -n "$a" A B`. NUL check: `LC_ALL=C tr -d '\000' < S | cmp -s - S`. Last byte: `tail -c 1 S | od -An -tx1`.
Lines: `while IFS= read -r line` under `LC_ALL=C`, with `[[ $line =~ $re ]]` and the `BASH_REMATCH` lengths. The
same file goes to `.specify/extensions/story/scripts/common.sh` byte for byte.

**D6 Documentation (FR-010; SPEC-1-04).** The rule is described in exactly these places, each naming the other
implementation:

- the comment above `story_same_code` in `common.sh` (both copies);
- the doc comment of `sameArchitectureContent` in `architecture-evidence.mjs` and the "content-equal freshness
  outside review-only paths" provenance line (now with "and gate-row appends to approvals.md");
- `docs/development-workflow.md` line 154, "outside the review-only paths": add one sentence defining the
  review-only paths (`reviews/`, the knowledge run directory, gate rows appended to `approvals.md`);
- this feature's `research.md` R-1 supersedes the review-only path set of mission 012's research R-5. Mission
  012's merged records are not edited (they are evidence of their run). R-5's decision about the landing base is
  unaffected.

**D7 Tests (FR-009), all in the red commit.** Case ids are used in test names.

*Comparison cases*: new suite `same-content.test.mjs`. One fixture repository with the installed `.specify` story
extension and `tooling/speckit/bin`, feature `ops/001-a` with an `approvals.md` made by the real
`record-gate.sh` (operator from `STUDIO_OPERATOR` in the test's child environment only, a fixture id). Base commit
A, then one branch commit per case. Each case runs both `story_same_code` (`bash -c 'source …/common.sh;
story_same_code "$1" "$2" "$3"'`) and `sameArchitectureContent`, and asserts both give the expected answer, which
also checks parity (US3, SC-003):

| Id | Change after A | Expected |
|---|---|---|
| S1 | `record-gate.sh feature approve` (real row) | same |
| S2 | `record-gate.sh plan approve` with a note | same |
| S3 | three gate rows over three commits (compare A to the last) | same |
| S4 | gate row plus a change under `F/reviews/` and the knowledge runs dir | same |
| S5 | a hand-written row with a 64-hex HEAD and a 800-byte UTF-8 note containing a CR mid-note | same |
| T1 | a source file changes | different |
| T2 | a gate row and a source file change in the same commit | different |
| T3 | `spec.md` / `plan.md` / `tasks.md` / `op.md` / `triage.ref` change (one sub-case each) | different |
| T4 | an existing row edited | different |
| T5 | an existing row removed | different |
| T6 | two rows reordered | different |
| T7 | header line changed | different |
| T8 | appended: free text; a row with a 39-hex HEAD; a row with an extra cell; a gate of 41 bytes; a note of 801 bytes; a row ending in CR LF; a row with a trailing space; a row without its final LF; a NUL in the note (one sub-case each) | different |
| T9 | `approvals.md` absent at A, present at B | different |
| T10 | `approvals.md` deleted at B | different |
| T11 | `approvals.md` mode changed to 100755 with a gate row appended | different |
| T12 | A or B is not a commit | different |

*End to end, review*: `architecture-gates.test.mjs` already builds an Andy feature with an approved Renata round, a
current phase receipt and `units.sh`. Add: after the approved round, record `feature approve` with `record-gate.sh`.
Then `units.sh --require-phase 1` and `--require-all` exit 0, `verdict.sh 1` reports `fresh: true`, and
`architecture-check` `phase-status 1` exits 0 (US1 scenarios 1 and 4, SC-001). Counter-case: the same plus a source
change makes `verdict.sh` report `fresh: false` and `units.sh --require-all` exit non-zero.

*End to end, receipt*: in `architecture-evidence.test.mjs`, a current phase receipt stays current after a gate row
commit and goes stale after a non-gate edit of `approvals.md` (US1 scenario 4, US2 scenario 3 for the receipt path).

**D8 CI cost (ci-perf).** One fixture repository per suite where cases can share it: the comparison suite builds the
base once and makes each case a branch from A. The two end-to-end additions reuse the existing suites' fixture
builders. No new CI job, no new workflow step, only the new suite added to `test:scripts`.

**D9 What does not change.** `record-gate.sh`, the row format, the `reviews/` and knowledge exclusions, the landing
base rule (exact equality, R-5), op 017's and mission 014's records, the run-summary staleness noted in ops/017.

## Project Structure

### Documentation (this feature)

```text
specs/026-gate-row-review-freshness/
├── spec.md
├── plan.md              # this file
├── research.md          # R-1 to R-4
├── data-model.md        # gate row, approvals file, gate-only change
├── quickstart.md        # how to check the fix by hand
├── approvals.md
├── triage.ref
└── tasks.md             # /speckit-tasks
```

No `contracts/`: no interface outside the flow tooling changes. The comparison's signature and exit status stay the
same for every caller.

### Source Code (repository root)

```text
tooling/speckit/extensions/story/scripts/common.sh     # story_same_code + story_gate_rows_only
.specify/extensions/story/scripts/common.sh            # byte-identical install copy
tooling/speckit/bin/architecture-evidence.mjs          # sameArchitectureContent, byte reader (D4)
tooling/speckit/test/same-content.test.mjs             # new: S1-S5, T1-T12, both implementations
tooling/speckit/test/architecture-gates.test.mjs       # end to end: units.sh / verdict.sh / phase-status
tooling/speckit/test/architecture-evidence.test.mjs    # receipt current / stale on approvals changes
package.json                                           # add same-content.test.mjs to test:scripts
docs/development-workflow.md                           # review-only paths sentence (D6)
```

**Structure Decision**: flow tooling only. The source and its install copy change together, as every story
extension change does.

## Complexity Tracking

No constitution violations to justify.
