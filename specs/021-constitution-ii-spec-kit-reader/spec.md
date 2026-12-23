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
a Spec Kit repository's files. Epic #32 expected the old charter (#16) to record that as an exception. Before
this amendment, the constitution, which replaced the charter, said nothing about Spec Kit, so as written then, #34
would have broken principle II.

The operator decided (2026-12-21, relayed by the orchestrator) to settle this as its own governance-security change
before missions 019 (#34) and 020 (#35). Triage 021 (`triage/021-constitution-ii-spec-kit-reader.md`, approved)
makes it a mission. The operator answered decision points D1 to D8 on 2026-12-22 (relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck); see the decision table. **The wording of principle II is the operator's.** This
spec sets the requirements every wording must meet. Agents do not choose the wording, and the orchestrator commits
the operator's exact text (see FR-009).

Terms used below:

- **Spec Kitty**: the tool whose state lives in `kitty-specs/`, `.kittify/`, worktrees and logs, served by the
  Mission Status service and its documented `--json` CLI verbs.
- **Spec Kit**: the tool whose state lives in a project's `.specify/` directory and feature folders (`specs/`), read
  by the `specify` CLI. It has no status service.
- **Spec Kit reader**: the Rust adapter of #34 that reads a Spec Kit repository for the hosts.
- **Product hosts**: the desktop host, the dashboard host and the Rust core they share. They are not Studio's own
  development flow tooling (`tooling/speckit`, `.specify/extensions`), which reads this repository's `.specify/` to
  run the flow.
- **Feature folders** (in the D8 wording): a Spec Kit project's feature folders, `specs/<NNN-name>/` by default. The
  term never covers Spec Kitty's `kitty-specs/`, which stays under the unchanged Spec Kitty sentence (US2 scenario 2).

## Decision points (operator round)

The operator chooses one option per decision point, or gives their own answer. The recommendations came from triage
021 and are not decisions. A point without a recorded answer reads **pending**. Each answer is recorded with its date
and who relayed it; the operator's id is recorded in the flow's operator record (`approvals.md`, written by
`tooling/speckit/bin/record-gate.sh`) at the gate that accepts it, not in this spec.

| # | Decision point | Options | Recommendation | Decision | Decided (date; relayed by) |
|---|---|---|---|---|---|
| D1 | Form of the change | (a) Amend the text of principle II. Option (b), a Governance exception, was dropped by the operator's answer. | (a): #99 asks for a permanent allowance, and an exception must have a sunset. | (a) amend the text of principle II | 2026-12-22; orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| D2 | Who may read Spec Kit files | (a) Only the one Spec Kit reader adapter (#34). (b) Any adapter under `crates/*`, for Spec Kit only, read-only. | (a): what #99 asks for; it keeps one reviewable place. | (a) only the #34 Spec Kit reader adapter | 2026-12-22; orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| D3 | What the allowance covers | Three parts, answered separately: (i) files only, or also the `specify` CLI's documented `--json` verbs; (ii) whether checking that a `.specify/` or `.kittify/` marker exists counts as reading, and which adapter may do it (#35); (iii) whether watching files for changes is included. | (i) also the documented `--json` verbs, read-only (#34 calls `specify workflow status --json`); (ii) checking that a marker exists is not reading Spec Kit state, and any host adapter may do it; (iii) watching is included. | (i) files plus the `specify` CLI's documented `--json` verbs, read-only; (ii) checking that a `.specify/` or `.kittify/` marker exists is not reading state, and any host adapter may do it; (iii) watching files for changes is included | 2026-12-22; orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| D4 | How many of #34's limits go into the constitution | (a) Read-only and no execution of repository content only; the rest (size and count caps, no symlink out of the repository) is left to #34's spec. (b) The constitution lists every limit. | (a): the constitution states the boundary, and the mission that owns the code states the mechanics. | (a) the constitution states the boundary only (read-only, no execution of repository content); size and count caps and symlink limits are left to #34's spec | 2026-12-22; orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| D5 | Constitution version | (a) Amend as `1.1.0` with a new Last Amended date. (b) Fold the change into the pending ratification and keep `1.0.0`. | None: this depends on how the operator sees the pending ratification. | (b) fold into the pending `1.0.0` ratification; the version stays `1.0.0` | 2026-12-22; orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| D6 | Checks for the rule | (a) Prose only. (b) Also extend the `rust-host` review lens text in `tooling/speckit/governance/classes.json` to name the rule and the allowance. (c) A mechanical check, which belongs to #34 where the code exists. | Triage 021 fork 6: (a). The first draft of this spec offered (a) or (b), because (b) makes reviews of #34 and #35 check the rule. | (b) prose plus extending the `rust-host` lens text in `classes.json` | 2026-12-22; orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |
| D7 | Who words the constitution text around principle II (SPEC-1-08) | (a) The operator's verbatim text covers it too. (b) The operator gives the principle II wording verbatim; the orchestrator drafts the surrounding edits (the product-hosts scoping sentence of FR-006, the "What this replaces" paragraph and the version line of FR-007) as options for the operator's approval before commit. | None. | (b); the scoping sentence was later replaced by the operator's own text, verbatim below (plan squad round 1, fork PLAN-RUST-HOST-1-001, option b1) | 2026-12-22; orchestrator session_01PdRUzLLMTUsYhrGHpfXHck (both answers) |
| D8 | Wording of principle II | Two or three draft wordings, offered as options in a further operator round, or the operator's own text. | None: agents do not choose the wording. | draft (A), verbatim below, inserted in principle II immediately after the sentence ending "…files, worktrees or logs." | 2026-12-22; orchestrator session_01PdRUzLLMTUsYhrGHpfXHck |

The operator asked for two or three draft wordings of principle II to choose from in a further operator round. Those
drafts were options, never a decision, and are not part of this spec. The operator chose draft (A). D8's text, verbatim
(FR-009), inserted in principle II immediately after the sentence ending "…files, worktrees or logs.":

> Spec Kit, which has no status service, is the one tool whose files a host may read: only the Spec Kit reader adapter reads, watches and calls the `specify` CLI's documented `--json` verbs for a project's `.specify/` directory and feature folders, read-only, and never executes the project's content.

The operator chose (A) knowing that the D3 (ii) marker-check ruling (checking that a `.specify/` or `.kittify/` marker
exists is not reading state; any host adapter may do it) is not stated in the constitution. That ruling lives in this
spec's decision record (D3 (ii)) and in #35's design, and the marker-check case is answered from there (FR-001a).

Surrounding edits (D7 (b)), chosen by the operator on 2026-12-22 (relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck) from the orchestrator's drafts, each recorded verbatim as decided. The scoping
sentence is the operator's own text from the plan squad's fork decision (PLAN-RUST-HOST-1-001, option b1, 2026-12-22,
relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck); it replaces the earlier scoping sentence, which is no
longer part of the decision. It scopes only the read rules: the binding and Host/Origin rules of principle II keep
their reach over every host server.

- Scoping sentence (FR-006), added as principle II's last sentence, verbatim:

  > The read rules above bind the product hosts and their adapters, not Studio's own development flow tooling.

- "What this replaces" (FR-007): "(II, VII)" becomes "(II, VII; II now also allows the Spec Kit reader)".
- Version line (FR-007): the version stays 1.0.0; Last Amended becomes the date the constitution edit is committed.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The Spec Kit reader has a rule it can be reviewed against (Priority: P1)

A reviewer of mission 019 (#34) checks the Spec Kit reader against the constitution. After this change, principle II
says plainly that the Spec Kit reader may read a Spec Kit repository, read-only, within the scope the operator
chose (D2 to D4): only the #34 reader, its files and the `specify` CLI's documented `--json` verbs, and watching
them for changes. The reviewer does not have to rely on an issue comment or the superseded charter.

**Why this priority**: #34 and #35 are blocked until the constitution allows the reader. This is the purpose of #99.

**Independent Test**: Read the amended principle II on its own and answer, for each case in the table under Edge
Cases: allowed or not allowed. Every answer comes from the text alone and matches the
operator's decisions, except the marker-check case, which is answered from this spec's decision record (D3 (ii), D8).

**Acceptance Scenarios**:

1. **Given** the amended constitution, **When** a reviewer asks whether the Spec Kit reader may open files in a
   Spec Kit repository's `.specify/` directory and feature folders read-only, **Then** the text says yes.
2. **Given** the amended constitution, **When** a reviewer asks whether the Spec Kit reader may write, rename or
   delete a file in that repository, or execute anything from it, **Then** the text says no.
3. **Given** the amended constitution, **When** a reviewer asks whether any other adapter may read Spec Kit files,
   **Then** the text says no (D2).
4. **Given** the amended constitution, **When** a reviewer asks whether the reader may call the `specify` CLI's
   documented `--json` verbs read-only, or watch the files it may read for changes, **Then** the text says yes (D3 (i)
   and (iii)).
5. **Given** the amended constitution, **When** a reviewer asks whether a host adapter other than the reader may check
   that a `.specify/` or `.kittify/` marker exists, **Then** this spec's decision record says yes, because checking that
   a marker exists is not reading state (D3 (ii)); the constitution does not state this (D8).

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
   (`.specify/` and its feature folders, as defined under Terms) and cannot be read as including Spec Kitty paths,
   such as `kitty-specs/`, whatever the similar names.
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

**Independent Test**: Principle I is byte-identical before and after. The amended principle II scopes its read rules to
the product hosts and their adapters, and leaves its binding and Host/Origin rules over every host server.

**Acceptance Scenarios**:

1. **Given** the amended constitution, **When** the diff of the constitution is read, **Then** principle I is
   unchanged.
2. **Given** the amended constitution, **When** a reviewer asks whether a screen or the shell may read Spec Kit
   files, **Then** the text says no.
3. **Given** the amended constitution, **When** a reviewer asks whether the allowance governs Studio's own flow
   tooling, **Then** the text makes clear that principle II's read rules bind the product hosts and their adapters, not
   the development flow tooling.

---

### User Story 4 - Everything that cites principle II agrees with it (Priority: P2)

A contributor reads the constitution's "What this replaces" and Governance sections, the version line, the docs and
the `rust-host` review lens (D6). After this change, none of them contradicts the amended principle II.

**Why this priority**: stale citations mislead reviewers, but they do not block #34 by themselves.

**Independent Test**: The search below, run from the repository root at the mission's final commit, finds only text
that agrees with the amendment. It is case-sensitive, so licence "(ii)" clauses do not match. It leaves out history
(`kitty-specs/`, `triage/`, `ops/`, `specs/` records other than this mission, this mission's `reviews/`, which quote
the text they reviewed, and the superseded `.kittify/charter/`) and vendored code with its own wording (`vendor/`,
`LICENSE` files).

```sh
P=(-e '\(II[,)]' -e '[Pp]rinciple II([^I]|$)' -e '[Cc]onstitution II([^I]|$)' -e 'host boundar' \
   -e 'published contracts' -e '`--json` CLI verbs' -e "another tool's files" -e 'Spec Kit exception' \
   -e 'I/O is allowed only')
git grep -nE "${P[@]}" -- . ':!kitty-specs/' ':!triage/' ':!ops/' ':!specs/' ':!.kittify/charter/' ':!vendor/' \
  ':(glob,exclude)**/LICENSE*'
git grep -nE "${P[@]}" -- specs/021-constitution-ii-spec-kit-reader \
  ':!specs/021-constitution-ii-spec-kit-reader/reviews/'
```

At the mission base it finds, outside this mission, `.claude/skills/speckit-converge/SKILL.md:225`,
`.claude/skills/studio-issue-writing/SKILL.md:28,45`, `.specify/memory/constitution.md:12,22,105` and
`README.md:258` ("I/O is allowed only under `apps/*` and `crates/*`"). The final-commit check judges each hit, and
`README.md:258` against the D7 scoping sentence in particular.

**Acceptance Scenarios**:

1. **Given** the amended constitution, **When** a contributor reads "What this replaces", **Then** it does not claim
   the charter's host-boundary rule carries over unchanged where the amendment changed it.
2. **Given** the amended constitution, **When** a contributor reads the version line, **Then** it still reads `1.0.0`
   (D5).
3. **Given** the amended constitution, **When** a contributor reads the `rust-host` lens in `classes.json`, **Then** it
   is the exact text of plan.md P2, which names the Spec Kitty rule and the Spec Kit allowance, limits "no other
   adapter" to Spec Kit files (so the Spec Kitty route through contracts and `--json` verbs stays open to every host)
   and lets any adapter check a `.specify/` or `.kittify/` marker (D3 (ii)); the guard's G8 checks this, and the
   flow's sync check still passes as a gate.
4. **Given** the repository at the mission's final commit, **When** the search of the Independent Test runs, **Then**
   it finds no citation that disagrees with the amendment.

### Edge Cases

Each case must be answerable from the amended text alone, except the marker-check case, which is answered from this
spec's decision record (D3 (ii), D8). The expected answer is fixed by FR-001 to FR-005 or by the named decision point.

| Case | Expected answer |
|---|---|
| The Spec Kit reader opens `.specify/feature.json` or a file in a feature folder to read it | allowed |
| The Spec Kit reader writes, renames, deletes or locks a file in a Spec Kit repository | not allowed |
| The Spec Kit reader executes a script found in the repository | not allowed |
| The Spec Kit reader runs `specify workflow status --json` | allowed: a documented `--json` verb that reports state only and loads no project code (D3 (i)) |
| The Spec Kit reader runs `specify workflow run ... --json` or `specify workflow resume ... --json` | not allowed: these run the project's shell steps and step packages (D8 "never executes the project's content") |
| A host adapter other than the reader checks whether `.specify/` or `.kittify/` exists | allowed: checking that a marker exists is not reading state (D3 (ii)); answered from this spec's decision record, not the constitution (D8) |
| The Spec Kit reader watches `.specify/` for changes | allowed (D3 (iii)) |
| An adapter other than the Spec Kit reader parses a Spec Kit file | not allowed (D2) |
| Any host parses `kitty-specs/`, `.kittify/`, a Spec Kitty worktree or log | not allowed (unchanged) |
| A screen or the shell reads any file | not allowed (principle I, unchanged) |
| A repository holds both `.specify/` and `.kittify/` | each tool's state is read only by its own route: Spec Kit by the reader, Spec Kitty only through contracts and `--json` verbs |
| Studio's flow tooling reads this repository's `.specify/` | outside principle II's read rules (the D7 scoping sentence binds them to the product hosts and their adapters) |
| A development or test server under `apps/*` or `crates/*` (such as `crates/kitty-stub`) binds a non-loopback address or skips Host and Origin checks | not allowed: the D7 scoping sentence scopes only the read rules; the binding and Host/Origin rules stay universal (operator decision on PLAN-RUST-HOST-1-001) |
| The reader follows a symlink out of the repository | not settled by the constitution beyond read-only and no execution; #34's spec sets the limit (D4) |

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: After this change, the text of principle II (D1) MUST allow the Spec Kit reader of #34, and no other
  adapter (D2), to read a Spec Kit repository's state (its `.specify/` directory and feature folders) read-only, by
  reading its files and by calling the `specify` CLI's documented `--json` verbs that only report state, never ones
  that run, resume, install or change anything, and to watch those files for changes (D3 (i) and (iii)).
- **FR-001a**: Checking whether a `.specify/` or `.kittify/` marker exists is not reading Spec Kit or Spec Kitty
  state, and any host adapter may do it (D3 (ii)). The operator chose the D8 wording knowing the constitution does not
  state this; the ruling is recorded in this spec's decision record (D3 (ii)) and in #35's design, and a reviewer
  answers the marker-check case from there.
- **FR-002**: The allowance MUST be read-only: it MUST NOT permit writing, renaming, deleting or locking files in a
  Spec Kit repository, or executing anything found in it. The constitution states only this boundary; size and count
  caps and symlink limits are left to #34's spec (D4).
- **FR-003**: The Spec Kitty rule MUST be no weaker than today: hosts read Spec Kitty state only through published
  contracts and documented `--json` CLI verbs, never by parsing `kitty-specs/`, `.kittify/`, Spec Kitty worktrees or
  logs. The allowance MUST NOT be readable as covering any Spec Kitty path.
- **FR-004**: Principle I MUST be unchanged, and the amended text MUST NOT let a screen or the shell read files.
- **FR-005**: The rest of principle II (I/O only in adapters under `apps/*` and `crates/*`, `127.0.0.1` binding, Host
  and Origin checks, no network requests from the desktop webview, no credentials in a webview, the architectural-
  change sentence) MUST be unchanged in meaning. Wording around it may change only as far as the operator's chosen
  text requires.
- **FR-006**: The amended text MUST make clear that principle II's read rules (the Spec Kitty sentence and the Spec
  Kit allowance) bind the product hosts and their adapters, so the allowance neither covers nor forbids Studio's own
  development flow tooling. The operator's D7 scoping sentence does this: "The read rules above bind the product hosts and their adapters, not Studio's own development flow tooling." The
  binding and Host/Origin rules are not scoped by it and keep their reach over every host server.
- **FR-007**: The constitution's "What this replaces" paragraph and its version and Last Amended line MUST agree with
  the amendment. The version stays `1.0.0`: the change is folded into the pending ratification (D5).
- **FR-008**: Every citation of principle II or of its host-boundary wording outside history (see User Story 4) MUST
  agree with the amendment at the mission's final commit. The `rust-host` lens text in
  `tooling/speckit/governance/classes.json` MUST name the Spec Kitty rule and the Spec Kit allowance; the guard's G8
  (plan.md P1) checks the lens text. `node tooling/speckit/bin/sync-check.mjs` and its tests MUST still pass; they do
  not read `classes.json`.
- **FR-009**: The wording of principle II MUST be the operator's, recorded verbatim in this spec's decision record
  (D8) before it is committed. Agents MUST NOT draft wording as a decision; draft wordings are only options in an
  operator round. The product-hosts scoping sentence of FR-006 is the operator's own text, recorded verbatim in D7
  (PLAN-RUST-HOST-1-001, option b1). The other surrounding edits (the "What this replaces" paragraph and the version
  line of FR-007) are drafted by the orchestrator as options and MUST be approved by the operator before they are
  committed (D7). Each operator answer MUST be recorded with its date and who relayed it in
  the decision record, and with the operator's id in the flow's operator record (constitution VIII). The
  orchestrator, not the implementer, commits the edit to `.specify/memory/constitution.md` (the flow's scope check
  denies that file to the implementer role).
- **FR-010**: The pull request description MUST state the amendment, its rationale (Spec Kit has no status service;
  #32) and its limits, as the constitution's Governance section requires, and MUST be labelled as a
  governance-security change.
- **FR-011**: The change MUST NOT edit `.kittify/charter/`, GitHub issue text, or any principle other than II (and,
  per FR-007, the sections that cite it).
- **FR-012**: The hygiene gate (`npm run hygiene`) MUST pass on every commit of the mission.

### Key Entities

- **Principle II**: the constitution's host and app boundary rule, the subject of the amendment.
- **Spec Kit allowance**: the new text that lets the Spec Kit reader read Spec Kit state, with the scope from D2 to
  D4.
- **Marker check**: checking only whether a `.specify/` or `.kittify/` directory exists, without reading its contents;
  not reading state (D3 (ii)).
- **Decision record**: the "Decision points" table in this spec, holding the operator's choices and, once chosen, the
  verbatim wording.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For the 13 cases in the Edge Cases table other than the marker check, a reviewer who has only the
  amended constitution gives the expected answer; for the marker-check case, a reviewer who has this spec's decision
  record (D3 (ii)) gives the expected answer.
- **SC-002**: Principle I, and every sentence of principle II other than the Spec Kitty sentence, the new allowance
  and the D7 scoping sentence, is unchanged in meaning, and wording around them changes only as far as the operator's
  chosen text requires (FR-005); the constitution's diff shows no other principle edited.
- **SC-003**: All eight decision points carry the operator's recorded decision with its date and relay, the operator's
  id is in the flow's operator record for each gate that accepted them, the committed principle II wording matches
  the operator's text in D8 character for character, and the committed surrounding edits match the text the operator
  approved (D7).
- **SC-004**: At the mission's final commit, the search of User Story 4's Independent Test finds zero citations of
  principle II outside history that disagree with the amendment.
- **SC-005**: The hygiene gate and the flow's sync check pass on the mission's final commit.

## Assumptions

- Spec Kit has no status service and no plan for one (#32, #34), so a reader of its files is the only route to its
  state.
- No file under `docs/` cites principle II at the mission base. User Story 4's search at `fabdea9` finds, outside
  history and this mission, the constitution itself, an example citation format in
  `.claude/skills/speckit-converge/SKILL.md`, "host boundaries" in `.claude/skills/studio-issue-writing/SKILL.md` and
  the I/O sentence in `README.md`. The search is repeated at the final commit (FR-008).
- The superseded `.kittify/charter/charter.md` keeps its old wording; removing `.kittify/` belongs to #16 or the
  change that owns it.
- Stale text in #32 ("the charter (#16) must record") and #16 is GitHub state, left to the operator.
- The phase is test-first without `tdd-exempt.md`: a guard test (plan.md P1) is the red commit. It pins the amended
  constitution text and, in G8, the `rust-host` lens text (D6 (b)). The sync check does not read `classes.json`, so
  it is only a gate that must still pass.
- Missions 019 (#34) and 020 (#35) wait for this change to land on `main`; mission 018 (#33) does not.
