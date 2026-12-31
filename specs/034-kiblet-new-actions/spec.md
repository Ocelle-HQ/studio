# Feature Specification: Which new Kiblet actions the desktop app may use

**Feature Branch**: `claude/kiblet-new-actions`

**Created**: 2026-12-31

**Status**: Approved (2026-12-31, `approvals.md`)

**Input**: Triage 034 (`triage/034-kiblet-new-actions.md`, approved), issue #213: "Add to the binding decision record
specs/029-constitution-kiblet-boundary/spec.md which new Kiblet actions the desktop app may use, exactly as the operator
allowed them in the table of #213: for each action the act of the person, what the screen shows before, and the refusal
for the dashboard; say that the one item is one entry on the screen, that private text stays out of logs, diagnostic
events and files, and which risk is accepted; keep the answers of #188, leave principle II alone unless its words do not
fit, and bring the guard test and the derived guidance in step; no product code"

## Background

The record of mission 029 has a closed list of what Studio may do with Kiblet (D17). Kiblet is going to add actions that
the screens of #211 and #212 need. The operator decided about them on 31 December 2026. This mission writes that down
before code exists.

**The words of the operator's decision** are the table of #213, with: one press answers one entry on the screen, and the
person may leave corrections out of that entry before answering. They are not reopened here. D29 of the addition, a part
of its accepted risk and the more exact words of the landing round are later answers of the same day.

**Why the constitution does not change.** Principle II limits a change of "a rule or a question" to an act of the person
for exactly one item, and leaves the list of actions to the record of 029, which it calls binding. Of the
new writes, separating the corrections of a proposal ends a waiting version of a rule; Kiblet does not say this of the two
answers to an entry and of "needs no rule". Principle II allows them all, because each act is for exactly one item. So
its words fit, and the record can hold all these actions to the same limit. A new file would not be enough, because
principle II names the file of 029.

## The addition

Two edits of `specs/029-constitution-kiblet-boundary/spec.md`, and no other.

**Edit 1.** After the line that starts with `**Status**`, one empty line and this line:

```markdown
**Extended**: 2026-12-31, by "Addition 1" at the end. It belongs to this record and adds terms, actions and limits.
```

**Edit 2.** At the end of the file, one empty line and this text:

````markdown
## Addition 1: corrections and the map (2026-12-31)

Decided by the operator on 2026-12-31, in [#213](https://github.com/Ocelle-HQ/studio/issues/213) and, for D29 and a part of
the accepted risk, when asked again. At the spec gate of mission 034 the operator also confirmed the readings 1 to 6 of
`specs/034-kiblet-new-actions/reviews/spec/check-1-fixes.md`, for points that #213 leaves open
(`specs/034-kiblet-new-actions/approvals.md`). Before the landing the operator also agreed to more exact words, to the
last limit of FR-027 and to the last parts of the accepted risk
(`specs/034-kiblet-new-actions/reviews/phase-1/round-2.md`).

Everything above stays as it was decided, and its limits hold here too: T1 to T4, D1 to D26 and FR-002 to FR-023. Where D17
and FR-003 speak of the closed list or of the table "Actions and hosts", the table of this addition counts too. The terms
below say what "item" and "write" also mean, and for which actions. The counts in the success criteria above are those of
2026-12-30.

| # | Decision | Date |
|---|---|---|
| D27 | The closed list of D17 grows by the actions of the table below, and by nothing else. | 2026-12-31 |
| D28 | For the two answers to an entry, the one item is this entry on the screen. One press answers one entry. The person may leave corrections out of it before the answer. | 2026-12-31 |
| D29 | Before the person answers that corrections do not belong together, the screen says exactly what is lasting. For a proposal: Kiblet does not put these corrections into one group again. For an entry: Kiblet does not show this pair again. This adds no press. | 2026-12-31 |

**Terms**

- **Correction**: here, each of the three kinds of report that agents send to Kiblet: a correction by a person, an
  approval that an agent had to ask for, and a scan finding that came back. Such an approval is not a yes for a rule.
  Each has two texts: what the person said, what the agent asked approval for or what the scan found, and the general
  sentence that the agent wrote. "All texts" means both.
- **Group**: corrections that already count together: agents confirmed them inside one project, or the owner joined them.
  Kiblet may also match equal scan findings by itself; that is still open there. If the owner joined them, it is a
  **joined group**.
- **Entry**: two or more parts that Kiblet shows to the owner together because they may look alike, from different
  projects. A **part** is a single correction or a whole group.
- **Item** also means, each only for its own action:
  - for "the corrections of a proposal don't belong together": this proposal with all corrections that it comes from,
    and all corrections that the owner joined to them;
  - for the two answers to an entry: this entry, without the parts that the person left out;
  - for "needs no rule": this joined group.
- For every yes the item stays what it was, one version or one question, also if the version comes from corrections.
  FR-005, FR-009 and D24 ask for no more than before.
- **Write** also means: separating the corrections of a proposal, joining or separating an entry, and saying that a
  joined group needs no rule. None of these is a yes: none makes a rule count.

**Actions and hosts**

"Allowed" has the meaning of the table "Actions and hosts" above. The dashboard is refused every action here (T4 with O2).

| Action | Desktop app | The screen shows before | Loopback dashboard | Decided by |
|---|---|---|---|---|
| Say that the corrections of a proposal don't belong together | allowed; press and confirm in Studio's screen for this proposal; only for a proposal that comes from corrections | all texts of all these corrections, also of those that the owner joined to them, each with its project; that they count alone again; that this proposal ends, and that the rule is not rejected and can come back; what is lasting (D29) | refused | T1, T2, T4 with D16, D27, D29 and FR-025 |
| Say that the corrections of an entry belong together | allowed; one press for this entry | all texts of the entry, each with its project | refused | T1, T2, T4 with D27, D28 and FR-025 |
| Say that the corrections of an entry do not belong together | allowed; one press for this entry | all texts of the entry, each with its project; what is lasting (D29) | refused | T1, T2, T4 with D27, D28, D29 and FR-025 |
| Write a rule from joined corrections and approve it | allowed; this is "Write a version and approve it" with all its conditions, and an act of its own | as there | refused | T1, T2, T4 with D4, D17, D18, D24, D27 and FR-026 |
| Say that a joined group needs no rule | allowed; press and confirm in Studio's screen for this group | all texts of the group, each with its project | refused | T1, T2, T4 with D16, D27 and FR-025 |
| Read corrections, approvals, scan findings and groups | allowed; needs no act for each item | – | refused | T1, T4 with D27 |
| Read the data of the map, and search rules by words | allowed; needs no act for each item | – | refused | T1, T4 with D27 |

The rows of the new writes name T2 because such a write can change a waiting version of a rule: separating the corrections
of a proposal ends that proposal in a state of its own, without rejecting the rule. T2 is met: the act is for this one item.

Reading corrections and groups includes the entries in which Kiblet shows them, and which corrections a proposal comes from.

**Limits**

- **FR-024**: Every other new operation of Kiblet stays refused until the operator decides about it (D17). That includes
  setting aside all reports of one key, managing keys, and asking an agent to write a rule. Drift reports, requests for an
  exception, and the list of reports that Kiblet's owner interface has at `5c1dee48` (`/owner/reports`) with its mark
  "dealt with" are not the reports meant here. They stay refused.
- **FR-025**: A write of this addition needs an explicit act of the person for exactly one item, as FR-004 to FR-006 say.
  The table names the act. Its row "Write a rule from joined corrections and approve it" is not meant here: that is a yes
  and needs the fresh proof.
  - Nobody else joins or separates: not Studio by itself, not a timer, a start-up, a default or an agent. Studio may say
    that corrections may look alike, and may show who confirmed a match. It never says by itself that they are the same.
  - The person leaves out whole parts of an entry, never one correction of a group. At least two parts stay. The parts
    that stay may be from the same project, if Kiblet offers it. Leaving one out sends nothing by itself.
  - The write names exactly what was shown and not left out. For an entry these are the parts that stayed, and all texts
    inside them were shown. A proposal (with the corrections that the owner joined to it) and a group are
    named with exactly the corrections that were shown in them, or with a state that Kiblet refuses when it has changed.
    An identifier alone is not enough.
  - Every text is shown literally and in full, with hidden characters marked, as FR-009 says for a rule. The
    person may have to scroll. A text in a closed section, or one that is not loaded yet, does not count as shown.
  - Kiblet does not say yet what "do not belong together" does with three or more parts, through a third correction, or to
    a group inside the entry. Until #214 has checked this, the answer is not connected for such an entry. The screen then
    says exactly what is lasting there.
  - If Studio knows before it sends that the proposal, the entry (also a part that was left out) or the group has changed
    since it was shown, it sends nothing, says so and shows the new state. A new answer is a new act.
  - If Studio does not know of the change, the write names only what was shown. If Kiblet refuses it, Studio says so and
    shows the new state.
  - After a lost answer nothing is repeated by itself. Studio reads again, and the person decides. If that does not show
    the result, for example because the entry is gone, Studio says that the result is unknown.
  - These writes need a sign-in and no fresh proof. If the sign-in has ended, the password window shows the action and the
    item, as FR-009 says.
  - If Kiblet's published operation cannot be held to exactly what was shown, the action is not connected, and it comes
    back to the operator.
- **FR-026**: A yes for a rule is never part of joining. After joining, writing and approving a rule is a new act.
- **FR-027**: The page may show private text of several projects at once. Studio keeps all of this only in memory: the text
  of corrections and groups, the text and reason of a proposal that comes from corrections, a rule that the person is
  writing from joined corrections until it is sent, the data of the map, and the words and results of a search. None of it
  goes into a log, an event for diagnostics, a diagnostic report, a crash message or a file. Fixtures hold made-up text only.
  Studio passes none of it to an agent, another program or another server. Only what an allowed action needs goes to the
  Kiblet that Studio is connected to.

**Examples**

| Case | Expected answer |
|---|---|
| One press "join all" answers three entries | refused (D28; FR-025) |
| Studio joins two corrections by itself because their texts are the same | refused (FR-025) |
| The person joins three corrections, and the same press approves a rule from them | refused (FR-026) |
| The person leaves one of three single corrections out and presses "They belong together" | allowed; the write names exactly the two that stayed (FR-025) |
| The person leaves one of two parts out | no answer can be sent: at least two parts stay (FR-025) |
| An entry has a group of three from project A and one correction from project B. The person leaves out B | no answer can be sent: the group is one part (FR-025) |
| An entry has a group of three from project A and one correction each from B and C. The person leaves out C and presses "They belong together" | allowed; the write names the group of A with its three shown corrections, and the correction of B (FR-025) |
| The same, but the group of A got a fourth correction, and Studio does not know it | the write covers only the shown corrections, or Kiblet refuses it. If Kiblet can do neither, the action is not connected (FR-025) |
| An entry has two single corrections from project A and one from project B. The person leaves out B and presses "They belong together" | allowed if Kiblet offers it: the parts that stay may be from the same project. If not, no answer can be sent (FR-025) |
| An entry has one correction each from A, B and C. The person leaves out C and presses "They do not belong together" | the write names A and B only, and says nothing about C. Not connected until #214 has checked what is lasting (FR-025) |
| A proposal that comes from a decision record gets the answer "These don't belong together" | refused: it does not come from corrections |
| The corrections of a proposal are separated on a screen that did not show a correction of another project that the owner had joined to them | refused (FR-025) |
| A group that agents confirmed inside one project gets the answer "needs no rule" | refused: it is not a joined group (D27) |
| "Needs no rule" is sent after one press, without a confirmation | refused (D16; FR-025) |
| "They do not belong together" is answered on a screen that did not say what is lasting | refused (D29) |
| Two corrections were shown, a third arrived, Studio knows it, and the person presses | nothing is sent; Studio says so and shows the new state (FR-025) |
| The same, but Studio does not know it yet | the write names only the two that were shown; if Kiblet refuses it, Studio shows the new state (FR-025) |
| The answer to "They belong together" is lost, and the entry is gone when Studio reads again | nothing is sent again; Studio says that the result is unknown (FR-025) |
| Studio sets aside all reports of one key | refused (FR-024) |
| A log line holds the text of a correction or the words of a search | refused (FR-027) |
| Studio gives the text of a correction to an agent, so that it writes the rule | refused (FR-024; FR-027) |
| The dashboard shows the map | refused (T4 with O2) |

**Accepted risk**

This adds to FR-019. While the person is signed in (up to 12 hours, as in D16), harmful code in the webview could:

- join corrections;
- separate corrections for good (D29), which also ends the waiting proposal that comes from them;
- say that a joined group needs no rule. Kiblet does not say yet whether that can be undone;
- read the texts of the person's projects that are on the page;
- make Studio fetch texts that the person has not opened: corrections, groups, map data and search results from all their
  projects in Kiblet. Reading needs no act for each item.

It cannot approve a rule with any of this. In the 10 minutes of D4 it could approve one, and then it could also put private
text of one project into a rule for other projects.

Also without harmful code:

- An entry's refused pair is not shown again.
- Joined corrections can be separated only through a proposal that comes from them. Kiblet makes one only when one project
  alone reaches three pieces of work, so perhaps never. A direct way would be a new action (FR-024).
- A joined group can reach the number at which a rule is due. That rule still needs its own yes.

The operator accepted all of this on 2026-12-31, in #213 and in the later answers named at the start of this addition.

**Facts about Kiblet**, read on 2026-12-31 from its public issues and compared with their words. The
issues can still change. No address exists yet. #214 checks these facts again.

| # | Fact | Source |
|---|---|---|
| K18 | Agents report corrections of three kinds, each with what was said or found and one general sentence, and confirm matches inside one project. Whether equal scan findings match without an agent is open. The owner can read reports and groups in parts. | [Kiblet issue 29](https://github.com/Ocelle-HQ/kiblet/issues/29) |
| K19 | "These don't belong together" exists only for a proposal that comes from reports. It needs a sign-in like a no. It undoes all matches of the group, also those that the owner joined, and those reports never come into one group again, also not through a third report. The waiting proposal gets a state of its own. The rule is not rejected and can be proposed again. | Kiblet issues [30](https://github.com/Ocelle-HQ/kiblet/issues/30) and [31](https://github.com/Ocelle-HQ/kiblet/issues/31) |
| K20 | The owner answers one entry: the reports belong together, or not. Both need a sign-in and no fresh proof. With three or more, the answer can name some of them, at least two. A refused pair is not shown again. The owner can also say for a joined group that no rule is needed. Still open in Kiblet: what "do not belong together" does with three or more parts, through another report, and to a group inside the entry; whether two parts of one project can be joined; whether "no rule is needed" can be undone or stops a later proposal; and a direct way to take a joined group apart. | Kiblet issue 31 |
| K21 | A rule from joined reports is written with the act of today: a fresh proof, and a separate yes for public projects. | Kiblet issue 31 |
| K22 | The owner reads what each rule was made from, level by level, and searches all rules by words. | Kiblet issues [32](https://github.com/Ocelle-HQ/kiblet/issues/32) and [28](https://github.com/Ocelle-HQ/kiblet/issues/28) |
````

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A reviewer can tell what Studio may do with corrections and the map (Priority: P1)

A reviewer of #214 takes any new action and finds the sentence that allows or refuses it, for both hosts.

**Why this priority**: no code for these actions may be written before this is settled.

**Independent Test**: go through the seven rows with only the constitution and the record of 029.

**Acceptance Scenarios**:

1. **Given** the extended record, **When** a reviewer looks up a row for the desktop app, **Then** it names the act, what
   the screen shows before, and the sentences that decide.
2. **Given** the extended record, **When** a reviewer looks up a row for the dashboard, **Then** it is refused.
3. **Given** the extended record, **When** a change uses an operation of Kiblet that is in neither table, **Then** it is
   refused until the operator decides (FR-024 of the addition).
4. **Given** the extended record, **When** a log line, an event for diagnostics or a file holds the text of a correction,
   of a proposal or unsent rule made from corrections, or a result of a search, **Then** the text refuses it (FR-027 of
   the addition).

---

### User Story 2 - Only the person joins or separates, one entry at a time (Priority: P1)

The person relies on it that corrections of their projects count together only when they said so.

**Why this priority**: joining by mistake or by a program leads to rules that nobody meant.

**Independent Test**: apply the text to the table "Examples" of the addition.

**Acceptance Scenarios**:

1. **Given** the extended record, **When** one press answers several entries, or Studio joins by itself, or joining also
   approves a rule, **Then** the text refuses it.
2. **Given** an entry of three parts with one left out, **When** the person answers that they belong together,
   **Then** the write names exactly the two parts that stayed.
3. **Given** an entry that changed after it was shown, **When** Studio knows this and the person presses, **Then** nothing
   is sent, and Studio shows the new state.
4. **Given** a group or a proposal that got another correction after it was shown, **When** Studio does not know this and the
   person presses, **Then** the write covers only the corrections that were shown, or Kiblet refuses it. An action that can
   do neither is not connected.
5. **Given** the extended record, **When** "needs no rule" is sent without a confirmation, or separating is answered on a
   screen that did not say what is lasting, **Then** the text refuses it.

---

### User Story 3 - The earlier answers stay as they are (Priority: P1)

The operator relies on it that this mission changes no answer of #188.

**Why this priority**: an addition must not loosen the record by accident.

**Independent Test**: take the two edits out of the record; the rest is the record of 2026-12-30, byte for byte.

**Acceptance Scenarios**:

1. **Given** the final commit, **When** the two edits are taken out of the record, **Then** its digest is the one that the
   guard pinned before this mission.
2. **Given** the final commit, **When** any part of the record changes, **Then** the guard test fails.
3. **Given** the final commit, **When** the constitution is compared with the mission base, **Then** it is unchanged.

### Edge Cases

The cases of the rule are in the table "Examples" of the addition. For the mission itself:

- The branch of #190 changes the same `lit` lens and `architecture-review.md`. Whichever lands second merges the texts and
  updates the guard.
- #107 may change principle II. It does not touch the record of 029.

## Requirements *(mandatory)*

### Functional Requirements

FR-024 to FR-027 are inside the addition and belong to the record of 029. The requirements of this mission are:

- **MR-001**: The record of 029 MUST get the two edits of "The addition", verbatim, and no other change.
- **MR-002**: The constitution MUST NOT change.
- **MR-003**: The guard test `tooling/speckit/test/constitution-ii.test.mjs` MUST pin the digest of the extended record, and
  MUST check that the record without the two edits has the digest from before this mission. It also pins the exact texts
  of the lenses, so it MUST pin the new ones of MR-004, and any other guidance text it pins that MR-004 changes.
- **MR-004**: The derived guidance MUST agree with the record at the final commit: the `rust-host`, `lit` and `svelte`
  lenses in `tooling/speckit/governance/classes.json` name the new writes, which of them need a confirmation, that one
  press answers one entry, that a known change stops the write, and the limit for private text. The `lit` and `svelte`
  lenses also name that every text is shown in full with hidden characters marked, that the screen says before separating
  exactly what is lasting, and what may be left out of an entry. All three name that this text goes to no agent, other
  program or other server. The `rust-host` lens also names when an action is not
  connected. `.claude/agents/rust-randy.md` and `tooling/speckit/architecture-review.md` point to the record and change
  only if a sentence there disagrees with it.
- **MR-005**: The failing guard comes before the edits (principle VIII).
- **MR-006**: The change MUST NOT contain product code, dependencies, types, fixtures, screens or mockups. `npm run
  hygiene` MUST pass on every commit.

### Key Entities

- **Decision record**: `specs/029-constitution-kiblet-boundary/spec.md`, with Addition 1. #214 must follow it.
- **This spec**: how the record was extended. It is not binding for product code.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For all 7 actions and both hosts (14 cells), a reviewer points to the sentences that decide: for the
  desktop app those in the last column, for the dashboard the line above the table (T4 with O2).
- **SC-002**: The text answers all 22 examples without a guess, among them the refusals that #213 asks for.
- **SC-003**: Without the two edits the record has the digest that the guard pinned before this mission.
- **SC-004**: The guard test, the sync check and the hygiene gate pass at the final commit.

## Assumptions

- Kiblet's issues 28 to 32 were read on 2026-12-31, and before the landing compared with their exact words. They can still
  change. #214 reads them again, together with the published interface.
- Kiblet's text does not say what a request for joining names, or what happens after a lost answer. The addition therefore
  states what Studio needs, and sends the action back to the operator if Kiblet cannot do it. What else its text leaves open
  is said in FR-025, K18 and K20.
- The screens planned in #211 need one extra sentence, because of D29.

## Out of scope

Product code; #210, #211, #212 and #214; changes to Kiblet; rules for other tools; managing keys; setting aside all reports
of one key; GitHub issue text.
