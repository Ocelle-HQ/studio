# Feature Specification: Constitution principle II allows the Spec Kit reader

**Feature Branch**: `claude/gov-021-principle-ii`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Amend constitution principle II so the Spec Kit reader may read Spec Kit repositories
read-only while the Spec Kitty rule (published contracts and documented --json verbs only) stays as strict as it is
and screens still do no I/O, with the amendment wording, its form and the constitution version chosen by the
operator in an operator round from options the spec lays out (not worded by agents), and the docs that cite
principle II brought in line (#99; triage 021)"

## Background

Principle II of `.specify/memory/constitution.md` says today: "The hosts read Spec Kitty state only through
published contracts and documented `--json` CLI verbs, never by parsing another tool's files, worktrees or logs."
Spec Kit (a different tool from Spec Kitty) has no status service, so the planned Spec Kit reader (#34) has to read
a Spec Kit repository's files. Epic #32 expected the old charter (#16) to record that as an exception. The
constitution has replaced the charter and says nothing about Spec Kit, so as written, #34 would break principle II.

The operator decided (2026-12-21, relayed by the orchestrator) to settle this as its own governance-security change
before missions 019 (#34) and 020 (#35). Triage 021 (`triage/021-constitution-ii-spec-kit-reader.md`, approved)
makes it a mission. **The wording of the amendment is the operator's.** This spec sets the requirements every
wording must meet and lays out the decision points as options. Agents do not draft or choose the wording, and the
orchestrator commits the operator's exact text (see FR-009).

Terms used below:

- **Spec Kitty**: the tool whose state lives in `kitty-specs/`, `.kittify/`, worktrees and logs, served by the
  Mission Status service and its documented `--json` CLI verbs.
- **Spec Kit**: the tool whose state lives in a project's `.specify/` directory and feature folders (`specs/`), read
  by the `specify` CLI. It has no status service.
- **Spec Kit reader**: the Rust adapter of #34 that reads a Spec Kit repository for the hosts.
- **Product hosts**: the desktop host, the dashboard host and the Rust core they share. They are not Studio's own
  development flow tooling (`tooling/speckit`, `.specify/extensions`), which reads this repository's `.specify/` to
  run the flow.

## Decision points (operator round)

The operator chooses one option per decision point, or gives their own answer. The recommendations come from triage
021 and are not decisions. Until the operator's answer is recorded here, each point reads **Decision: pending**.

| # | Decision point | Options | Recommendation | Decision |
|---|---|---|---|---|
| D1 | Form of the change | (a) Amend the text of principle II. (b) Keep II as it is and record a Governance exception, which needs sunset criteria. | (a): #99 asks for a permanent allowance, and an exception must have a sunset. | pending |
| D2 | Who may read Spec Kit files | (a) Only the one Spec Kit reader adapter (#34). (b) Any adapter under `crates/*`, for Spec Kit only, read-only. | (a): what #99 asks for; it keeps one reviewable place. | pending |
| D3 | What the allowance covers | Three parts, answered separately: (i) files only, or also the `specify` CLI's documented `--json` verbs; (ii) whether checking that a `.specify/` or `.kittify/` marker exists counts as reading, and which adapter may do it (#35); (iii) whether watching files for changes is included. | (i) also the documented `--json` verbs, read-only (#34 calls `specify workflow status --json`); (ii) checking that a marker exists is not reading Spec Kit state, and any host adapter may do it; (iii) watching is included. | pending |
| D4 | How many of #34's limits go into the constitution | (a) Read-only and no execution of repository content only; the rest (size and count caps, no symlink out of the repository) is left to #34's spec. (b) The constitution lists every limit. | (a): the constitution states the boundary, and the mission that owns the code states the mechanics. | pending |
| D5 | Constitution version | (a) Amend as `1.1.0` with a new Last Amended date. (b) Fold the change into the pending ratification and keep `1.0.0`. | None: this depends on how the operator sees the pending ratification. | pending |
| D6 | Checks for the rule | (a) Prose only. (b) Also extend the `rust-host` review lens text in `tooling/speckit/governance/classes.json` to name the rule and the allowance. (c) A mechanical check, which belongs to #34 where the code exists. | (a) or (b). (b) makes reviews of #34 and #35 check the rule, and is a flow file in this class. | pending |

Once the operator chooses, the wording of principle II is the operator's verbatim text (FR-009). If the operator asks
for draft wordings to choose from, those drafts are options in a further operator round, never a decision.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The Spec Kit reader has a rule it can be reviewed against (Priority: P1)

A reviewer of mission 019 (#34) checks the Spec Kit reader against the constitution. After this change, principle II
says plainly that the Spec Kit reader may read a Spec Kit repository, read-only, within the scope the operator
chose (D2 to D4). The reviewer does not have to rely on an issue comment or the superseded charter.

**Why this priority**: #34 and #35 are blocked until the constitution allows the reader. This is the purpose of #99.

**Independent Test**: Read the amended principle II (or the exception, if D1 is (b)) on its own and answer, for each
case in the table under Edge Cases: allowed or not allowed. Every answer comes from the text alone and matches the
operator's decisions.

**Acceptance Scenarios**:

1. **Given** the amended constitution, **When** a reviewer asks whether the Spec Kit reader may open files in a
   Spec Kit repository's `.specify/` directory and feature folders read-only, **Then** the text says yes.
2. **Given** the amended constitution, **When** a reviewer asks whether the Spec Kit reader may write, rename or
   delete a file in that repository, or execute anything from it, **Then** the text says no.
3. **Given** the amended constitution, **When** a reviewer asks whether any other adapter may read Spec Kit files,
   **Then** the answer follows D2 and comes from the text alone.
4. **Given** the amended constitution, **When** a reviewer asks whether the reader may call the `specify` CLI's
   documented `--json` verbs, check markers or watch files, **Then** each answer follows D3 and comes from the text
   alone.

---

### User Story 2 - The Spec Kitty rule stays as strict as it is (Priority: P1)

A reviewer of any later change that touches Spec Kitty state checks it against principle II. After this change, the
hosts still read Spec Kitty state only through published contracts and documented `--json` CLI verbs, and nothing in
the Spec Kit allowance can be read as covering `kitty-specs/`, `.kittify/`, Spec Kitty worktrees or logs.

**Why this priority**: #99 requires this explicitly; a weaker Spec Kitty rule would be a security regression in a
governance change.

**Independent Test**: Compare the Spec Kitty sentence of principle II before and after. Every route allowed after the
change was allowed before, and the Spec Kit allowance names Spec Kit state only.

**Acceptance Scenarios**:

1. **Given** the amended constitution, **When** a reviewer asks whether a host may parse files under `kitty-specs/`
   or `.kittify/`, a Spec Kitty worktree or its logs, **Then** the text says no, as it does today.
2. **Given** the amended constitution, **When** a reviewer reads the Spec Kit allowance, **Then** it names Spec Kit
   (`.specify/` and its feature folders) and cannot be read as including Spec Kitty paths, whatever the similar names.
3. **Given** the amended constitution, **When** a reviewer compares the rest of principle II (I/O only in adapters
   under `apps/*` and `crates/*`, loopback binding, Host and Origin checks, no network requests from the desktop
   webview, no credentials in a webview, the architectural-change sentence), **Then** it is unchanged.

---

### User Story 3 - Screens still do no I/O, and flow tooling is not affected (Priority: P1)

A reviewer of a screen or of the shell checks it against principle I. After this change, screens and the shell still
perform no I/O; the allowance applies to a host adapter only. Studio's own development flow tooling, which reads this
repository's `.specify/` to run the flow, is neither covered by the allowance nor forbidden by it.

**Why this priority**: #99 requires that screens still do no I/O, and a rule that seemed to forbid the flow tooling
would conflict with the flow that applies the constitution.

**Independent Test**: Principle I is byte-identical before and after. The amended principle II names the product hosts
and their adapters only.

**Acceptance Scenarios**:

1. **Given** the amended constitution, **When** the diff of the constitution is read, **Then** principle I is
   unchanged.
2. **Given** the amended constitution, **When** a reviewer asks whether a screen or the shell may read Spec Kit
   files, **Then** the text says no.
3. **Given** the amended constitution, **When** a reviewer asks whether the allowance governs Studio's own flow
   tooling, **Then** the text makes clear that principle II binds the product hosts, not the development flow.

---

### User Story 4 - Everything that cites principle II agrees with it (Priority: P2)

A contributor reads the constitution's "What this replaces" and Governance sections, the version line, the docs and,
if D6 is (b), the `rust-host` review lens. After this change, none of them contradicts the amended principle II.

**Why this priority**: stale citations mislead reviewers, but they do not block #34 by themselves.

**Independent Test**: A search at the mission's final commit for citations of principle II and of its host-boundary
wording, outside history (`kitty-specs/`, `triage/`, `ops/`, `specs/` records other than this mission, and the
superseded `.kittify/charter/`), finds only text that agrees with the amendment.

**Acceptance Scenarios**:

1. **Given** the amended constitution, **When** a contributor reads "What this replaces", **Then** it does not claim
   the charter's host-boundary rule carries over unchanged where the amendment changed it.
2. **Given** the amended constitution, **When** a contributor reads the version line, **Then** it matches D5.
3. **Given** D6 is (b), **When** a contributor reads the `rust-host` lens in `classes.json`, **Then** it names the
   Spec Kitty rule and the Spec Kit allowance, and the flow's sync check still passes.
4. **Given** the repository at the mission's final commit, **When** the search of the Independent Test runs, **Then**
   it finds no citation that disagrees with the amendment.

### Edge Cases

Each case must be answerable from the amended text alone. The expected answer is fixed by FR-001 to FR-005 or by the
named decision point.

| Case | Expected answer |
|---|---|
| The Spec Kit reader opens `.specify/feature.json` or a file in a feature folder to read it | allowed |
| The Spec Kit reader writes, renames, deletes or locks a file in a Spec Kit repository | not allowed |
| The Spec Kit reader executes a script found in the repository | not allowed |
| The Spec Kit reader runs `specify workflow status --json` | per D3 (i) |
| A host adapter other than the reader checks whether `.specify/` or `.kittify/` exists | per D3 (ii) |
| The Spec Kit reader watches `.specify/` for changes | per D3 (iii) |
| An adapter other than the Spec Kit reader parses a Spec Kit file | per D2 |
| Any host parses `kitty-specs/`, `.kittify/`, a Spec Kitty worktree or log | not allowed (unchanged) |
| A screen or the shell reads any file | not allowed (principle I, unchanged) |
| A repository holds both `.specify/` and `.kittify/` | each tool's state is read only by its own route: Spec Kit by the reader, Spec Kitty only through contracts and `--json` verbs |
| Studio's flow tooling reads this repository's `.specify/` | outside principle II (binds the product hosts only) |
| The reader follows a symlink out of the repository | not allowed if D4 is (b); left to #34's spec if D4 is (a) |

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: After this change, the constitution MUST allow the Spec Kit reader to read a Spec Kit repository's
  state (its `.specify/` directory and feature folders) read-only, in the form chosen in D1 and the scope chosen in
  D2, D3 and D4.
- **FR-002**: The allowance MUST be read-only: it MUST NOT permit writing, renaming, deleting or locking files in a
  Spec Kit repository, or executing anything found in it.
- **FR-003**: The Spec Kitty rule MUST be no weaker than today: hosts read Spec Kitty state only through published
  contracts and documented `--json` CLI verbs, never by parsing `kitty-specs/`, `.kittify/`, Spec Kitty worktrees or
  logs. The allowance MUST NOT be readable as covering any Spec Kitty path.
- **FR-004**: Principle I MUST be unchanged, and the amended text MUST NOT let a screen or the shell read files.
- **FR-005**: The rest of principle II (I/O only in adapters under `apps/*` and `crates/*`, `127.0.0.1` binding, Host
  and Origin checks, no network requests from the desktop webview, no credentials in a webview, the architectural-
  change sentence) MUST be unchanged in meaning. Wording around it may change only as far as the operator's chosen
  text requires.
- **FR-006**: The amended text MUST make clear that principle II binds the product hosts and their adapters, so the
  allowance neither covers nor forbids Studio's own development flow tooling.
- **FR-007**: The constitution's "What this replaces" paragraph, its version and Last Amended line (per D5), and, if
  D1 is (b), its Governance exception record MUST agree with the amendment.
- **FR-008**: Every citation of principle II or of its host-boundary wording outside history (see User Story 4) MUST
  agree with the amendment at the mission's final commit. If D6 is (b), the `rust-host` lens text in
  `tooling/speckit/governance/classes.json` MUST name the Spec Kitty rule and the Spec Kit allowance, and
  `node tooling/speckit/bin/sync-check.mjs` and its tests MUST pass.
- **FR-009**: The wording of the amendment MUST be the operator's, recorded verbatim in this spec's decision record
  before it is committed. Agents MUST NOT draft wording as a decision. The orchestrator, not the implementer, commits
  the edit to `.specify/memory/constitution.md` (the flow's scope check denies that file to the implementer role).
- **FR-010**: The pull request description MUST state the amendment, its rationale (Spec Kit has no status service;
  #32) and its limits, as the constitution's Governance section requires, and MUST be labelled as a
  governance-security change.
- **FR-011**: The change MUST NOT edit `.kittify/charter/`, GitHub issue text, or any principle other than II (and,
  per FR-007, the sections that cite it).
- **FR-012**: The hygiene gate (`pnpm hygiene`) MUST pass on every commit of the mission.

### Key Entities

- **Principle II**: the constitution's host and app boundary rule, the subject of the amendment.
- **Spec Kit allowance**: the new text that lets the Spec Kit reader read Spec Kit state, with the scope from D2 to
  D4.
- **Decision record**: the "Decision points" table in this spec, holding the operator's choices and, once chosen, the
  verbatim wording.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For all 12 cases in the Edge Cases table, a reviewer who has only the amended constitution gives the
  expected answer.
- **SC-002**: Principle I, and every sentence of principle II other than the Spec Kitty sentence and the new
  allowance, is unchanged in meaning; the constitution's diff shows no other principle edited.
- **SC-003**: All six decision points carry the operator's recorded decision, and the committed wording matches the
  operator's text character for character.
- **SC-004**: At the mission's final commit, a repository search finds zero citations of principle II outside history
  that disagree with the amendment.
- **SC-005**: The hygiene gate and, if D6 is (b), the flow's sync check pass on the mission's final commit.

## Assumptions

- Spec Kit has no status service and no plan for one (#32, #34), so a reader of its files is the only route to its
  state.
- No file under `docs/` cites principle II at the mission base (a search at `fabdea9` found only the constitution
  itself, history records and an example citation format in `.claude/skills/speckit-converge/SKILL.md`). The search
  is repeated at the final commit (FR-008).
- The superseded `.kittify/charter/charter.md` keeps its old wording; removing `.kittify/` belongs to #16 or the
  change that owns it.
- Stale text in #32 ("the charter (#16) must record") and #16 is GitHub state, left to the operator.
- Prose has no behaviour to test. Unless D6 adds something testable, the phase records `tdd-exempt.md` with the
  reason; D6 (b) is checked by the sync check's existing tests, not a new red test.
- Missions 019 (#34) and 020 (#35) wait for this change to land on `main`; mission 018 (#33) does not.
