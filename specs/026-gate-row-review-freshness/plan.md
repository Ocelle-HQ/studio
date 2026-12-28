# Implementation Plan: Gate rows in approvals.md keep an approved review fresh

**Branch**: `claude/op-026-approvals-staleness` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/026-gate-row-review-freshness/spec.md` (triage 026, #149)

## Summary

The freshness comparison (`story_same_code` in the story extension's `common.sh`, two identical install copies, and
its node port `sameArchitectureContent` in `tooling/speckit/bin/architecture-evidence.mjs`) gets one narrow extra
rule. Two commits keep the same content when, outside the existing review-only paths, the only difference is that
`<feature>/approvals.md` grew by complete gate rows appended at its end. Both implementations do it in two steps.
First, the existing diff, with `<feature>/approvals.md` added to its exclusions, must be empty. Second, the
approvals file is either unchanged, or B's file is A's file followed by gate rows only (D2). The comparison is
one-way (A the reference commit, B the judged commit), so `units.sh` passes the review head first (D1). No delegated
role may write `approvals.md`: `scope-check.sh` treats it as an operator record (D10). The work is test-first: the
red commit holds the #149 reproduction and every staleness guard, in both implementations and end to end. One
phase.

## Technical Context

**Language/Version**: Bash 5 (story scripts, `set -u` style as in `common.sh`), Node.js 22 ESM (`node --test`; `package.json` engines and
`.nvmrc` pin 22.22.2)

**Primary Dependencies**: git (plumbing only: `diff`, `ls-tree`, `cat-file`, `rev-parse --show-object-format`),
coreutils (`cmp`, `wc`, `tail`, `mktemp`, `tr`, `od`). No new package.

**Storage**: git objects of the two commits; no files are written to the repository.

**Testing**: `node --test` suites already in `test:scripts` (`architecture-evidence.test.mjs`,
`architecture-gates.test.mjs`, `sync-check.test.mjs`) and one new suite `tooling/speckit/test/same-content.test.mjs`,
added to `test:scripts` in `package.json` in the green commit (D7).

**Target Platform**: Linux CI and developer machines (the existing story script platform).

**Project Type**: flow tooling (governance), not product code.

**Performance Goals**: the common case (no approvals change) costs exactly what it costs today, one `git diff
--quiet`, plus one more diff on a single path. The gate-row path adds one `rev-parse`, two `ls-tree` and two
`cat-file` calls on files of a few KB.

**Constraints**: fail closed on every error (FR-007); byte-exact comparison; bash and node agree on every input
while `story-config.yml` keeps `knowledge_dir` at its default (FR-005; the knowledge-run path is a parity limit that
predates this mission, D9); the two story copies byte-identical (`sync-check.mjs`, FR-008); no change to
`record-gate.sh` or the row format (spec Assumptions).

**Scale/Scope**: 6 source files (`common.sh` and `units.sh`, two identical copies each, `architecture-evidence.mjs`,
`scope-check.sh`), 4 test files, `package.json` (test list), one doc. One phase.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I to VI (screens, boundaries, contracts, a11y, design system, naming) | Flow tooling only. No screen, host, core or `contracts/` change. No FR-018 impact (triage 026). | Pass, not applicable |
| VII Public-repository hygiene | Fixtures use `example.invalid` identities and a fixture operator id. No machine paths, no real operator data in tests. | Pass |
| VIII Test-first, evidence-based acceptance | One phase. The red commit holds every test of D7 and only tests: red on today's code for the US1 cases (they report stale today), the landing re-run case, the scope-check refusal of `approvals.md` and the `test:scripts` listing check; the US2 guards are green today and kept green. `package.json` changes in the green commit (D7). `tdd-check.sh` judges it. | Pass |
| IX Independent review; the operator decides | The rule that decides staleness narrows. Operator approval: triage 026 decision plus the Q1 and Q2 answers, the spec gate, and the four round-1 fork decisions (spec decision tables). The narrowing's precondition, a single writer of `approvals.md`, is enforced for delegated roles (D10). The squad's security and ci-perf lenses and the phase review's security and ci-perf lenses judge the guard. | Pass |
| X Signed-off, conventional commits | DCO and conventional commits, as every flow step. | Pass |
| Quality gates | `sync-check.mjs` (copies identical), hygiene, `test:scripts` with a check that every tracked `tooling/speckit/test/*.test.mjs` is listed. CI cost: one small new suite, fixtures reuse one repo per object format (D8). | Pass |

Re-check after Phase 1 design and squad round 1: Pass. VIII and IX rows updated for the round-1 fixes and fork
decisions; no principle changes status.

## Design decisions

**D1 One rule, applied inside the comparison; one argument order.** The rule lives in the two comparison functions
only, so `units.sh` (review freshness and the `tdd-check.json` head check), `verdict.sh` (base and `fresh`) and every
`architecture-evidence.mjs` mode (receipt `current`) inherit it (FR-006). No consumer gets its own exception.

The comparison is one-way (spec Terms, FR-012; operator decision (a) on PLAN-FRESH-1-001): A is the reference
commit, B the commit judged against it, and gate rows may only be added from A to B. The call sites, with their
order after this change:

| Call site | A (reference) | B (judged) | Change |
|---|---|---|---|
| `units.sh:82` (tdd-check head check) | round head `$rhead` | `tdd-check.json` head `$thead` | swapped from `"$thead" "$rhead"` |
| `verdict.sh:40` (round base) | round `base` field | phase `base.sha` | none |
| `verdict.sh:58` (`fresh`) | round `head` | phase end (next base or HEAD) | none |
| `receiptCurrent` head (`architecture-evidence.mjs`) | `r.head` | `expected.head` | none |
| `receiptCurrent` base, phase stage | `r.base` | `expected.base` | none |

`units.sh:82` is swapped because landing records `feature approve` and then re-runs `tdd-check.sh N`
(ocelle-land step 7), which writes the new HEAD, holding the gate row, as `tdd-check.json`'s head, while the round
files keep their earlier heads (`fold-history.sh` does not remap them). With the old order A would hold the extra
row and the pair would be different, so #149 would still fail landing. The swap is in both `units.sh` copies. The
mirror case, a gate row recorded after `tdd-check.sh` and before the round's head, stays stale as it is today; no
story workflow step records an `approvals.md` gate there, and re-running `tdd-check.sh` clears it (spec Edge Cases).

**D2 Algorithm (both implementations, same steps).** Inputs: commits A and B, the feature path F (already validated
by the callers as `specs|ops/NNN-slug`). P = `F/approvals.md`.

1. Both commits exist (unchanged first check). Otherwise: different.
2. `git diff --quiet A B -- . :(exclude)F/reviews :(exclude)<knowledge>/runs :(exclude)P`. Non-empty: different.
   The bash side uses `git diff --quiet` and the node side `git diff --name-only --no-renames` with empty output,
   as today.
3. The approvals path alone: bash `git diff --quiet A B -- P`, node `git diff --name-only --no-renames A B -- P`
   with empty output (the node `git` throws on a non-zero exit, so `--quiet` is not used there). Empty: same (the
   common case ends here).
4. P is a regular, non-executable file in both: `git ls-tree A -- P` and `git ls-tree B -- P` both start with
   `100644 blob `. Otherwise (missing on one side, symlink, executable, submodule, mode change): different. This
   settles spec check note SPEC-1-03.
5. Read both blobs as bytes (`git cat-file blob A:P`, `B:P`; node with no text decoding, D4). Let a = A's length and
   b = B's length. Need a == 0 or A's last byte 0x0a (LF), b > a, and B's first a bytes equal to A's bytes.
   Otherwise: different.
6. The suffix S is B's bytes after the first a. S must end in LF (0x0a) and contain no NUL. Otherwise: different.
7. The HEAD length H: `git rev-parse --show-object-format` gives `sha1` (H = 40) or `sha256` (H = 64). Any other
   output or an error: different.
8. Split S on LF (dropping the empty string after the final LF). Every line must be a gate row (D3) with a HEAD of
   exactly H hex. Otherwise: different. All lines are gate rows: same.

Any git error, read error or exception at any step: different (FR-007).

**D3 Gate-row grammar, byte-wise.** Both sides match lines as bytes: bash with `LC_ALL=C`, node on the suffix
decoded as `latin1` (one char per byte), so classes see the same units. A line is a gate row when it matches, in
full (`H` from D2 step 7; `CTL` is the byte range 0x00-0x1F plus 0x7F, written in bash with `$'...'` escapes and in
node with `\x00-\x1f\x7f`):

```text
^\| ([0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]Z) \| ([a-z0-9]+(-[a-z0-9]+)*) \| ([a-z]+(-[a-z]+)*) \| human:([A-Za-z0-9._-]{1,64}) \| ([0-9a-f]{H}) \| ([^|CTL]+) \|$
```

with these further limits: gate at most 40 bytes and not `architecture`, choice at most 24 bytes, note at most 1200
bytes and at most 200 bytes outside 0x80-0xBF. The gate and choice limits are `record-gate.sh`'s own checks
(`record-gate.sh:34-35`). Notes on four fields:

- **Time.** `record-gate.sh:104` writes `date -u +%Y-%m-%dT%H:%M:%SZ`, so month 01-12, day 01-31, hour 00-23,
  minute and second 00-59 (PLAN-SECURITY-1-004). Calendar validity (31 February) is not checked; `date` never
  writes such a value and the bound is still no wider in any field.
- **Gate not `architecture`.** `record-gate.sh:25-31` and `:45-95` route gate `architecture` to a decision record
  under `reviews/` and exit before writing `approvals.md`, so no such row is ever written there (FR-004 "no wider").
- **HEAD, the repository's object format** (operator decision (c) on PLAN-CORRECTNESS-1-004; spec Terms amended).
  `record-gate.sh` writes `git rev-parse HEAD`: 40 hex in a SHA-1 repository, 64 in a SHA-256 one. Both sides read
  `git rev-parse --show-object-format` in the repository of A and B and accept exactly that length, so a 64-hex
  HEAD in this SHA-1 repository is not a gate row. Recorded as research R-2.
- **Note** (SPEC-1-01; PLAN-CORRECTNESS-1-003, PLAN-FRESH-1-002, operator decision (a) on PLAN-SECURITY-1-002).
  `record-gate.sh:37` refuses `|` and LF and limits the note to 200 characters as bash counts them in the
  operator's locale; it writes `-` for an empty note. A byte outside 0x80-0xBF starts a character in every locale
  bash counts in, so "at most 200 such bytes" is never more than bash's count and refuses a 201-byte ASCII note as
  `record-gate.sh` does; both sides count it the same way (bash `LC_ALL=C tr -d '\200-\277' | wc -c` or the
  `BASH_REMATCH` string with the continuation bytes removed, node on the latin1 string). glibc's UTF-8 decoder
  counts the legacy 5- and 6-byte forms as one character, so `record-gate.sh` accepts up to 200 x 6 = 1200 bytes;
  that is the byte cap. C0 controls and DEL are refused although `record-gate.sh` does not refuse them (FR-004 as
  amended): a CR or an ESC sequence could disguise a row in rendered or terminal views of the record, and nothing
  in the flow writes them. CR at the end of a line (the Windows-line-endings case) and NUL fall under the same
  class. Recorded as research R-3.

The cells are separated by ` | `, and no cell may contain `|`, so the split is unambiguous.

**D4 Node reads bytes; the interface is fixed.** `gitIn` returns decoded text and carries its root in a closure, so
the byte reader is passed in. The signature becomes `sameArchitectureContent(git, feature, a, b, gitBytes)`:

- `gitBytes` is a required function with the same argument list as `git` that returns a Buffer. When it is
  missing or not a function, any case that reaches D2 step 4 is different (fail closed); the common case (steps 1
  to 3) does not need it.
- `architecture-evidence.mjs` adds `gitBytes(root)` beside `gitIn(root)` (the same `execFileSync` from the same
  fixed git location, no `encoding`) and line 316 becomes
  `const same = (a, b) => sameArchitectureContent(git, feature, a, b, gitBytes(root));`. That is the only
  production caller. `gitBytes` is not exported.
- Comparison: A's last byte `aBuf[aBuf.length - 1] === 0x0a` (or `aBuf.length === 0`), then
  `Buffer.compare(bBuf.subarray(0, aBuf.length), aBuf) === 0`. Text decoding for the prefix check is ruled out:
  invalid UTF-8 decodes to U+FFFD, so two different files could compare equal.

**D5 Bash helper in `common.sh`.** Add `story_gate_rows_only A B P` (returns 0 only on the D2 steps 4 to 8) and
call it from `story_same_code` after the widened diff. Temporary files go in one `mktemp -d`. The helper's body runs
in a subshell (`story_gate_rows_only() ( ... )`) with an `EXIT` trap that removes the directory, or removes it
explicitly before each return; a `RETURN` trap is not used, because in bash it is not local to the function: it
stays installed after the function returns, fires again in the callers and aborts `units.sh` and `verdict.sh`
under `set -u` (PLAN-CORRECTNESS-1-001). Byte comparison: `cmp -s -n "$a" A B`. NUL check:
`LC_ALL=C tr -d '\000' < S | cmp -s - S`. Last bytes of A and S: `tail -c 1 F | od -An -tx1`. Lines:
`while IFS= read -r line` under `LC_ALL=C`, with `[[ $line =~ $re ]]` and the `BASH_REMATCH` lengths. The same file
goes to `.specify/extensions/story/scripts/common.sh` byte for byte.

**D6 Documentation (FR-010; SPEC-1-04).** The rule is described in exactly these places, each naming the other
implementation:

- the comment above `story_same_code` in `common.sh` (both copies), including the one-way argument order;
- the doc comment of `sameArchitectureContent` in `architecture-evidence.mjs` and the "content-equal freshness
  outside review-only paths" provenance line (now with "and gate-row appends to approvals.md");
- `docs/development-workflow.md` line 154, "outside the review-only paths": add one sentence defining the
  review-only paths (`reviews/`, the knowledge run directory, gate rows appended to `approvals.md`); and the
  scope-check paragraph (line 85): `approvals.md` is an operator record no role may write (D10);
- this feature's `research.md` R-1 supersedes the review-only path set of mission 012's research R-5. Mission
  012's merged records are not edited (they are evidence of their run). R-5's decision about the landing base is
  unaffected.

**D7 Tests (FR-009).** All tests are in the red commit, which holds only test files (`tooling/speckit/test/**` is
in `test_pathspec`). The `test:scripts` entry for the new suite goes in the green commit: `package.json` is neither
in `test_pathspec` nor in the feature directory, so `tdd-check.sh:80-82` would refuse a red commit holding it, and
`story-test.sh` already runs every tracked `*.test.mjs`. The red tests import only symbols that exist today
(`sameArchitectureContent` and the existing test helpers): importing a missing export raises a `SyntaxError`, which
`story-test.sh:41` classes as unusable evidence instead of red. Case ids are used in test names.

*Comparison cases*: new suite `same-content.test.mjs`. One fixture repository with the installed `.specify` story
extension and `tooling/speckit/bin`, feature `ops/001-a` with an `approvals.md` made by the real
`record-gate.sh` (operator from `STUDIO_OPERATOR` in the test's child environment only, a fixture id). Base commit
A, then one branch commit per case. Each case runs both `story_same_code` (`bash -c 'set -euo pipefail; source
…/common.sh; story_same_code "$1" "$2" "$3"'`) and `sameArchitectureContent(gitText, F, a, b, gitBytes)`, where the
suite's own injected readers are `gitText = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' })` and
`gitBytes = (...args) => execFileSync('git', args, { cwd })`. It asserts both give the expected answer, which also
checks parity (US3, SC-003). On today's code the fifth argument is ignored and every gate-row case reports
different, so the S cases are red and the T cases green.

| Id | Change after A (compare A, B unless noted) | Expected |
|---|---|---|
| S1 | `record-gate.sh feature approve` (real row) | same |
| S2 | `record-gate.sh plan approve` with a note | same |
| S3 | three gate rows over three commits (compare A to the last) | same |
| S4 | gate row plus a change under `F/reviews/` and the knowledge runs dir | same |
| S5 | a hand-written row with a 40-hex HEAD and a note of 200 four-byte UTF-8 characters (800 bytes) | same |
| S6 | a hand-written row whose note is 200 copies of the 6-byte legacy form `\xfc\x84\x80\x80\x80\x80` (1200 bytes; `record-gate.sh` accepts it under `C.UTF-8`) | same |
| S7 | second fixture repository made with `git init --object-format=sha256`: `record-gate.sh feature approve` (a 64-hex row) | same |
| T1 | a source file changes | different |
| T2 | a gate row and a source file change in the same commit | different |
| T3 | `spec.md` / `plan.md` / `tasks.md` / `op.md` / `triage.ref` change (one sub-case each) | different |
| T4 | an existing row edited | different |
| T5 | an existing row removed | different |
| T6 | two rows reordered | different |
| T7 | header line changed | different |
| T8 | appended (one sub-case each): free text; a 39-hex HEAD; a 64-hex HEAD in the SHA-1 fixture; a 40-hex HEAD in the SHA-256 fixture of S7; an extra cell; a gate of 41 bytes; gate `architecture`; month 13; hour 24; a note of 201 ASCII bytes; a note of 1201 bytes with at most 200 bytes outside 0x80-0xBF; a CR mid-note; an ESC sequence in the note; a row ending in CR LF; a trailing space; a row without its final LF; a NUL in the note; A's `approvals.md` without a final LF and a valid gate row appended at B | different |
| T9 | `approvals.md` absent at A, present at B | different |
| T10 | `approvals.md` deleted at B | different |
| T11 | `approvals.md` mode changed to 100755 with a gate row appended | different |
| T12 | A or B is not a commit | different |
| T13 | S1 compared in reverse (B as A, A as B): gate row removed | different |
| T14 | S1 through `sameArchitectureContent` without the fifth argument (node only) | different |
| T15 | S1 through `story_same_code` sourced under `set -euo pipefail`: afterwards `trap -p RETURN` prints nothing and the calling script runs on to its next line (bash only) | guard |

*End to end, review*: `architecture-gates.test.mjs` already builds an Andy feature with an approved Renata round, a
current phase receipt, a `tdd-check.json` written with head = HEAD (as `tdd-check.sh:38` does) and `units.sh`. Add:

- E1: after the approved round, record `feature approve` with `record-gate.sh`. Then `units.sh --require-phase 1`
  and `--require-all` exit 0, `verdict.sh 1` reports `fresh: true`, and `architecture-check` `phase-status 1`
  exits 0 (US1 scenarios 1 and 4, SC-001).
- E2 (landing re-run, US1 scenario 5): E1, then `tdd-check.json` rewritten with head = the new HEAD, which holds the
  gate row, as ocelle-land step 7's `tdd-check.sh N` re-run writes it; once without and once after `fold-history.sh`
  landing. `units.sh --require-all` exits 0 both times. Red today (and red with the rule but the old `units.sh:82`
  order).
- E3 (counter-cases): E1 plus a source change makes `verdict.sh` report `fresh: false` and `units.sh --require-all`
  exit non-zero; and a round whose head holds a gate row that a later commit removes, with `tdd-check.json`
  rewritten at that later HEAD, makes `units.sh --require-all` exit non-zero.

*End to end, receipt*: in `architecture-evidence.test.mjs`, through the CLI (so the `gitBytes(root)` wiring at line
316 is covered), a current phase receipt stays current after a gate row commit and goes stale after a non-gate edit
of `approvals.md` (US1 scenario 4, US2 scenario 3 for the receipt path).

*Scope check* (D10): in `architecture-gates.test.mjs`, beside the decision-record test, every role of `ROLES`
refuses `specs/012-x/approvals.md` and `ops/013-y/approvals.md` (exit 1, the path in `outside`). Red today for
`implement` and `planner`.

*Test list* (PLAN-CI-PERF-1-001): in `sync-check.test.mjs`, every tracked `tooling/speckit/test/*.test.mjs` is named
in `package.json`'s `test:scripts`, since CI runs only that list. Red at the red commit (the new suite is not listed
yet), green after the green commit adds it.

**D8 CI cost (ci-perf).** One fixture repository per object format in the comparison suite: the SHA-1 base is built
once and each case is a branch from A; the SHA-256 repository holds S7 and its T8 sub-case. Cases run serially, as
`node:test` runs one file's tests by default. The end-to-end and scope additions reuse the existing suites' fixture
builders. No new CI job, no new workflow step, only the new suite added to `test:scripts`.

**D9 What does not change, and known limits.** `record-gate.sh`, the row format, the `reviews/` and knowledge
exclusions, the landing base rule (exact equality, R-5), op 017's and mission 014's records, the run-summary
staleness noted in ops/017. Parity limit outside this mission: bash reads the knowledge run path from
`story-config.yml` (`knowledge_dir`), node hard-codes `knowledge/speckit-flows/runs`; they agree while the config
keeps the default, and S4 uses that default.

**D10 Single writer of `approvals.md`, enforced for delegated roles** (FR-011; operator decision (a) on
PLAN-ARCHITECTURE-1-001). The narrowed rule relies on `record-gate.sh` being the only writer. `scope-check.sh` adds
`*/approvals.md` to its `operator` set, so it is in the denied list of `planner` and `implement`, and adds it to the
denied list of every other role, as `$decisions` is. No role step writes `approvals.md` legitimately:
`record-gate.sh` runs from the orchestrator between delegations, after one step's scope check and before the next
step's `BASE` is taken (ocelle-run and ocelle-land take `BASE` right before each delegation). The orchestrator and the operator stay trusted, as the
constitution's procedural role separation assumes.

## Project Structure

### Documentation (this feature)

```text
specs/026-gate-row-review-freshness/
├── spec.md
├── plan.md              # this file
├── research.md          # R-1 to R-6
├── data-model.md        # gate row, approvals file, gate-only change
├── quickstart.md        # how to check the fix by hand
├── approvals.md
├── triage.ref
└── tasks.md             # /speckit-tasks
```

No `contracts/`: no interface outside the flow tooling changes. `story_same_code`'s signature and exit status stay
the same; `units.sh:82` swaps its arguments (D1). `sameArchitectureContent` gains a required fifth argument, and its
only production caller (`architecture-evidence.mjs:316`) changes with it (D4).

### Source Code (repository root)

```text
tooling/speckit/extensions/story/scripts/common.sh     # story_same_code + story_gate_rows_only
.specify/extensions/story/scripts/common.sh            # byte-identical install copy
tooling/speckit/extensions/story/scripts/units.sh      # line 82: review head first (D1)
.specify/extensions/story/scripts/units.sh             # byte-identical install copy
tooling/speckit/bin/architecture-evidence.mjs          # sameArchitectureContent(..., gitBytes), gitBytes(root), line 316 (D4)
tooling/speckit/bin/scope-check.sh                     # */approvals.md is an operator record (D10)
tooling/speckit/test/same-content.test.mjs             # new: S1-S7, T1-T15, both implementations
tooling/speckit/test/architecture-gates.test.mjs       # E1-E3 end to end; scope-check refuses approvals.md
tooling/speckit/test/architecture-evidence.test.mjs    # receipt current / stale on approvals changes, via the CLI
tooling/speckit/test/sync-check.test.mjs               # every tooling/speckit/test/*.test.mjs is in test:scripts
package.json                                           # add same-content.test.mjs to test:scripts (green commit)
docs/development-workflow.md                           # review-only paths sentence, approvals.md in scope check (D6)
```

**Structure Decision**: flow tooling only. The source and its install copy change together, as every story
extension change does.

## Complexity Tracking

No constitution violations to justify.
