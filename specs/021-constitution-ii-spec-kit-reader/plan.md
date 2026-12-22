# Implementation Plan: Constitution principle II allows the Spec Kit reader

**Branch**: `claude/gov-021-principle-ii` | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/021-constitution-ii-spec-kit-reader/spec.md` (approved 2026-12-22,
`approvals.md`), triage `triage/021-constitution-ii-spec-kit-reader.md`. The operator's decisions D1 to D8, with the
principle II wording (D8) and the surrounding edits (D7) verbatim, are in the spec's decision record.

## Summary

Three edits and one guard:

1. **Constitution** (`.specify/memory/constitution.md`): insert the operator's D8 sentence into principle II right
   after "…files, worktrees or logs.", append the D7 scoping sentence as principle II's last sentence, change "(II,
   VII)" in "What this replaces" to "(II, VII; II now also allows the Spec Kit reader)", and set Last Amended to the
   commit date with the version kept at `1.0.0`. All text is copied from the spec's decision record; the orchestrator
   commits it (FR-009).
2. **Review lens** (`tooling/speckit/governance/classes.json`, `lenses.rust-host`): extend the text so reviews in the
   `rust-host` area check the Spec Kitty rule and the Spec Kit allowance (D6 (b), FR-008).
3. **Docs**: none expected. The User Story 4 search at the mission base finds no doc citing principle II (research
   R4); the search runs again at the final commit (quickstart step 4).
4. **Guard, written first**: a `node:test` file that pins what the amendment must keep and add, so the rule cannot be
   weakened or drift silently later: the Spec Kitty sentence, the D8 sentence and the scoping sentence in principle
   II, principle I unchanged, the "What this replaces" text, the version, and the `rust-host` lens naming both rules.
   It is the phase's red commit (constitution VIII).

## Technical Context

**Language/Version**: Markdown (constitution), JSON (`classes.json`), Node.js ESM test (`.mjs`) on the repository's
pinned Node (`engines.node`); no new runtime.

**Primary Dependencies**: none new. `node:test`, `node:assert/strict`, `node:fs`.

**Storage**: N/A (files in the repository).

**Testing**: `node --test tooling/speckit/test/constitution-ii.test.mjs`, added to `test:scripts` in `package.json`
next to the other `tooling/speckit/test/*.test.mjs` files; `npm run hygiene` (sync check and hygiene scanner).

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
| II Host and app boundaries | The subject of the change. The Spec Kitty sentence stays word for word (pinned); the allowance is the operator's D8 text; the rest of II is unchanged apart from the operator-approved scoping sentence. | Pass (amended by this change) |
| VII Public-repository hygiene | No paths, ids or private references in any new text; hygiene gate on every commit. | Pass |
| VIII Test-first, evidence | The guard test is the red commit; the green commits are the lens text and the orchestrator's constitution commit. Operator decisions carry date and relay in the spec and the operator id in `approvals.md`. | Pass |
| IX Independent review; the operator decides | Class governance-security: spec check, five-lens squad, analysis, phase review (security, rust-host, docs-hygiene), landing review; the wording is the operator's; the operator merges. | Pass |
| X Signed-off, conventional commits | Every commit `-s`, conventional subject, the orchestrator's constitution commit included. | Pass |
| Governance: amendments | A pull request labelled governance-security, with the amendment, its rationale and limits in the description (FR-010), and operator approval. | Pass |

Re-check after design: unchanged. The design adds one test file and one `package.json` script entry, and no new
dependency or surface.

## Design

### P1. Guard test (`tooling/speckit/test/constitution-ii.test.mjs`)

Reads `.specify/memory/constitution.md` and `tooling/speckit/governance/classes.json` from the repository root and
splits the constitution into sections by `### ` / `## ` headings. Assertions (each a separate `test`):

| # | Assertion | Spec |
|---|---|---|
| G1 | Principle II contains the Spec Kitty sentence exactly as at the mission base: "The hosts read Spec Kitty state only through published contracts and documented `--json` CLI verbs, never by parsing another tool's files, worktrees or logs." | FR-003, US2 |
| G2 | The sentence right after G1 is the D8 text, character for character as in the spec's decision record. | FR-001, FR-002, FR-009, SC-003 |
| G3 | The last sentence of principle II is the D7 scoping sentence: "This principle binds the product hosts and their adapters, not Studio's own development tooling." | FR-006 |
| G4 | The other sentences of principle II (I/O only in adapters; binding and Host/Origin checks; the architectural-change sentence) are present word for word as at the base. | FR-005, SC-002 |
| G5 | Principle I is byte-identical to its text at the mission base (held as a literal in the test). | FR-004, US3 |
| G6 | "What this replaces" contains "(II, VII; II now also allows the Spec Kit reader)" and no longer contains "(II, VII)," as before. | FR-007 |
| G7 | The version line reads `**Version**: 1.0.0` and `**Last Amended**:` is an ISO date no earlier than 2026-12-22. | FR-007, D5 |
| G8 | `lenses["rust-host"]` in `classes.json` names "Spec Kitty" with "--json" and "Spec Kit reader" with "read-only". | FR-008, D6 |
| G9 | The number of `### ` principle headings is unchanged (ten, I to X). | FR-011 |

The expected strings are literals in the test, copied from the spec's decision record; the test does not read the
spec at run time, so a later edit of the spec cannot move the pin. At the base, G2, G3, G6, G7 (date) and G8 fail on
an assertion: the red commit is valid red (exit 1, not a crash).

### P2. Lens text (`classes.json`)

`lenses.rust-host` gains, after its current text, a clause that makes the lens check principle II's read rule. The
implementer writes it; it must say that hosts read Spec Kitty state only through published contracts and `--json`
verbs, and that only the Spec Kit reader reads a Spec Kit project, read-only, never executing its content. The
string is flow configuration, not constitution text, so it is reviewed rather than chosen by the operator (D6 chose
that it exists, not its words); the phase review's security and docs-hygiene lenses check that it matches the
constitution.

### P3. Constitution edit (orchestrator)

After the implementer's commits, the orchestrator applies the four edits of the Summary with the text copied from the
spec's decision record (the scoping sentence as one line; the spec wraps it over two) and commits
`docs(constitution): amend principle II for the Spec Kit reader (#99)`, signed off, alone. The commit is a green
commit of the phase: the guard passes at HEAD afterwards. The orchestrator then ticks its task in `tasks.md`.

### P4. Spec notes from check 2 (resolved in the squad fix)

The operator directed that SPEC-2-01 to SPEC-2-03 are fixed in the plan squad: exempt the D7 scoping sentence in
SC-002 (SPEC-2-01); make the US4 search pattern `(II)` case-sensitive and add `(II, VII` (SPEC-2-02); and state in the
spec that "feature folders" in D8 means a Spec Kit project's feature folders (`specs/` by default), checked by the
lenses against US2 scenario 2 (SPEC-2-03). The squad's refute step confirms them as fixes.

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
package.json                             # test:scripts gains the new test file
```

**Structure Decision**: the guard lives with the flow's other governance tests in `tooling/speckit/test/` and runs in
`test:scripts`, which CI already runs.

## Phasing

One phase:

1. Red: the guard test and its `package.json` entry (implementer; `red.sh`).
2. Green: the `rust-host` lens text (implementer). The guard still fails on G2, G3, G6 and G7 until step 3; the
   implementer reports that and stops.
3. Green: the constitution edit (orchestrator, operator text).
4. `tdd-check.sh 1` (tests pass at HEAD), then the phase review.

## Complexity Tracking

None.
