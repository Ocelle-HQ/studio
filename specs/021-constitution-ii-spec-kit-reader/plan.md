# Implementation Plan: Constitution principle II allows the Spec Kit reader

**Branch**: `claude/gov-021-principle-ii` | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/021-constitution-ii-spec-kit-reader/spec.md` (approved 2026-12-22,
`approvals.md`), triage `triage/021-constitution-ii-spec-kit-reader.md`. The operator's decisions D1 to D8, with the
principle II wording (D8) and the surrounding edits (D7) verbatim, are in the spec's decision record.

## Summary

Three edits and one guard:

1. **Constitution** (`.specify/memory/constitution.md`): insert the operator's D8 sentence into principle II right
   after "…files, worktrees or logs.", append the operator's D7 scoping sentence ("The read rules above bind the
   product hosts and their adapters, not Studio's own development flow tooling.") as principle II's last sentence,
   change "(II,
   VII)" in "What this replaces" to "(II, VII; II now also allows the Spec Kit reader)", and set Last Amended to the
   commit date with the version kept at `1.0.0`. All text is copied from the spec's decision record; the orchestrator
   commits it (FR-009).
2. **Review lens** (`tooling/speckit/governance/classes.json`, `lenses.rust-host`): extend the text so reviews in the
   `rust-host` area check the Spec Kitty rule and the Spec Kit allowance (D6 (b), FR-008). The exact text is fixed in
   P2.
3. **Docs**: none expected. The User Story 4 search at the mission base finds no hit that disagrees with the
   amendment (research R4); the search runs again at the final commit (quickstart step 4).
4. **Guard, written first**: a `node:test` file that pins what the amendment must keep and add, so the rule cannot be
   weakened or drift silently later: the Spec Kitty sentence, the D8 sentence and the scoping sentence in principle
   II, principle I unchanged, the "What this replaces" text, the Last Amended date, and the exact `rust-host` lens
   text. The guard file alone is the phase's red commit (constitution VIII); its `test:scripts` entry in
   `package.json` is added by the implementer's green commit.

## Technical Context

**Language/Version**: Markdown (constitution), JSON (`classes.json`), Node.js ESM test (`.mjs`) on the repository's
pinned Node (`engines.node`); no new runtime.

**Primary Dependencies**: none new. `node:test`, `node:assert/strict`, `node:fs`.

**Storage**: N/A (files in the repository).

**Testing**: `node --test tooling/speckit/test/constitution-ii.test.mjs`, added to `test:scripts` in `package.json`
next to the other `tooling/speckit/test/*.test.mjs` files by the implementer's green commit (the red run does not
need the entry: `story-test.sh` runs every tracked `*.test.mjs`); `npm run hygiene` (sync check and hygiene
scanner).

**Target Platform**: the CI `test:scripts` and hygiene jobs, and local runs.

**Project Type**: governance text and flow tooling.

**Performance Goals**: N/A (one small test file).

**Constraints**: the constitution text is the operator's verbatim (FR-009); only the orchestrator commits
`.specify/memory/constitution.md` (scope check denies it to the implementer); no other principle changes (FR-011);
`.kittify/charter/` and GitHub issue text are untouched; `classes.json` keeps parsing and `sync-check.mjs` stays in
sync (classes.json has no installed copy, research R3).

**Scale/Scope**: about four lines of constitution, one lens string, one test file, one `package.json` line.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I Screens perform no I/O | Principle I's text is untouched and pinned by the guard. The allowance names a host adapter only. | Pass |
| II Host and app boundaries | The subject of the change. The Spec Kitty sentence stays word for word (pinned); the allowance is the operator's D8 text; the rest of II is unchanged apart from the operator's D7 scoping sentence, which scopes only the read rules, so the binding and Host/Origin rules keep their reach over every host server. | Pass (amended by this change) |
| VII Public-repository hygiene | No paths, ids or private references in any new text; hygiene gate on every commit. | Pass |
| VIII Test-first, evidence | The guard test alone is the red commit; the green commits are the lens text with the `test:scripts` entry (implementer) and the constitution commit (orchestrator). The implementer's stop with the guard red on G2, G3, G6 and G7 only is an approved deviation (Phasing). Operator decisions carry date and relay in the spec and the operator id in `approvals.md`. | Pass |
| IX Independent review; the operator decides | Class governance-security: spec check, five-lens squad, analysis, phase review (security, rust-host, docs-hygiene), landing review; the wording is the operator's; the operator merges. | Pass |
| X Signed-off, conventional commits | Every commit `-s`, conventional subject, the orchestrator's constitution commit included. | Pass |
| Governance: amendments | A pull request labelled governance-security, with the amendment, its rationale and limits in the description (FR-010), and operator approval. | Pass |

Re-check after design (and after squad round 1): unchanged. The design adds one test file and one `package.json`
script entry, and no new dependency or surface.

## Design

### P1. Guard test (`tooling/speckit/test/constitution-ii.test.mjs`)

Reads `.specify/memory/constitution.md` and `tooling/speckit/governance/classes.json` from the repository root and
splits the constitution into sections by `### ` / `## ` headings. The constitution is hard-wrapped, and its sentences
span lines. Before G1 to G4 and G6, the guard collapses every run of whitespace (line breaks included) to one space,
both in the section text and in the expected literals, so the line layout never affects a check. Assertions (each a
separate `test`):

| # | Assertion | Spec |
|---|---|---|
| G1 | Principle II contains the Spec Kitty sentence exactly as at the mission base: "The hosts read Spec Kitty state only through published contracts and documented `--json` CLI verbs, never by parsing another tool's files, worktrees or logs." | FR-003, US2 |
| G2 | The sentence right after G1 is the D8 text, character for character as in the spec's decision record. | FR-001, FR-002, FR-009, SC-003 |
| G3 | The last sentence of principle II is the operator's D7 scoping sentence: "The read rules above bind the product hosts and their adapters, not Studio's own development flow tooling." | FR-006 |
| G4 | The other sentences of principle II (I/O only in adapters; binding and Host/Origin checks; the architectural-change sentence) are present word for word as at the base. | FR-005, SC-002 |
| G5 | Principle I is byte-identical to its text at the mission base (held as a literal in the test). | FR-004, US3 |
| G6 | "What this replaces" contains "(II, VII; II now also allows the Spec Kit reader)" and no longer contains "(II, VII)," as before. | FR-007 |
| G7 | `**Last Amended**:` on the version line is an ISO date no earlier than 2026-12-22. The guard does not pin the version number, so a later, unrelated amendment that bumps it does not fail; D5 ("stays `1.0.0`") is checked once in quickstart step 3 and the phase review. | FR-007 |
| G8 | `lenses["rust-host"]` in `classes.json` equals the exact string of P2. | FR-008, D6 |
| G9 | The number of `### ` principle headings is unchanged (ten, I to X). | FR-011 |

The expected strings are literals in the test, copied from the spec's decision record; the test does not read the
spec at run time, so a later edit of the spec cannot move the pin. At the base, G2, G3, G6, G7 (date) and G8 fail on
an assertion: the red commit is valid red (exit 1, not a crash). G1, G4, G5 and G9 pass at the base and at HEAD.

### P2. Lens text (`classes.json`)

`lenses.rust-host` becomes exactly this string (its current text, unchanged, followed by one space and the new
clause). The implementer copies it into `classes.json`, and G8 asserts it character for character:

```text
Rust and Tauri/axum hosts: loopback binding, Host and Origin checks, supervision and panics, error paths; red tests live in tests/. Principle II read rules: hosts read Spec Kitty state only through published contracts and documented --json CLI verbs, never by parsing kitty-specs/, .kittify/, Spec Kitty worktrees or logs; only the Spec Kit reader adapter reads a Spec Kit project's .specify/ directory and feature folders, read-only, and never executes the project's content; no other adapter reads Spec Kit files; checking that a .specify/ or .kittify/ marker exists is not reading state, and any adapter may do it. At the reader's spawn site, check that it calls only specify --json verbs that report state (never workflow run or workflow resume) and that it sets the child's environment and working directory itself (SPECIFY_INIT_DIR is set or cleared, never inherited).
```

It covers the Spec Kitty rule, "only the Spec Kit reader", read-only, no execution, the marker check (D3 (ii)) and
the spawn-site checks. The "no other adapter" clause names Spec Kit files only, so it never narrows the Spec Kitty
route of the first clause, and the marker check is open to any adapter, whichever marker it looks for (FR-001a). The
spawn-site checks exist because in Spec Kit v1.4.8 `workflow run` and `workflow resume` run a project's shell steps
and step packages, and the CLI resolves its project from `SPECIFY_INIT_DIR` before the working directory. The string is flow
configuration, not constitution text, so it is fixed here and reviewed with the plan rather than chosen by the
operator (D6 chose that it exists, not its words); the phase review's security and docs-hygiene lenses check it
against the constitution.

### P3. Constitution edit (orchestrator)

After the implementer's commits, the orchestrator applies the four edits of the Summary with the text copied from the
spec's decision record. The inserted text is wrapped like the rest of the file and has the same characters as the
decision record apart from line breaks; the guard's whitespace rule (P1) makes the wrapping irrelevant to the checks.
It commits
`docs(constitution): amend principle II for the Spec Kit reader (#99)`, signed off, alone. The commit is a green
commit of the phase: the guard passes at HEAD afterwards. The orchestrator then ticks its task in `tasks.md`.

### P4. Spec notes from check 2 (resolved in the squad fix)

The operator directed that SPEC-2-01 to SPEC-2-03 are fixed in the plan squad. Squad round 1 fixed them: SC-002
exempts the D7 scoping sentence and carries FR-005's clause (SPEC-2-01); User Story 4 holds one exact, case-sensitive
search command whose `\(II[,)]` pattern finds "(II, VII" (SPEC-2-02); and the spec's Terms define "feature folders" in
D8 as a Spec Kit project's feature folders (`specs/<NNN-name>/` by default, never `kitty-specs/`), with US2 scenario 2
pointing at it (SPEC-2-03).

## Project Structure

### Documentation (this feature)

```text
specs/021-constitution-ii-spec-kit-reader/
├── spec.md
├── plan.md              # this file
├── research.md          # R1 to R5
├── data-model.md        # the constitution sections and the lens entry the change touches
├── quickstart.md        # validation steps
├── approvals.md         # operator gates
├── triage.ref
├── checklists/requirements.md
├── reviews/             # spec checks, squad rounds, phase reviews
└── tasks.md             # /speckit-tasks
```

No `contracts/`: the change has no external interface.

### Source Code (repository root)

```text
.specify/memory/constitution.md          # P3, orchestrator only
tooling/speckit/governance/classes.json  # P2, lenses.rust-host
tooling/speckit/test/constitution-ii.test.mjs   # P1, new
package.json                             # test:scripts gains the new test file (implementer's green commit)
```

**Structure Decision**: the guard lives with the flow's other governance tests in `tooling/speckit/test/` and runs in
`test:scripts`, which CI already runs.

## Phasing

One phase. The orchestrator runs it by hand, not through the `studio-story` workflow's `batches` loop, because that
loop goes from `implement` straight to `tdd-check` and leaves no place for the constitution commit (operator
decision on PLAN-CORRECTNESS-1-002, option b):

1. Red (implementer, `red.sh`): only `tooling/speckit/test/constitution-ii.test.mjs`. A red commit may change only
   test files (`story-config.yml` `test_pathspec`), so it holds no `package.json` change. The guard fails on G2, G3,
   G6, G7 and G8.
2. Green (implementer): the `rust-host` lens text of P2 in `tooling/speckit/governance/classes.json` and the
   guard's `test:scripts` entry in `package.json`. The guard still fails on G2, G3, G6 and G7, and only on those,
   until step 3; the implementer reports that and stops. This is an approved deviation from step 8 of
   `speckit.story.implement` ("All tests must pass"); `tasks.md` records it as such on the green task.
3. Green (orchestrator): after the implementer's report and before `tdd-check.sh 1`, the constitution edit of P3
   (operator text), committed alone.
4. `tdd-check.sh 1` (tests pass at HEAD), then the phase review. The constitution commit is inside the review's
   `base..HEAD` diff.

## Complexity Tracking

None.
